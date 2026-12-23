"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { apiClient } from "@/lib/api";

interface ProgressScreenProps {
  t: (en: string, vi: string) => string;
  isAdmin: boolean;
  onToast: (msg: string) => void;
}

export function ProgressScreen({ t, isAdmin, onToast }: ProgressScreenProps) {
  const queryClient = useQueryClient();

  const progressQuery = useQuery({
    queryKey: ["progress-summary"],
    queryFn: () => apiClient.getProgressSummary(),
  });

  const coachProfileQuery = useQuery({
    queryKey: ["coach-v3-profile"],
    queryFn: () => apiClient.getCoachProfile(),
    retry: false,
  });

  const adminConfigsQuery = useQuery({
    queryKey: ["admin-ai-configs"],
    queryFn: () => apiClient.getAdminAiConfigs(),
    enabled: isAdmin,
  });

  const toggleAiTaskMutation = useMutation({
    mutationFn: ({ task, enabled }: { task: string; enabled: boolean }) =>
      apiClient.updateAdminAiConfig(task, { enabled }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-ai-configs"] });
      onToast(t("AI task updated", "Đã cập nhật cấu hình AI"));
    },
  });

  if (progressQuery.isLoading) {
    return (
      <div className="luma-card p-8 text-center text-[14px]">
        {t("Loading your learning analytics...", "Đang tải thống kê học tập...")}
      </div>
    );
  }

  const data = progressQuery.data;
  if (!data) return null;

  const maxActivity = Math.max(1, ...data.weeklyActivity.map((d) => d.attemptsCount));

  // Real 5-Skill English Mastery Profile (0–100% per skill, no gamified XP)
  const vocabScore = Math.min(100, Math.round((data.vocabularyLearned / 100) * 100));
  const listeningScore = Math.min(100, Math.round(data.listeningAccuracy));
  const speakingScore = Math.min(100, Math.round(data.speakingAverageScore));
  const translationScore = Math.min(100, Math.round(data.translationAverageScore));
  const toeicScore = Math.min(100, Math.round(data.toeicAverageScore));
  const activeSkills = [vocabScore, listeningScore, speakingScore, translationScore, toeicScore];
  const overallMastery = Math.round(
    activeSkills.reduce((a, b) => a + b, 0) / activeSkills.length,
  );
  const CEFR_META: Record<string, { rank: number; next: string; labelVi: string; labelEn: string }> = {
    A1: { rank: 1, next: "A2", labelVi: "Căn bản", labelEn: "Beginner" },
    A2: { rank: 2, next: "B1", labelVi: "Sơ trung cấp", labelEn: "Elementary" },
    B1: { rank: 3, next: "B2", labelVi: "Trung cấp", labelEn: "Intermediate" },
    B2: { rank: 4, next: "C1", labelVi: "Trung cao cấp", labelEn: "Upper-Intermediate" },
    C1: { rank: 5, next: "C2", labelVi: "Cao cấp", labelEn: "Advanced" },
    C2: { rank: 6, next: "C2+", labelVi: "Thành thạo", labelEn: "Mastery" },
  };
  const freeStudyCefrCode =
    overallMastery >= 85
      ? "C1"
      : overallMastery >= 68
        ? "B2"
        : overallMastery >= 48
          ? "B1"
          : overallMastery >= 25
            ? "A2"
            : "A1";
  const coachCefrCode = coachProfileQuery.data?.learningLevel ?? null;
  const resolvedCefrCode =
    coachCefrCode &&
    (CEFR_META[coachCefrCode]?.rank ?? 0) >= (CEFR_META[freeStudyCefrCode]?.rank ?? 0)
      ? coachCefrCode
      : freeStudyCefrCode;
  const resolvedMeta = CEFR_META[resolvedCefrCode] ?? CEFR_META.A1!;
  const estimatedCefr = {
    level: resolvedCefrCode,
    next: resolvedMeta.next,
    labelVi: resolvedMeta.labelVi,
    labelEn: resolvedMeta.labelEn,
  };

  const formatSkillLabel = (raw: string) => {
    const map: Record<string, [string, string]> = {
      LISTENING: ["Listening", "Luyện nghe"],
      SPEAKING: ["Speaking", "Giao tiếp"],
      TRANSLATION: ["Translation", "Luyện dịch"],
      WRITING: ["Writing", "Luyện viết"],
      TOEIC: ["TOEIC", "Luyện TOEIC"],
      VOCABULARY: ["Vocabulary", "Từ vựng"],
    };
    const found = map[raw.toUpperCase()];
    return found ? t(found[0], found[1]) : raw;
  };
  const formatCategoryLabel = (raw: string) => {
    const map: Record<string, [string, string]> = {
      GRAMMAR: ["Grammar", "Ngữ pháp"],
      SPELLING: ["Spelling", "Chính tả"],
      WORD_CHOICE: ["Word Choice", "Chọn từ"],
      NATURALNESS: ["Naturalness", "Độ tự nhiên"],
      STRUCTURE: ["Structure", "Cấu trúc câu"],
    };
    const found = map[raw.toUpperCase()];
    return found ? t(found[0], found[1]) : raw;
  };
  const formatCompletionTitle = (title: string) =>
    title === "Translation Practice"
      ? t("Translation Practice", "Luyện dịch Việt - Anh")
      : title === "Listening Drill"
        ? t("Listening Drill", "Bài luyện nghe")
        : title;

  const localReadingDone = (() => {
    if (typeof window === "undefined") return 0;
    try {
      const raw = window.localStorage.getItem("luma_completed_stories");
      return raw ? Object.keys(JSON.parse(raw) as Record<string, boolean>).length : 0;
    } catch {
      return 0;
    }
  })();

  const localGrammarSolved = (() => {
    if (typeof window === "undefined") return 0;
    try {
      const raw = window.localStorage.getItem("luma_grammar_progress_v1");
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { solvedByTopic?: Record<string, string[]> };
      return Object.values(parsed.solvedByTopic ?? {}).reduce(
        (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
        0,
      );
    } catch {
      return 0;
    }
  })();

  const readingScore = Math.min(100, Math.round((localReadingDone / 6) * 100));
  const grammarScore = Math.min(100, Math.round((localGrammarSolved / 30) * 100));
  const skillBars = [
    {
      label: t("Listening", "Nghe hiểu"),
      pct: listeningScore,
      hint: data.listeningAccuracy > 0 ? `${data.listeningAccuracy}%` : t("No drills", "Chưa làm"),
    },
    {
      label: t("Speaking", "Giao tiếp"),
      pct: speakingScore,
      hint: data.speakingAverageScore > 0 ? `${data.speakingAverageScore}/100` : t("No drills", "Chưa làm"),
    },
    {
      label: t("Reading", "Đọc hiểu"),
      pct: readingScore,
      hint: localReadingDone > 0 ? `${localReadingDone}/6 ${t("stories", "bài")}` : t("No drills", "Chưa làm"),
    },
    {
      label: t("Vocabulary", "Từ vựng"),
      pct: vocabScore,
      hint: `${data.vocabularyLearned} ${t("words", "từ")}`,
    },
    {
      label: t("Grammar", "Ngữ pháp"),
      pct: grammarScore,
      hint: localGrammarSolved > 0 ? `${localGrammarSolved} ${t("qs", "câu")}` : t("No drills", "Chưa làm"),
    },
    {
      label: t("Translation", "Luyện dịch"),
      pct: translationScore,
      hint: data.translationAverageScore > 0 ? `${data.translationAverageScore}/100` : t("No drills", "Chưa làm"),
    },
    {
      label: t("Writing", "Luyện viết"),
      pct: Math.min(100, Math.round(data.writingAverageScore)),
      hint: data.writingAverageScore > 0 ? `${data.writingAverageScore}/100` : t("No drills", "Chưa làm"),
    },
    {
      label: "TOEIC",
      pct: toeicScore,
      hint: data.toeicAttemptsCount > 0 ? `${data.toeicAverageScore}%` : t("No drills", "Chưa làm"),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Real CEFR Proficiency & 5-Skill Mastery Card */}
      <div
        className="luma-card p-4 sm:p-6 border space-y-4"
        style={{
          background:
            "linear-gradient(135deg, var(--bg-surface-strong) 0%, var(--brand-primary-soft) 100%)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl text-lg sm:text-xl font-black text-white shadow-md"
              style={{ backgroundColor: "var(--brand-primary-action)" }}
            >
              {estimatedCefr.level}
            </div>
            <div>
              <div className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: "var(--brand-primary-text)" }}>
                {t("Estimated Proficiency (from Activity)", "Ước lượng năng lực (theo hoạt động)")}
              </div>
              <h1 className="text-[18px] sm:text-[21px] font-extrabold tracking-tight">
                CEFR {estimatedCefr.level} · {t(estimatedCefr.labelEn, estimatedCefr.labelVi)}
              </h1>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-[13px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
              {t("Overall Mastery", "Độ vững tổng thể")}: {overallMastery}%
            </div>
            <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
              {t(`Next target: ${estimatedCefr.next}`, `Mục tiêu tiếp theo: đạt chuẩn ${estimatedCefr.next}`)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          {skillBars.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border p-2.5 space-y-1.5"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <div className="flex items-center justify-between text-[11.5px] font-bold">
                <span>{s.label}</span>
                <span style={{ color: "var(--brand-primary-text)" }}>{s.hint}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${s.pct}%`, backgroundColor: "var(--brand-primary-action)" }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
        <div className="luma-card p-3.5 sm:p-5 space-y-1">
          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            {t("Study Streak", "Chuỗi ngày học")}
          </div>
          <div className="text-2xl font-bold flex items-center gap-2">
            <img
              src="/illustrations/icons/icon-streak.png"
              alt=""
              className="h-6 w-5 object-contain shrink-0"
            />
            <span>
              {data.studyStreakDays} {t(data.studyStreakDays === 1 ? "day" : "days", "ngày")}
            </span>
          </div>
        </div>
        <div className="luma-card p-4 sm:p-5 space-y-1">
          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            {t("Listening Accuracy", "Độ chính xác Nghe")}
          </div>
          <div className="text-2xl font-bold">
            {data.listeningAccuracy > 0 ? `${data.listeningAccuracy}%` : "—"}
          </div>
        </div>
        <div className="luma-card p-4 sm:p-5 space-y-1">
          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            {t("AI Speaking Avg", "Điểm Giao tiếp AI")}
          </div>
          <div className="text-2xl font-bold">
            {data.speakingAverageScore > 0 ? `${data.speakingAverageScore}/100` : "—"}
          </div>
          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            {data.speakingSessionsCompleted} {t("sessions done", "buổi hoàn thành")}
          </div>
        </div>
        <div className="luma-card p-4 sm:p-5 space-y-1">
          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            {t("Translation Avg", "Điểm Dịch trung bình")}
          </div>
          <div className="text-2xl font-bold">
            {data.translationAverageScore > 0 ? `${data.translationAverageScore}/100` : "—"}
          </div>
        </div>
        <div className="luma-card p-4 sm:p-5 col-span-2 sm:col-span-1 flex items-center justify-between gap-3 sm:block sm:space-y-1">
          <div>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              {t("TOEIC Accuracy", "Độ chính xác TOEIC")}
            </div>
            <div className="text-[11px] sm:hidden" style={{ color: "var(--text-muted)" }}>
              {data.toeicAttemptsCount} {t("drills done", "bài đã làm")}
            </div>
          </div>
          <div className="text-right sm:text-left">
            <div className="text-2xl font-bold">
              {data.toeicAttemptsCount > 0 ? `${data.toeicAverageScore}%` : "—"}
            </div>
            <div className="hidden sm:block text-[11px]" style={{ color: "var(--text-muted)" }}>
              {data.toeicAttemptsCount} {t("drills done", "bài đã làm")}
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Growth Comparison: This Week vs Last Week */}
      {(() => {
        const cmp = data.weeklyComparison ?? {
          thisWeekMinutes: 0,
          lastWeekMinutes: 0,
          thisWeekDrills: 0,
          lastWeekDrills: 0,
          thisWeekWordsLearned: 0,
          lastWeekWordsLearned: 0,
          vocabularyMastered: 0,
        };
        const minDelta = cmp.thisWeekMinutes - cmp.lastWeekMinutes;
        const drillDelta = cmp.thisWeekDrills - cmp.lastWeekDrills;
        const wordDelta = cmp.thisWeekWordsLearned - cmp.lastWeekWordsLearned;

        const renderDelta = (delta: number, unit: string, current: number) => {
          if (current === 0 && delta === 0) {
            return (
              <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("Start a session today", "Bắt đầu học hôm nay")}
              </span>
            );
          }
          if (delta > 0) {
            return (
              <span className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                ▲ +{delta} {unit} {t("vs last week", "so với tuần trước")}
              </span>
            );
          }
          if (delta < 0) {
            return (
              <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {delta} {unit} {t("vs last week", "so với tuần trước")}
              </span>
            );
          }
          return (
            <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
              {t("Same as last week", "Bằng tuần trước")}
            </span>
          );
        };

        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="luma-card p-4 sm:p-5 space-y-2">
              <div className="flex items-center justify-between text-[12px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                <span>{t("Study Time (7 days)", "Thời gian học (7 ngày)")}</span>
                <Clock className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
              </div>
              <div className="text-2xl font-black tracking-tight">
                {cmp.thisWeekMinutes} <span className="text-[14px] font-bold">{t("min", "phút")}</span>
              </div>
              <div>{renderDelta(minDelta, t("min", "phút"), cmp.thisWeekMinutes)}</div>
            </div>

            <div className="luma-card p-4 sm:p-5 space-y-2">
              <div className="flex items-center justify-between text-[12px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                <span>{t("Completed Drills (7 days)", "Bài luyện hoàn thành (7 ngày)")}</span>
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black tracking-tight">
                {cmp.thisWeekDrills} <span className="text-[14px] font-bold">{t("drills", "lượt")}</span>
              </div>
              <div>{renderDelta(drillDelta, t("drills", "lượt"), cmp.thisWeekDrills)}</div>
            </div>

            <div className="luma-card p-4 sm:p-5 space-y-2">
              <div className="flex items-center justify-between text-[12px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                <span>{t("Vocabulary Growth", "Tăng trưởng từ vựng")}</span>
                <BookOpen className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-black tracking-tight">
                +{cmp.thisWeekWordsLearned}{" "}
                <span className="text-[14px] font-bold">{t("new words", "từ mới")}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {renderDelta(wordDelta, t("words", "từ"), cmp.thisWeekWordsLearned)}
                <span className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                  · {cmp.vocabularyMastered} {t("mastered", "đã thuộc vững")}
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 7-day Activity + Score Trend Chart side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 7-day Activity */}
        <div className="luma-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[15px]">
              <BarChart3 className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
              <span>{t("Weekly Learning Activity", "Hoạt động 7 ngày gần đây")}</span>
            </div>
            <span className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
              {t("pts / min", "điểm / phút")}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {data.weeklyActivity.map((day) => {
              const pct = Math.round((day.attemptsCount / maxActivity) * 100);
              return (
                <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-semibold">{day.attemptsCount}</span>
                  <div className="w-full max-w-[36px] rounded-t-lg transition-all" style={{
                    height: `${Math.max(8, pct)}%`,
                    backgroundColor: day.attemptsCount > 0 ? "var(--brand-primary-action)" : "var(--bg-elevated)",
                  }} />
                  <span className="text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                    {day.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Score Trend Sparkline */}
        <div className="luma-card p-4 sm:p-5 space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[15px]">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span>{t("Recent Score Trend", "Xu hướng điểm số gần đây")}</span>
            </div>
            {(data.scoreTrend?.length ?? 0) >= 2 && (() => {
              const trend = data.scoreTrend ?? [];
              const diff = trend[trend.length - 1]!.score - trend[0]!.score;
              return (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    diff >= 0
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                  }`}
                >
                  {diff >= 0 ? `▲ +${diff}%` : `▼ ${diff}%`}
                </span>
              );
            })()}
          </div>

          {(data.scoreTrend?.length ?? 0) >= 2 ? (() => {
            const trend = data.scoreTrend!;
            const width = 320;
            const height = 96;
            const padX = 14;
            const padY = 12;
            const pts = trend.map((pt, i) => {
              const x = padX + (i / Math.max(1, trend.length - 1)) * (width - padX * 2);
              const y = height - padY - (Math.min(100, Math.max(0, pt.score)) / 100) * (height - padY * 2);
              return { x, y, ...pt };
            });
            const polylinePoints = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
            return (
              <div className="space-y-1.5">
                <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28 overflow-visible">
                  <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
                  <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
                  <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="currentColor" strokeOpacity="0.12" />
                  <polyline
                    fill="none"
                    stroke="var(--brand-primary)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                  />
                  {pts.map((p, idx) => (
                    <circle
                      key={`${p.date}-${idx}`}
                      cx={p.x}
                      cy={p.y}
                      r="3.5"
                      fill="var(--brand-primary-action)"
                      stroke="var(--bg-card)"
                      strokeWidth="1.5"
                    >
                      <title>{`${p.date} · ${p.skill}: ${p.score}%`}</title>
                    </circle>
                  ))}
                </svg>
                <div className="flex items-center justify-between text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                  <span>{trend[0]?.date.slice(5)}</span>
                  <span>{t(`${trend.length} recent scored drills`, `${trend.length} bài chấm điểm gần nhất`)}</span>
                  <span>{trend[trend.length - 1]?.date.slice(5)}</span>
                </div>
              </div>
            );
          })() : (
            <div
              className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-dashed p-5 text-center space-y-1"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="text-[13px] font-bold">
                {t("Complete 2+ scored drills to unlock your trend line", "Hoàn thành từ 2 bài có chấm điểm để hiện biểu đồ tăng trưởng")}
              </div>
              <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                {t(
                  "Listening dictation, Speaking, Translation, or TOEIC scores will automatically plot here.",
                  "Điểm Nghe chép, Giao tiếp AI, Luyện dịch hoặc TOEIC sẽ tự động vẽ thành đường tiến bộ tại đây.",
                )}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Milestones & Recent Completed Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Milestones (7 cols) */}
        <div className="luma-card p-4 sm:p-5 lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[15px]">
              <Award className="w-4 h-4 text-amber-500" />
              <span>{t("Progress Milestones", "Cột mốc tiến bộ")}</span>
            </div>
            <span className="text-[11.5px] font-bold" style={{ color: "var(--brand-primary-text)" }}>
              {[
                data.studyStreakDays >= 1,
                data.studyStreakDays >= 3,
                data.vocabularyLearned >= 20,
                (data.weeklyComparison?.vocabularyMastered ?? 0) >= 10,
                data.completedLessons >= 1,
                data.toeicAttemptsCount >= 1,
              ].filter(Boolean).length}/6 {t("unlocked", "đã đạt")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                id: "streak-1",
                icon: "🔥",
                title: t("First Spark", "Khởi động bền bỉ"),
                desc: t("Reach a 1-day study streak", "Đạt chuỗi học 1 ngày"),
                cur: Math.min(1, data.studyStreakDays),
                target: 1,
              },
              {
                id: "streak-3",
                icon: "⚡",
                title: t("3-Day Habit", "Thói quen 3 ngày"),
                desc: t("Study 3 days in a row", "Học liên tiếp 3 ngày"),
                cur: Math.min(3, data.studyStreakDays),
                target: 3,
              },
              {
                id: "vocab-20",
                icon: "📚",
                title: t("Word Collector", "Tích lũy 20 từ"),
                desc: t("Save 20 words to vocabulary", "Lưu 20 từ vào sổ tay"),
                cur: Math.min(20, data.vocabularyLearned),
                target: 20,
              },
              {
                id: "master-10",
                icon: "🌟",
                title: t("Memory Master", "Thuộc vững 10 từ"),
                desc: t("Master 10 words via review", "Ôn thuộc vững 10 từ"),
                cur: Math.min(10, data.weeklyComparison?.vocabularyMastered ?? 0),
                target: 10,
              },
              {
                id: "listen-1",
                icon: "🎧",
                title: t("Active Listener", "Chinh phục bài nghe"),
                desc: t("Have 1 ready listening lesson", "Hoàn thành 1 bài luyện nghe"),
                cur: Math.min(1, data.completedLessons),
                target: 1,
              },
              {
                id: "toeic-1",
                icon: "🏆",
                title: t("TOEIC Challenger", "Thử sức TOEIC"),
                desc: t("Complete 1 TOEIC drill", "Hoàn thành 1 bài luyện TOEIC"),
                cur: Math.min(1, data.toeicAttemptsCount),
                target: 1,
              },
            ].map((m) => {
              const unlocked = m.cur >= m.target;
              const pct = Math.round((m.cur / m.target) * 100);
              return (
                <div
                  key={m.id}
                  className="rounded-2xl border p-3 flex items-start gap-2.5"
                  style={{
                    backgroundColor: unlocked ? "var(--status-success-soft)" : "var(--bg-canvas)",
                    borderColor: unlocked ? "var(--status-success)" : "var(--border-subtle)",
                  }}
                >
                  <span className={`text-lg leading-none mt-0.5 ${unlocked ? "" : "grayscale opacity-60"}`}>
                    {m.icon}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[12.5px] font-extrabold truncate">{m.title}</span>
                      {unlocked ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <span className="text-[10.5px] font-bold shrink-0" style={{ color: "var(--text-muted)" }}>
                          {m.cur}/{m.target}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                      {m.desc}
                    </div>
                    {!unlocked && (
                      <div className="h-1 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: "var(--brand-primary)" }} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Completions (5 cols) */}
        <div className="luma-card p-4 sm:p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-[15px]">
            <Flame className="w-4 h-4 text-orange-500" />
            <span>{t("Recent Achievements", "Thành quả gần đây")}</span>
          </div>

          {(data.recentCompletions?.length ?? 0) === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-5 text-center space-y-1"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="text-[13px] font-bold">
                {t("No completed drills yet", "Chưa có bài hoàn thành nào")}
              </div>
              <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                {t(
                  "Every finished listening, speaking, translation, or TOEIC session will appear here as proof of your progress.",
                  "Mỗi bài Nghe, Giao tiếp, Dịch hoặc TOEIC bạn làm xong sẽ được ghi lại tại đây.",
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {(data.recentCompletions ?? []).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-bold truncate">
                      {formatCompletionTitle(item.title)}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {formatSkillLabel(item.skill)} · {item.completedAt.slice(0, 10)}
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    {item.scoreLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Recurring Mistakes */}
      {data.topMistakes.length === 0 ? (
        <div className="luma-card px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13.5px] font-bold">
            <span>✅</span>
            <span>{t("Recurring Mistakes to Review", "Lỗi sai thường gặp cần lưu ý")}</span>
          </div>
          <span className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
            {t(
              "No mistakes yet — practice Translation or Speaking to track.",
              "Chưa có lỗi sai nào — luyện Dịch hoặc Giao tiếp để hệ thống theo dõi.",
            )}
          </span>
        </div>
      ) : (
      <div className="luma-card p-5 sm:p-6 space-y-3">
        <h3 className="font-bold text-[15px]">
          {t("Recurring Mistakes to Review", "Lỗi sai thường gặp cần lưu ý")}
        </h3>
        <div className="space-y-2.5">
            {Array.from(
              data.topMistakes
                .reduce((acc, m) => {
                  const key = `${m.sourceType}|${m.category}|${m.originalText.trim().toLowerCase()}|${m.correction.trim().toLowerCase()}`;
                  const existing = acc.get(key);
                  if (existing) {
                    existing.occurrenceCount += m.occurrenceCount;
                  } else {
                    acc.set(key, { ...m });
                  }
                  return acc;
                }, new Map<string, (typeof data.topMistakes)[number]>())
                .values(),
            )
              .sort((a, b) => b.occurrenceCount - a.occurrenceCount)
              .map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-xl border space-y-1 text-[13px]"
                style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span style={{ color: "var(--accent-warm-text)" }}>
                    {formatSkillLabel(m.sourceType)} · {formatCategoryLabel(m.category)}
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>x{m.occurrenceCount}</span>
                </div>
                <div>
                  <span className="line-through opacity-70">{m.originalText}</span> →{" "}
                  <span className="font-semibold">{m.correction}</span>
                </div>
                <div style={{ color: "var(--text-secondary)" }}>{m.explanationVi}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin AI Configuration Panel */}
      {isAdmin && (
        <div className="luma-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-[15px]">
            <ShieldCheck className="w-4 h-4" />
            <span>{t("Admin AI Task Configuration", "Quản trị cấu hình AI (Admin)")}</span>
          </div>
          <div className="space-y-2.5">
            {(adminConfigsQuery.data ?? []).map((cfg) => (
              <div
                key={cfg.id}
                className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-[13px]"
                style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>{cfg.task}</span>
                  </div>
                  <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {cfg.provider} · {cfg.primaryModel} · paidFallback:{" "}
                    {cfg.allowPaidFallback ? "ON" : "OFF"}
                  </div>
                </div>
                <button
                  onClick={() =>
                    toggleAiTaskMutation.mutate({ task: cfg.task, enabled: !cfg.enabled })
                  }
                  className="px-3 py-1.5 rounded-lg text-[12px] font-semibold"
                  style={{
                    backgroundColor: cfg.enabled
                      ? "var(--status-success-soft)"
                      : "var(--status-error-soft)",
                    color: cfg.enabled
                      ? "var(--status-success-text)"
                      : "var(--status-error-text)",
                  }}
                >
                  {cfg.enabled ? t("Enabled", "Đang bật") : t("Disabled", "Đang tắt")}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
