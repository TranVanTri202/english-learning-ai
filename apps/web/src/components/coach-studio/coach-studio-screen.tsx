"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  FileBarChart2,
  Loader2,
  Lock,
  Mic,
  Play,
  RefreshCw,
  Sparkles,
  Volume2,
} from "lucide-react";
import type {
  CefrLevel,
  CoachSessionDto,
  CoachSkillDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { speakText } from "@/lib/speech";
import { CoachExamRoom } from "./coach-exam-room";
import { CoachMarkdown } from "./coach-markdown";
import { CoachPlacementView } from "./coach-placement-view";
import { CoachSessionPlayer } from "./coach-session-player";

export type CoachStudioSection = "today" | "roadmap" | "exam" | "mistakes";

interface CoachStudioScreenProps {
  lang: "en" | "vi";
  section: CoachStudioSection;
  onNavigateSection: (next: CoachStudioSection) => void;
}

const TRACK_OPTIONS = [
  { code: "cefr-core", vi: "Tiếng Anh nền tảng (A1–C2)", en: "General English (A1–C2)" },
  { code: "spec-toeic", vi: "Luyện thi TOEIC", en: "TOEIC Mastery" },
  { code: "spec-workplace", vi: "Tiếng Anh công sở", en: "Workplace English" },
  { code: "spec-communication", vi: "Giao tiếp thực tế", en: "Real-Life Speaking" },
  { code: "spec-academic", vi: "Học thuật & IELTS", en: "Academic & IELTS" },
];

const LEVEL_NAMES: Record<string, { vi: string; en: string }> = {
  PRE_A1: { vi: "Mới bắt đầu (Pre-A1)", en: "Starter (Pre-A1)" },
  A1: { vi: "Sơ cấp (A1)", en: "Beginner (A1)" },
  A2: { vi: "Tiền trung cấp (A2)", en: "Elementary (A2)" },
  B1: { vi: "Trung cấp (B1)", en: "Intermediate (B1)" },
  B2: { vi: "Trung cao cấp (B2)", en: "Upper-Intermediate (B2)" },
  C1: { vi: "Cao cấp (C1)", en: "Advanced (C1)" },
  C2: { vi: "Thành thạo (C2)", en: "Proficient (C2)" },
};

const SKILL_LABELS: Record<string, { vi: string; en: string }> = {
  grammarVocab: { vi: "Ngữ pháp & Từ vựng", en: "Grammar & Vocab" },
  listening: { vi: "Nghe hiểu", en: "Listening" },
  reading: { vi: "Đọc hiểu", en: "Reading" },
  writing: { vi: "Luyện viết", en: "Writing" },
  speaking: { vi: "Luyện nói", en: "Speaking" },
};

const STATUS_LABELS: Record<string, { vi: string; en: string; cls: string }> = {
  MASTERED: {
    vi: "Đã thành thạo",
    en: "Mastered",
    cls: "bg-[#6B9D89]/20 text-[#3E6A58] dark:text-[#8EC5AE]",
  },
  PROVISIONAL_MASTERED: {
    vi: "Gần thành thạo",
    en: "Almost mastered",
    cls: "bg-[#A6A1D9]/25 text-[#5E5696] dark:text-[#C5C1F0]",
  },
  LEARNING: {
    vi: "Đang học",
    en: "In progress",
    cls: "bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  },
  REVIEWING: {
    vi: "Đang ôn tập",
    en: "Reviewing",
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  },
  RELAPSED: {
    vi: "Cần ôn lại",
    en: "Needs review",
    cls: "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
  },
  NEEDS_REVIEW: {
    vi: "Cần củng cố",
    en: "Needs practice",
    cls: "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
  },
  NOT_STARTED: {
    vi: "Chưa học",
    en: "Not started",
    cls: "bg-[var(--bg-surface)] text-[var(--text-secondary)]",
  },
};

export function CoachStudioScreen({
  lang,
  section,
  onNavigateSection,
}: CoachStudioScreenProps) {
  const t = (en: string, vi: string) => (lang === "vi" ? vi : en);
  const queryClient = useQueryClient();

  const [levelFilter, setLevelFilter] = useState<CefrLevel | "ALL">("ALL");
  const [skillFilter, setSkillFilter] = useState<CoachSkillDto | "ALL">("ALL");
  const [previewTrackCode, setPreviewTrackCode] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<CoachSessionDto | null>(null);
  const [placementOpen, setPlacementOpen] = useState(false);
  const [showGraduation, setShowGraduation] = useState(false);
  const [examConfig, setExamConfig] = useState<{
    examType: "LEVEL_UP" | "CHALLENGE" | "WEEKLY_CHECK" | "SUPPLEMENTAL_SPEAKING";
    targetLevel: CefrLevel;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Close overlays when user navigates between top-level sidebar sections
  useEffect(() => {
    setActiveSession(null);
    setPlacementOpen(false);
    setExamConfig(null);
  }, [section]);

  const roadmapQuery = useQuery({
    queryKey: ["coach-v3-roadmap"],
    queryFn: () => apiClient.getCoachRoadmap(),
  });

  const previewRoadmapQuery = useQuery({
    queryKey: ["coach-v3-roadmap-preview", previewTrackCode],
    queryFn: () => apiClient.getCoachRoadmap(previewTrackCode ?? undefined),
    enabled: Boolean(
      section === "roadmap" &&
        previewTrackCode &&
        previewTrackCode !== roadmapQuery.data?.curriculumCode,
    ),
  });

  const activeSessionQuery = useQuery({
    queryKey: ["coach-v3-active-session"],
    queryFn: () => apiClient.getActiveCoachSession(),
    enabled: !activeSession && section === "today",
  });

  const mistakesQuery = useQuery({
    queryKey: ["coach-v3-mistakes"],
    queryFn: () => apiClient.listCoachMistakes(),
    enabled: section === "mistakes",
  });

  const reviewsQuery = useQuery({
    queryKey: ["coach-v3-due-reviews"],
    queryFn: () => apiClient.listCoachDueReviews(),
    enabled: section === "mistakes",
  });

  const graduationQuery = useQuery({
    queryKey: ["coach-v3-graduation"],
    queryFn: () => apiClient.getCoachGraduationReport(),
    enabled: section === "exam" && showGraduation,
  });

  const trackMutation = useMutation({
    mutationFn: (curriculumCode: string) =>
      apiClient.updateCoachProfile({ curriculumCode }),
    onSuccess: () => {
      setLevelFilter("ALL");
      setSkillFilter("ALL");
      setPreviewTrackCode(null);
      void queryClient.invalidateQueries({ queryKey: ["coach-v3-roadmap"] });
      void queryClient.invalidateQueries({ queryKey: ["coach-v3-graduation"] });
    },
  });

  const startSessionMutation = useMutation({
    mutationFn: (
      arg?:
        | string
        | {
            focusCompetencyCode?: string;
            preferredLessonType?: "BALANCED" | "REVIEW" | "CHALLENGE" | "REMEDIAL";
          },
    ) => {
      const opts =
        typeof arg === "string"
          ? { focusCompetencyCode: arg }
          : arg ?? {};
      return apiClient.createNextCoachSession({
        idempotencyKey: `sess-${opts.focusCompetencyCode ?? opts.preferredLessonType ?? "auto"}-${Date.now()}`,
        focusCompetencyCode: opts.focusCompetencyCode,
        preferredLessonType: opts.preferredLessonType,
      });
    },
    onSuccess: (sess) => {
      setActionError(null);
      setActiveSession(sess);
    },
    onError: (err) => {
      setActionError(
        err instanceof Error
          ? err.message
          : t("Could not start lesson", "Không thể mở bài học lúc này"),
      );
    },
  });

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-roadmap"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-profile"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-active-session"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-mistakes"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-due-reviews"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-graduation"] });
  };

  const skillName = (sk: string) =>
    lang === "vi" ? (SKILL_LABELS[sk]?.vi ?? sk) : (SKILL_LABELS[sk]?.en ?? sk);
  const levelName = (lvl: string) =>
    lang === "vi" ? (LEVEL_NAMES[lvl]?.vi ?? lvl) : (LEVEL_NAMES[lvl]?.en ?? lvl);

  if (roadmapQuery.isLoading) {
    return (
      <div className="flex min-h-[340px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#4E7E6A]" />
      </div>
    );
  }

  if (roadmapQuery.isError || !roadmapQuery.data) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
        <h3 className="mt-3 text-base font-bold text-[var(--text-primary)]">
          {t("Could not load AI 1-on-1 Tutor", "Chưa tải được Gia sư AI 1-1")}
        </h3>
        <button
          type="button"
          onClick={() => void roadmapQuery.refetch()}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("Retry", "Thử lại")}
        </button>
      </div>
    );
  }

  const roadmap = roadmapQuery.data;
  const { profile, masteryGate } = roadmap;

  // Detect whether user ALREADY took the placement test (never nag again!)
  const sp = profile.skillProfiles ?? {};
  const hasCompletedPlacement =
    Boolean(sp.placementCompleted) ||
    Boolean(sp.skillLevels && Object.keys(sp.skillLevels as object).length > 0) ||
    profile.verificationStatus !== "UNVERIFIED";

  // Full-screen focused lesson or placement view
  if (activeSession) {
    return (
      <div className="pb-12">
        <CoachSessionPlayer
          key={activeSession.id}
          lang={lang}
          session={activeSession}
          onSessionUpdated={(s) => setActiveSession(s)}
          onSessionFinished={() => {
            refreshAll();
            setActiveSession(null);
          }}
          onStartNextLesson={() => {
            refreshAll();
            setActiveSession(null);
            startSessionMutation.mutate(undefined);
          }}
        />
      </div>
    );
  }

  if (placementOpen) {
    return (
      <div className="pb-12">
        <CoachPlacementView
          lang={lang}
          defaultTargetLevel={profile.learningLevel}
          onCompleted={() => {
            refreshAll();
            setPlacementOpen(false);
          }}
          onCancel={() => setPlacementOpen(false)}
        />
      </div>
    );
  }

  const errorBanner = actionError ? (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
      <span>{actionError}</span>
      <button
        type="button"
        onClick={() => setActionError(null)}
        className="font-bold underline"
      >
        {t("Dismiss", "Đóng")}
      </button>
    </div>
  ) : null;

  // ============================================================================
  // SECTION 1: HỌC HÔM NAY — Siêu đơn giản, rõ ràng 1-2-3 cho người mới
  // ============================================================================
  if (section === "today") {
    const levelComps = roadmap.competencies.filter(
      (c) => c.cefrLevel === profile.learningLevel,
    );
    const doneCount = levelComps.filter(
      (c) => c.status === "MASTERED" || c.status === "PROVISIONAL_MASTERED",
    ).length;
    const nextComp =
      levelComps.find((c) => c.unlocked && c.status !== "MASTERED") ??
      roadmap.competencies[0];

    return (
      <div className="mx-auto max-w-2xl space-y-5 pb-12">
        {errorBanner}

        {/* Nếu CHƯA từng làm test đầu vào: thẻ chào mừng + hướng dẫn 3 bước siêu rõ cho người mới */}
        {!hasCompletedPlacement ? (
          <div className="rounded-3xl border-2 border-[#4E7E6A]/40 bg-[var(--bg-card)] p-6 shadow-sm sm:p-7">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6B9D89]/15 text-[#4E7E6A]">
                <Compass className="h-7 w-7" />
              </div>
              <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">
                {t("Welcome to AI 1-on-1 Tutor!", "Chào mừng đến với Gia sư AI 1-1!")}
              </h1>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(
                  "Follow 3 simple steps so Luma can build your exact CEFR roadmap and coach you every day:",
                  "Chỉ cần 3 bước đơn giản để Luma đo đúng trình độ và kèm bạn lên trình mỗi ngày:",
                )}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#4E7E6A] text-xs font-bold text-white">
                  1
                </div>
                <div className="mt-2 text-xs font-bold text-[var(--text-primary)]">
                  {t("Level Check (~4 min)", "Đo trình độ (~4 phút)")}
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                  {t(
                    "16 adaptive questions across 5 skills (14 without mic) to place you accurately from A1 to C2.",
                    "16 câu thích ứng 5 kỹ năng (14 câu nếu không mic) để xếp đúng trình độ từ A1 đến C2.",
                  )}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#5E5696] text-xs font-bold text-white">
                  2
                </div>
                <div className="mt-2 text-xs font-bold text-[var(--text-primary)]">
                  {t("1-on-1 Daily Lessons", "Học 1-1 mỗi ngày")}
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                  {t(
                    "Short concept lesson → interactive practice → live Luma Tutor explanations in Vietnamese.",
                    "Giảng nhanh công thức → làm bài → Gia sư Luma sửa lỗi & giải thích trực tiếp từng câu.",
                  )}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white">
                  3
                </div>
                <div className="mt-2 text-xs font-bold text-[var(--text-primary)]">
                  {t("Mistake Bank & Level-Up", "Sổ lỗi & Thi lên cấp")}
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                  {t(
                    "Mistakes auto-save for spaced review. Reach topic mastery to unlock official Level-Up Exams.",
                    "Lỗi sai tự lưu để ôn nhắc lại FSRS. Đạt đủ độ thành thạo sẽ mở Phòng thi lên cấp.",
                  )}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-[#6B9D89]/30 bg-[#6B9D89]/10 px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t(
                "💾 Your Free Study progress and FSRS vocabulary stay 100% intact and synced. You can switch back to Free Study anytime in Settings.",
                "💾 Dữ liệu Học tự do & kho từ vựng cũ của bạn vẫn được giữ nguyên 100% và đồng bộ tự động. Bạn có thể chuyển lại Học tự do bất cứ lúc nào trong Cài đặt.",
              )}
            </div>

            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setPlacementOpen(true)}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#3F6A58]"
              >
                <Sparkles className="h-4 w-4" />
                {t("Start Placement Test (16 Qs)", "Làm bài đánh giá đầu vào (16 câu)")}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={startSessionMutation.isPending}
                onClick={() => startSessionMutation.mutate(undefined)}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {t("Skip & Start from A1", "Bỏ qua, học từ cơ bản A1")}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Khôi phục phiên đang học dở khi F5 / quay lại */}
            {activeSessionQuery.data && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#4E7E6A]/40 bg-[#6B9D89]/12 px-4 py-3 text-xs">
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {t("You have an unfinished lesson!", "Bạn có 1 bài học đang làm dở!")}
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    {t(
                      `${activeSessionQuery.data.blocks.filter((b) => b.completed).length}/${activeSessionQuery.data.blocks.length} questions completed`,
                      `Đã hoàn thành ${activeSessionQuery.data.blocks.filter((b) => b.completed).length}/${activeSessionQuery.data.blocks.length} câu`,
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSession(activeSessionQuery.data!)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3.5 py-2 font-bold text-white hover:bg-[#3F6A58]"
                >
                  <Play className="h-3.5 w-3.5" />
                  {t("Resume Lesson", "Học tiếp bài dở")}
                </button>
              </div>
            )}

            {/* ĐÃ LÀM TEST ĐẦU VÀO: Focus Hero Card thoáng đẹp, 1 hành động chính cực rõ */}
            <div className="luma-card p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6B9D89]/15 px-3.5 py-1.5 font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t("Current Level:", "Trình độ hiện tại:")} {levelName(profile.learningLevel)}
                </span>
                <button
                  type="button"
                  onClick={() => setPlacementOpen(true)}
                  className="rounded-full px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  {t("Retake placement", "Đánh giá lại trình độ")}
                </button>
              </div>

              <div className="mt-6">
                <div className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t("Today's Focused Lesson · ~5 min", "Bài học trọng tâm hôm nay · ~5 phút")}
                </div>
                <h1 className="mt-2 text-[22px] sm:text-[26px] font-extrabold leading-snug tracking-tight text-[var(--text-primary)]">
                  {nextComp
                    ? lang === "vi"
                      ? nextComp.canDoVi
                      : nextComp.canDoEn
                    : t("Continue your daily practice", "Tiếp tục bài luyện tập hôm nay")}
                </h1>
                {nextComp && (
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">
                      {skillName(nextComp.skill)}
                    </strong>{" "}
                    ·{" "}
                    {t(
                      "Short concept brief + 4 interactive questions with live Luma Tutor.",
                      "Giảng nhanh công thức + 4 câu tương tác cùng Gia sư Luma sửa lỗi trực tiếp.",
                    )}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={startSessionMutation.isPending}
                onClick={() => {
                  if (activeSessionQuery.data) {
                    setActiveSession(activeSessionQuery.data);
                  } else {
                    startSessionMutation.mutate(undefined);
                  }
                }}
                className="btn-primary mt-7 inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-[15.5px] font-extrabold shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                {startSessionMutation.isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Play className="h-5 w-5 fill-current" />
                )}
                {activeSessionQuery.data
                  ? t("Resume Current Lesson", "Học tiếp bài đang làm dở")
                  : t("Start This Lesson", "Bắt đầu học bài này")}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Hành trình lên cấp trực quan 3 bước đơn giản */}
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)]">
                <span>
                  {t(
                    `Progress to pass ${profile.learningLevel}`,
                    `Tiến độ hoàn thành chặng ${profile.learningLevel}`,
                  )}
                </span>
                <span className="text-[#4E7E6A] dark:text-[#8EC5AE]">
                  {doneCount}/{levelComps.length} {t("topics", "chủ điểm")} ({masteryGate.weightedCoveragePct}%)
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                <div
                  className="h-full rounded-full bg-[#4E7E6A] transition-all"
                  style={{ width: `${Math.min(100, masteryGate.weightedCoveragePct)}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onNavigateSection("mistakes")}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-left transition hover:border-[#6B9D89]"
                >
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {t("Quick Review", "Ôn tập kiến thức sắp quên")}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {roadmap.dueReviewCount > 0
                        ? t(`${roadmap.dueReviewCount} item(s) due today`, `Có ${roadmap.dueReviewCount} bài cần ôn hôm nay`)
                        : t("No overdue reviews", "Chưa có bài ôn đến hạn")}
                    </div>
                  </div>
                  <Clock className="h-4 w-4 shrink-0 text-[#5E5696]" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateSection("exam")}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-left transition hover:border-[#6B9D89]"
                >
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {t(`Level ${profile.learningLevel} Exam`, `Thi lên trình ${profile.learningLevel}`)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {masteryGate.readyForLevelUpExam
                        ? t("Unlocked — Ready to take!", "Đã mở khóa — Vào thi ngay!")
                        : t("Finish topics to unlock", "Học đủ các chủ điểm để mở khóa")}
                    </div>
                  </div>
                  <Award className="h-4 w-4 shrink-0 text-[#4E7E6A]" />
                </button>
              </div>
            </div>

            {roadmap.pendingVoiceCompetencyCodes.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-600/30 dark:bg-amber-950/30 dark:text-amber-200">
                <span className="inline-flex items-center gap-2">
                  <Mic className="h-4 w-4 shrink-0" />
                  {t(
                    "You skipped microphone earlier. Take a quick Speaking check anytime to complete your profile.",
                    "Bạn đã bỏ qua micro ở bước đầu. Khi nào tiện, bấm vào đây để làm bài Nói bổ sung nhé.",
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setExamConfig({
                      examType: "SUPPLEMENTAL_SPEAKING",
                      targetLevel: masteryGate.level,
                    });
                    onNavigateSection("exam");
                  }}
                  className="rounded-xl bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
                >
                  {t("Verify Speaking", "Làm bài Nói bổ sung")}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ============================================================================
  // SECTION 2: LỘ TRÌNH CỦA TÔI
  // ============================================================================
  if (section === "roadmap") {
    const displayedTrackCode = previewTrackCode ?? roadmap.curriculumCode;
    const isPreviewingOtherTrack =
      Boolean(previewTrackCode) && previewTrackCode !== roadmap.curriculumCode;
    const displayedRoadmap =
      isPreviewingOtherTrack && previewRoadmapQuery.data
        ? previewRoadmapQuery.data
        : roadmap;
    const displayedTrackMeta = TRACK_OPTIONS.find(
      (tr) => tr.code === displayedTrackCode,
    );
    const activeTrackMeta = TRACK_OPTIONS.find(
      (tr) => tr.code === roadmap.curriculumCode,
    );

    const filteredCompetencies = displayedRoadmap.competencies.filter((c) => {
      if (levelFilter !== "ALL" && c.cefrLevel !== levelFilter) return false;
      if (skillFilter !== "ALL" && c.skill !== skillFilter) return false;
      return true;
    });

    return (
      <div className="mx-auto max-w-5xl space-y-5 pb-12">
        {errorBanner}

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-extrabold text-[var(--text-primary)] sm:text-xl">
                {t("My Learning Roadmap", "Lộ trình Học tập của tôi")}
              </h1>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t(
                  "Preview any track freely — your active learning plan only changes when you confirm.",
                  "Bạn có thể bấm xem trước các lộ trình thoải mái — lộ trình đang học chỉ đổi khi bạn bấm xác nhận.",
                )}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {TRACK_OPTIONS.map((tr) => {
              const isSelected = displayedTrackCode === tr.code;
              const isActiveTrack = roadmap.curriculumCode === tr.code;
              return (
                <button
                  key={tr.code}
                  type="button"
                  onClick={() => {
                    setPreviewTrackCode(
                      tr.code === roadmap.curriculumCode ? null : tr.code,
                    );
                    setLevelFilter("ALL");
                    setSkillFilter("ALL");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? "bg-[#5E5696] text-white shadow-sm"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{lang === "vi" ? tr.vi : tr.en}</span>
                  {isActiveTrack && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-[#6B9D89]/20 text-[#3E6A58] dark:text-[#8EC5AE]"
                      }`}
                    >
                      {t("Active", "Đang học")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {isPreviewingOtherTrack && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A6A1D9]/50 bg-[#A6A1D9]/12 px-4 py-3 text-xs">
              <div className="text-[var(--text-primary)]">
                <strong>{t("Previewing:", "Đang xem trước:")}</strong>{" "}
                {displayedTrackMeta
                  ? lang === "vi"
                    ? displayedTrackMeta.vi
                    : displayedTrackMeta.en
                  : displayedTrackCode}
                {" · "}
                <span className="text-[var(--text-secondary)]">
                  {t("Current active plan:", "Lộ trình đang học:")}{" "}
                  {activeTrackMeta
                    ? lang === "vi"
                      ? activeTrackMeta.vi
                      : activeTrackMeta.en
                    : roadmap.curriculumCode}
                </span>
              </div>
              <button
                type="button"
                disabled={trackMutation.isPending}
                onClick={() => trackMutation.mutate(displayedTrackCode)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3.5 py-2 font-bold text-white hover:bg-[#3F6A58] disabled:opacity-50"
              >
                {trackMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t("Switch to This Track", "Chuyển sang lộ trình này")}
              </button>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
            {(["ALL", ...displayedRoadmap.supportedLevels] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  levelFilter === lvl
                    ? "bg-[#4E7E6A] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                {lvl === "ALL" ? t("All Levels", "Tất cả cấp") : lvl}
              </button>
            ))}

            <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

            {(
              [
                "ALL",
                "grammarVocab",
                "listening",
                "reading",
                "writing",
                "speaking",
              ] as const
            ).map((sk) => (
              <button
                key={sk}
                type="button"
                onClick={() => setSkillFilter(sk)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  skillFilter === sk
                    ? "bg-[#A6A1D9]/30 text-[#4F4789] dark:text-[#D1CEF5]"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                {sk === "ALL" ? t("All 5 Skills", "Đủ 5 kỹ năng") : skillName(sk)}
              </button>
            ))}
          </div>
        </div>

        {isPreviewingOtherTrack && previewRoadmapQuery.isLoading ? (
          <div className="flex min-h-[180px] items-center justify-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <Loader2 className="h-6 w-6 animate-spin text-[#4E7E6A]" />
          </div>
        ) : filteredCompetencies.length === 0 ? (
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {t(
                "No topics match your current filter.",
                "Không có chủ điểm nào phù hợp với bộ lọc hiện tại.",
              )}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t(
                "Try resetting the level or skill filters to see all available topics in this track.",
                "Bạn hãy xóa bộ lọc cấp độ hoặc kỹ năng để xem toàn bộ chủ điểm trong lộ trình này.",
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setLevelFilter("ALL");
                setSkillFilter("ALL");
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-bold text-white hover:bg-[#3F6A58]"
            >
              {t("Clear Filters", "Xóa bộ lọc")}
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredCompetencies.map((comp) => {
            const stInfo = STATUS_LABELS[comp.status] ?? STATUS_LABELS.NOT_STARTED!;
            return (
              <div
                key={comp.code}
                className="flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition hover:border-[#6B9D89]/60"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#5E5696] dark:text-[#C5C1F0]">
                      {comp.cefrLevel} · {skillName(comp.skill)}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${stInfo.cls}`}>
                      {lang === "vi" ? stInfo.vi : stInfo.en}
                    </span>
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                    {lang === "vi" ? comp.canDoVi : comp.canDoEn}
                  </h4>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                      <span>{t("Progress", "Độ thành thạo")}</span>
                      <strong>{comp.masteryScore}%</strong>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                      <div
                        className="h-full rounded-full bg-[#6B9D89]"
                        style={{ width: `${comp.masteryScore}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!comp.unlocked || startSessionMutation.isPending}
                    onClick={() => startSessionMutation.mutate(comp.code)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3F6A58] disabled:bg-[var(--bg-surface)] disabled:text-[var(--text-secondary)]"
                  >
                    {comp.unlocked ? (
                      comp.status === "MASTERED" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    {comp.unlocked
                      ? comp.status === "MASTERED"
                        ? t("Review", "Ôn lại")
                        : t("Study", "Học ngay")
                      : t("Locked", "Chưa mở")}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // SECTION 3: PHÒNG THI LÊN TRÌNH
  // ============================================================================
  if (section === "exam") {
    if (examConfig) {
      return (
        <div className="pb-12">
          <CoachExamRoom
            key={`${examConfig.examType}-${examConfig.targetLevel}`}
            lang={lang}
            targetLevel={examConfig.targetLevel}
            examType={examConfig.examType}
            hasMicrophone={profile.hasMicrophone}
            onFinished={() => {
              refreshAll();
              setExamConfig(null);
            }}
            onCancel={() => setExamConfig(null)}
          />
        </div>
      );
    }

    const NEXT_CEFR: Record<string, string> = {
      PRE_A1: "A1",
      A1: "A2",
      A2: "B1",
      B1: "B2",
      B2: "C1",
      C1: "C2",
      C2: "C2+",
    };
    const currentVerifiedLabel =
      profile.verifiedLevel === "PRE_A1"
        ? t("Pre-A1 (Foundation)", "Chưa xác thực (Khởi đầu)")
        : levelName(profile.verifiedLevel);
    const examTargetLevel = masteryGate.level;
    const nextAfterPass = NEXT_CEFR[examTargetLevel] ?? "C2";

    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        {errorBanner}

        {/* ================================================================ */}
        {/* HERO SECTION: KỲ THI LÊN TRÌNH CHÍNH THỨC (Tách biệt hoàn toàn!) */}
        {/* ================================================================ */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-[#4E7E6A]/45 bg-gradient-to-br from-[#4E7E6A]/15 via-[var(--bg-card)] to-[#5E5696]/15 p-6 shadow-md sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4E7E6A] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
              <Award className="h-3.5 w-3.5" />
              {t("Official Promotion Exam", "Kỳ thi Lên trình Chính thức")}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                masteryGate.readyForLevelUpExam
                  ? "bg-[#6B9D89]/25 text-[#3E6A58] dark:text-[#8EC5AE]"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              }`}
            >
              {masteryGate.readyForLevelUpExam
                ? t("Unlocked · Ready!", "Đã mở khóa · Sẵn sàng thi!")
                : t(`Locked · ${masteryGate.weightedCoveragePct}% / 80%`, `Chưa mở khóa · ${masteryGate.weightedCoveragePct}% / 80%`)}
            </span>
          </div>

          {/* Current Level -> Promotion Target Journey Strip */}
          <div className="mt-5 grid grid-cols-1 items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 p-4 sm:grid-cols-11">
            <div className="sm:col-span-5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                {t("Your Current Level", "Trình độ hiện tại của bạn")}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold text-[var(--text-primary)]">
                  {levelName(profile.learningLevel)}
                </span>
                <span className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--text-secondary)]">
                  {t("Verified:", "Đã xác thực:")} {currentVerifiedLabel}
                </span>
              </div>
            </div>

            <div className="hidden items-center justify-center sm:col-span-1 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4E7E6A]/15 text-[#4E7E6A]">
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>

            <div className="sm:col-span-5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4E7E6A] dark:text-[#8EC5AE]">
                {t("Target Promotion Exam", "Bài thi Nâng trình hướng tới")}
              </div>
              <div className="mt-1 text-lg font-extrabold text-[#3E6A58] dark:text-[#8EC5AE]">
                {t(
                  `Verify ${examTargetLevel} → Unlock ${nextAfterPass}`,
                  `Chứng nhận ${examTargetLevel} → Mở chặng ${nextAfterPass}`,
                )}
              </div>
            </div>
          </div>

          {/* Unlock Progress Bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--text-primary)]">
                {t("Stage Mastery Progress", "Tiến độ mở khóa Kỳ thi Lên trình")}
              </span>
              <span className="font-extrabold text-[#4E7E6A] dark:text-[#8EC5AE]">
                {masteryGate.weightedCoveragePct}% / 80%
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4E7E6A] to-[#6B9D89] transition-all"
                style={{ width: `${Math.min(100, Math.round((masteryGate.weightedCoveragePct / 80) * 100))}%` }}
              />
            </div>
          </div>

          {/* 3 Concrete Exam Specs / Requirements */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/80 px-3.5 py-2.5">
              <div className="font-bold text-[var(--text-primary)]">
                {t("15 Questions · 5 Skills", "15 câu · Đủ 5 kỹ năng")}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {t("Listening, Reading, Grammar, Writing, Speaking", "Nghe, Đọc, Ngữ pháp, Viết & Nói")}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/80 px-3.5 py-2.5">
              <div className="font-bold text-[var(--text-primary)]">
                {t("100% Isolated Exam Bank", "Đề thi độc lập 100%")}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {t("Zero overlap with daily practice questions", "Không trùng câu đã làm khi luyện tập")}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/80 px-3.5 py-2.5">
              <div className="font-bold text-[var(--text-primary)]">
                {t("Official CEFR Upgrade", "Thăng hạng CEFR chính thức")}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {t(`Pass to unlock CEFR ${nextAfterPass} roadmap`, `Đạt ≥70% sẽ mở khóa lộ trình ${nextAfterPass}`)}
              </div>
            </div>
          </div>

          {/* Blocking Reasons (if locked) + Primary CTA */}
          {!masteryGate.readyForLevelUpExam && masteryGate.blockingReasonsVi.length > 0 && (
            <div className="mt-4 rounded-2xl border border-amber-300/50 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/40 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="font-bold">
                {t("What you need to unlock this exam:", "Điều kiện cần hoàn thành để mở khóa:")}
              </div>
              <ul className="mt-1 space-y-0.5 list-disc pl-4">
                {masteryGate.blockingReasonsVi.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {masteryGate.readyForLevelUpExam ? (
              <button
                type="button"
                onClick={() =>
                  setExamConfig({ examType: "LEVEL_UP", targetLevel: masteryGate.level })
                }
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-6 py-4 text-sm font-extrabold text-white shadow-md transition hover:bg-[#3F6A58]"
              >
                <Award className="h-5 w-5" />
                {t(
                  `Start Official Level ${examTargetLevel} Promotion Exam (15 Qs)`,
                  `Vào Phòng thi Lên trình ${examTargetLevel} → ${nextAfterPass} (15 câu)`,
                )}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateSection("today")}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#3F6A58]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {t("Continue Learning to Unlock", "Học tiếp để mở khóa Kỳ thi Lên trình")}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-xs font-semibold text-[var(--text-secondary)] opacity-70"
                >
                  <Lock className="h-3.5 w-3.5" />
                  {t("Exam Locked", "Chưa mở khóa")}
                </button>
              </>
            )}
          </div>
        </div>

        {/* ================================================================ */}
        {/* SECONDARY SECTION: BÀI KIỂM TRA BỔ TRỢ (Tách rõ khỏi Thi lên trình) */}
        {/* ================================================================ */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs sm:p-6">
          <div>
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
              {t("Practice Checks & Quick Assessments", "Bài kiểm tra bổ trợ & Luyện nhanh")}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t(
                "Always unlocked — take these anytime to test retention, skip familiar topics, or verify Speaking.",
                "Luôn mở tự do — làm bất cứ lúc nào để kiểm tra độ nhớ, vượt nhanh chủ điểm hoặc bổ sung kỹ năng Nói.",
              )}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <button
              type="button"
              onClick={() =>
                setExamConfig({ examType: "WEEKLY_CHECK", targetLevel: masteryGate.level })
              }
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-[#6B9D89]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Clock className="h-4 w-4 text-[#5E5696]" />
                  <span className="rounded-full bg-[#5E5696]/15 px-2 py-0.5 text-[10px] font-bold text-[#5E5696] dark:text-[#C5C1F0]">
                    10 {t("Qs", "câu")}
                  </span>
                </div>
                <div className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
                  {t("Weekly Checkup", "Kiểm tra hàng tuần")}
                </div>
                <div className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t("2 items per skill to verify long-term memory", "2 câu mỗi kỹ năng để kiểm tra độ nhớ dài hạn")}
                </div>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#4E7E6A] dark:text-[#8EC5AE]">
                {t("Start", "Làm ngay")} <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setExamConfig({ examType: "CHALLENGE", targetLevel: masteryGate.level })
              }
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-[#6B9D89]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                    {t("Fast-Track", "Vượt nhanh")}
                  </span>
                </div>
                <div className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
                  {t("Fast-Track Challenge", "Thử thách vượt nhanh")}
                </div>
                <div className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t("Skip topics you already know well", "Vượt nhanh chủ điểm nếu bạn đã nắm chắc")}
                </div>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#4E7E6A] dark:text-[#8EC5AE]">
                {t("Start", "Thử sức")} <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setExamConfig({
                  examType: "SUPPLEMENTAL_SPEAKING",
                  targetLevel: masteryGate.level,
                })
              }
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-[#6B9D89]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Mic className="h-4 w-4 text-[#4E7E6A]" />
                  <span className="rounded-full bg-[#6B9D89]/20 px-2 py-0.5 text-[10px] font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
                    Voice
                  </span>
                </div>
                <div className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
                  {t("Speaking Verification", "Kiểm tra kỹ năng Nói")}
                </div>
                <div className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t("Complete Speaking verification with mic", "Bổ sung phần Nói khi bạn có micro")}
                </div>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#4E7E6A] dark:text-[#8EC5AE]">
                {t("Start", "Kiểm tra Nói")} <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <FileBarChart2 className="h-4 w-4 text-[#5E5696]" />
              {t("Learning Progress Report", "Báo cáo tổng kết chặng học")}
            </div>
            <button
              type="button"
              onClick={() => setShowGraduation((v) => !v)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#6B9D89]"
            >
              {showGraduation ? t("Hide", "Ẩn") : t("View Report", "Xem báo cáo")}
            </button>
          </div>

          {showGraduation && (
            <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
              {graduationQuery.isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#4E7E6A]" />
              ) : graduationQuery.data ? (
                <div className="space-y-4">
                  <p className="text-sm text-[var(--text-secondary)]">
                    {graduationQuery.data.summaryVi}
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {Object.entries(graduationQuery.data.skillAverages).map(
                      ([sk, avg]) => (
                        <div
                          key={sk}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                        >
                          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                            {skillName(sk)}
                          </div>
                          <div className="mt-1 text-lg font-bold text-[var(--text-primary)]">
                            {avg}%
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // SECTION 4: SỔ LỖI & ÔN TẬP (Redesigned structured cards + TTS + FSRS)
  // ============================================================================
  const mistakes = mistakesQuery.data ?? [];
  const dueReviews = reviewsQuery.data ?? [];
  const activeMistakeTotal = mistakes.filter((m) => m.status !== "MASTERED").length;
  const masteredMistakeTotal = mistakes.filter((m) => m.status === "MASTERED").length;

  const parseMistakeCard = (raw: string | null | undefined) => {
    if (!raw) return { corrected: null, natural: null, detail: null };
    let text = raw.trim();
    // If legacy DB row was truncated mid-sentence at 600 chars, trim cleanly to last sentence boundary
    if (text.length >= 580 && !/[.!?…”"]$/.test(text)) {
      const lastBoundary = Math.max(
        text.lastIndexOf("."),
        text.lastIndexOf("!"),
        text.lastIndexOf("?"),
      );
      if (lastBoundary > 120) {
        text = text.slice(0, lastBoundary + 1);
      }
    }

    let corrected: string | null = null;
    let natural: string | null = null;
    let detail = text;

    const corrMatch = detail.match(
      /\*\*Câu đã sửa:\*\*\s*([\s\S]*?)(?=\*\*Cách nói tự nhiên hơn:\*\*|\n|$)/i,
    );
    if (corrMatch?.[1]) {
      corrected = corrMatch[1].trim().replace(/\.+$/, "") + ".";
      detail = detail.replace(corrMatch[0], "").trim();
    }

    const natMatch = detail.match(
      /\*\*Cách nói tự nhiên hơn:\*\*\s*([\s\S]*?)(?=\n|Câu của bạn|Lỗi chính|Giải thích|$)/i,
    );
    if (natMatch?.[1]) {
      // Split at first Vietnamese explanation marker if they were on the same line
      const rawNat = natMatch[1].trim();
      const splitIdx = rawNat.search(
        /\.\s+(?:Câu của bạn|Lỗi|Chú ý|Trong câu|Bạn cần|1\)|Thì:|Mạo từ:)/,
      );
      if (splitIdx > 0) {
        natural = rawNat.slice(0, splitIdx + 1).trim();
        detail = rawNat.slice(splitIdx + 1).trim() + (detail.replace(natMatch[0], "").trim() ? "\n" + detail.replace(natMatch[0], "").trim() : "");
      } else {
        natural = rawNat;
        detail = detail.replace(natMatch[0], "").trim();
      }
    }

    return {
      corrected,
      natural,
      detail: detail.replace(/^\s*\n+/, "").trim() || null,
    };
  };

  const mistakeStatusMeta = (status: string) => {
    if (status === "MASTERED") {
      return {
        label: t("Fixed", "Đã khắc phục"),
        cls: "bg-[#6B9D89]/20 text-[#3E6A58] dark:text-[#8EC5AE]",
      };
    }
    if (status === "REVIEWING" || status === "FIXED_IN_SESSION") {
      return {
        label: t("In Review", "Đang củng cố"),
        cls: "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300",
      };
    }
    return {
      label: t("Needs Fix", "Cần sửa"),
      cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
    };
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      {errorBanner}

      {/* Compact Top Overview Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            {t("Active Mistakes", "Lỗi đang theo dõi")}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {activeMistakeTotal}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            {t("Fixed & Mastered", "Đã khắc phục")}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#4E7E6A] dark:text-[#8EC5AE]">
            {masteredMistakeTotal}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            {t("Due Reviews Today", "Bài ôn hôm nay")}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#5E5696] dark:text-[#C5C1F0]">
            {dueReviews.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT (7 cols): Structured Mistake Notebook */}
        <div className="space-y-3.5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t("Smart Mistake Notebook", "Sổ tay lỗi hay mắc")}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t(
                  "Compare your sentence against native phrasing and listen to reinforce correct patterns.",
                  "So sánh câu bạn viết với cách nói bản xứ và bấm loa nghe lại để nhớ chuẩn.",
                )}
              </p>
            </div>
          </div>

          {mistakesQuery.isLoading ? (
            <div className="flex min-h-[160px] items-center justify-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              <Loader2 className="h-5 w-5 animate-spin text-[#4E7E6A]" />
            </div>
          ) : mistakes.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[#4E7E6A]" />
              <div className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                {t("No mistakes recorded yet!", "Chưa có lỗi nào được ghi nhận!")}
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {t(
                  "Keep practicing — Luma will automatically save any recurring grammar or usage slips here.",
                  "Bạn đang làm rất tốt! Khi có lỗi ngữ pháp hoặc dùng từ lặp lại, Luma sẽ tự động ghi chú tại đây.",
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {mistakes.map((m) => {
                const parsed = parseMistakeCard(m.explanationVi);
                const st = mistakeStatusMeta(m.status);
                const hasReadableSample =
                  Boolean(m.lastWrongSample) &&
                  !/^\d+$/.test((m.lastWrongSample ?? "").trim());

                return (
                  <div
                    key={m.id}
                    className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs transition hover:border-[#6B9D89]/50"
                  >
                    {/* Header row */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                          {m.conceptTitleVi ||
                            m.conceptCode
                              .replace(/^concept:/, "")
                              .replace(/-/g, " ")}
                        </h3>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {t("Last seen:", "Gặp gần nhất:")}{" "}
                          {m.lastSeenAt.slice(0, 10)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          ×{m.occurrences}
                        </span>
                      </div>
                    </div>

                    {/* Visual comparison boxes */}
                    <div className="mt-3.5 space-y-2 text-xs">
                      {hasReadableSample && (
                        <div className="rounded-2xl border border-rose-200/60 bg-rose-50/50 px-3.5 py-2.5 dark:border-rose-900/40 dark:bg-rose-950/20">
                          <div className="text-[10.5px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                            ✗ {t("Your previous answer", "Câu bạn đã viết")}
                          </div>
                          <div className="mt-0.5 text-[var(--text-primary)] line-through decoration-rose-400/70">
                            {m.lastWrongSample}
                          </div>
                        </div>
                      )}

                      {parsed.corrected && (
                        <div className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#6B9D89]/40 bg-[#6B9D89]/10 px-3.5 py-2.5">
                          <div>
                            <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#3E6A58] dark:text-[#8EC5AE]">
                              ✓ {t("Corrected sentence", "Câu sửa chuẩn")}
                            </div>
                            <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                              {parsed.corrected}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => speakText(parsed.corrected!, 0.95)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#4E7E6A]/15 text-[#3E6A58] hover:bg-[#4E7E6A]/25 dark:text-[#8EC5AE]"
                            title={t("Listen", "Nghe phát âm")}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      {parsed.natural && (
                        <div className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#A6A1D9]/40 bg-[#A6A1D9]/12 px-3.5 py-2.5">
                          <div>
                            <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#5E5696] dark:text-[#C5C1F0]">
                              ✨ {t("More natural phrasing", "Cách nói bản xứ tự nhiên")}
                            </div>
                            <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                              {parsed.natural}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => speakText(parsed.natural!, 0.95)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#5E5696]/15 text-[#5E5696] hover:bg-[#5E5696]/25 dark:text-[#C5C1F0]"
                            title={t("Listen", "Nghe phát âm")}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      {parsed.detail && (
                        <div className="rounded-2xl bg-[var(--bg-surface)] px-3.5 py-3 leading-relaxed text-[var(--text-secondary)]">
                          <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-[var(--text-primary)]">
                            💡 {t("Why & How to fix", "Giải thích từ Gia sư Luma")}
                          </div>
                          <CoachMarkdown text={parsed.detail} />
                        </div>
                      )}
                    </div>

                    {/* Action footer */}
                    <div className="mt-3.5 flex items-center justify-end border-t border-[var(--border-subtle)] pt-3">
                      <button
                        type="button"
                        disabled={startSessionMutation.isPending}
                        onClick={() =>
                          startSessionMutation.mutate({ preferredLessonType: "REVIEW" })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#3F6A58] disabled:opacity-50"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        {t("Practice Now", "Luyện sửa lỗi ngay")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT (5 cols): FSRS Spaced Repetition Queue */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t("Due Reviews Today", "Bài ôn tập hôm nay")}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t(
                  "FSRS schedules each topic right before you forget.",
                  "Thuật toán FSRS nhắc ôn đúng lúc sắp quên giúp nhớ lâu gấp nhiều lần.",
                )}
              </p>
            </div>
          </div>

          {reviewsQuery.isLoading ? (
            <div className="flex min-h-[140px] items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[#4E7E6A]" />
            </div>
          ) : dueReviews.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-[#6B9D89]/30 bg-[#6B9D89]/8 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6B9D89]/20 text-[#4E7E6A]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                {t("You are all caught up today!", "Hôm nay bạn đã ôn xong hết rồi!")}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {t(
                  "No topics are overdue right now. Ready to learn a new lesson or strengthen your mistakes?",
                  "Hiện không có chủ điểm nào sắp quên. Bạn có thể học tiếp bài mới để tăng tiến độ lên cấp!",
                )}
              </p>
              <button
                type="button"
                disabled={startSessionMutation.isPending}
                onClick={() => startSessionMutation.mutate(undefined)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-bold text-white hover:bg-[#3F6A58] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("Start New Lesson", "Học bài mới ngay")}
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {dueReviews.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs transition hover:border-[#6B9D89]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#6B9D89]/15 text-[#4E7E6A]">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[var(--text-primary)]">
                        {r.targetTitleVi ||
                          r.targetKey.replace(/^(cefr|spec):/, "").replace(/-/g, " ")}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {t(`Reviewed ${r.reps} times`, `Đã ôn ${r.reps} lần`)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSessionMutation.mutate(r.targetKey)}
                    className="shrink-0 rounded-xl bg-[#4E7E6A] px-3.5 py-2 font-bold text-white hover:bg-[#3F6A58]"
                  >
                    {t("Review", "Ôn ngay")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
