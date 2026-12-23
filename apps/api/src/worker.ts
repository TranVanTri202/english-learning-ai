import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import {
  COACH_GRADE_RETRY_QUEUE,
  JobsService,
  LESSON_PROCESS_QUEUE,
  type CoachGradeRetryPayload,
  type LessonProcessPayload,
} from "./jobs/jobs.service";
import { CoachService } from "./coach/coach.service";
import { LessonPipelineService } from "./pipeline/lesson-pipeline.service";

async function bootstrapWorker(): Promise<void> {
  const logger = new Logger("Worker");
  const appContext = await NestFactory.createApplicationContext(AppModule);

  const jobsService = appContext.get(JobsService);
  const pipeline = appContext.get(LessonPipelineService);
  const coachService = appContext.get(CoachService);
  const boss = jobsService.getBoss();

  const concurrency = Math.max(1, Number(process.env.WORKER_CONCURRENCY ?? 1));
  logger.log(`Background worker initialized (concurrency=${concurrency})`);

  if (boss) {
    await boss.work<LessonProcessPayload>(
      LESSON_PROCESS_QUEUE,
      { localConcurrency: concurrency },
      async (jobs) => {
        for (const job of jobs) {
          const { jobId, lessonId } = job.data;
          logger.log(`Processing job ${jobId} for lesson ${lessonId}`);
          await pipeline.processLesson(lessonId, jobId);
        }
      },
    );
    logger.log(`Subscribed to queue: ${LESSON_PROCESS_QUEUE}`);

    await boss.work<CoachGradeRetryPayload>(
      COACH_GRADE_RETRY_QUEUE,
      { localConcurrency: concurrency },
      async (jobs) => {
        for (const job of jobs) {
          const { attemptLogId, sessionId } = job.data;
          logger.log(
            `Retrying pending Coach grade for attempt=${attemptLogId} session=${sessionId}`,
          );
          await coachService.processPendingGradeAttempt(attemptLogId);
        }
      },
    );
    logger.log(`Subscribed to queue: ${COACH_GRADE_RETRY_QUEUE}`);
  }

  const shutdown = async (signal: string): Promise<void> => {
    logger.log(`Received ${signal}, shutting down worker gracefully...`);
    await appContext.close();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

void bootstrapWorker();
