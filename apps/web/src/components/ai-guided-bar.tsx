"use client";

import { ArrowRight, CheckCircle2, Compass, Lock, Sparkles } from "lucide-react";
import { useCoachStore, type CoachTabTarget } from "@/stores/coach-store";
import { playSuccessSound } from "@/lib/sound-effects";
import { useUiStore } from "@/stores/ui-store";

interface AiGuidedBarProps {
  t: (en: string, vi: string) => string;
  activeTab: string;
  onNavigate: (tab: CoachTabTarget) => void;
  onToast?: (msg: string) => void;
}

export function AiGuidedBar({
  t,
  activeTab,
  onNavigate,
  onToast,
}: AiGuidedBarProps) {
  const darkMode = useUiStore((s) => s.darkMode);
  const {
    mode,
    placementDone,
    assessedLevel,
    dailySteps,
    unlockedTabsToday,
    completeStep,
    setMode,
  } = useCoachStore();

  if (mode !== "guided" || !placementDone || dailySteps.length === 0) {
    return null;
  }

  const currentStep = dailySteps.find((s) => !s.done) ?? null;
  const doneCount = dailySteps.filter((s) => s.done).length;
  const isOnTargetTab = currentStep
    ? activeTab === currentStep.tab ||
      (currentStep.tab === "review" && activeTab === "vocabulary")
    : false;
  const isStepUnlocked = currentStep
    ? unlockedTabsToday.includes(currentStep.tab) ||
      (currentStep.tab === "review" && unlockedTabsToday.includes("vocabulary"))
    : false;

  const handleMarkDone = () => {
    if (!currentStep) return;
    completeStep(currentStep.id);
    playSuccessSound("big");
    const next = dailySteps.find((s) => s.id !== currentStep.id && !s.done);
    if (next) {
      onToast?.(
        t(
          `Step ${currentStep.order} done! Moving to: ${next.titleEn}`,
          `Xong Chặng ${currentStep.order}! Chuyển sang: ${next.titleVi}`,
        ),
      );
      onNavigate(next.tab);
    } else {
      onToast?.(
        t(
          "Amazing! You completed all 3 AI Coach steps today! 🎉",
          "Xuất sắc! Bạn đã hoàn thành trọn vẹn 3 chặng cùng Gia sư AI hôm nay! 🎉",
        ),
      );
    }
  };

  return (
    <div
      className="mb-4 rounded-2xl border px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs"
      style={{
        background: darkMode
          ? "linear-gradient(135deg, rgba(76, 52, 138, 0.34) 0%, rgba(22, 26, 44, 0.96) 100%)"
          : "linear-gradient(135deg, #f2f1ff 0%, #faf9ff 100%)",
        borderColor: darkMode ? "rgba(139, 92, 246, 0.36)" : "#d8d5fa",
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <img
          src="/illustrations/panda/panda-study.png"
          alt="Luma Coach"
          className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 object-contain drop-shadow-xs"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "#FFFFFF",
              }}
            >
              <Sparkles className="h-2.5 w-2.5" />
              <span>AI Kèm 1-1 · {assessedLevel}</span>
            </span>
            <span className="text-[11.5px] font-bold" style={{ color: "var(--text-muted)" }}>
              {doneCount}/3 {t("steps", "chặng")}
            </span>
          </div>
          <div className="text-[13px] sm:text-[13.5px] font-extrabold truncate mt-0.5">
            {currentStep
              ? `${t(`Step ${currentStep.order}:`, `Chặng ${currentStep.order}:`)} ${t(currentStep.titleEn, currentStep.titleVi)}`
              : t("All 3 steps completed today! 🎉", "Đã hoàn thành cả 3 chặng hôm nay! 🎉")}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {currentStep && (
          isOnTargetTab ? (
            isStepUnlocked ? (
              <button
                type="button"
                onClick={handleMarkDone}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-[12px] font-extrabold text-white shadow-xs transition"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t("Complete Step →", "Xong chặng này →")}</span>
              </button>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11.5px] font-bold opacity-80"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-muted)",
                }}
                title={t(
                  "Complete at least 1 exercise below to unlock this step.",
                  "Hãy làm ít nhất 1 bài tập bên dưới để mở khóa chặng này.",
                )}
              >
                <Lock className="h-3 w-3 shrink-0" />
                <span>{t("Practice below to unlock", "Làm bài bên dưới để mở khóa")}</span>
              </span>
            )
          ) : (
            <button
              type="button"
              onClick={() => onNavigate(currentStep.tab)}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12px] font-extrabold shadow-xs transition"
            >
              <span>{t("Go to Step", "Tới Chặng")} {currentStep.order}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => setMode("free")}
          className="rounded-xl border px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-85 inline-flex items-center gap-1"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
          title={t("Switch to Free Study Mode", "Chuyển sang Học tự do")}
        >
          <Compass className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t("Free Mode", "Tự do")}</span>
        </button>
      </div>
    </div>
  );
}
