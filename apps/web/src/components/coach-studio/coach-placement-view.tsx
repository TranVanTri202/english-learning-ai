"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  Mic,
  MicOff,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import type {
  CefrLevel,
  CoachPlacementSessionDto,
  CompleteCoachPlacementResponseDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { speakText, stopSpeech } from "@/lib/speech";
import { CoachVoiceInput } from "./coach-voice-input";

interface CoachPlacementViewProps {
  lang: "en" | "vi";
  defaultTargetLevel?: CefrLevel;
  onCompleted: () => void;
  onCancel?: () => void;
}

const GOALS = [
  { id: "general", vi: "Tiếng Anh tổng quát (A1 → A2)", en: "General English (A1 → A2)" },
  { id: "communication", vi: "Giao tiếp đời sống", en: "Daily Communication" },
  { id: "work", vi: "Công việc & Văn phòng", en: "Work & Office" },
  { id: "travel", vi: "Du lịch & Dịch vụ", en: "Travel & Service" },
];

export function CoachPlacementView({
  lang,
  defaultTargetLevel = "A2",
  onCompleted,
  onCancel,
}: CoachPlacementViewProps) {
  const t = (en: string, vi: string) => (lang === "vi" ? vi : en);
  const skillLabel = (skill: string) => {
    const map: Record<string, { en: string; vi: string }> = {
      listening: { en: "Listening", vi: "Nghe hiểu" },
      reading: { en: "Reading", vi: "Đọc hiểu" },
      grammarVocab: { en: "Grammar & Vocab", vi: "Ngữ pháp & Từ vựng" },
      writing: { en: "Writing", vi: "Luyện viết" },
      speaking: { en: "Speaking", vi: "Kỹ năng Nói" },
    };
    const m = map[skill];
    return m ? (lang === "vi" ? m.vi : m.en) : skill;
  };

  const [goal, setGoal] = useState("general");
  const [targetLevel, setTargetLevel] = useState<CefrLevel>(defaultTargetLevel);
  const [hasMicrophone, setHasMicrophone] = useState(true);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  const [session, setSession] = useState<CoachPlacementSessionDto | null>(null);
  const [summary, setSummary] =
    useState<CompleteCoachPlacementResponseDto | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [voiceMeta, setVoiceMeta] = useState({ usedVoice: false, durationSec: 0, wordCount: 0 });
  const [lastFeedback, setLastFeedback] = useState<{
    score: number;
    passed: boolean;
    theta: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStart = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.startCoachPlacement({
        idempotencyKey: `pl-start-${Date.now()}`,
        hasMicrophone,
        targetLevel,
        goal,
      });
      setSession(res);
      setLastFeedback(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to start placement", "Không thể bắt đầu đánh giá đầu vào"));
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = async () => {
    if (!session?.nextQuestion) return;
    const q = session.nextQuestion;
    if (q.inputMode === "CHOICE" && selectedIndex === null) return;
    if (q.inputMode !== "CHOICE" && !answerText.trim()) return;

    setLoading(true);
    setError(null);
    stopSpeech();
    try {
      const effectiveMode =
        q.inputMode === "VOICE_STT"
          ? voiceMeta.usedVoice
            ? "VOICE_STT"
            : "TEXT"
          : q.inputMode;
      const res = await apiClient.submitCoachPlacementAnswer(session.examId, {
        idempotencyKey: `pl-ans-${session.examId}-${q.itemKey}`,
        itemKey: q.itemKey,
        inputMode: effectiveMode,
        selectedIndex: q.inputMode === "CHOICE" ? (selectedIndex ?? undefined) : undefined,
        answerText: q.inputMode !== "CHOICE" ? answerText.trim() : undefined,
        sttWordCount: voiceMeta.usedVoice ? voiceMeta.wordCount : undefined,
        audioDurationSec: voiceMeta.usedVoice ? voiceMeta.durationSec : undefined,
      });

      setLastFeedback({
        score: res.score,
        passed: res.passed,
        theta: res.estimatedTheta,
      });
      setSelectedIndex(null);
      setAnswerText("");
      setVoiceMeta({ usedVoice: false, durationSec: 0, wordCount: 0 });
      setSession({
        ...session,
        answeredCount: res.answeredCount,
        canComplete: res.canComplete,
        nextQuestion: res.nextQuestion,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to submit answer", "Gửi câu trả lời thất bại"));
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.completeCoachPlacement(session.examId);
      setSummary(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to finalize placement", "Không thể chốt kết quả"));
    } finally {
      setLoading(false);
    }
  };

  // 1. Final Summary View
  if (summary) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#6B9D89]/15 px-3 py-1 text-xs font-semibold text-[#4E7E6A] dark:text-[#8EC5AE]">
          <ShieldCheck className="h-4 w-4" />
          {t("Placement Completed", "Hoàn tất đánh giá đầu vào")}
        </div>

        <h2 className="text-2xl font-bold text-[var(--text-primary)]">
          {t("Your Personalized CEFR Roadmap is Ready", "Lộ trình CEFR cá nhân hóa đã sẵn sàng")}
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{summary.summaryVi}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t("Assessed", "Ước lượng")}
            </div>
            <div className="mt-1 text-lg font-bold text-[var(--text-primary)]">
              {summary.assessedLevel}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t("Verified", "Đã xác thực")}
            </div>
            <div className="mt-1 text-lg font-bold text-[#4E7E6A] dark:text-[#8EC5AE]">
              {summary.verifiedLevel}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t("Start Level", "Cấp bắt đầu")}
            </div>
            <div className="mt-1 text-lg font-bold text-[var(--text-primary)]">
              {summary.learningLevel}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t("Speaking Mic", "Trạng thái Micro")}
            </div>
            <div className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
              {summary.pendingVoiceCompetencyCodes.length > 0
                ? t("Can add later", "Bổ sung sau")
                : t("Completed", "Đã đủ 5 kỹ năng")}
            </div>
          </div>
        </div>

        {summary.pendingVoiceCompetencyCodes.length > 0 && (
          <div className="mt-4 rounded-2xl border border-amber-300/60 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
            <strong>{t("No-Mic Mode (Option A):", "Chế độ Không Micro (Option A):")}</strong>{" "}
            {t(
              "Your reading, listening, grammar, and writing roadmap is unlocked. You can verify Speaking later via Supplemental Speaking.",
              "Lộ trình Nghe, Đọc, Ngữ pháp và Viết đã mở khóa. Bạn có thể bổ sung xác thực kỹ năng Nói bất cứ lúc nào khi có micro.",
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onCompleted}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3F6A58]"
        >
          {t("Open Mastery Roadmap", "Mở Lộ trình Mastery")}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  // 2. Onboarding Setup View
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#A6A1D9]/20 px-3 py-1 text-xs font-semibold text-[#665F9F] dark:text-[#C5C1F0]">
            <Compass className="h-4 w-4" />
            {t("Adaptive Placement · 5 Skills", "Đánh giá đầu vào thích ứng · 5 kỹ năng")}
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {t("Back", "Quay lại")}
            </button>
          )}
        </div>

        <h2 className="mt-4 text-2xl font-bold text-[var(--text-primary)]">
          {t("Let's map your exact starting point", "Xác định đúng điểm xuất phát của bạn")}
        </h2>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {t(
            "Luma Coach adapts difficulty per skill (Listening, Reading, Grammar/Vocab, Writing, Speaking) so you never waste time on things you already know.",
            "Luma Coach tự điều chỉnh độ khó riêng cho từng kỹ năng (Nghe, Đọc, Ngữ pháp/Từ vựng, Viết, Nói) để bạn không mất thời gian học lại kiến thức đã vững.",
          )}
        </p>

        {/* Goal */}
        <div className="mt-6">
          <label className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            {t("Learning Goal", "Mục tiêu học tập")}
          </label>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGoal(g.id)}
                className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                  goal === g.id
                    ? "border-[#4E7E6A] bg-[#6B9D89]/15 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#6B9D89]/50"
                }`}
              >
                {lang === "vi" ? g.vi : g.en}
              </button>
            ))}
          </div>
        </div>

        {/* Target CEFR */}
        <div className="mt-5">
          <label className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            {t("Target CEFR Level (A1–C2)", "Mục tiêu CEFR (A1–C2)")}
          </label>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {(["A1", "A2", "B1", "B2", "C1", "C2"] as CefrLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setTargetLevel(lvl)}
                className={`rounded-2xl border px-3 py-2.5 text-sm font-semibold transition ${
                  targetLevel === lvl
                    ? "border-[#4E7E6A] bg-[#4E7E6A] text-white"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Option A No-Mic Toggle */}
        <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {hasMicrophone ? (
                <Mic className="h-5 w-5 text-[#4E7E6A]" />
              ) : (
                <MicOff className="h-5 w-5 text-amber-500" />
              )}
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {hasMicrophone
                    ? t("Microphone available (Full 5 skills)", "Có micro (Đánh giá đủ 5 kỹ năng)")
                    : t("No microphone right now (Option A)", "Hiện không có micro (Option A)")}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {hasMicrophone
                    ? t("Includes Voice Speaking check.", "Bao gồm kiểm tra kỹ năng Nói bằng giọng nói.")
                    : t(
                        "Skips Voice Speaking cleanly — never penalizes your score.",
                        "Bỏ qua phần Nói giọng nói an toàn — không làm giảm điểm đánh giá của bạn.",
                      )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHasMicrophone((v) => !v)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[#6B9D89]/10"
            >
              {hasMicrophone
                ? t("Switch to No-Mic", "Chuyển Không Micro")
                : t("Enable Mic", "Bật Micro")}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleStart()}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3F6A58] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {t("Start Adaptive Placement", "Bắt đầu Đánh giá đầu vào")}
        </button>
      </div>
    );
  }

  // 3. Active Question Staircase View
  const q = session.nextQuestion;
  const promptText =
    (typeof q?.payload.questionEn === "string" && q.payload.questionEn) ||
    (typeof q?.payload.question === "string" && q.payload.question) ||
    (typeof q?.payload.viPrompt === "string" && q.payload.viPrompt) ||
    (typeof q?.payload.promptEn === "string" && q.payload.promptEn) ||
    (typeof q?.payload.aiOpeningEn === "string" && q.payload.aiOpeningEn) ||
    (typeof q?.payload.promptVi === "string" && q.payload.promptVi) ||
    "";
  const passageText =
    typeof q?.payload.passageEn === "string" && q.payload.passageEn !== promptText
      ? q.payload.passageEn
      : null;
  const audioScript =
    typeof q?.payload.audioScriptEn === "string" ? q.payload.audioScriptEn : null;
  const options = Array.isArray(q?.payload.options)
    ? q.payload.options.filter((x): x is string => typeof x === "string")
    : [];

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={() => setConfirmExitOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("Exit", "Thoát")}
            </button>
          )}
          <span className="rounded-full bg-[#6B9D89]/15 px-3 py-1 text-xs font-semibold text-[#4E7E6A] dark:text-[#8EC5AE]">
            {t("Answered", "Đã trả lời")}: {session.answeredCount} / {session.minimumRequiredItems}
          </span>
        </div>
        {q && (
          <span className="rounded-full bg-[#A6A1D9]/20 px-3 py-1 text-xs font-semibold text-[#5E5696] dark:text-[#C5C1F0]">
            {skillLabel(q.skill)} · CEFR {q.cefrLevel}
          </span>
        )}
      </div>

      {confirmExitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {t("Cancel Placement Test?", "Hủy bài đánh giá đầu vào?")}
            </h3>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              {t(
                "Your previous verified level and learning progress will remain completely unchanged.",
                "Kết quả trình độ hiện tại và tiến độ học trước đó của bạn sẽ được giữ nguyên hoàn toàn.",
              )}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                {t("Continue Test", "Làm tiếp")}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setConfirmExitOpen(false);
                  onCancel?.();
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                {t("Exit", "Thoát")}
              </button>
            </div>
          </div>
        </div>
      )}

      {lastFeedback && (
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2
              className={`h-4 w-4 ${lastFeedback.passed ? "text-[#4E7E6A]" : "text-amber-500"}`}
            />
            {lastFeedback.passed
              ? t("Good job on the previous question!", "Câu trước bạn trả lời rất tốt!")
              : t("Noted — AI is adjusting difficulty for you.", "Đã ghi nhận — AI đang điều chỉnh độ khó phù hợp.")}
          </span>
        </div>
      )}

      {q ? (
        <div className="mt-5">
          {audioScript && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#6B9D89]/40 bg-[#6B9D89]/10 p-3.5">
              <div className="text-xs text-[var(--text-secondary)]">
                {t("Listening Audio Prompt — Click Play to hear the recording.", "Đề bài Nghe — Bấm Nghe để phát đoạn hội thoại.")}
              </div>
              <button
                type="button"
                onClick={() => speakText(audioScript)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3F6A58]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {t("Play Audio", "Nghe")}
              </button>
            </div>
          )}

          {passageText && !audioScript && (
            <div className="mb-4 rounded-2xl border border-[#A6A1D9]/35 bg-[var(--bg-surface)]/80 p-4">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#5E5696] dark:text-[#C5C1F0]">
                {t("Reading Passage", "Đoạn văn đọc hiểu")}
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                {passageText}
              </p>
            </div>
          )}

          <p className="text-[18px] font-extrabold leading-relaxed tracking-tight text-[var(--text-primary)]">
            {promptText}
          </p>

          {q.inputMode === "CHOICE" && options.length > 0 ? (
            <div className="mt-5 space-y-3">
              {options.map((opt, idx) => {
                const active = selectedIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`flex min-h-[54px] w-full items-center gap-3.5 rounded-2xl border-[1.5px] px-4 py-3.5 text-left text-[14.5px] leading-snug transition-all hover:-translate-y-0.5 ${
                      active
                        ? "border-[#4E7E6A] bg-[#6B9D89]/15 font-semibold text-[var(--text-primary)] shadow-xs"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-primary)] hover:border-[#6B9D89]"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold transition ${
                        active
                          ? "border-[#4E7E6A] bg-[#4E7E6A] text-white"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>
          ) : q.inputMode === "VOICE_STT" ? (
            <div className="mt-5">
              <CoachVoiceInput
                lang={lang}
                itemKey={q.itemKey}
                value={answerText}
                onChange={(txt, meta) => {
                  setAnswerText(txt);
                  setVoiceMeta(meta);
                }}
              />
            </div>
          ) : (
            <textarea
              rows={4}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder={t("Type your English response here...", "Nhập câu trả lời tiếng Anh của bạn tại đây...")}
              className="mt-5 w-full resize-none rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4 text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[#4E7E6A] focus:ring-2 focus:ring-[#6B9D89]/25"
            />
          )}

          {error && (
            <div className="mt-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={
                loading ||
                (q.inputMode === "CHOICE" ? selectedIndex === null : !answerText.trim())
              }
              onClick={() => void handleAnswer()}
              className="btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3 text-[14.5px] font-extrabold shadow-sm transition hover:brightness-105 disabled:opacity-45"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("Submit Answer", "Gửi đáp án")}
            </button>

            {session.canComplete && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleComplete()}
                className="min-h-[48px] rounded-2xl border-[1.5px] border-[#4E7E6A] px-5 py-3 text-sm font-bold text-[#4E7E6A] transition hover:bg-[#6B9D89]/12 dark:text-[#8EC5AE]"
              >
                {t("Finish Now", "Chốt kết quả")}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {t(
              "All adaptive placement questions are complete. Click below to compute your CEFR profile.",
              "Bạn đã hoàn thành tất cả câu hỏi đánh giá. Nhấn bên dưới để chốt hồ sơ CEFR.",
            )}
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleComplete()}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-[#4E7E6A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3F6A58]"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("Compute My Roadmap", "Tính toán Lộ trình của tôi")}
          </button>
        </div>
      )}
    </div>
  );
}
