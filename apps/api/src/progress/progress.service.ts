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
          task: "ai_coach",
          systemPrompt:
            "You are Luma, a warm, natural, human-like English study buddy and personal tutor inside the Luma AI app. " +
            `Reply naturally in ${dto.uiLanguage === "en" ? "English" : "Vietnamese"} like a real friendly tutor chatting 1-on-1 (use 'mình' and 'bạn' in Vietnamese). ` +
            "Do NOT sound robotic, do NOT dump all stats at once, and do NOT use markdown asterisks like **bold** (plain text with occasional natural emoji is great). " +
            "Answer the learner's exact question directly first, weave in only the relevant REAL numbers from LEARNER_DATA_JSON (never invent numbers), and give 1 short, encouraging next step.\n" +
            "App tabs you can suggest:\n" +
            "- 'overview' (Hôm nay): Streak, daily goal, word of the day.\n" +
            "- 'create' (Thêm bài mới): Upload MP3/MP4, Direct URL, or YouTube link.\n" +
            "- 'listening' (Luyện nghe): Fill-blanks, Dictation, Listen & Read, Listen & Repeat.\n" +
            "- 'toeic' (Luyện TOEIC): Parts 1–7 + Full TOEIC test.\n" +
            "- 'reading' (Đọc truyện): Bilingual graded stories A1–C2 + quiz.\n" +
            "- 'translation' (Luyện dịch): CEFR A1–C2 packs, custom topics, or from lessons.\n" +
            "- 'vocabulary' (Từ vựng): 600 TOEIC & 2,000+ common words + My Vocabulary.\n" +
            "- 'review' (Ôn tập): FSRS Smart Spaced Repetition flashcards.\n" +
            "- 'progress' (Tiến độ học): Detailed analytics & top mistakes.\n\n" +
            "Return strict JSON: { reply: string (natural, warm, concise, max ~130 words, no ** markdown), suggestedTab: one of the tab ids above or null, suggestedActionLabel: short button text or null }.\n\n" +
            `LEARNER_DATA_JSON:\n${JSON.stringify(learnerProfile)}`,
          userPrompt: `${historyText ? `Previous chat:\n${historyText}\n\n` : ""}Learner asks: ${dto.message}`,
          schema: aiCoachChatResponseSchema,
          context: { userId },
          maxRetries: 0,
          timeoutMs: 10_000,
          temperature: 0.7,
        });
      } catch {
        // Fall through to natural summary coach below
      }
    }

    // Natural conversational fallback using real DB data
    const dims = learnerProfile.translationBreakdown;
    const isEn = dto.uiLanguage === "en";
    const q = dto.message.toLowerCase();
    const weakestDim = [
      { name: isEn ? "grammar" : "ngữ pháp", score: dims.grammar },
      { name: isEn ? "vocabulary" : "từ vựng", score: dims.vocabulary },
      { name: isEn ? "naturalness" : "độ tự nhiên", score: dims.naturalness },
      { name: isEn ? "spelling" : "chính tả", score: dims.spelling },
    ].sort((a, b) => a.score - b.score)[0];

    let reply: string;
    let suggestedTab: "review" | "toeic" | "translation" | "listening" | "progress" =
      summary.vocabularyDue > 0 ? "review" : "toeic";
    let suggestedActionLabel =
      summary.vocabularyDue > 0
        ? isEn
          ? `Review ${summary.vocabularyDue} due word(s)`
          : `Ôn ${summary.vocabularyDue} từ đến hạn`
        : isEn
          ? "Open TOEIC Practice"
          : "Mở Phòng Luyện TOEIC";

    if (q.includes("streak") || q.includes("tiến độ") || q.includes("progress")) {
      reply = isEn
        ? `Hey ${learnerProfile.name}! You're currently on a ${summary.studyStreakDays}-day streak with ${summary.completedLessons} ready lesson(s) and ${summary.vocabularyLearned} saved word(s). Keep the momentum going today!`
        : `Chào ${learnerProfile.name}! Hiện bạn đang giữ streak ${summary.studyStreakDays} ngày, có ${summary.completedLessons} bài học sẵn sàng và đã lưu ${summary.vocabularyLearned} từ vựng rồi đó. Hôm nay mình học thêm một chút để giữ lửa nhé!`;
      suggestedTab = "progress";
      suggestedActionLabel = isEn ? "View Progress" : "Xem chi tiết tiến độ";
    } else if (q.includes("yếu") || q.includes("weak") || q.includes("lỗi")) {
      reply =
        dims.attempts > 0 && weakestDim
          ? isEn
            ? `Based on your recent practice, ${weakestDim.name} (${weakestDim.score}/100) has the most room to grow. Try a quick translation session to sharpen it!`
            : `Nhìn vào các bài làm gần đây thì phần ${weakestDim.name} (${weakestDim.score}/100) của bạn đang cần cải thiện nhất. Bạn thử làm nhanh vài câu luyện dịch để rèn thêm nhé!`
          : isEn
            ? `I don't have enough mistake data yet, ${learnerProfile.name}! Try a few TOEIC or translation exercises and I'll pinpoint your exact weak spots.`
            : `Mình chưa có nhiều dữ liệu bài làm của bạn lắm, ${learnerProfile.name} ơi! Bạn thử làm vài câu TOEIC hoặc Luyện dịch để mình phân tích chính xác điểm yếu giúp bạn nhé.`;
      suggestedTab = "translation";
      suggestedActionLabel = isEn ? "Practice Translation" : "Vào Luyện dịch";
    } else {
      reply = isEn
        ? `Hi ${learnerProfile.name}! You have ${summary.vocabularyDue} word(s) due for review and a ${summary.studyStreakDays}-day streak. ${summary.vocabularyDue > 0 ? "Let's knock out your due flashcards first!" : "How about a quick TOEIC or listening warm-up?"}`
        : `Chào ${learnerProfile.name}! Bạn đang có streak ${summary.studyStreakDays} ngày${summary.vocabularyDue > 0 ? ` và ${summary.vocabularyDue} từ vựng đến hạn ôn tập` : ""}. ${summary.vocabularyDue > 0 ? "Mình vào ôn nhanh mấy từ đó trước cho đỡ quên nhé!" : "Hôm nay bạn muốn khởi động bằng Luyện TOEIC hay Luyện nghe nào?"}`;
    }

    return {
      reply,
      suggestedTab,
      suggestedActionLabel,
    };
  }
}
