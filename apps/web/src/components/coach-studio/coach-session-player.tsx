"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type {
  CoachHintResponseDto,
  CoachSessionDto,
  CoachSubmitAttemptResponseDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";

interface CoachSessionPlayerProps {
  lang: "en" | "vi";
  session: CoachSessionDto;
  onSessionUpdated: (next: CoachSessionDto) => void;
  onSessionFinished: () => void;
}

export function CoachSessionPlayer({
  lang,
  session,
  onSessionUpdated,
  onSessionFinished,
}: CoachSessionPlayerProps) {
  const t = (en: string, vi: string) => (lang === "vi" ? vi : en);

  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [hints, setHints] = useState<Record<string, CoachHintResponseDto[]>>({});
  const [lastResult, setLastResult] =
    useState<CoachSubmitAttemptResponseDto | null>(null);
  const [attemptCounters, setAttemptCounters] = useState<Record<string, number>>({});
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportSent, setReportSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const block = session.blocks[activeIdx];
  if (!block) {
    return (
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          {t("No learning blocks in this session.", "Không có bài tập nào trong phiên học này.")}
        </p>
      </div>
    );
  }

  const blockHints = hints[block.itemKey] ?? [];
  const serverHintsUsed = Math.max(
    block.serverHintsUsed,
    blockHints[blockHints.length - 1]?.serverHintsUsed ?? 0,
  );

  const promptText =
    (typeof block.payload.questionEn === "string" && block.payload.questionEn) ||
    (typeof block.payload.question === "string" && block.payload.question) ||
    (typeof block.payload.viPrompt === "string" && block.payload.viPrompt) ||
    (typeof block.payload.promptEn === "string" && block.payload.promptEn) ||
    (typeof block.payload.aiOpeningEn === "string" && block.payload.aiOpeningEn) ||
    (typeof block.payload.promptVi === "string" && block.payload.promptVi) ||
    (typeof block.payload.passageEn === "string" && block.payload.passageEn) ||
    "";
  const passageText =
    typeof block.payload.passageEn === "string" &&
    block.payload.passageEn !== promptText
      ? block.payload.passageEn
      : typeof block.payload.audioScriptEn === "string"
        ? block.payload.audioScriptEn
        : null;
  const options = Array.isArray(block.payload.options)
    ? block.payload.options.filter((x): x is string => typeof x === "string")
    : [];

  const handleRequestHint = async () => {
    setLoadingHint(true);
    setError(null);
    try {
      const res = await apiClient.requestCoachHint(session.id, {
        itemKey: block.itemKey,
      });
      setHints((prev) => ({
        ...prev,
        [block.itemKey]: [...(prev[block.itemKey] ?? []), res],
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Could not load hint", "Không thể tải gợi ý"),
      );
    } finally {
      setLoadingHint(false);
    }
  };

  const handleSubmit = async () => {
    if (block.inputMode === "CHOICE" && selectedIndex === null) return;
    if (block.inputMode !== "CHOICE" && !answerText.trim()) return;

    setSubmitting(true);
    setError(null);
    setReportSent(null);

    const attemptIdx = attemptCounters[block.itemKey] ?? 1;
    // Stable idempotencyKey per (session, itemKey, attemptIdx) so network retries never double-count
    const idemKey =
      pendingKey ?? `sub:${session.id}:${block.itemKey}:a${attemptIdx}`;
    setPendingKey(idemKey);

    try {
      const res = await apiClient.submitCoachAttempt(session.id, {
        idempotencyKey: idemKey,
        itemKey: block.itemKey,
        inputMode: block.inputMode,
        selectedIndex:
          block.inputMode === "CHOICE" ? (selectedIndex ?? undefined) : undefined,
        answerText: block.inputMode !== "CHOICE" ? answerText.trim() : undefined,
      });

      setLastResult(res);
      setPendingKey(null);
      setAttemptCounters((prev) => ({
        ...prev,
        [block.itemKey]: attemptIdx + 1,
      }));

      const refreshed = await apiClient.getCoachSession(session.id);
      onSessionUpdated(refreshed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t(
              "Network error while submitting. Click Submit again safely (idempotent).",
              "Lỗi mạng khi nộp bài. Bạn có thể bấm Nộp lại an toàn (không bị tính trùng).",
            ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshSession = async () => {
    setRefreshing(true);
    try {
      const refreshed = await apiClient.getCoachSession(session.id);
      onSessionUpdated(refreshed);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSendReport = async () => {
    if (!lastResult || reportReason.trim().length < 5) return;
    try {
      const res = await apiClient.reportCoachAttempt(lastResult.attemptId, {
        reason: reportReason.trim(),
      });
      setReportSent(
        t(
          `Report submitted (${res.reportStatus}). Thank you!`,
          `Đã gửi báo lỗi (${res.reportStatus}). Cảm ơn bạn đã phản hồi!`,
        ),
      );
      setReportOpen(false);
      setReportReason("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Report failed", "Gửi báo lỗi thất bại"),
      );
    }
  };

  const moveToBlock = (nextIdx: number) => {
    setActiveIdx(nextIdx);
    setSelectedIndex(null);
    setAnswerText("");
    setLastResult(null);
    setPendingKey(null);
    setReportOpen(false);
    setReportSent(null);
    setError(null);
  };

  const isLastBlock = activeIdx >= session.blocks.length - 1;
  const sessionDone =
    session.status === "COMPLETED" ||
    session.status === "COMPLETED_PENDING_GRADE";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Top Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="rounded-full bg-[#4E7E6A]/15 px-3 py-1 text-xs font-bold text-[#4E7E6A] dark:text-[#8EC5AE]">
            {session.lessonType}
          </span>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {t("Block", "Bài")} {activeIdx + 1} / {session.blocks.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {session.blocks.map((b, i) => (
            <button
              key={b.itemKey}
              type="button"
              onClick={() => moveToBlock(i)}
              className={`h-2.5 w-8 rounded-full transition ${
                i === activeIdx
                  ? "bg-[#4E7E6A]"
                  : b.gradingStatus === "PENDING_GRADE"
                    ? "bg-amber-400"
                    : b.completed
                      ? "bg-[#6B9D89]/60"
                      : "bg-[var(--border-subtle)]"
              }`}
              title={b.itemCode}
            />
          ))}
        </div>
      </div>

      {/* COMPLETED_PENDING_GRADE recovery banner */}
      {session.pendingGradeCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" />
            <span>
              {t(
                `${session.pendingGradeCount} open-ended answer(s) are safely queued for background AI grading.`,
                `${session.pendingGradeCount} câu tự luận đã được lưu an toàn và đang chờ AI chấm nền tự động.`,
              )}
            </span>
          </div>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefreshSession()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {t("Check status", "Kiểm tra lại")}
          </button>
        </div>
      )}

      {/* Main Learning Block Card */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#5E5696] dark:text-[#C5C1F0]">
            {block.competencyCode} · CEFR {block.cefrLevel} · {block.skill}
          </span>
          <span className="text-[var(--text-secondary)]">
            {t("Server hints used:", "Gợi ý đã dùng:")}{" "}
            <strong className={serverHintsUsed >= 3 ? "text-amber-600" : ""}>
              {serverHintsUsed}/3
            </strong>
          </span>
        </div>

        {passageText && (
          <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
            {passageText}
          </div>
        )}

        <h3 className="mt-4 text-lg font-bold leading-snug text-[var(--text-primary)]">
          {promptText}
        </h3>

        {/* Input area */}
        {block.inputMode === "CHOICE" && options.length > 0 ? (
          <div className="mt-4 space-y-2.5">
            {options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition ${
                  selectedIndex === idx
                    ? "border-[#4E7E6A] bg-[#6B9D89]/15 font-semibold text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[#6B9D89]/60"
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        ) : (
          <textarea
            rows={4}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder={t(
              "Write your English answer here...",
              "Viết câu trả lời tiếng Anh của bạn tại đây...",
            )}
            className="mt-4 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[#4E7E6A]"
          />
        )}

        {/* Server-tracked Hint Drawer */}
        {blockHints.length > 0 && (
          <div className="mt-4 space-y-2">
            {blockHints.map((h, i) => (
              <div
                key={i}
                className="rounded-2xl border border-[#A6A1D9]/40 bg-[#A6A1D9]/10 px-4 py-2.5 text-xs text-[var(--text-primary)]"
              >
                <div className="font-semibold text-[#5E5696] dark:text-[#C5C1F0]">
                  {t(`Hint Tier ${h.hintTier}`, `Gợi ý nấc ${h.hintTier}`)}
                  {h.solutionViewed
                    ? ` · ${t("Solution viewed (no mastery gain)", "Đã xem đáp án (không cộng Mastery)")}`
                    : h.guidedCapApplied
                      ? ` · ${t("Guided Cap 70", "Giới hạn Guided 70")}`
                      : ""}
                </div>
                <p className="mt-1 leading-relaxed">{h.hintTextVi}</p>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={loadingHint || serverHintsUsed >= 3}
            onClick={() => void handleRequestHint()}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[#A6A1D9] disabled:opacity-50"
          >
            {loadingHint ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <HelpCircle className="h-3.5 w-3.5 text-[#7A73B8]" />
            )}
            {t("Hint", "Gợi ý")} ({Math.min(3, serverHintsUsed + 1)}/3)
          </button>

          <button
            type="button"
            disabled={
              submitting ||
              (block.inputMode === "CHOICE"
                ? selectedIndex === null
                : !answerText.trim())
            }
            onClick={() => void handleSubmit()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3F6A58] disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {t("Submit Answer", "Kiểm tra đáp án")}
          </button>
        </div>

        {/* Graded / Teaching Loop Result Card */}
        {lastResult && (
          <div
            className={`mt-5 rounded-2xl border p-4 ${
              lastResult.gradingStatus === "PENDING_GRADE"
                ? "border-amber-300 bg-amber-50/70 dark:border-amber-600/40 dark:bg-amber-950/30"
                : lastResult.passed
                  ? "border-[#6B9D89]/60 bg-[#6B9D89]/10"
                  : "border-rose-300 bg-rose-50/70 dark:border-rose-700/40 dark:bg-rose-950/30"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                {lastResult.gradingStatus === "PENDING_GRADE" ? (
                  <Clock className="h-4 w-4 text-amber-600" />
                ) : lastResult.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-[#4E7E6A]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-rose-500" />
                )}
                {lastResult.gradingStatus === "PENDING_GRADE"
                  ? t("Queued for AI Grading", "Đã lưu — đang chờ AI chấm nền")
                  : lastResult.passed
                    ? t(`Passed (${lastResult.effectiveScore}/100)`, `Đạt (${lastResult.effectiveScore}/100)`)
                    : t(`Needs Practice (${lastResult.effectiveScore}/100)`, `Cần luyện thêm (${lastResult.effectiveScore}/100)`)}
              </div>

              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Mastery: <strong>{lastResult.masteryScore}%</strong> ({lastResult.masteryStatus})
              </span>
            </div>

            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
              {lastResult.explanationVi}
            </p>

            {lastResult.teachingLoopAction === "REEXPLAIN_RETRY" && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#5E5696] dark:bg-black/20 dark:text-[#C5C1F0]">
                <RotateCcw className="h-3.5 w-3.5" />
                {t(
                  "Teaching Loop: Try answering again using the simpler explanation above!",
                  "Vòng giảng lại: Hãy thử trả lời lại dựa theo giải thích đơn giản ở trên nhé!",
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" />
                {t("Report question issue", "Báo lỗi câu hỏi")}
              </button>

              {!isLastBlock ? (
                <button
                  type="button"
                  onClick={() => moveToBlock(activeIdx + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3F6A58]"
                >
                  {t("Next Block", "Câu tiếp theo")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSessionFinished}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3F6A58]"
                >
                  {sessionDone
                    ? t("Complete & Return to Roadmap", "Hoàn tất & Về Lộ trình")
                    : t("Return to Roadmap", "Về Lộ trình")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {reportOpen && (
              <div className="mt-3 flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 sm:flex-row">
                <input
                  type="text"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder={t(
                    "Describe why this question or key is wrong (min 5 chars)...",
                    "Mô tả lỗi của câu hỏi hoặc đáp án (tối thiểu 5 ký tự)...",
                  )}
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
                <button
                  type="button"
                  disabled={reportReason.trim().length < 5}
                  onClick={() => void handleSendReport()}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {t("Send Report", "Gửi báo lỗi")}
                </button>
              </div>
            )}

            {reportSent && (
              <div className="mt-2 text-xs font-medium text-[#4E7E6A]">
                {reportSent}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
