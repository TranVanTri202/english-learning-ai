import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  SubmitReviewDto,
  SubmitReviewResultDto,
  UserVocabularyItemDto,
  WeakTranslationItemDto,
} from "@english-learning/contracts";
import { PrismaService } from "../prisma/prisma.service";
import { toUserVocabularyDto } from "../vocabulary/vocabulary.service";
import { scheduleFsrs } from "./fsrs";

@Injectable()
export class ReviewService {
  constructor(private readonly prisma: PrismaService) {}

  async getDueForUser(userId: string): Promise<UserVocabularyItemDto[]> {
    const now = new Date();
    const dueItems = await this.prisma.userVocabulary.findMany({
      where: {
        userId,
        nextDueAt: { lte: now },
      },
      include: {
        vocabularyItem: {
          include: {
            contexts: { orderBy: { createdAt: "desc" }, take: 3 },
          },
        },
      },
      orderBy: { nextDueAt: "asc" },
      take: 30,
    });

    return dueItems.map(toUserVocabularyDto);
  }

  async submitReview(
    userId: string,
    dto: SubmitReviewDto,
  ): Promise<SubmitReviewResultDto> {
    const card = await this.prisma.userVocabulary.findFirst({
      where: { id: dto.userVocabularyId, userId },
    });

    if (!card) {
      throw new NotFoundException("Vocabulary card not found");
    }

    const now = new Date();
    const result = scheduleFsrs(
      {
        stability: card.stability,
        difficulty: card.difficulty,
        reps: card.reps,
        lapses: card.lapses,
        state: card.state,
        lastReviewedAt: card.lastReviewedAt,
      },
      dto.rating,
      now,
    );

    await this.prisma.$transaction([
      this.prisma.userVocabulary.update({
        where: { id: card.id },
        data: {
          stability: result.stability,
          difficulty: result.difficulty,
          reps: result.reps,
          lapses: result.lapses,
          state: result.state,
          status: result.status,
          lastReviewedAt: now,
          nextDueAt: result.nextDueAt,
        },
      }),
      this.prisma.vocabularyReview.create({
        data: {
          userVocabularyId: card.id,
          userId,
          rating: dto.rating,
          elapsedDays: result.elapsedDays,
          scheduledDays: result.scheduledDays,
          reviewedAt: now,
        },
      }),
    ]);

    return {
      userVocabularyId: card.id,
      nextDueAt: result.nextDueAt.toISOString(),
      scheduledDays: result.scheduledDays,
      stability: result.stability,
      difficulty: result.difficulty,
      status: result.status,
    };
  }

  async getWeakTranslationsForUser(userId: string): Promise<WeakTranslationItemDto[]> {
    const attempts = await this.prisma.translationAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const latestBySentence = new Map<string, (typeof attempts)[number]>();
    for (const attempt of attempts) {
      const key = `${attempt.lessonId}:${attempt.sentenceId}`;
      if (!latestBySentence.has(key)) {
        latestBySentence.set(key, attempt);
      }
    }

    const weak: WeakTranslationItemDto[] = [];
    for (const attempt of latestBySentence.values()) {
      if (attempt.overallScore < 50) {
        const isPack = attempt.lessonId.startsWith("pack:");
        weak.push({
          id: attempt.id,
          lessonId: attempt.lessonId,
          sentenceId: attempt.sentenceId,
          isPack,
          packId: isPack ? attempt.lessonId.slice("pack:".length) : null,
          viPrompt: attempt.viPrompt,
          expectedEn: attempt.expectedEn,
          lastUserTranslation: attempt.userTranslation,
          lastScore: attempt.overallScore,
          createdAt: attempt.createdAt.toISOString(),
        });
      }
    }

    return weak.slice(0, 30);
  }
}
