import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { ProcessingJobDto } from "@english-learning/contracts";
import type { ProcessingJob } from "@prisma/client";
import { PgBoss } from "pg-boss";
import { PrismaService } from "../prisma/prisma.service";

export const LESSON_PROCESS_QUEUE = "lesson.process";
export const COACH_GRADE_RETRY_QUEUE = "coach.grade.retry";

export interface LessonProcessPayload {
  jobId: string;
  lessonId: string;
  userId: string;
}

export interface CoachGradeRetryPayload {
  attemptLogId: string;
  sessionId: string;
  userId: string;
}

export function toProcessingJobDto(job: ProcessingJob): ProcessingJobDto {
  return {
    id: job.id,
    lessonId: job.lessonId,
    queueName: job.queueName,
    stage: job.stage,
    status: job.status,
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
    errorMessage: job.errorMessage,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}

@Injectable()
export class JobsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsService.name);
  private boss: PgBoss | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit(): Promise<void> {
    const databaseUrl = this.configService.get<string>("DATABASE_URL");
    if (!databaseUrl) {
      this.logger.warn("DATABASE_URL not set; pg-boss disabled");
      return;
    }

    this.boss = new PgBoss(databaseUrl);
    this.boss.on("error", (err) => {
      this.logger.error(`pg-boss error: ${err.message}`);
    });

    await this.boss.start();
    await this.boss.createQueue(LESSON_PROCESS_QUEUE);
    await this.boss.createQueue(COACH_GRADE_RETRY_QUEUE);
    this.logger.log("pg-boss started and queues ready");
  }

  async onModuleDestroy(): Promise<void> {
    if (this.boss) {
      await this.boss.stop({ graceful: true, timeout: 5000 });
      this.boss = null;
    }
  }

  getBoss(): PgBoss | null {
    return this.boss;
  }

  async enqueueLessonProcessing(userId: string, lessonId: string): Promise<ProcessingJobDto> {
    const job = await this.prisma.processingJob.create({
      data: {
        userId,
        lessonId,
        queueName: LESSON_PROCESS_QUEUE,
        stage: "pending",
        status: "QUEUED",
        payload: { lessonId, userId },
      },
    });

    if (this.boss) {
      const pgBossJobId = await this.boss.send(
        LESSON_PROCESS_QUEUE,
        { jobId: job.id, lessonId, userId },
        { retryLimit: 3, retryBackoff: true },
      );

      if (pgBossJobId) {
        const updated = await this.prisma.processingJob.update({
          where: { id: job.id },
          data: { pgBossJobId },
        });
        return toProcessingJobDto(updated);
      }
    }

    return toProcessingJobDto(job);
  }

  async enqueueCoachGradeRetry(
    payload: CoachGradeRetryPayload,
  ): Promise<string | null> {
    if (!this.boss) {
      this.logger.warn(
        `pg-boss unavailable; skipped enqueuing coach grade retry for attempt ${payload.attemptLogId}`,
      );
      return null;
    }

    const pgBossJobId = await this.boss.send(COACH_GRADE_RETRY_QUEUE, payload, {
      retryLimit: 5,
      retryBackoff: true,
      retryDelay: 15,
    });
    return pgBossJobId ?? null;
  }

  async getJobForUser(userId: string, jobId: string): Promise<ProcessingJobDto> {
    const job = await this.prisma.processingJob.findFirst({
      where: { id: jobId, userId },
    });

    if (!job) {
      throw new NotFoundException("Processing job not found");
    }

    return toProcessingJobDto(job);
  }

  async retryJobForUser(userId: string, jobId: string): Promise<ProcessingJobDto> {
    const job = await this.prisma.processingJob.findFirst({
      where: { id: jobId, userId },
    });

    if (!job) {
      throw new NotFoundException("Processing job not found");
    }

    if (job.status !== "FAILED") {
      throw new BadRequestException("Only failed jobs can be retried");
    }

    const updated = await this.prisma.processingJob.update({
      where: { id: job.id },
      data: {
        status: "QUEUED",
        errorMessage: null,
      },
    });

    if (this.boss) {
      const pgBossJobId = await this.boss.send(LESSON_PROCESS_QUEUE, {
        jobId: updated.id,
        lessonId: updated.lessonId,
        userId: updated.userId,
      });
      if (pgBossJobId) {
        const withId = await this.prisma.processingJob.update({
          where: { id: updated.id },
          data: { pgBossJobId },
        });
        return toProcessingJobDto(withId);
      }
    }

    return toProcessingJobDto(updated);
  }
}
