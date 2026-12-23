"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Compass,
  Flame,
  GraduationCap,
  Headphones,
  Heart,
  Languages,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { LessonDto } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { AiPlacementModal } from "@/components/ai-placement-modal";
import { AiBossTestModal } from "@/components/ai-boss-test-modal";
import { LessonCoverIllustration } from "@/components/vocab-illustrations";
import { ClayIcon } from "@/components/luma-clay-icons";
import { getLevelUpRequirement, useCoachStore } from "@/stores/coach-store";
import { useUiStore } from "@/stores/ui-store";

interface TodayHomeProps {
  t: (en: string, vi: string) => string;
  isLoading?: boolean;
  userName: string;
  cefrLevel: string;
  studiedMinutes: number;
  dailyGoal: number;
  streakDays: number;
  dueReviewCount: number;
  savedVocabCount: number;
  weeklyActivity?: Array<{ date: string; attemptsCount: number }>;
  readyLessons: LessonDto[];
  onOpenLesson: (lessonId: string, mode?: "LISTEN_AND_READ" | "DICTATION") => void;
  onResumeToeicTest?: () => void;
  onTranslateLesson?: (lesson: LessonDto) => void;
  onEnableCoachV3?: () => void;
  onNavigate: (
    tab:
      | "create"
      | "listening"
      | "vocabulary"
      | "review"
      | "speaking"
      | "reading"
      | "writing"
      | "grammar"
      | "toeic"
      | "translation"
      | "progress",
  ) => void;
}

interface GreetingInfo {
  label: string;
  image: string;
  alt: string;
  glow: string;
}

function getGreetingInfo(t: (en: string, vi: string) => string): GreetingInfo {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return {
      label: t("Good morning", "Chào buổi sáng"),
      image: "/illustrations/panda/panda-morning.png",
      alt: t("Morning Panda", "Gấu trúc buổi sáng"),
      glow: "rgba(251, 191, 36, 0.35)",
    };
  }
  if (hour >= 12 && hour < 14) {
    return {
      label: t("Good midday", "Chào buổi trưa"),
      image: "/illustrations/panda/panda-noon.png",
      alt: t("Midday Panda", "Gấu trúc buổi trưa"),
      glow: "rgba(56, 189, 248, 0.35)",
    };
  }
  if (hour >= 14 && hour < 18) {
    return {
      label: t("Good afternoon", "Chào buổi chiều"),
      image: "/illustrations/panda/panda-afternoon.png",
      alt: t("Afternoon Panda", "Gấu trúc buổi chiều"),
      glow: "rgba(249, 115, 22, 0.35)",
    };
  }
  return {
    label: t("Good evening", "Chào buổi tối"),
    image: "/illustrations/panda/panda-evening.png",
    alt: t("Evening Panda", "Gấu trúc buổi tối"),
    glow: "rgba(129, 140, 248, 0.38)",
  };
}

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function TodayHome({
  t,
  isLoading = false,
  userName,
  cefrLevel,
  studiedMinutes,
  dailyGoal,
  streakDays,
  dueReviewCount,
  savedVocabCount,
  weeklyActivity = [],
  readyLessons,
  onOpenLesson,
  onResumeToeicTest,
  onTranslateLesson,
  onEnableCoachV3,
  onNavigate,
}: TodayHomeProps) {
  const darkMode = useUiStore((s) => s.darkMode);
  const coach = useCoachStore();
  const [placementOpen, setPlacementOpen] = useState(false);
  const [showBossModal, setShowBossModal] = useState(false);

  useEffect(() => {
    coach.hydrate();
  }, []);

  useEffect(() => {
    if (coach.hydrated && coach.placementDone) {
      coach.ensureTodayPlan(dueReviewCount);
    }
  }, [coach.hydrated, coach.placementDone, dueReviewCount]);

  const goalPercent = Math.min(
    100,
    Math.round((studiedMinutes / Math.max(1, dailyGoal)) * 100),
  );
  const remainingMinutes = Math.max(0, dailyGoal - studiedMinutes);
  const inProgressLesson =
    readyLessons.find((l) => l.progressPercent < 100) ?? readyLessons[0] ?? null;
  const isAllLessonsCompleted =
    Boolean(inProgressLesson) && (inProgressLesson?.progressPercent ?? 0) >= 100;
  const latestLesson = inProgressLesson;

  // SVG Donut math
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - goalPercent / 100);

  const greeting = getGreetingInfo(t);
  const hasDueWarning = dueReviewCount > 0;
  const days = [
    t("Mon", "T2"),
    t("Tue", "T3"),
    t("Wed", "T4"),
    t("Thu", "T5"),
    t("Fri", "T6"),
    t("Sat", "T7"),
    t("Sun", "CN"),
  ];
  const nowDate = new Date();
  const todayMonIdx = (nowDate.getDay() + 6) % 7; // 0 = Mon ... 6 = Sun
  const mondayDate = new Date(nowDate);
  mondayDate.setHours(0, 0, 0, 0);
  mondayDate.setDate(mondayDate.getDate() - todayMonIdx);
  const activityByDate = new Map(
    weeklyActivity.map((w) => [w.date, w.attemptsCount]),
  );
  const weekDayStates = days.map((label, idx) => {
    const d = new Date(mondayDate);
    d.setDate(mondayDate.getDate() + idx);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const isToday = idx === todayMonIdx;
    const hasDbActivity = (activityByDate.get(key) ?? 0) > 0;
    const active =
      hasDbActivity ||
      (isToday && studiedMinutes > 0) ||
      (weeklyActivity.length === 0 &&
        streakDays > 0 &&
        idx <= todayMonIdx &&
        idx > todayMonIdx - streakDays);
    return { label, active, isToday };
  });

  const duePreviewQuery = useQuery({
    queryKey: ["review-due"],
    queryFn: () => apiClient.getDueReviews(),
    staleTime: 60_000,
  });

  const realPreviewWords = (duePreviewQuery.data ?? []).slice(0, 3).map((item) => {
    const bars = item.status === "MASTERED" ? 3 : item.status === "LEARNING" ? 2 : 1;
    return { id: item.id, word: item.term, bars };
  });

  const pausedToeicDraft = (() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem("luma_toeic_mock_draft_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        examMode?: "mini" | "full";
        activePart?: number;
        answers?: Record<string, number>;
      };
      if (!parsed || typeof parsed !== "object") return null;
      return {
        examMode: parsed.examMode === "full" ? "Full Test" : "Mini Test",
        activePart: parsed.activePart ?? 1,
        answered: Object.keys(parsed.answers ?? {}).length,
      };
    } catch {
      return null;
    }
  })();

  return (
    <div className="w-full space-y-3.5 sm:space-y-5 pb-2 page-enter">
      {/* Paused TOEIC Exam Quick-Resume Banner (if any) */}
      {pausedToeicDraft && (
        <button
          type="button"
          onClick={() => (onResumeToeicTest ? onResumeToeicTest() : onNavigate("toeic"))}
          className="w-full luma-card p-3.5 sm:p-4 flex items-center justify-between gap-3 border text-left transition hover:opacity-95"
          style={{
            backgroundColor: "var(--accent-warm-soft)",
            borderColor: "var(--accent-warm)",
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/illustrations/icons/icon-clock.png"
              alt=""
              className="h-8 w-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div
                className="text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: "var(--accent-warm-text)" }}
              >
                {t("Paused TOEIC Exam", "Bài thi TOEIC đang tạm dừng")}
              </div>
              <div className="text-[12.5px] sm:text-[13.5px] font-extrabold leading-snug line-clamp-2">
                TOEIC {pausedToeicDraft.examMode} · Part {pausedToeicDraft.activePart} ({pausedToeicDraft.answered}{" "}
                {t("answered", "câu đã làm")})
              </div>
            </div>
          </div>
          <span className="btn-accent inline-flex min-h-[40px] items-center shrink-0 rounded-full px-3.5 py-2 text-[12px] font-extrabold">
            {t("Resume", "Làm tiếp")} →
          </span>
        </button>
      )}
      {/* ================================================================ */}
      {/* ROW 1: PANDA GREETING + 3-METRIC STUDIO CARD                     */}
      {/* ================================================================ */}
      <section
        className="luma-card relative overflow-hidden p-4 sm:px-6 sm:py-5"
        style={{
          background: darkMode
            ? "linear-gradient(135deg, #191e34 0%, #232a4b 100%)"
            : "linear-gradient(135deg, #ececf9 0%, #f7f6fd 100%)",
          borderColor: !darkMode ? "#e2e0f4" : undefined,
        }}
      >
        <div className="flex items-center gap-3.5 sm:gap-5">
          {/* Cute Time-of-Day Panda Mascot */}
          <img
            src={greeting.image}
            alt={greeting.alt}
            className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl object-contain mix-blend-multiply dark:mix-blend-normal drop-shadow-sm select-none pointer-events-none"
          />

          {/* Right Content: Greeting + 3 Metrics */}
          <div className="min-w-0 flex-1 space-y-2.5 sm:space-y-3">
            <div className="space-y-0.5">
              <h1
                className="text-[17px] sm:text-[21px] font-extrabold tracking-tight leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5"
                style={{ color: "var(--text-primary)" }}
              >
                <span>{greeting.label},</span>
                <span style={{ color: "var(--brand-primary)" }} className="font-black">
                  {userName}!
                </span>
                <span>👋</span>
              </h1>
              <p className="text-[12px] sm:text-[13px] truncate" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Ready to crush today's English goal?",
                  "Sẵn sàng bứt phá mục tiêu hôm nay chưa?",
                )}
              </p>
            </div>

            {/* 3 Compact Metrics Strip */}
            <div
              className="grid grid-cols-3 gap-2 sm:gap-5 pt-2.5 border-t"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {/* Metric 1: Streak */}
              <div className="min-w-0 space-y-0.5">
                <div className="text-[10.5px] sm:text-[11.5px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
                  {t("Streak:", "Chuỗi học:")}
                </div>
                <div className="text-[13px] sm:text-[15px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                  <span>🔥</span>
                  {isLoading ? (
                    <span className="inline-block h-4 w-10 rounded-md bg-slate-400/20 animate-pulse" />
                  ) : (
                    <span>
                      {streakDays} {t(streakDays === 1 ? "day" : "days", "ngày")}
                    </span>
                  )}
                </div>
              </div>

              {/* Metric 2: Daily Progress */}
              <div className="min-w-0 space-y-0.5">
                <div className="text-[10.5px] sm:text-[11.5px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
                  {t("Progress:", "Tiến độ:")}
                </div>
                {isLoading ? (
                  <div className="mt-0.5 h-4 w-14 rounded-md bg-slate-400/20 animate-pulse" />
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="text-[13px] sm:text-[15px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                      <span>🎯</span>
                      <span>
                        {studiedMinutes} / {dailyGoal} {t("m", "p")}
                      </span>
                    </div>
                    {studiedMinutes >= dailyGoal && (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 whitespace-nowrap">
                        ✓ {t("Goal met", "Đạt mục tiêu")}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Metric 3: Lessons Ready (avoids duplicating Vocabulary card below) */}
              <div className="min-w-0 space-y-0.5">
                <div className="text-[10.5px] sm:text-[11.5px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
                  {t("Lessons:", "Bài nghe:")}
                </div>
                {isLoading ? (
                  <div className="mt-0.5 h-4 w-12 rounded-md bg-slate-400/20 animate-pulse" />
                ) : (
                  <div className="text-[13px] sm:text-[15px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                    <span>🎧</span>
                    <span>
                      {readyLessons.length} {t(readyLessons.length === 1 ? "lesson" : "lessons", "bài")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* STUDY MODE SWITCHER: AI KÈM 1-1 vs HỌC TỰ DO                     */}
      {/* ================================================================ */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-0.5">
          <div
            className="inline-grid grid-cols-2 sm:inline-flex items-center rounded-2xl border p-1 w-full sm:w-auto"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (onEnableCoachV3) {
                  onEnableCoachV3();
                  return;
                }
                coach.setMode("guided");
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] sm:text-[13px] font-extrabold transition ${
                !onEnableCoachV3 && coach.mode === "guided" ? "btn-primary shadow-xs" : ""
              }`}
              style={!onEnableCoachV3 && coach.mode === "guided" ? undefined : { color: "var(--text-secondary)" }}
            >
              <GraduationCap className="h-4 w-4" />
              <span>{t("AI 1-on-1 Coach", "AI Kèm 1-1")}</span>
            </button>
            <button
              type="button"
              onClick={() => coach.setMode("free")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] sm:text-[13px] font-extrabold transition ${
                onEnableCoachV3 || coach.mode === "free" ? "btn-primary shadow-xs" : ""
              }`}
              style={onEnableCoachV3 || coach.mode === "free" ? undefined : { color: "var(--text-secondary)" }}
            >
              <Compass className="h-4 w-4" />
              <span>{t("Free Study", "Học tự do")}</span>
            </button>
          </div>

          {!onEnableCoachV3 && coach.mode === "guided" && coach.placementDone && (
            <button
              type="button"
              onClick={() => setPlacementOpen(true)}
              className="text-[12px] font-bold inline-flex items-center gap-1 hover:underline"
              style={{ color: "var(--text-muted)" }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t("Re-test level", "Đo lại trình độ")}</span>
            </button>
          )}
        </div>

        {!onEnableCoachV3 && coach.mode === "guided" && (
          !coach.placementDone ? (
            /* AI COACH ONBOARDING BANNER */
            <div
              className="rounded-[22px] border-[1.5px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                background: darkMode
                  ? "linear-gradient(135deg, rgba(76, 52, 138, 0.32) 0%, rgba(24, 28, 44, 0.94) 100%)"
                  : "linear-gradient(135deg, #f3f1ff 0%, #faf9ff 100%)",
                borderColor: darkMode ? "rgba(167, 139, 250, 0.34)" : "#d6d2fa",
              }}
            >
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider" style={{ color: "var(--brand-primary)" }}>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t("NEVER FEEL LOST AGAIN", "KHÔNG CÒN LẠC LỐI KHI TỰ HỌC")}</span>
                </div>
                <h2 className="text-[17px] sm:text-[19px] font-extrabold">
                  {t(
                    "Not sure what you're weak at? Let AI Coach guide you step-by-step!",
                    "Chưa biết mình yếu gì, nên học gì? Để AI Kèm 1-1 dẫn đường cho bạn!",
                  )}
                </h2>
                <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {t(
                    "Take a 2-minute 6-question check. Luma will design your daily 3-step roadmap, stay with you on every screen, and level you up automatically.",
                    "Làm nhanh 6 câu chẩn đoán trong 2 phút. Luma sẽ tạo lộ trình 3 chặng mỗi ngày, luôn đi theo kèm trên mọi màn hình và tự nâng trình độ khi bạn tiến bộ.",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlacementOpen(true)}
                className="btn-primary shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-[13.5px] font-extrabold shadow-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t("Start 2-Min Check →", "Chẩn đoán 2 phút →")}</span>
              </button>
            </div>
          ) : (
            /* ACTIVE AI 3-STEP DAILY ROADMAP */
            <div className="luma-card p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap"
                    style={{
                      backgroundColor: "var(--brand-primary)",
                      color: "#FFFFFF",
                    }}
                  >
                    {coach.assessedLevel} → {coach.targetLevel}
                  </span>
                  <h2 className="text-[15.5px] sm:text-[16.5px] font-extrabold">
                    {coach.bonusSetIndex > 0
                      ? t(`Bonus Set #${coach.bonusSetIndex} Today`, `Chặng học thêm #${coach.bonusSetIndex} hôm nay`)
                      : t("Today's AI Guided Path", "Lộ trình 3 chặng AI kèm hôm nay")}
                  </h2>
                </div>
                {coach.dailySteps.every((s) => s.done) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => coach.generateBonusSet()}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-extrabold text-white shadow-xs transition hover:brightness-105"
                      style={{ backgroundColor: "var(--brand-primary-action)" }}
                    >
                      <span>⚡ {t("Study 3 More Steps Today", "Học thêm 3 chặng mới hôm nay")}</span>
                    </button>
                    {coach.canLevelUpToday(savedVocabCount) && coach.getNextLevel() && (
                      <button
                        type="button"
                        onClick={() => setShowBossModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11.5px] font-extrabold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 transition"
                      >
                        <span>
                          🚀 {t(`Boss Test → ${coach.getNextLevel()}`, `Thi lên hạng ${coach.getNextLevel()}`)}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Topic-locked Daily Theme & CEFR Readiness Bar */}
              {(() => {
                const theme = coach.getDailyTheme();
                const req = getLevelUpRequirement(coach.assessedLevel);
                const nextLvl = coach.getNextLevel();
                return (
                  <div
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-[12px]"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="font-extrabold">
                        {theme.emoji} {t("Today's Theme:", "Chủ đề hôm nay:")} {t(theme.titleEn, theme.titleVi)}
                      </span>
                      <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        · {theme.targetWords.slice(0, 4).join(", ")}
                      </span>
                    </div>
                    {nextLvl && (
                      <span
                        className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {t(
                          `Unlock ${nextLvl} Boss: ${Math.min(coach.completedDaysCount, req.minDays)}/${req.minDays}d · ${Math.min(savedVocabCount, req.minWords)}/${req.minWords} words`,
                          `Mở khóa Thi ${nextLvl}: ${Math.min(coach.completedDaysCount, req.minDays)}/${req.minDays} ngày · ${Math.min(savedVocabCount, req.minWords)}/${req.minWords} từ`,
                        )}
                      </span>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {coach.dailySteps.map((st) => {
                  const isCurrent =
                    !st.done && coach.dailySteps.find((x) => !x.done)?.id === st.id;
                  return (
                    <div
                      key={st.id}
                      onClick={() => onNavigate(st.tab)}
                      className="rounded-2xl border-[1.5px] p-4 flex flex-col justify-between gap-3 cursor-pointer transition hover:-translate-y-0.5"
                      style={{
                        backgroundColor: st.done
                          ? darkMode
                            ? "rgba(16,185,129,0.12)"
                            : "#ECFDF5"
                          : isCurrent
                            ? darkMode
                              ? "rgba(92,92,230,0.18)"
                              : "#F1F0FF"
                            : "var(--bg-elevated)",
                        borderColor: st.done
                          ? "#10B981"
                          : isCurrent
                            ? "var(--brand-primary)"
                            : "var(--border-subtle)",
                      }}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                            {t(`Step ${st.order}`, `Chặng ${st.order}`)} · {st.durationMin}p
                          </span>
                          {st.done ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : isCurrent ? (
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                              style={{
                                backgroundColor: "var(--brand-primary)",
                                color: "#FFFFFF",
                              }}
                            >
                              {t("Next", "Đang làm")}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[14px] font-extrabold leading-snug">
                          {t(st.titleEn, st.titleVi)}
                        </div>
                        <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                          {t(st.reasonEn, st.reasonVi)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span
                          className="text-[12px] font-extrabold inline-flex items-center gap-1"
                          style={{ color: st.done ? "#10B981" : "var(--brand-primary)" }}
                        >
                          <span>
                            {st.done
                              ? t("Completed", "Đã hoàn thành")
                              : t("Start step", "Vào học ngay")}
                          </span>
                          {!st.done && <ArrowRight className="h-3.5 w-3.5" />}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        )}
      </section>

      {placementOpen && (
        <AiPlacementModal
          t={t}
          dueReviewCount={dueReviewCount}
          onClose={() => setPlacementOpen(false)}
        />
      )}

      {/* ================================================================ */}
      {/* ROW 2: NHIỆM VỤ 15 PHÚT HÔM NAY (3 CLEAN STUDIO CARDS)           */}
      {/* ================================================================ */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <h2
              className="text-[16px] sm:text-[17px] font-extrabold tracking-tight truncate"
              style={{ color: "var(--text-primary)" }}
            >
              {t("Today's 15-Minute Missions", "Nhiệm vụ 15 phút hôm nay")} ✨
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Mission 1: Listening (Indigo Pastel) */}
          <div
            className="rounded-[20px] border-[1.5px] luma-card-interactive flex flex-col justify-between p-4 sm:p-5 space-y-3"
            style={{
              background: darkMode
                ? "linear-gradient(135deg, rgba(58, 72, 168, 0.30) 0%, rgba(24, 28, 44, 0.94) 100%)"
                : "linear-gradient(135deg, #eef1ff 0%, #f7f8ff 100%)",
              borderColor: darkMode ? "rgba(129, 140, 248, 0.32)" : "#c5d0fa",
            }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[14.5px] font-extrabold">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Headphones className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
                  <span className="truncate">{t("Listen & Dictate", "Nghe & chép lại")}</span>
                </div>
                {isAllLessonsCompleted ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{t("Done", "Xong")}</span>
                  </span>
                ) : (
                  <span className="text-[11px] font-bold shrink-0 text-indigo-600 dark:text-indigo-300">
                    5 {t("min", "phút")}
                  </span>
                )}
              </div>
              <p className="truncate text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {latestLesson
                  ? latestLesson.title
                  : t("Practice active listening with video", "Luyện nghe chủ động qua video")}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() =>
                  latestLesson ? onOpenLesson(latestLesson.id, "DICTATION") : onNavigate("listening")
                }
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold text-white shadow-xs transition hover:brightness-105"
                style={{ backgroundColor: "#5C5CE6" }}
              >
                <span>{isAllLessonsCompleted ? t("Practice Again", "Luyện lại") : t("Start", "Bắt đầu")}</span>
                <Play className="h-3 w-3 fill-current" />
              </button>
            </div>
          </div>

          {/* Mission 2: Smart Reading & Daily News (Mint/Emerald Pastel) */}
          <div
            className="rounded-[20px] border-[1.5px] luma-card-interactive flex flex-col justify-between p-4 sm:p-5 space-y-3"
            style={{
              background: darkMode
                ? "linear-gradient(135deg, rgba(16, 100, 74, 0.30) 0%, rgba(24, 28, 44, 0.94) 100%)"
                : "linear-gradient(135deg, #ebf9f1 0%, #f6fdf9 100%)",
              borderColor: darkMode ? "rgba(52, 211, 153, 0.32)" : "#b5e4c9",
            }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[14.5px] font-extrabold">
                <div className="flex items-center gap-1.5 min-w-0">
                  <BookOpen className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                  <span className="truncate">{t("Daily Reading", "Luyện đọc hôm nay")}</span>
                </div>
                <span className="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  ✨ {t("New", "Mới")}
                </span>
              </div>
              <p className="truncate text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {t("Bilingual stories & your daily news", "Bài đọc song ngữ & tin tức mỗi ngày")}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate("reading")}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold text-white shadow-xs transition hover:brightness-105"
                style={{ backgroundColor: "#16A34A" }}
              >
                <span>{t("Read now", "Đọc ngay")}</span>
                <Play className="h-3 w-3 fill-current" />
              </button>
            </div>
          </div>

          {/* Mission 3: TOEIC (Warm Amber Pastel) */}
          <div
            className="rounded-[20px] border-[1.5px] luma-card-interactive flex flex-col justify-between p-4 sm:p-5 space-y-3"
            style={{
              background: darkMode
                ? "linear-gradient(135deg, rgba(132, 86, 20, 0.30) 0%, rgba(24, 28, 44, 0.94) 100%)"
                : "linear-gradient(135deg, #fff8e6 0%, #fffdf5 100%)",
              borderColor: darkMode ? "rgba(251, 191, 36, 0.32)" : "#f3d89b",
            }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[14.5px] font-extrabold">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate">{t("Quick TOEIC Drill", "Luyện nhanh TOEIC")}</span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <span>🔥</span>
                  <span>{pausedToeicDraft ? t("In Progress", "Đang làm") : t("Open", "Đang mở")}</span>
                </span>
              </div>
              <p className="truncate text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {t("All 7 Parts & Quick Mock Test", "Đủ 7 Part & Thi thử nhanh")}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => (pausedToeicDraft && onResumeToeicTest ? onResumeToeicTest() : onNavigate("toeic"))}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold text-white shadow-xs transition hover:brightness-105"
                style={{ backgroundColor: "#D97706" }}
              >
                <span>{pausedToeicDraft ? t("Resume", "Làm tiếp") : t("Start", "Bắt đầu")}</span>
                <Play className="h-3 w-3 fill-current" />
              </button>
            </div>
          </div>

          {/* Mission 4: Flashcard (Soft Rose Pastel) */}
          <div
            className="rounded-[20px] border-[1.5px] luma-card-interactive flex flex-col justify-between p-4 sm:p-5 space-y-3"
            style={{
              background: darkMode
                ? "linear-gradient(135deg, rgba(165, 38, 72, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)"
                : "linear-gradient(135deg, #fff1f2 0%, #fff8f9 100%)",
              borderColor: darkMode ? "rgba(251, 113, 133, 0.32)" : "#fecdd3",
            }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[14.5px] font-extrabold">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate">{t("Review Flashcards", "Ôn Flashcard")}</span>
                </div>
                {hasDueWarning && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300">
                    <span>⚡</span>
                    <span>
                      {dueReviewCount} {t("due", "đến hạn")}
                    </span>
                  </span>
                )}
              </div>
              <p
                className="truncate text-[12.5px]"
                style={{ color: "var(--text-secondary)" }}
              >
                {hasDueWarning
                  ? `${dueReviewCount} ${t("words waiting for FSRS review today", "từ đang đến hạn ôn tập hôm nay")}`
                  : t("Explore new vocabulary tracks", "Khám phá kho từ vựng mới")}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate(hasDueWarning ? "review" : "vocabulary")}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold text-white shadow-xs transition hover:brightness-105"
                style={{ backgroundColor: "#E11D48" }}
              >
                <span>{hasDueWarning ? t("Review now", "Ôn ngay") : t("Start", "Bắt đầu")}</span>
                <Play className="h-3 w-3 fill-current" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* ROW 3: ASYMMETRIC SPLIT — BÀI HỌC ĐANG DỞ DANG + ÔN TẬP TỪ VỰNG  */}
      {/* ================================================================ */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left (8 cols): Bài học gần đây */}
        <div className="luma-card p-4 sm:p-6 lg:col-span-8 flex flex-col justify-start gap-3.5">
          <div className="text-[15.5px] font-extrabold" style={{ color: "var(--text-primary)" }}>
            {isAllLessonsCompleted
              ? t("Recent Completed Lesson 🎬", "Bài học gần đây (Đã hoàn thành) 🎬")
              : t("In-Progress Lesson 🎬", "Bài học đang dở dang 🎬")}
          </div>

          {latestLesson ? (
            <div className="flex items-center gap-3.5 sm:gap-5">
              {/* Thumbnail */}
              <div
                onClick={() => onOpenLesson(latestLesson.id)}
                className="group relative w-32 sm:w-48 aspect-video shrink-0 cursor-pointer overflow-hidden rounded-2xl"
              >
                {latestLesson.sourceType === "YOUTUBE_EMBED" && latestLesson.youtubeVideoId ? (
                  <img
                    src={`https://i.ytimg.com/vi/${latestLesson.youtubeVideoId}/hqdefault.jpg`}
                    alt={latestLesson.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : latestLesson.sourceType === "DIRECT_URL" ? (
                  <>
                    <LessonCoverIllustration
                      seed={latestLesson.id}
                      sourceType={latestLesson.sourceType}
                      className="h-full w-full"
                    />
                    <img
                      src={apiClient.getLessonThumbnailUrl(latestLesson.id)}
                      alt={latestLesson.title}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </>
                ) : (
                  <LessonCoverIllustration
                    seed={latestLesson.id}
                    sourceType={latestLesson.sourceType}
                    className="h-full w-full"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/30">
                  <span className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs">
                    <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current ml-0.5" />
                  </span>
                </div>
                {formatDuration(latestLesson.durationSeconds) && (
                  <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {formatDuration(latestLesson.durationSeconds)}
                  </span>
                )}
              </div>

              {/* Info & Compact Actions */}
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="line-clamp-2 text-[14.5px] sm:text-[16.5px] font-extrabold leading-snug">
                  {latestLesson.title}
                </h3>

                <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                  <Headphones className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--brand-primary)" }} />
                  <span>{t("Listening", "Luyện nghe")}</span>
                  <span>·</span>
                  <span>{latestLesson.cefrLevel ?? "B1"}</span>
                  <span>·</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {latestLesson.progressPercent}%
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(latestLesson.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    <span>
                      {isAllLessonsCompleted
                        ? t("Listen Again", "Nghe lại")
                        : t("Continue", "Nghe tiếp")}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onTranslateLesson ? onTranslateLesson(latestLesson) : onNavigate("translation")
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <Languages className="h-3.5 w-3.5" />
                    <span>{t("Translate", "Luyện dịch")}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="font-bold">{t("No lessons yet", "Chưa có bài học nào")}</div>
                <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                  {t("Paste a YouTube/TikTok/Facebook link or upload audio to start.", "Dán link YouTube/Facebook/TikTok hoặc tải file audio để bắt đầu.")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("create")}
                className="btn-primary inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
              >
                <Plus className="h-4 w-4" />
                <span>{t("Create Lesson", "Tạo bài học")}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right (4 cols): Ôn tập từ vựng (Warning highlight when due > 0) */}
        <div
          className="luma-card p-3.5 sm:p-6 lg:col-span-4 flex flex-col justify-between space-y-3.5 sm:space-y-4 transition-all"
          style={
            hasDueWarning
              ? {
                  borderColor: "rgba(245, 158, 11, 0.5)",
                  boxShadow: "0 10px 28px -12px rgba(245, 158, 11, 0.25)",
                }
              : undefined
          }
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="text-[15px] font-extrabold truncate" style={{ color: "var(--text-primary)" }}>
                {t("Vocabulary Review", "Ôn tập từ vựng")}
              </div>
              {hasDueWarning ? (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <AlertCircle className="h-3 w-3" />
                  <span>{t("Action needed", "Cần ôn ngay")}</span>
                </span>
              ) : (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                  style={{
                    backgroundColor: "var(--status-success-soft)",
                    color: "var(--status-success-text)",
                  }}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{t("Clear", "Ổn áp")}</span>
                </span>
              )}
            </div>
            <ClayIcon name="bookmark" className="h-7 w-7 shrink-0" />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              {isLoading ? (
                <div className="h-9 w-24 rounded-lg bg-slate-400/20 animate-pulse" />
              ) : (
                <div
                  className="text-3xl font-black tracking-tight"
                  style={{
                    color: hasDueWarning ? "var(--brand-primary-text)" : "var(--status-success-text)",
                  }}
                >
                  {dueReviewCount} <span className="text-lg font-bold">{t("words", "từ")}</span>
                </div>
              )}
              <div
                className="mt-0.5 text-[12px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                {isLoading
                  ? t("checking review queue...", "đang kiểm tra từ cần ôn...")
                  : hasDueWarning
                    ? t("due for review today", "đến hạn ôn tập hôm nay")
                    : t("No overdue words today", "Không có từ quá hạn")}
              </div>
            </div>

            <div className="space-y-1.5 min-w-[140px] max-w-[175px]">
              {realPreviewWords.length > 0 ? (
                realPreviewWords.map((item) => (
                  <div
                    key={item.id}
                    className="glass-pill flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                  >
                    <span className="truncate">{item.word}</span>
                    <span className="inline-flex shrink-0 items-center gap-0.5">
                      {[0, 1, 2].map((b) => (
                        <span
                          key={b}
                          className="h-1.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              b < item.bars
                                ? "var(--brand-primary)"
                                : "rgba(148,163,184,0.3)",
                          }}
                        />
                      ))}
                    </span>
                  </div>
                ))
              ) : (
                <div
                  className="glass-pill rounded-xl px-3 py-2 text-[11.5px] font-semibold text-center"
                  style={{ color: "var(--status-success-text)" }}
                >
                  ✓ {t("All caught up!", "Đã ôn xong hết!")}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
              {t("Spaced Repetition (FSRS)", "Ôn tập ngắt quãng (Spaced Repetition)")}
            </div>
            <button
              type="button"
              onClick={() => onNavigate(hasDueWarning ? "review" : "vocabulary")}
              className="btn-accent flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-bold transition"
            >
              <span>
                {hasDueWarning
                  ? t(`Review ${dueReviewCount} Due Words`, `Ôn ngay ${dueReviewCount} từ đến hạn`)
                  : t("Open Vocabulary", "Mở kho từ vựng")}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* ROW 4: BÀI HỌC YÊU THÍCH / GẦN ĐÂY (3 COMPACT HORIZONTAL CARDS)  */}
      {/* ================================================================ */}
      {readyLessons.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2.5">
              <ClayIcon name="heart" className="h-8 w-8 shrink-0" />
              <h2 className="text-[15.5px] font-extrabold tracking-tight">
                {t("Recent Lessons", "Bài học gần đây")}
              </h2>
              <span className="hidden sm:inline text-[12px]" style={{ color: "var(--text-muted)" }}>
                {t("Jump right back into your recent videos", "Mở nhanh các video bạn học gần đây")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("listening")}
              className="glass-pill inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3.5 py-2 text-[12px] font-bold transition hover:opacity-85"
              style={{ color: "var(--brand-primary-text)" }}
            >
              <span>{t("View all", "Xem tất cả")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {readyLessons.slice(0, 3).map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onOpenLesson(lesson.id)}
                className="luma-card luma-card-interactive group flex items-center gap-3.5 p-3 text-left"
              >
                <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-xl">
                  {lesson.sourceType === "YOUTUBE_EMBED" && lesson.youtubeVideoId ? (
                    <img
                      src={`https://i.ytimg.com/vi/${lesson.youtubeVideoId}/hqdefault.jpg`}
                      alt={lesson.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : lesson.sourceType === "DIRECT_URL" ? (
                    <>
                      <LessonCoverIllustration
                        seed={lesson.id}
                        sourceType={lesson.sourceType}
                        className="h-full w-full"
                      />
                      <img
                        src={apiClient.getLessonThumbnailUrl(lesson.id)}
                        alt={lesson.title}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </>
                  ) : (
                    <LessonCoverIllustration
                      seed={lesson.id}
                      sourceType={lesson.sourceType}
                      className="h-full w-full"
                    />
                  )}
                  {formatDuration(lesson.durationSeconds) && (
                    <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
                      {formatDuration(lesson.durationSeconds)}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="line-clamp-2 text-[13.5px] font-bold leading-snug">
                    {lesson.title}
                  </h3>
                  <div className="truncate text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                    {lesson.cefrLevel ?? "B1"} · {t("Listening", "Luyện nghe")}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {showBossModal && coach.getNextLevel() && (
        <AiBossTestModal
          t={t}
          targetLevel={coach.getNextLevel()!}
          onClose={() => setShowBossModal(false)}
        />
      )}
    </div>
  );
}
