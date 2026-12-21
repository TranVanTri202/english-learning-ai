import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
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
      userVocabRows,
      vocabularyDue,
      listeningAttempts,
      translationAttempts,
      writingAttempts,
      reviews,
      topMistakes,
      toeicAttempts,
      speakingSessions,
      userPreference,
    ] = await this.prisma.$transaction([
      this.prisma.lesson.count({ where: { userId } }),
      this.prisma.lesson.count({ where: { userId, status: "READY" } }),
      this.prisma.userVocabulary.findMany({
        where: { userId },
        select: { status: true, reps: true, createdAt: true },
      }),
      this.prisma.userVocabulary.count({ where: { userId, nextDueAt: { lte: now } } }),
      this.prisma.exerciseAttempt.findMany({
        where: { userId },
        select: {
          id: true,
          accuracyPercent: true,
          createdAt: true,
          lesson: { select: { title: true } },
        },
      }),
      this.prisma.translationAttempt.findMany({
        where: { userId },
        select: { id: true, overallScore: true, createdAt: true },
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
        select: { id: true, part: true, accuracyPercent: true, createdAt: true },
      }),
      this.prisma.speakingSession.findMany({
        where: { userId, turnCount: { gt: 0 } },
        select: {
          id: true,
          scenarioTitleVi: true,
          scenarioTitleEn: true,
          status: true,
          averageScore: true,
          turnCount: true,
          updatedAt: true,
        },
      }),
      this.prisma.userPreference.findUnique({
        where: { userId },
        select: { studySecondsByDate: true },
      }),
    ]);

    const vocabularyLearned = userVocabRows.length;
    const vocabularyMastered = userVocabRows.filter(
      (v) => v.status === "MASTERED" || v.reps >= 3,
    ).length;

    const avg = (nums: number[]): number =>
      nums.length > 0 ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0;

    const activityDates = new Map<string, number>();
    const addDate = (d: Date, weight = 1) => {
      const key = toDateKey(d);
      activityDates.set(key, (activityDates.get(key) ?? 0) + weight);
    };

    listeningAttempts.forEach((a) => addDate(a.createdAt));
    translationAttempts.forEach((a) => addDate(a.createdAt));
    writingAttempts.forEach((a) => addDate(a.createdAt));
    reviews.forEach((r) => addDate(r.reviewedAt));
    toeicAttempts.forEach((a) => addDate(a.createdAt));
    speakingSessions.forEach((s) => addDate(s.updatedAt, Math.max(1, s.turnCount)));
    if (
      userPreference?.studySecondsByDate &&
      typeof userPreference.studySecondsByDate === "object" &&
      !Array.isArray(userPreference.studySecondsByDate)
    ) {
      for (const [dateKey, rawSeconds] of Object.entries(
        userPreference.studySecondsByDate as Record<string, unknown>,
      )) {
        const seconds = typeof rawSeconds === "number" ? rawSeconds : Number(rawSeconds);
        if (Number.isFinite(seconds) && seconds >= 60) {
          const studiedDate = new Date(`${dateKey}T00:00:00.000Z`);
          if (!Number.isNaN(studiedDate.getTime())) {
            addDate(studiedDate, Math.max(1, Math.floor(seconds / 60)));
          }
        }
      }
    }

    const scoredSpeaking = speakingSessions
      .filter((s) => s.averageScore > 0)
      .map((s) => s.averageScore);
    const speakingSessionsCompleted = speakingSessions.filter(
      (s) => s.status === "COMPLETED",
    ).length;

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

    // Weekly growth comparison: last 7 days vs previous 7 days
    const thisWeekStart = new Date(sevenDaysAgo);
    const lastWeekStart = new Date(thisWeekStart.getTime() - 7 * 24 * 60 * 60 * 1000);
    const isThisWeek = (d: Date) => d >= thisWeekStart;
    const isLastWeek = (d: Date) => d >= lastWeekStart && d < thisWeekStart;

    let thisWeekSeconds = 0;
    let lastWeekSeconds = 0;
    if (
      userPreference?.studySecondsByDate &&
      typeof userPreference.studySecondsByDate === "object" &&
      !Array.isArray(userPreference.studySecondsByDate)
    ) {
      for (const [dateKey, rawSeconds] of Object.entries(
        userPreference.studySecondsByDate as Record<string, unknown>,
      )) {
        const secs = typeof rawSeconds === "number" ? rawSeconds : Number(rawSeconds);
        if (!Number.isFinite(secs) || secs <= 0) continue;
        const d = new Date(`${dateKey}T00:00:00.000Z`);
        if (Number.isNaN(d.getTime())) continue;
        if (isThisWeek(d)) thisWeekSeconds += secs;
        else if (isLastWeek(d)) lastWeekSeconds += secs;
      }
    }

    const allDrillDates: Date[] = [
      ...listeningAttempts.map((a) => a.createdAt),
      ...translationAttempts.map((a) => a.createdAt),
      ...writingAttempts.map((a) => a.createdAt),
      ...reviews.map((r) => r.reviewedAt),
      ...toeicAttempts.map((a) => a.createdAt),
      ...speakingSessions.map((s) => s.updatedAt),
    ];
    const thisWeekDrills = allDrillDates.filter(isThisWeek).length;
    const lastWeekDrills = allDrillDates.filter(isLastWeek).length;
    const thisWeekWordsLearned = userVocabRows.filter((v) => isThisWeek(v.createdAt)).length;
    const lastWeekWordsLearned = userVocabRows.filter((v) => isLastWeek(v.createdAt)).length;

    // Chronological score trend (last 14 scored activities)
    const scoreTrend = [
      ...listeningAttempts.map((a) => ({
        date: toDateKey(a.createdAt),
        ts: a.createdAt.getTime(),
        skill: "LISTENING" as const,
        score: a.accuracyPercent,
      })),
      ...speakingSessions
        .filter((s) => s.averageScore > 0)
        .map((s) => ({
          date: toDateKey(s.updatedAt),
          ts: s.updatedAt.getTime(),
          skill: "SPEAKING" as const,
          score: s.averageScore,
        })),
      ...translationAttempts.map((a) => ({
        date: toDateKey(a.createdAt),
        ts: a.createdAt.getTime(),
        skill: "TRANSLATION" as const,
        score: a.overallScore,
      })),
      ...toeicAttempts.map((a) => ({
        date: toDateKey(a.createdAt),
        ts: a.createdAt.getTime(),
        skill: "TOEIC" as const,
        score: a.accuracyPercent,
      })),
    ]
      .sort((a, b) => a.ts - b.ts)
      .slice(-14)
      .map(({ date, skill, score }) => ({ date, skill, score }));

    // Recent completions feed (top 6 newest)
    const recentCompletions = [
      ...listeningAttempts.map((a) => ({
        id: `listen-${a.id}`,
        ts: a.createdAt.getTime(),
        skill: "LISTENING" as const,
        title: a.lesson?.title ?? "Listening Drill",
        scoreLabel: `${a.accuracyPercent}%`,
        completedAt: a.createdAt.toISOString(),
      })),
      ...speakingSessions.map((s) => ({
        id: `speak-${s.id}`,
        ts: s.updatedAt.getTime(),
        skill: "SPEAKING" as const,
        title: s.scenarioTitleVi || s.scenarioTitleEn,
        scoreLabel: s.averageScore > 0 ? `${s.averageScore}/100` : `${s.turnCount} turns`,
        completedAt: s.updatedAt.toISOString(),
      })),
      ...translationAttempts.map((a) => ({
        id: `trans-${a.id}`,
        ts: a.createdAt.getTime(),
        skill: "TRANSLATION" as const,
        title: "Translation Practice",
        scoreLabel: `${a.overallScore}/100`,
        completedAt: a.createdAt.toISOString(),
      })),
      ...toeicAttempts.map((a) => ({
        id: `toeic-${a.id}`,
        ts: a.createdAt.getTime(),
        skill: "TOEIC" as const,
        title: `TOEIC Part ${a.part}`,
        scoreLabel: `${a.accuracyPercent}%`,
        completedAt: a.createdAt.toISOString(),
      })),
    ]
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 6)
      .map(({ id, skill, title, scoreLabel, completedAt }) => ({
        id,
        skill,
        title,
        scoreLabel,
        completedAt,
      }));

    return {
      totalLessons,
      completedLessons,
      vocabularyLearned,
      vocabularyDue,
      listeningAccuracy: avg(listeningAttempts.map((a) => a.accuracyPercent)),
      translationAverageScore: avg(translationAttempts.map((a) => a.overallScore)),
      writingAverageScore: avg(writingAttempts.map((a) => a.overallScore)),
      speakingAverageScore: avg(scoredSpeaking),
      speakingSessionsCompleted,
      toeicAverageScore: avg(toeicAttempts.map((a) => a.accuracyPercent)),
      toeicAttemptsCount: toeicAttempts.length,
      studyStreakDays,
      weeklyActivity,
      weeklyComparison: {
        thisWeekMinutes: Math.floor(thisWeekSeconds / 60),
        lastWeekMinutes: Math.floor(lastWeekSeconds / 60),
        thisWeekDrills,
        lastWeekDrills,
        thisWeekWordsLearned,
        lastWeekWordsLearned,
        vocabularyMastered,
      },
      scoreTrend,
      recentCompletions,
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
      speakingAverageScore: summary.speakingAverageScore,
      speakingSessionsCompleted: summary.speakingSessionsCompleted,
      toeicAverageScore: summary.toeicAverageScore,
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

    const q = dto.message.toLowerCase();
    const isStudyStatsQuery =
      /(streak|tiến độ|progress|yếu|weak|lỗi|mistake|ôn|review|học gì|study|toeic|nghe|dịch|từ vựng|vocab|bài học|lesson|chức năng|feature|giao tiếp|speaking|nói)/i.test(
        q,
      );

    if (hasOpenRouter) {
      try {
        const nowStr = new Date().toLocaleString(
          dto.uiLanguage === "en" ? "en-US" : "vi-VN",
          {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Ho_Chi_Minh",
          },
        );

        const chatMessages: Array<{ role: "user" | "assistant"; content: string }> = [
          ...dto.history.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          { role: "user", content: dto.message },
        ];

        const compactProfile = Object.fromEntries(
          Object.entries(learnerProfile).filter(([, v]) => {
            if (v === 0 || v === null || v === undefined) return false;
            if (Array.isArray(v) && v.length === 0) return false;
            if (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0) {
              return false;
            }
            return true;
          }),
        );

        const reply = await this.openRouter.generateChatText({
          task: "ai_coach",
          systemPrompt:
            "You are Luma, a warm, witty English tutor inside Luma AI. " +
            `Vietnam time: ${nowStr}. Reply naturally & concisely in ${dto.uiLanguage === "en" ? "English" : "Vietnamese (mình/bạn)"} without raw markdown asterisks. ` +
            "Only mention study stats if the user asks about progress/weak spots/what to study." +
            (isStudyStatsQuery
              ? `\nReal stats (never invent numbers): ${JSON.stringify(compactProfile)}`
              : `\nLearner: ${learnerProfile.name}.`),
          messages: chatMessages,
          context: { userId },
          timeoutMs: 18_000,
          temperature: 0.75,
          maxTokens: 500,
        });

        let suggestedTab: AiCoachChatResponseDto["suggestedTab"] = null;
        let suggestedActionLabel: string | null = null;
        if (isStudyStatsQuery) {
          if (q.includes("giao tiếp") || q.includes("speaking") || q.includes("nói")) {
            suggestedTab = "speaking";
            suggestedActionLabel = dto.uiLanguage === "en" ? "Open Speaking" : "Vào Giao tiếp AI";
          } else if (q.includes("ôn") || q.includes("review")) {
            suggestedTab = "review";
            suggestedActionLabel = dto.uiLanguage === "en" ? "Open Review" : "Vào Ôn tập";
          } else if (q.includes("toeic")) {
            suggestedTab = "toeic";
            suggestedActionLabel = dto.uiLanguage === "en" ? "Open TOEIC" : "Vào Luyện TOEIC";
          } else if (q.includes("dịch") || q.includes("translat")) {
            suggestedTab = "translation";
            suggestedActionLabel = dto.uiLanguage === "en" ? "Open Translation" : "Vào Luyện dịch";
          } else if (q.includes("nghe") || q.includes("listen")) {
            suggestedTab = "listening";
            suggestedActionLabel = dto.uiLanguage === "en" ? "Open Listening" : "Vào Luyện nghe";
          } else if (q.includes("streak") || q.includes("tiến độ") || q.includes("progress")) {
            suggestedTab = "progress";
            suggestedActionLabel = dto.uiLanguage === "en" ? "View Progress" : "Xem tiến độ";
          }
        }

        return {
          reply,
          suggestedTab,
          suggestedActionLabel,
        };
      } catch {
        // Fall through to natural fallback below
      }
    }

    // Natural conversational fallback using real DB data
    const dims = learnerProfile.translationBreakdown;
    const isEn = dto.uiLanguage === "en";
    const weakestDim = [
      { name: isEn ? "grammar" : "ngữ pháp", score: dims.grammar },
      { name: isEn ? "vocabulary" : "từ vựng", score: dims.vocabulary },
      { name: isEn ? "naturalness" : "độ tự nhiên", score: dims.naturalness },
      { name: isEn ? "spelling" : "chính tả", score: dims.spelling },
    ].sort((a, b) => a.score - b.score)[0];

    let reply: string;
    let suggestedTab: "review" | "toeic" | "translation" | "listening" | "progress" | null = null;
    let suggestedActionLabel: string | null = null;

    const nowVn = new Intl.DateTimeFormat(isEn ? "en-US" : "vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    if (
      q.includes("thứ mấy") ||
      q.includes("thu may") ||
      q.includes("ngày mấy") ||
      q.includes("ngay may") ||
      q.includes("mấy giờ") ||
      q.includes("may gio") ||
      q.includes("what day") ||
      q.includes("what time") ||
      q.includes("today's date")
    ) {
      reply = isEn
        ? `Right now in Vietnam it's ${nowVn}!`
        : `Hiện tại ở Việt Nam là ${nowVn} đó bạn!`;
    } else if (
      q.includes("streak") ||
      q.includes("tiến độ") ||
      q.includes("progress")
    ) {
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
    } else if (q.includes("ôn") || q.includes("học gì") || q.includes("review")) {
      reply = isEn
        ? `Hi ${learnerProfile.name}! You have ${summary.vocabularyDue} word(s) due for review. ${summary.vocabularyDue > 0 ? "Let's knock out your due flashcards first!" : "How about a quick TOEIC or listening warm-up?"}`
        : `Chào ${learnerProfile.name}! ${summary.vocabularyDue > 0 ? `Bạn đang có ${summary.vocabularyDue} từ vựng đến hạn ôn tập — mình vào ôn nhanh mấy từ đó trước cho đỡ quên nhé!` : "Hiện không có từ nào tồn đọng, bạn muốn luyện TOEIC hay Luyện nghe hôm nay?"}`;
      suggestedTab = summary.vocabularyDue > 0 ? "review" : "toeic";
      suggestedActionLabel =
        summary.vocabularyDue > 0
          ? isEn
            ? `Review ${summary.vocabularyDue} due word(s)`
            : `Ôn ${summary.vocabularyDue} từ đến hạn`
          : isEn
            ? "Open TOEIC Practice"
            : "Mở Phòng Luyện TOEIC";
    } else if (/^(hi|hello|hey|chào|chao|xin chào|alo)\b/i.test(q)) {
      reply = isEn
        ? `Hi ${learnerProfile.name}! How can I help you with your English today?`
        : `Chào ${learnerProfile.name}! Bạn cần mình giúp gì về tiếng Anh hoặc trong app hôm nay nào?`;
    } else {
      reply = isEn
        ? `Sorry ${learnerProfile.name}, the AI model is briefly busy right now so I couldn't generate a full answer for that. Please try asking again in a few seconds!`
        : `Xin lỗi ${learnerProfile.name}, kết nối AI đang hơi bận một chút nên mình chưa trả lời chi tiết câu này được. Bạn thử gửi lại sau vài giây nhé!`;
    }

    return {
      reply,
      suggestedTab,
      suggestedActionLabel,
    };
  }
}
