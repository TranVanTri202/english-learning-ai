"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Flame,
  Headphones,
  Heart,
  Languages,
  Play,
  Plus,
  Sparkles,
} from "lucide-react";
import type { LessonDto } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { LessonCoverIllustration } from "@/components/vocab-illustrations";
import { ClayIcon } from "@/components/luma-clay-icons";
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
  onNavigate: (
    tab:
      | "create"
      | "listening"
      | "vocabulary"
      | "review"
      | "speaking"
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
      image: "/illustrations/greeting-morning.jpg",
      alt: t("Morning sun", "Mặt trời buổi sáng"),
      glow: "rgba(251, 191, 36, 0.35)",
    };
  }
  if (hour >= 12 && hour < 14) {
    return {
      label: t("Good midday", "Chào buổi trưa"),
      image: "/illustrations/greeting-noon.jpg",
      alt: t("Midday sun", "Mặt trời buổi trưa"),
      glow: "rgba(56, 189, 248, 0.35)",
    };
  }
  if (hour >= 14 && hour < 18) {
    return {
      label: t("Good afternoon", "Chào buổi chiều"),
      image: "/illustrations/greeting-afternoon.jpg",
      alt: t("Afternoon sunset", "Hoàng hôn buổi chiều"),
      glow: "rgba(249, 115, 22, 0.35)",
    };
  }
  return {
    label: t("Good evening", "Chào buổi tối"),
    image: "/illustrations/greeting-evening.jpg",
    alt: t("Evening crescent moon", "Trăng buổi tối"),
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
  onNavigate,
}: TodayHomeProps) {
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

  const accent = useUiStore((s) => s.accent);
  const isNoel = accent === "noel";
  const isTet = accent === "tet";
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
    <div className="w-full space-y-3.5 sm:space-y-5 pb-10 page-enter">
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
      {/* ROW 1: SLIM GREETING + 3-METRIC GLASS BAR                        */}
      {/* ================================================================ */}
      <section className="luma-card relative overflow-hidden px-3.5 py-3.5 sm:px-6 sm:py-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
          {/* Greeting */}
          <div className="lg:col-span-4 flex items-center gap-3 relative">
            <div
              className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl border shadow-md"
              style={{
                borderColor: "var(--border-subtle)",
                boxShadow: `0 6px 18px -4px ${greeting.glow}`,
              }}
            >
              <img
                src={greeting.image}
                alt={greeting.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <h1 className="text-[18px] sm:text-[20.5px] font-extrabold tracking-tight leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                {isNoel && (
                  <svg viewBox="0 0 36 28" className="h-5 w-6 shrink-0 -mt-0.5" fill="none" aria-hidden="true">
                    <path d="M5 20C7 8 18 4 28 11C31 13 32 16 30 18C26 16 22 16 19 20H5Z" fill="#DC2626" />
                    <rect x="3" y="18" width="24" height="5" rx="2.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
                    <circle cx="31" cy="16" r="3.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
                  </svg>
                )}
                <span>{greeting.label},</span>
                <span
                  className="bg-clip-text text-transparent font-black"
                  style={{
                    backgroundImage:
                      "linear-gradient(120deg, var(--brand-primary) 0%, #14B8A6 55%, #38BDF8 100%)",
                  }}
                >
                  {userName}!
                </span>
                {isTet && (
                  <svg viewBox="0 0 32 32" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
                    <circle cx="16" cy="10" r="4.3" fill="#F472B6" />
                    <circle cx="21.8" cy="14.2" r="4.3" fill="#FB7185" />
                    <circle cx="19.6" cy="21" r="4.3" fill="#F472B6" />
                    <circle cx="12.4" cy="21" r="4.3" fill="#FB7185" />
                    <circle cx="10.2" cy="14.2" r="4.3" fill="#F9A8D4" />
                    <circle cx="16" cy="16" r="3" fill="#FDE047" />
                    <circle cx="16" cy="16" r="1.3" fill="#EA580C" />
                  </svg>
                )}
              </h1>
              <p className="text-[12.5px] truncate" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Ready to crush today's English goal?",
                  "Sẵn sàng bứt phá mục tiêu hôm nay chưa?",
                )}
              </p>
            </div>
          </div>

          {/* 3 Metrics: Compact 3-col horizontal strip on mobile too (saves ~180px vertical space!) */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 border-t pt-3 sm:pt-3.5 lg:col-span-8 lg:border-t-0 lg:pt-0 lg:items-center" style={{ borderColor: "var(--border-subtle)" }}>
            {/* Metric 1: Streak + 7-day capsule pills */}
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <div className="text-[10.5px] sm:text-[11px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
                {t("Streak", "Chuỗi học")}
              </div>
              <div className="text-[14px] sm:text-[15.5px] font-extrabold inline-flex items-center gap-1.5">
                <img
                  src="/illustrations/icons/icon-streak.png"
                  alt=""
                  className="h-5 w-4 object-contain shrink-0"
                />
                {isLoading ? (
                  <span className="inline-block h-4 w-12 rounded-md bg-slate-400/20 animate-pulse" />
                ) : (
                  <span style={{ color: streakDays > 0 ? "#F97316" : undefined }}>
                    {streakDays} {t(streakDays === 1 ? "day" : "days", "ngày")}
                  </span>
                )}
              </div>
              <div className="hidden sm:flex items-center gap-1 pt-0.5">
                {weekDayStates.map(({ label, active, isToday }) => (
                  <div key={label} className="flex flex-col items-center gap-1">
                    <span
                      className="h-2 w-4 sm:w-5 rounded-full transition-colors"
                      style={{
                        background: active
                          ? "var(--brand-primary)"
                          : "rgba(148, 163, 184, 0.25)",
                        boxShadow: isToday
                          ? "0 0 0 1.5px var(--brand-primary)"
                          : undefined,
                      }}
                    />
                    <span
                      className="text-[9px] font-semibold"
                      style={{
                        color: isToday
                          ? "var(--brand-primary-text)"
                          : "var(--text-muted)",
                      }}
                    >
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Metric 2: Donut Progress */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="relative h-8 w-8 sm:h-11 sm:w-11 shrink-0">
                <svg viewBox="0 0 40 40" className="h-8 w-8 sm:h-11 sm:w-11 -rotate-90">
                  <circle
                    cx="20"
                    cy="20"
                    r={radius}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.25)"
                    strokeWidth="4.2"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r={radius}
                    fill="none"
                    stroke="var(--brand-primary)"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
                  {t("Progress", "Tiến độ")}
                </div>
                {isLoading ? (
                  <div className="mt-1 h-4 w-16 rounded-md bg-slate-400/20 animate-pulse" />
                ) : (
                  <>
                    <div className="text-[13px] sm:text-[14.5px] font-extrabold truncate">
                      {studiedMinutes}/{dailyGoal} {t("min", "p")}
                      <span className="hidden sm:inline font-semibold opacity-75"> · {goalPercent}%</span>
                    </div>
                    <div className="hidden sm:block text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                      {remainingMinutes > 0
                        ? `${remainingMinutes} ${t("mins left", "phút còn lại")}`
                        : t("Daily goal reached!", "Đã đạt mục tiêu!")}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Metric 3: Vocabulary + Area Sparkline */}
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
                  {t("Vocabulary", "Từ vựng")}
                </div>
                {isLoading ? (
                  <div className="mt-1 h-4 w-14 rounded-md bg-slate-400/20 animate-pulse" />
                ) : (
                  <div className="text-[13.5px] sm:text-[14.5px] font-extrabold truncate">
                    {savedVocabCount} {t("words", "từ")}
                  </div>
                )}
                <span
                  className="hidden sm:inline-block mt-1 rounded-md px-2 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  {t("Learned", "Đã học")}
                </span>
              </div>
              <svg viewBox="0 0 64 32" className="hidden sm:block h-9 w-16 shrink-0" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="32" gradientUnits="userSpaceOnUse">
                    <stop stopColor="var(--brand-primary)" stopOpacity="0.28" />
                    <stop offset="1" stopColor="var(--brand-primary)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M2 26 L16 19 L28 22 L42 11 L52 14 L62 5 L62 32 L2 32 Z"
                  fill="url(#sparkFill)"
                />
                <path
                  d="M2 26 L16 19 L28 22 L42 11 L52 14 L62 5"
                  stroke="var(--brand-primary)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* ROW 2: NHIỆM VỤ 15 PHÚT HÔM NAY (3 CLEAN GLASS CARDS)            */}
      {/* ================================================================ */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2.5">
            <ClayIcon name={isNoel ? "gift" : "sparkles"} className="h-8 w-8 shrink-0" />
            <h2 className="text-[15.5px] font-extrabold tracking-tight">
              {t("Today's 15-Minute Missions", "Nhiệm vụ 15 phút hôm nay")}
            </h2>
            <span className="hidden sm:inline text-[12px]" style={{ color: "var(--text-muted)" }}>
              {t("3 quick steps to keep your streak alive", "3 bước ngắn gọn giúp bạn duy trì nhịp học mỗi ngày")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("create")}
            className="glass-pill inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3.5 py-2 text-[12px] font-bold transition hover:opacity-85"
            style={{ color: "var(--brand-primary-text)" }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t("New lesson", "Thêm bài mới")}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Mission 1: Listening (Dictation deep-link) */}
          <div className="luma-card luma-card-interactive flex flex-col justify-between p-3.5 sm:p-5 space-y-3 sm:space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[14.5px] font-bold">
                <div className="flex items-center gap-2 min-w-0">
                  <span>{t("Listen & Dictate", "Nghe & chép lại")}</span>
                  <span className="text-[12px] font-medium shrink-0" style={{ color: "var(--text-muted)" }}>
                    · 5 {t("min", "phút")}
                  </span>
                </div>
                {isAllLessonsCompleted && (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                    style={{
                      backgroundColor: "var(--status-success-soft)",
                      color: "var(--status-success-text)",
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{t("Done", "Xong")}</span>
                  </span>
                )}
              </div>
              <p className="truncate text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {latestLesson
                  ? latestLesson.title
                  : t("Practice active listening with video", "Luyện nghe chủ động qua video")}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  latestLesson ? onOpenLesson(latestLesson.id, "DICTATION") : onNavigate("listening")
                }
                className="btn-primary inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isAllLessonsCompleted ? t("Practice Again", "Luyện lại") : t("Start", "Bắt đầu")}</span>
              </button>
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--border-subtle)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${latestLesson?.progressPercent ?? 0}%`,
                    backgroundColor: "var(--brand-primary)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Mission 2: TOEIC */}
          <div className="luma-card luma-card-interactive flex flex-col justify-between p-3.5 sm:p-5 space-y-3 sm:space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[14.5px] font-bold">
                <span>{t("Quick TOEIC Drill", "Luyện nhanh TOEIC")}</span>
                <span className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                  · 5 {t("min", "phút")}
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
                className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{pausedToeicDraft ? t("Resume", "Làm tiếp") : t("Start", "Bắt đầu")}</span>
              </button>
            </div>
          </div>

          {/* Mission 3: Flashcard */}
          <div className="luma-card luma-card-interactive flex flex-col justify-between p-3.5 sm:p-5 space-y-3 sm:space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[14.5px] font-bold">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate">{t("Review Flashcards", "Ôn Flashcard")}</span>
                  <span className="text-[12px] font-medium shrink-0" style={{ color: "var(--text-muted)" }}>
                    · 5 {t("min", "phút")}
                  </span>
                </div>
                {hasDueWarning && (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full animate-pulse"
                      style={{ backgroundColor: "var(--brand-primary)" }}
                    />
                    {dueReviewCount} {t("due", "đến hạn")}
                  </span>
                )}
              </div>
              <p
                className="truncate text-[12.5px] font-medium"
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
                className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold transition"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{hasDueWarning ? t("Review now", "Ôn ngay") : t("Start", "Bắt đầu")}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* ROW 3: ASYMMETRIC SPLIT — BÀI HỌC ĐANG DỞ DANG + ÔN TẬP TỪ VỰNG  */}
      {/* ================================================================ */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left (8 cols): Bài học đang dở dang */}
        <div className="luma-card p-3.5 sm:p-6 lg:col-span-8 flex flex-col justify-between space-y-3.5 sm:space-y-4">
          <div className="text-[15px] font-extrabold">
            {isAllLessonsCompleted
              ? t("Recent Completed Lesson", "Bài học gần đây (Đã hoàn thành)")
              : t("In-Progress Lesson", "Bài học đang dở dang")}
          </div>

          {latestLesson ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center">
              {/* Thumbnail */}
              <div
                onClick={() => onOpenLesson(latestLesson.id)}
                className="group relative aspect-video cursor-pointer overflow-hidden rounded-2xl sm:col-span-5"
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
                {formatDuration(latestLesson.durationSeconds) && (
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {formatDuration(latestLesson.durationSeconds)}
                  </span>
                )}
              </div>

              {/* Info & Actions */}
              <div className="sm:col-span-7 space-y-3.5">
                <h3 className="line-clamp-2 text-[17px] font-extrabold leading-snug">
                  {latestLesson.title}
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="glass-pill inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold">
                    <Headphones className="h-3.5 w-3.5" style={{ color: "var(--brand-primary)" }} />
                    {t("Listening", "Luyện nghe")}
                  </span>
                  <span className="glass-pill inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold">
                    {latestLesson.cefrLevel ?? "B1"} · {latestLesson.progressPercent}%
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(latestLesson.id)}
                    className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>
                      {isAllLessonsCompleted
                        ? t("Listen Again", "Nghe lại bài này")
                        : t("Continue Listening", "Tiếp tục nghe")}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onTranslateLesson ? onTranslateLesson(latestLesson) : onNavigate("translation")
                    }
                    className="glass-pill inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold transition hover:opacity-85"
                  >
                    <Languages className="h-4 w-4" />
                    <span>{t("Translate", "Luyện dịch")}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="space-y-1">
                <div className="font-bold">{t("No lessons yet", "Chưa có bài học nào")}</div>
                <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                  {t("Paste a YouTube/TikTok/Facebook link or upload audio to start.", "Dán link YouTube/Facebook/TikTok hoặc tải file audio để bắt đầu.")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("create")}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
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
              <div className="text-[15px] font-extrabold truncate">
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
                    : t("no overdue words today", "không có từ quá hạn")}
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
    </div>
  );
}
