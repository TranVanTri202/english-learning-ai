"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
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

interface CoachStudioScreenProps {
  lang: "en" | "vi";
  onSwitchToFreeStudy?: () => void;
}

type StudioView = "roadmap" | "placement" | "session" | "exam" | "mistakes" | "graduation";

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
  UNVERIFIED: { vi: "Chưa xác thực", en: "Unverified" },
  PARTIALLY_VERIFIED: { vi: "Xác thực một phần (Không Micro)", en: "Partially Verified" },
  FULLY_VERIFIED: { vi: "Đã xác thực đầy đủ", en: "Fully Verified" },
};

export function CoachStudioScreen({
  lang,
  onSwitchToFreeStudy,
}: CoachStudioScreenProps) {
  const t = (en: string, vi: string) => (lang === "vi" ? vi : en);
  const queryClient = useQueryClient();

  const [view, setView] = useState<StudioView>("roadmap");
  const [levelFilter, setLevelFilter] = useState<CefrLevel | "ALL">("ALL");
  const [skillFilter, setSkillFilter] = useState<CoachSkillDto | "ALL">("ALL");
  const [activeSession, setActiveSession] = useState<CoachSessionDto | null>(null);
  const [examConfig, setExamConfig] = useState<{
    examType: "LEVEL_UP" | "CHALLENGE" | "WEEKLY_CHECK" | "SUPPLEMENTAL_SPEAKING";
    targetLevel: CefrLevel;
  }>({ examType: "LEVEL_UP", targetLevel: "A1" });
  const [actionError, setActionError] = useState<string | null>(null);

  const roadmapQuery = useQuery({
    queryKey: ["coach-v3-roadmap"],
    queryFn: () => apiClient.getCoachRoadmap(),
  });

  const mistakesQuery = useQuery({
    queryKey: ["coach-v3-mistakes"],
    queryFn: () => apiClient.listCoachMistakes(),
    enabled: view === "mistakes",
  });

  const reviewsQuery = useQuery({
    queryKey: ["coach-v3-due-reviews"],
    queryFn: () => apiClient.listCoachDueReviews(),
    enabled: view === "mistakes",
  });

  const graduationQuery = useQuery({
    queryKey: ["coach-v3-graduation"],
    queryFn: () => apiClient.getCoachGraduationReport(),
    enabled: view === "graduation",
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

  const modeMutation = useMutation({
    mutationFn: (mode: "GUIDED" | "FREE") =>
      apiClient.updateCoachProfile({ mode }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["coach-v3-roadmap"] });
      if (updated.mode === "FREE" && onSwitchToFreeStudy) {
        onSwitchToFreeStudy();
      }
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
      setView("session");
    },
    onError: (err) => {
      setActionError(
        err instanceof Error
          ? err.message
          : t("Could not start session", "Không thể khởi tạo phiên học"),
      );
    },
  });

  const refreshRoadmap = () => {
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-roadmap"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-mistakes"] });
    void queryClient.invalidateQueries({ queryKey: ["coach-v3-due-reviews"] });
  };

  if (roadmapQuery.isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#4E7E6A]" />
      </div>
    );
  }

  if (roadmapQuery.isError || !roadmapQuery.data) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
        <h3 className="mt-3 text-base font-bold text-[var(--text-primary)]">
          {t("Coach Studio could not load", "Chưa tải được Luma Coach Studio")}
        </h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {roadmapQuery.error instanceof Error
            ? roadmapQuery.error.message
            : t("Make sure the A1–A2 curriculum is seeded.", "Hãy đảm bảo giáo trình A1–A2 đã được seed trên server.")}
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

  const filteredCompetencies = roadmap.competencies.filter((c) => {
    if (levelFilter !== "ALL" && c.cefrLevel !== levelFilter) return false;
    if (skillFilter !== "ALL" && c.skill !== skillFilter) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      {/* Studio Top Header + Guided/Free Study Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#6B9D89]/15 px-3 py-1 text-xs font-semibold text-[#4E7E6A] dark:text-[#8EC5AE]">
            <Sparkles className="h-3.5 w-3.5" />
            Luma Coach Studio v3.1 · {roadmap.curriculumVersion}
          </div>
          <h1 className="mt-2 text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            {t("Mastery-Based CEFR Roadmap (A1–A2)", "Lộ trình Làm chủ Năng lực CEFR (A1–A2)")}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t("Verified:", "Đã xác thực:")} <strong>{profile.verifiedLevel}</strong> ·{" "}
            {t("Learning:", "Đang học:")} <strong>{profile.learningLevel}</strong> ·{" "}
            {t("Target:", "Mục tiêu:")} <strong>{profile.targetLevel}</strong> ·{" "}
            <span>
              {lang === "vi"
                ? (VERIFICATION_LABELS[profile.verificationStatus]?.vi ?? profile.verificationStatus)
                : (VERIFICATION_LABELS[profile.verificationStatus]?.en ?? profile.verificationStatus)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setView("placement")}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[#6B9D89]"
          >
            <Compass className="h-3.5 w-3.5 text-[#5E5696]" />
            {profile.verificationStatus === "UNVERIFIED"
              ? t("Start Placement", "Đánh giá đầu vào")
              : t("Retake Placement", "Đánh giá lại")}
          </button>

          <button
            type="button"
            disabled={modeMutation.isPending}
            onClick={() =>
              modeMutation.mutate(profile.mode === "GUIDED" ? "FREE" : "GUIDED")
            }
            className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition ${
              profile.mode === "FREE"
                ? "border-[#4E7E6A] bg-[#6B9D89]/15 text-[#3E6A58] dark:text-[#8EC5AE]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {profile.mode === "GUIDED"
              ? t("Switch to Free Study", "Chuyển sang Tự học tự do")
              : t("Enable Guided Coach Mode", "Bật lại chế độ Guided Coach")}
          </button>
        </div>
      </div>

      {/* Global error banner visible on every sub-tab */}
      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold underline"
          >
            {t("Dismiss", "Đóng")}
          </button>
        </div>
      )}

      {/* Sub-navigation bar */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "roadmap", en: "Roadmap Hub", vi: "Lộ trình & Mastery" },
            { id: "session", en: "Learning Session", vi: "Phiên luyện tập" },
            { id: "exam", en: "Exam Room", vi: "Phòng thi CEFR" },
            {
              id: "mistakes",
              en: `Mistakes (${roadmap.activeMistakeCount}) & Reviews (${roadmap.dueReviewCount})`,
              vi: `Sổ lỗi (${roadmap.activeMistakeCount}) & Ôn FSRS (${roadmap.dueReviewCount})`,
            },
            {
              id: "graduation",
              en: "Graduation Report",
              vi: "Báo cáo tốt nghiệp chặng",
            },
          ] as Array<{ id: StudioView; en: string; vi: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setView(tab.id)}
            className={`rounded-2xl px-4 py-2 text-xs font-semibold transition ${
              view === tab.id
                ? "bg-[#4E7E6A] text-white shadow-sm"
                : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {lang === "vi" ? tab.vi : tab.en}
          </button>
        ))}
      </div>

      {/* Track Switcher (CEFR Core A1-C2 + 4 Specialized Tracks) */}
      <div className="flex flex-wrap items-center gap-2">
        {TRACK_OPTIONS.map((tr) => (
          <button
            key={tr.code}
            type="button"
            disabled={trackMutation.isPending}
            onClick={() => trackMutation.mutate(tr.code)}
            className={`rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition ${
              roadmap.curriculumCode === tr.code
                ? "bg-[#5E5696] text-white shadow-sm"
                : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {lang === "vi" ? tr.vi : tr.en}
          </button>
        ))}
      </div>

      {/* VIEW: STAGE GRADUATION REPORT */}
      {view === "graduation" && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
          {graduationQuery.isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#4E7E6A]" />
          ) : graduationQuery.data ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {t("Stage Graduation Report", "Báo cáo Tốt nghiệp Chặng")} ·{" "}
                  {graduationQuery.data.curriculumCode} ({graduationQuery.data.curriculumVersion})
                </h2>
                <span className="rounded-full bg-[#6B9D89]/20 px-3 py-1 text-xs font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
                  {graduationQuery.data.completionPct}% {t("Complete", "Hoàn thành")}
                </span>
              </div>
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
                        {lang === "vi"
                          ? (SKILL_LABELS[sk]?.vi ?? sk)
                          : (SKILL_LABELS[sk]?.en ?? sk)}
                      </div>
                      <div className="mt-1 text-lg font-bold text-[var(--text-primary)]">
                        {avg}%
                      </div>
                    </div>
                  ),
                )}
              </div>
              <div className="pt-2">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t("Recommended Specialized Tracks:", "Gợi ý Lộ trình Chuyên sâu tiếp theo:")}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {graduationQuery.data.recommendedNextTracks.map((nt) => (
                    <button
                      key={nt.code}
                      type="button"
                      onClick={() => {
                        trackMutation.mutate(nt.code);
                        setView("roadmap");
                      }}
                      className="rounded-xl border border-[#4E7E6A]/40 bg-[#6B9D89]/10 px-3 py-1.5 text-xs font-semibold text-[#3E6A58] hover:bg-[#6B9D89]/20 dark:text-[#8EC5AE]"
                    >
                      {lang === "vi" ? nt.titleVi : nt.titleEn}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* VIEW: PLACEMENT */}
      {view === "placement" && (
        <CoachPlacementView
          lang={lang}
          onCompleted={() => {
            refreshRoadmap();
            setView("roadmap");
          }}
          onCancel={() => setView("roadmap")}
        />
      )}

      {/* VIEW: ACTIVE LEARNING SESSION */}
      {view === "session" && (
        <>
          {activeSession ? (
            <CoachSessionPlayer
              key={activeSession.id}
              lang={lang}
              session={activeSession}
              onSessionUpdated={(s) => setActiveSession(s)}
              onSessionFinished={() => {
                refreshRoadmap();
                setActiveSession(null);
                setView("roadmap");
              }}
            />
          ) : (
            <div className="mx-auto max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
              <BookOpenCheck className="mx-auto h-10 w-10 text-[#4E7E6A]" />
              <h3 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
                {t("Ready for your next adaptive lesson?", "Sẵn sàng cho bài học thích ứng tiếp theo?")}
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {t(
                  "Luma Coach picks the highest-priority competency or due review automatically — unlimited study sessions.",
                  "Luma Coach tự động chọn năng lực ưu tiên cao nhất hoặc bài ôn FSRS đến hạn — học tiếp không giới hạn.",
                )}
              </p>
              <button
                type="button"
                disabled={startSessionMutation.isPending}
                onClick={() => startSessionMutation.mutate(undefined)}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#4E7E6A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3F6A58] disabled:opacity-50"
              >
                {startSessionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {t("Start Next Adaptive Lesson", "Bắt đầu bài học tiếp theo")}
              </button>
            </div>
          )}
        </>
      )}

      {/* VIEW: EXAM ROOM */}
      {view === "exam" && (
        <CoachExamRoom
          key={`${examConfig.examType}-${examConfig.targetLevel}`}
          lang={lang}
          targetLevel={examConfig.targetLevel || masteryGate.level}
          examType={examConfig.examType}
          hasMicrophone={profile.hasMicrophone}
          onFinished={() => {
            refreshRoadmap();
            setView("roadmap");
          }}
          onCancel={() => setView("roadmap")}
        />
      )}

      {/* VIEW: MISTAKE BANK & DUE FSRS REVIEWS */}
      {view === "mistakes" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {t("Concept Mistake Bank", "Sổ lỗi khái niệm (Error Bank)")}
            </h3>
            {mistakesQuery.isLoading ? (
              <Loader2 className="mt-4 h-5 w-5 animate-spin text-[#4E7E6A]" />
            ) : (mistakesQuery.data ?? []).length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-secondary)]">
                {t("No active concept mistakes tracked yet.", "Chưa có lỗi khái niệm nào được ghi nhận.")}
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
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

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {t("FSRS Due Reviews", "Lịch ôn tập FSRS đến hạn")}
            </h3>
            {reviewsQuery.isLoading ? (
              <Loader2 className="mt-4 h-5 w-5 animate-spin text-[#4E7E6A]" />
            ) : (reviewsQuery.data ?? []).length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-secondary)]">
                {t("You are all caught up on spaced repetition reviews!", "Bạn đã hoàn thành hết các bài ôn FSRS đến hạn!")}
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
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
      )}

      {/* VIEW: ROADMAP & MASTERY HUB */}
      {view === "roadmap" && (
        <>
          {/* Mastery Gate Hero Card */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <ShieldCheck className="h-5 w-5 text-[#4E7E6A]" />
                  {t(
                    `CEFR ${masteryGate.level} Mastery Gate`,
                    `Cổng Mastery lên cấp CEFR ${masteryGate.level}`,
                  )}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    masteryGate.readyForLevelUpExam
                      ? "bg-[#6B9D89]/20 text-[#3E6A58] dark:text-[#8EC5AE]"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                  }`}
                >
                  {masteryGate.readyForLevelUpExam
                    ? t("Unlocked — Ready for Exam", "Đã mở khóa — Sẵn sàng thi")
                    : t("In Progress", "Đang tích lũy Mastery")}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)]">
                  <span>
                    {t("Weighted Core Coverage", "Tỷ lệ phủ CORE có trọng số")}
                  </span>
                  <strong>{masteryGate.weightedCoveragePct}%</strong>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  <div
                    className="h-full rounded-full bg-[#4E7E6A] transition-all"
                    style={{ width: `${Math.min(100, masteryGate.weightedCoveragePct)}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
                <span>
                  CRITICAL:{" "}
                  <strong className="text-[var(--text-primary)]">
                    {masteryGate.criticalMasteredCount}/{masteryGate.criticalTotalCount}
                  </strong>
                </span>
                {masteryGate.weakestSkill && (
                  <span>
                    {t("Weakest skill:", "Kỹ năng cần ưu tiên:")}{" "}
                    <strong className="text-[var(--text-primary)]">
                      {lang === "vi"
                        ? (SKILL_LABELS[masteryGate.weakestSkill]?.vi ?? masteryGate.weakestSkill)
                        : (SKILL_LABELS[masteryGate.weakestSkill]?.en ?? masteryGate.weakestSkill)}
                    </strong>
                  </span>
                )}
              </div>

              {roadmap.pendingVoiceCompetencyCodes.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-600/30 dark:bg-amber-950/30 dark:text-amber-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Mic className="h-4 w-4" />
                    {t(
                      `${roadmap.pendingVoiceCompetencyCodes.length} Voice Speaking competency(ies) pending verification.`,
                      `Còn ${roadmap.pendingVoiceCompetencyCodes.length} năng lực Nói chờ bổ sung micro.`,
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setExamConfig({
                        examType: "SUPPLEMENTAL_SPEAKING",
                        targetLevel: masteryGate.level,
                      });
                      setView("exam");
                    }}
                    className="rounded-xl bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
                  >
                    {t("Verify Speaking", "Bổ sung phần Nói")}
                  </button>
                </div>
              )}
            </div>

            {/* Quick Actions Card */}
            <div className="flex flex-col justify-between gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {t("Next Recommended Action", "Bước học tiếp theo")}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {t(
                    "Study continuously at your own pace with zero daily lockouts.",
                    "Học liên tục không giới hạn theo đúng năng lực thực tế của bạn.",
                  )}
                </p>
              </div>

              {actionError && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {actionError}
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={startSessionMutation.isPending}
                  onClick={() => startSessionMutation.mutate(undefined)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3F6A58] disabled:opacity-50"
                >
                  {startSessionMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  {t("Start Next Lesson", "Học bài tiếp theo")}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExamConfig({
                      examType: "WEEKLY_CHECK",
                      targetLevel: masteryGate.level,
                    });
                    setView("exam");
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[#6B9D89]"
                >
                  <Clock className="h-3.5 w-3.5 text-[#5E5696]" />
                  {t("Weekly Progress Check", "Kiểm tra tiến độ hàng tuần")}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExamConfig({
                      examType: "LEVEL_UP",
                      targetLevel: masteryGate.level,
                    });
                    setView("exam");
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#4E7E6A] px-4 py-2 text-xs font-semibold text-[#4E7E6A] hover:bg-[#6B9D89]/10 dark:text-[#8EC5AE]"
                >
                  <Award className="h-4 w-4" />
                  {t(`Take ${masteryGate.level} Level-Up Exam`, `Thi lên cấp CEFR ${masteryGate.level}`)}
                </button>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", ...roadmap.supportedLevels] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  levelFilter === lvl
                    ? "bg-[#4E7E6A] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                }`}
              >
                {lvl === "ALL" ? t("All Levels", "Tất cả cấp độ") : `CEFR ${lvl}`}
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
                    : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                }`}
              >
                {sk === "ALL"
                  ? t("All 5 Skills", "Đủ 5 kỹ năng")
                  : lang === "vi"
                    ? (SKILL_LABELS[sk]?.vi ?? sk)
                    : (SKILL_LABELS[sk]?.en ?? sk)}
              </button>
            ))}
          </div>

          {/* Competency Cards Grid */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredCompetencies.map((comp) => (
              <div
                key={comp.code}
                className="flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition hover:border-[#6B9D89]/60"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#5E5696] dark:text-[#C5C1F0]">
                      {comp.cefrLevel} ·{" "}
                      {lang === "vi"
                        ? (SKILL_LABELS[comp.skill]?.vi ?? comp.skill)
                        : (SKILL_LABELS[comp.skill]?.en ?? comp.skill)}{" "}
                      · {comp.tier}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        STATUS_BADGE[comp.status] ?? STATUS_BADGE.NOT_STARTED
                      }`}
                    >
                      {lang === "vi"
                        ? (STATUS_LABELS[comp.status]?.vi ?? comp.status)
                        : (STATUS_LABELS[comp.status]?.en ?? comp.status)}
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
        </>
      )}
    </div>
  );
}
