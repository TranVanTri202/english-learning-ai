"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Compass,
  FileBarChart2,
  Loader2,
  Lock,
  Mic,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  CefrLevel,
  CoachSessionDto,
  CoachSkillDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { CoachExamRoom } from "./coach-exam-room";
import { CoachPlacementView } from "./coach-placement-view";
import { CoachSessionPlayer } from "./coach-session-player";

export type CoachStudioSection = "today" | "roadmap" | "exam" | "mistakes";

interface CoachStudioScreenProps {
  lang: "en" | "vi";
  section: CoachStudioSection;
  onNavigateSection: (next: CoachStudioSection) => void;
}

const TRACK_OPTIONS = [
  { code: "cefr-core", vi: "CEFR Lõi (A1–C2)", en: "CEFR Core (A1–C2)" },
  { code: "spec-toeic", vi: "TOEIC (Part 1–7)", en: "TOEIC Mastery" },
  { code: "spec-workplace", vi: "Công sở & Đàm phán", en: "Workplace" },
  { code: "spec-communication", vi: "Giao tiếp thực chiến", en: "Communication" },
  { code: "spec-academic", vi: "Học thuật / IELTS", en: "Academic" },
];

const STATUS_BADGE: Record<string, string> = {
  MASTERED: "bg-[#6B9D89]/20 text-[#3E6A58] dark:text-[#8EC5AE]",
  PROVISIONAL_MASTERED: "bg-[#A6A1D9]/25 text-[#5E5696] dark:text-[#C5C1F0]",
  LEARNING: "bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  REVIEWING: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  RELAPSED: "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
  NEEDS_REVIEW: "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
  NOT_STARTED: "bg-[var(--bg-surface)] text-[var(--text-secondary)]",
};

const SKILL_LABELS: Record<string, { vi: string; en: string }> = {
  grammarVocab: { vi: "Ngữ pháp & Từ vựng", en: "Grammar & Vocab" },
  listening: { vi: "Nghe", en: "Listening" },
  reading: { vi: "Đọc", en: "Reading" },
  writing: { vi: "Viết", en: "Writing" },
  speaking: { vi: "Nói", en: "Speaking" },
};

const STATUS_LABELS: Record<string, { vi: string; en: string }> = {
  NOT_STARTED: { vi: "Chưa học", en: "Not started" },
  LEARNING: { vi: "Đang học", en: "Learning" },
  PROVISIONAL_MASTERED: { vi: "Tạm đạt", en: "Provisional" },
  REVIEWING: { vi: "Đang ôn", en: "Reviewing" },
  MASTERED: { vi: "Thành thạo", en: "Mastered" },
  RELAPSED: { vi: "Cần ôn lại", en: "Relapsed" },
  NEEDS_REVIEW: { vi: "Cần củng cố", en: "Needs review" },
};

const VERIFICATION_LABELS: Record<string, { vi: string; en: string }> = {
  UNVERIFIED: { vi: "Chưa đánh giá đầu vào", en: "Not placed yet" },
  PARTIALLY_VERIFIED: { vi: "Xác thực một phần (Không Micro)", en: "Partially Verified" },
  FULLY_VERIFIED: { vi: "Đã xác thực đầy đủ", en: "Fully Verified" },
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
  const [activeSession, setActiveSession] = useState<CoachSessionDto | null>(null);
  const [placementOpen, setPlacementOpen] = useState(false);
  const [showGraduation, setShowGraduation] = useState(false);
  const [examConfig, setExamConfig] = useState<{
    examType: "LEVEL_UP" | "CHALLENGE" | "WEEKLY_CHECK" | "SUPPLEMENTAL_SPEAKING";
    targetLevel: CefrLevel;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const roadmapQuery = useQuery({
    queryKey: ["coach-v3-roadmap"],
    queryFn: () => apiClient.getCoachRoadmap(),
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
      void queryClient.invalidateQueries({ queryKey: ["coach-v3-roadmap"] });
      void queryClient.invalidateQueries({ queryKey: ["coach-v3-graduation"] });
    },
  });

  const startSessionMutation = useMutation({
    mutationFn: (focusCompetencyCode?: string) =>
      apiClient.createNextCoachSession({
        idempotencyKey: `sess-${focusCompetencyCode ?? "auto"}-${Date.now()}`,
        focusCompetencyCode,
      }),
    onSuccess: (sess) => {
      setActionError(null);
      setActiveSession(sess);
    },
    onError: (err) => {
      setActionError(
        err instanceof Error
          ? err.message
          : t("Could not start session", "Không thể khởi tạo phiên học"),
      );
    },
  });

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-roadmap"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-mistakes"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-due-reviews"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-graduation"] });
  };

  const skillName = (sk: string) =>
    lang === "vi" ? (SKILL_LABELS[sk]?.vi ?? sk) : (SKILL_LABELS[sk]?.en ?? sk);
  const statusName = (st: string) =>
    lang === "vi" ? (STATUS_LABELS[st]?.vi ?? st) : (STATUS_LABELS[st]?.en ?? st);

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
          {t("Could not load AI 1-on-1 Coach", "Chưa tải được dữ liệu AI Kèm 1-1")}
        </h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {roadmapQuery.error instanceof Error ? roadmapQuery.error.message : ""}
        </p>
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

  // Full-focus overlays: Active Learning Session or Placement Flow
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
        />
      </div>
    );
  }

  if (placementOpen) {
    return (
      <div className="pb-12">
        <CoachPlacementView
          lang={lang}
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
  // SECTION 1: HỌC HÔM NAY (Clean, uncluttered single-focus home for AI 1-on-1)
  // ============================================================================
  if (section === "today") {
    const isUnverified = profile.verificationStatus === "UNVERIFIED";
    const nextComp =
      roadmap.competencies.find(
        (c) =>
          c.cefrLevel === profile.learningLevel &&
          c.unlocked &&
          c.status !== "MASTERED",
      ) ?? roadmap.competencies[0];

    return (
      <div className="mx-auto max-w-3xl space-y-5 pb-12">
        {errorBanner}

        {/* Step 1 Banner if not placed yet */}
        {isUnverified && (
          <div className="rounded-3xl border-2 border-[#6B9D89]/40 bg-gradient-to-br from-[#6B9D89]/10 via-[var(--bg-card)] to-[#A6A1D9]/10 p-6 shadow-sm sm:p-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#4E7E6A]/15 px-3 py-1 text-xs font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
              <Compass className="h-3.5 w-3.5" />
              {t("Step 1 · Recommended First", "Bước 1 · Nên làm trước")}
            </div>
            <h2 className="mt-3 text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">
              {t("Take a 3-Minute Placement Check", "Làm bài test đầu vào (~3 phút)")}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t(
                "AI will measure each of your 5 skills separately and build your exact starting roadmap — you can skip microphone if you're in a quiet place.",
                "AI sẽ đo riêng từng kỹ năng (Nghe, Đọc, Ngữ pháp, Viết, Nói) để xếp đúng trình độ cho bạn — có hỗ trợ chế độ Không Micro nếu bạn đang ở nơi yên tĩnh.",
              )}
            </p>
            <button
              type="button"
              onClick={() => setPlacementOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#4E7E6A] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#3F6A58]"
            >
              <Sparkles className="h-4 w-4" />
              {t("Start Placement Test", "Bắt đầu test đầu vào")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Primary Daily Lesson Focus Card */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6B9D89]/15 px-3 py-1 text-xs font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
              <BookOpenCheck className="h-3.5 w-3.5" />
              {t("Today's AI 1-on-1 Lesson", "Bài học AI chọn cho bạn hôm nay")}
            </span>
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              CEFR {profile.learningLevel} → {profile.targetLevel} ·{" "}
              {lang === "vi"
                ? VERIFICATION_LABELS[profile.verificationStatus]?.vi
                : VERIFICATION_LABELS[profile.verificationStatus]?.en}
            </span>
          </div>

          <h1 className="mt-3 text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">
            {nextComp
              ? lang === "vi"
                ? nextComp.canDoVi
                : nextComp.canDoEn
              : t("Continue your personalized lesson", "Tiếp tục bài học cá nhân hóa")}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {masteryGate.weakestSkill
              ? t(
                  `AI prioritizes ${skillName(masteryGate.weakestSkill)} right now. Each lesson takes ~5 minutes with 3-tier guided hints.`,
                  `AI đang ưu tiên kỹ năng ${skillName(masteryGate.weakestSkill)} cho bạn. Mỗi phiên học khoảng 5 phút, có 3 nấc gợi ý và giảng lại nếu làm sai.`,
                )
              : t(
                  "Each lesson takes ~5 minutes with instant AI feedback.",
                  "Mỗi phiên học khoảng 5 phút, chấm điểm và giải thích tiếng Việt ngay lập tức.",
                )}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={startSessionMutation.isPending}
              onClick={() => startSessionMutation.mutate(undefined)}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#4E7E6A] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#3F6A58] disabled:opacity-50"
            >
              {startSessionMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {t("Start Lesson Now", "Bắt đầu học ngay")}
            </button>

            {!isUnverified && (
              <button
                type="button"
                onClick={() => setPlacementOpen(true)}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {t("Retake Placement", "Làm lại test đầu vào")}
              </button>
            )}
          </div>
        </div>

        {/* Compact 3-stat Progress Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigateSection("exam")}
            className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-left transition hover:border-[#6B9D89]"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>{t(`Level ${masteryGate.level} Mastery`, `Tiến độ lên cấp ${masteryGate.level}`)}</span>
              <ShieldCheck className="h-4 w-4 text-[#4E7E6A]" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
              {masteryGate.weightedCoveragePct}%
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
              <div
                className="h-full rounded-full bg-[#4E7E6A]"
                style={{ width: `${Math.min(100, masteryGate.weightedCoveragePct)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-[#4E7E6A] dark:text-[#8EC5AE]">
              {masteryGate.readyForLevelUpExam
                ? t("Ready for Level-Up Exam →", "Đã mở khóa thi lên cấp →")
                : t("Keep practicing to unlock exam", "Hoàn thành năng lực để mở khóa thi")}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection("mistakes")}
            className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-left transition hover:border-[#A6A1D9]"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>{t("Due FSRS Reviews", "Bài ôn FSRS đến hạn")}</span>
              <Clock className="h-4 w-4 text-[#5E5696]" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
              {roadmap.dueReviewCount}
            </div>
            <div className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              {roadmap.dueReviewCount > 0
                ? t("Tap to review before forgetting →", "Bấm để ôn trước khi quên →")
                : t("All caught up today!", "Hôm nay đã ôn xong hết!")}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection("roadmap")}
            className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-left transition hover:border-[#6B9D89]"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>{t("Active Mistakes", "Lỗi cần sửa")}</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
              {roadmap.activeMistakeCount}
            </div>
            <div className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              {t("View full roadmap & skills →", "Xem toàn bộ lộ trình →")}
            </div>
          </button>
        </div>

        {roadmap.pendingVoiceCompetencyCodes.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-600/30 dark:bg-amber-950/30 dark:text-amber-200">
            <span className="inline-flex items-center gap-2">
              <Mic className="h-4 w-4 shrink-0" />
              {t(
                `${roadmap.pendingVoiceCompetencyCodes.length} Speaking skill(s) pending voice check.`,
                `Bạn còn ${roadmap.pendingVoiceCompetencyCodes.length} kỹ năng Nói chờ bổ sung khi có micro.`,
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
              {t("Verify Speaking", "Bổ sung phần Nói")}
            </button>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // SECTION 2: LỘ TRÌNH CỦA TÔI (Track Switcher + Filtered Competencies)
  // ============================================================================
  if (section === "roadmap") {
    const filteredCompetencies = roadmap.competencies.filter((c) => {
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
                  "Choose CEFR Core (A1–C2) or switch to a Specialized Track anytime.",
                  "Chọn lộ trình nền tảng CEFR (A1–C2) hoặc chuyển sang Chuyên đề bất cứ lúc nào.",
                )}
              </p>
            </div>
            <span className="rounded-full bg-[#6B9D89]/15 px-3 py-1 text-xs font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
              {roadmap.curriculumCode} · {roadmap.curriculumVersion}
            </span>
          </div>

          {/* Track pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {TRACK_OPTIONS.map((tr) => (
              <button
                key={tr.code}
                type="button"
                disabled={trackMutation.isPending}
                onClick={() => trackMutation.mutate(tr.code)}
                className={`rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  roadmap.curriculumCode === tr.code
                    ? "bg-[#5E5696] text-white shadow-sm"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {lang === "vi" ? tr.vi : tr.en}
              </button>
            ))}
          </div>

          {/* Level & Skill Filters */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
            {(["ALL", ...roadmap.supportedLevels] as const).map((lvl) => (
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

        {/* Competency Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredCompetencies.map((comp) => (
            <div
              key={comp.code}
              className="flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition hover:border-[#6B9D89]/60"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5E5696] dark:text-[#C5C1F0]">
                    {comp.cefrLevel} · {skillName(comp.skill)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE[comp.status] ?? STATUS_BADGE.NOT_STARTED
                    }`}
                  >
                    {statusName(comp.status)}
                  </span>
                </div>
                <h4 className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                  {lang === "vi" ? comp.canDoVi : comp.canDoEn}
                </h4>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {lang === "vi" ? comp.canDoEn : comp.canDoVi}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>Mastery</span>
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
                      ? t("Practice", "Ôn lại")
                      : t("Study", "Học ngay")
                    : t("Locked", "Chưa mở")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================================
  // SECTION 3: PHÒNG THI LÊN TRÌNH & BÁO CÁO TỐT NGHIỆP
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

    return (
      <div className="mx-auto max-w-4xl space-y-5 pb-12">
        {errorBanner}

        {/* Mastery Gate Status */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
              <Award className="h-5 w-5 text-[#4E7E6A]" />
              {t(`CEFR ${masteryGate.level} Exam Center`, `Phòng thi Lên trình CEFR ${masteryGate.level}`)}
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                masteryGate.readyForLevelUpExam
                  ? "bg-[#6B9D89]/20 text-[#3E6A58] dark:text-[#8EC5AE]"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              }`}
            >
              {masteryGate.readyForLevelUpExam
                ? t("Level-Up Unlocked", "Đã mở khóa Thi lên cấp")
                : t(`Mastery ${masteryGate.weightedCoveragePct}%`, `Đang tích lũy ${masteryGate.weightedCoveragePct}%`)}
            </span>
          </div>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
            <div
              className="h-full rounded-full bg-[#4E7E6A] transition-all"
              style={{ width: `${Math.min(100, masteryGate.weightedCoveragePct)}%` }}
            />
          </div>

          {masteryGate.blockingReasonsVi.length > 0 && (
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              {masteryGate.blockingReasonsVi.join(" · ")}
            </p>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() =>
                setExamConfig({ examType: "LEVEL_UP", targetLevel: masteryGate.level })
              }
              className="flex items-center justify-between rounded-2xl bg-[#4E7E6A] px-5 py-4 text-left text-white transition hover:bg-[#3F6A58]"
            >
              <div>
                <div className="text-sm font-bold">
                  {t(`CEFR ${masteryGate.level} Level-Up Exam`, `Thi lên cấp CEFR ${masteryGate.level}`)}
                </div>
                <div className="mt-0.5 text-xs text-white/80">
                  {t("Isolated exam bank · Promotes verified level", "Ngân hàng đề thi riêng · Nâng trình chính thức")}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() =>
                setExamConfig({ examType: "WEEKLY_CHECK", targetLevel: masteryGate.level })
              }
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 text-left transition hover:border-[#6B9D89]"
            >
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  {t("Weekly Progress Check", "Kiểm tra tiến độ hàng tuần")}
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {t("Quick 5-question checkup across skills", "5 câu kiểm tra nhanh độ nhớ dài hạn")}
                </div>
              </div>
              <Clock className="h-4 w-4 shrink-0 text-[#5E5696]" />
            </button>

            <button
              type="button"
              onClick={() =>
                setExamConfig({ examType: "CHALLENGE", targetLevel: masteryGate.level })
              }
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 text-left transition hover:border-[#6B9D89]"
            >
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  {t("Fast-Track Challenge", "Thử thách vượt chặng")}
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {t("Prove mastery faster when you already know a topic", "Vượt nhanh chủ điểm nếu bạn đã nắm vững")}
                </div>
              </div>
              <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
            </button>

            <button
              type="button"
              onClick={() =>
                setExamConfig({
                  examType: "SUPPLEMENTAL_SPEAKING",
                  targetLevel: masteryGate.level,
                })
              }
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 text-left transition hover:border-[#6B9D89]"
            >
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  {t("Supplemental Voice Speaking", "Thi bổ sung kỹ năng Nói")}
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {t("Upgrade from Partially Verified to Fully Verified", "Nâng cấp từ Xác thực một phần lên Đầy đủ")}
                </div>
              </div>
              <Mic className="h-4 w-4 shrink-0 text-[#4E7E6A]" />
            </button>
          </div>
        </div>

        {/* Toggleable Graduation Report */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <FileBarChart2 className="h-4 w-4 text-[#5E5696]" />
              {t("Stage Graduation Report", "Báo cáo tốt nghiệp chặng")}
            </div>
            <button
              type="button"
              onClick={() => setShowGraduation((v) => !v)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#6B9D89]"
            >
              {showGraduation ? t("Hide Report", "Ẩn báo cáo") : t("View Report", "Xem báo cáo")}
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
  // SECTION 4: SỔ LỖI & ÔN TẬP FSRS
  // ============================================================================
  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      {errorBanner}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-[var(--text-primary)]">
            {t("Concept Mistake Bank", "Sổ lỗi hay mắc (Error Bank)")}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t(
              "Errors detected by AI are tracked until you master them in fresh contexts.",
              "Các lỗi ngữ pháp/từ vựng AI phát hiện được lưu lại để luyện đến khi bạn hết mắc lỗi.",
            )}
          </p>
          {mistakesQuery.isLoading ? (
            <Loader2 className="mt-4 h-5 w-5 animate-spin text-[#4E7E6A]" />
          ) : (mistakesQuery.data ?? []).length === 0 ? (
            <div className="mt-4 rounded-2xl bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)]">
              {t("No active mistakes right now. Great job!", "Hiện chưa có lỗi nào cần sửa. Rất tốt!")}
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {(mistakesQuery.data ?? []).map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text-primary)]">
                      {m.conceptCode}
                    </span>
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                      {m.status} · ×{m.occurrences}
                    </span>
                  </div>
                  {m.explanationVi && (
                    <p className="mt-1.5 text-[var(--text-secondary)]">
                      {m.explanationVi}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-[var(--text-primary)]">
            {t("FSRS Spaced Repetition Due", "Lịch ôn tập FSRS đến hạn")}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t(
              "Review items right before your memory curve drops.",
              "Ôn lại đúng thời điểm trước khi quên để khóa chặt trí nhớ dài hạn.",
            )}
          </p>
          {reviewsQuery.isLoading ? (
            <Loader2 className="mt-4 h-5 w-5 animate-spin text-[#4E7E6A]" />
          ) : (reviewsQuery.data ?? []).length === 0 ? (
            <div className="mt-4 rounded-2xl bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)]">
              {t("All caught up on FSRS reviews!", "Bạn đã hoàn thành hết các bài ôn FSRS đến hạn!")}
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {(reviewsQuery.data ?? []).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">
                      {r.targetKey}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <Clock className="h-3 w-3" />
                      {r.state} · reps {r.reps} · lapses {r.lapses}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSessionMutation.mutate(r.targetKey)}
                    className="rounded-xl bg-[#4E7E6A] px-3 py-1.5 font-semibold text-white hover:bg-[#3F6A58]"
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
