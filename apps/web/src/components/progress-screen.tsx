"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Cpu, Flame, ShieldCheck } from "lucide-react";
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

  return (
    <div className="space-y-4 sm:space-y-6">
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
              {data.studyStreakDays} {t("days", "ngày")}
            </span>
          </div>
        </div>
        <div className="luma-card p-4 sm:p-5 space-y-1">
          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            {t("Listening Accuracy", "Độ chính xác Nghe")}
          </div>
          <div className="text-2xl font-bold">{data.listeningAccuracy}%</div>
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
        <div className="luma-card p-4 sm:p-5 space-y-1 col-span-2 sm:col-span-1">
          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            {t("TOEIC Accuracy", "Độ chính xác TOEIC")}
          </div>
          <div className="text-2xl font-bold">
            {data.toeicAttemptsCount > 0 ? `${data.toeicAverageScore}%` : "—"}
          </div>
          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            {data.toeicAttemptsCount} {t("drills done", "bài đã làm")}
          </div>
        </div>
      </div>

      {/* 7-day Activity */}
      <div className="luma-card p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-[15px]">
          <BarChart3 className="w-4 h-4" />
          <span>{t("Weekly Learning Activity", "Hoạt động 7 ngày gần đây")}</span>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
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
      <div className="luma-card p-6 space-y-3">
        <h3 className="font-bold text-[15px]">
          {t("Recurring Mistakes to Review", "Lỗi sai thường gặp cần lưu ý")}
        </h3>
        {data.topMistakes.length === 0 ? (
          <p className="text-[13.5px]" style={{ color: "var(--text-muted)" }}>
            {t(
              "No recurring mistakes recorded yet. Practice Translation and Speaking to track them.",
              "Chưa có lỗi sai nào được ghi nhận. Hãy luyện Dịch hoặc Giao tiếp AI để hệ thống theo dõi.",
            )}
          </p>
        ) : (
          <div className="space-y-2.5">
            {data.topMistakes.map((m) => (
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
        )}
      </div>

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
