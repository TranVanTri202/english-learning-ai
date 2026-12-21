"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Cpu, ShieldCheck } from "lucide-react";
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
  const estimatedCefr =
    overallMastery >= 85
      ? { level: "C1", next: "C2", labelVi: "Cao cấp", labelEn: "Advanced" }
      : overallMastery >= 68
        ? { level: "B2", next: "C1", labelVi: "Trung cao cấp", labelEn: "Upper-Intermediate" }
        : overallMastery >= 48
          ? { level: "B1", next: "B2", labelVi: "Trung cấp", labelEn: "Intermediate" }
          : overallMastery >= 25
            ? { level: "A2", next: "B1", labelVi: "Sơ trung cấp", labelEn: "Elementary" }
            : { level: "A1", next: "A2", labelVi: "Căn bản", labelEn: "Beginner" };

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
                  style={{ width: `${Math.max(4, s.pct)}%`, backgroundColor: "var(--brand-primary-action)" }}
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

      {/* 7-day Activity */}
      <div className="luma-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-[15px]">
          <BarChart3 className="w-4 h-4" />
          <span>{t("Weekly Learning Activity", "Hoạt động 7 ngày gần đây")}</span>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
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
                    {m.sourceType} · {m.category}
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
