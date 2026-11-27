import { Injectable } from "@nestjs/common";
import type { ProgressSummaryDto } from "@english-learning/contracts";
import { PrismaService } from "../prisma/prisma.service";

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string): Promise<ProgressSummaryDto> {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);

    const [
      totalLessons,
      completedLessons,
      vocabularyLearned,
      vocabularyDue,
      listeningAttempts,
      translationAttempts,
      writingAttempts,
      reviews,
      topMistakes,
    ] = await this.prisma.$transaction([
      this.prisma.lesson.count({ where: { userId } }),
      this.prisma.lesson.count({ where: { userId, status: "READY" } }),
      this.prisma.userVocabulary.count({ where: { userId } }),
      this.prisma.userVocabulary.count({ where: { userId, nextDueAt: { lte: now } } }),
      this.prisma.exerciseAttempt.findMany({
        where: { userId },
        select: { accuracyPercent: true, createdAt: true },
      }),
      this.prisma.translationAttempt.findMany({
        where: { userId },
        select: { overallScore: true, createdAt: true },
      }),
      this.prisma.writingAttempt.findMany({
        where: { userId },
        select: { overallScore: true, createdAt: true },
      }),
      this.prisma.vocabularyReview.findMany({
        where: { userId },
        select: { reviewedAt: true },
      }),
      this.prisma.learningMistake.findMany({
        where: { userId },
        orderBy: [{ occurrenceCount: "desc" }, { lastSeenAt: "desc" }],
        take: 10,
      }),
    ]);

    const avg = (nums: number[]): number =>
      nums.length > 0 ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0;

    const activityDates = new Map<string, number>();
    const addDate = (d: Date) => {
      const key = toDateKey(d);
      activityDates.set(key, (activityDates.get(key) ?? 0) + 1);
    };

    listeningAttempts.forEach((a) => addDate(a.createdAt));
    translationAttempts.forEach((a) => addDate(a.createdAt));
    writingAttempts.forEach((a) => addDate(a.createdAt));
    reviews.forEach((r) => addDate(r.reviewedAt));

    // Calculate consecutive study streak ending today (or yesterday)
    let studyStreakDays = 0;
    const cursor = new Date(now);
    cursor.setUTCHours(0, 0, 0, 0);
    if (!activityDates.has(toDateKey(cursor))) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    while (activityDates.has(toDateKey(cursor))) {
      studyStreakDays++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    const weeklyActivity: Array<{ date: string; attemptsCount: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const key = toDateKey(d);
      weeklyActivity.push({
        date: key,
        attemptsCount: activityDates.get(key) ?? 0,
      });
    }

    return {
      totalLessons,
      completedLessons,
      vocabularyLearned,
      vocabularyDue,
      listeningAccuracy: avg(listeningAttempts.map((a) => a.accuracyPercent)),
      translationAverageScore: avg(translationAttempts.map((a) => a.overallScore)),
      writingAverageScore: avg(writingAttempts.map((a) => a.overallScore)),
      studyStreakDays,
      weeklyActivity,
      topMistakes: topMistakes.map((m) => ({
        id: m.id,
        sourceType: m.sourceType,
        category: m.category,
        originalText: m.originalText,
        correction: m.correction,
        explanationVi: m.explanationVi,
        occurrenceCount: m.occurrenceCount,
      })),
    };
  }
}
