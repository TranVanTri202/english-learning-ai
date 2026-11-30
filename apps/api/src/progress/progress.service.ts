import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  aiCoachChatResponseSchema,
  type AiCoachChatRequestDto,
  type AiCoachChatResponseDto,
  type ProgressSummaryDto,
} from "@english-learning/contracts";
import { OpenRouterLlmService } from "../ai/openrouter-llm.service";
import { PrismaService } from "../prisma/prisma.service";

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openRouter: OpenRouterLlmService,
    private readonly configService: ConfigService,
  ) {}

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
      toeicAttempts,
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
      this.prisma.toeicAttempt.findMany({
        where: { userId },
        select: { createdAt: true },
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
    toeicAttempts.forEach((a) => addDate(a.createdAt));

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

  async chatWithCoach(
    userId: string,
    dto: AiCoachChatRequestDto,
  ): Promise<AiCoachChatResponseDto> {
    const [summary, user, translationDims, forgottenVocab, readyLessons, toeicRows] =
      await Promise.all([
        this.getSummary(userId),
        this.prisma.user.findUnique({
          where: { id: userId },
          include: { preference: true },
        }),
        this.prisma.translationAttempt.aggregate({
          where: { userId },
          _avg: {
            semanticScore: true,
            grammarScore: true,
            vocabularyScore: true,
            naturalnessScore: true,
            spellingScore: true,
          },
          _count: { id: true },
        }),
        this.prisma.userVocabulary.findMany({
          where: { userId },
          orderBy: [{ lapses: "desc" }, { difficulty: "desc" }],
          take: 6,
          include: { vocabularyItem: { select: { term: true, viMeaning: true } } },
        }),
        this.prisma.lesson.findMany({
          where: { userId, status: "READY" },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { title: true, cefrLevel: true, sourceType: true },
        }),
        this.prisma.toeicAttempt.findMany({
          where: { userId },
          select: { part: true, accuracyPercent: true },
        }),
      ]);

    const toeicPartMap = new Map<number, number[]>();
    for (const r of toeicRows) {
      const arr = toeicPartMap.get(r.part) ?? [];
      arr.push(r.accuracyPercent);
      toeicPartMap.set(r.part, arr);
    }
    const toeicByPart: Record<string, { attempts: number; avgAccuracy: number }> = {};
    for (const [partNum, scores] of toeicPartMap.entries()) {
      toeicByPart[`Part ${partNum}`] = {
        attempts: scores.length,
        avgAccuracy: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      };
    }

    const avgDim = (v: number | null) => Math.round(v ?? 0);
    const learnerProfile = {
      name: user?.fullName ?? "Learner",
      cefrLevel: user?.preference?.cefrLevel ?? "B1",
      dailyGoalMinutes: user?.preference?.dailyGoalMinutes ?? 30,
      studyStreakDays: summary.studyStreakDays,
      totalLessons: summary.totalLessons,
      completedLessons: summary.completedLessons,
      listeningAccuracy: summary.listeningAccuracy,
      translationAverageScore: summary.translationAverageScore,
      writingAverageScore: summary.writingAverageScore,
      toeicTotalAttempts: toeicRows.length,
      toeicByPart,
      translationBreakdown: {
        attempts: translationDims._count.id,
        semantic: avgDim(translationDims._avg.semanticScore),
        grammar: avgDim(translationDims._avg.grammarScore),
        vocabulary: avgDim(translationDims._avg.vocabularyScore),
        naturalness: avgDim(translationDims._avg.naturalnessScore),
        spelling: avgDim(translationDims._avg.spellingScore),
      },
      vocabularyLearned: summary.vocabularyLearned,
      vocabularyDue: summary.vocabularyDue,
      hardestWords: forgottenVocab.map((v) => ({
        term: v.vocabularyItem.term,
        meaningVi: v.vocabularyItem.viMeaning,
        lapses: v.lapses,
      })),
      topMistakes: summary.topMistakes.slice(0, 6).map((m) => ({
        category: m.category,
        original: m.originalText,
        correction: m.correction,
        count: m.occurrenceCount,
        explanationVi: m.explanationVi,
      })),
      recentLessons: readyLessons,
    };

    const hasOpenRouter = Boolean(
      this.configService.get<string>("OPENROUTER_API_KEY"),
    );

    if (hasOpenRouter) {
      try {
        const historyText = dto.history
          .slice(-8)
          .map((m) => `${m.role === "user" ? "Learner" : "Coach"}: ${m.content}`)
          .join("\n");

        return await this.openRouter.generateStructuredJson({
          task: "translation_eval",
          systemPrompt:
            "You are Luma AI Coach, a friendly, concise personal English tutor built into the Luma AI web app. " +
            `Respond in ${dto.uiLanguage === "en" ? "English" : "Vietnamese"} using the learner's REAL stats below (never invent fake numbers). ` +
            "You also know every feature in Luma AI and which tab it lives in:\n" +
            "- 'overview' (Hôm nay): Streak, 7-day activity, daily goal, quick jump.\n" +
            "- 'create' (Thêm bài mới): Upload MP3/MP4, Direct media URL (validates HTML/social links), or YouTube link (English captions).\n" +
            "- 'listening' (Luyện nghe): Fill-blanks, Dictation, Listen & Read, Listen & Repeat with word timestamps.\n" +
            "- 'toeic' (Luyện TOEIC): Full 7 Parts (Part 1 photos + 4-sentence dictation, Part 2 Q&A, Part 3 Conversations, Part 4 Talks with US/UK/AU/CA voices, Part 5 Incomplete Sentences, Part 6 Text Completion, Part 7 Reading Single/Double/Triple) + Generate 5 new AI items per click.\n" +
            "- 'reading' (Đọc truyện): Bilingual graded stories A1-C2 + Neural TTS + comprehension quiz.\n" +
            "- 'translation' (Luyện dịch): CEFR A1-C2 packs, Custom Topic AI Paragraphs (3 paragraphs/click), or from lessons + 5-dimension AI grading.\n" +
            "- 'vocabulary' (Từ vựng): Categorized 600 Essential TOEIC & 2,000+ Common topics with IPA/examples/flashcards + My Vocabulary.\n" +
            "- 'review' (Ôn tập): FSRS Smart Spaced Repetition flashcards.\n" +
            "- 'progress' (Tiến độ học): Detailed analytics & top mistakes.\n\n" +
            "Return strict JSON: { reply: string (clear, practical, bulleted if helpful, max ~180 words), suggestedTab: one of the tab ids above or null, suggestedActionLabel: short button text or null }.\n\n" +
            `LEARNER_DATA_JSON:\n${JSON.stringify(learnerProfile)}`,
          userPrompt: `${historyText ? `Previous chat:\n${historyText}\n\n` : ""}Learner asks: ${dto.message}`,
          schema: aiCoachChatResponseSchema,
          context: { userId },
        });
      } catch {
        // Fall through to deterministic summary coach below
      }
    }

    // Deterministic smart fallback using real DB data
    const dims = learnerProfile.translationBreakdown;
    const weakestDim = [
      { name: "Ngữ pháp", score: dims.grammar },
      { name: "Từ vựng", score: dims.vocabulary },
      { name: "Tự nhiên", score: dims.naturalness },
      { name: "Chính tả", score: dims.spelling },
    ].sort((a, b) => a.score - b.score)[0];

    const lines = [
      `Chào **${learnerProfile.name}** (${learnerProfile.cefrLevel})! Dưới đây là tình hình học thực tế của bạn:`,
      `- **Streak**: ${summary.studyStreakDays} ngày liên tiếp · **Bài học**: ${summary.completedLessons}/${summary.totalLessons} bài sẵn sàng.`,
      `- **Điểm số**: Nghe ${summary.listeningAccuracy}% · Dịch ${summary.translationAverageScore}% · Viết ${summary.writingAverageScore}%.`,
      summary.vocabularyDue > 0
        ? `- **Cần ôn ngay**: Bạn có **${summary.vocabularyDue} từ vựng** đến hạn ôn tập FSRS.`
        : `- **Từ vựng**: Đã lưu ${summary.vocabularyLearned} từ, hiện không có từ quá hạn.`,
      dims.attempts > 0 && weakestDim
        ? `- **Điểm cần cải thiện khi dịch**: **${weakestDim.name}** (${weakestDim.score}/100).`
        : "- **Gợi ý tiếp theo**: Hãy thử **Luyện TOEIC (Part 1–7)** hoặc **Luyện dịch theo chủ đề** để AI thu thập thêm dữ liệu lỗi sai của bạn!",
    ];

    return {
      reply: lines.join("\n"),
      suggestedTab: summary.vocabularyDue > 0 ? "review" : "toeic",
      suggestedActionLabel:
        summary.vocabularyDue > 0
          ? `Ôn ${summary.vocabularyDue} từ đến hạn`
          : "Mở Phòng Luyện TOEIC",
    };
  }
}
