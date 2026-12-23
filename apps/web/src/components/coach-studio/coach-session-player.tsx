"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import type {
  CoachSessionDto,
  CoachSubmitAttemptResponseDto,
} from "@english-learning/contracts";
import { LumaRobotAvatar } from "@/components/luma-mascot";
import { apiClient } from "@/lib/api";
import { speakText } from "@/lib/speech";

interface CoachSessionPlayerProps {
  lang: "en" | "vi";
  session: CoachSessionDto;
  onSessionUpdated: (next: CoachSessionDto) => void;
  onSessionFinished: () => void;
}

interface TutorMessage {
  id: string;
  role: "tutor" | "user";
  tone?: "intro" | "hint" | "success" | "retry" | "pending" | "qa";
  text: string;
}

const QUICK_ASK_PROMPTS = [
  { vi: "Giải thích ngữ pháp câu này", en: "Explain the grammar here" },
  { vi: "Dịch nghĩa các từ khó", en: "Translate hard words" },
  { vi: "Cho thêm 2 ví dụ dễ hiểu", en: "Give 2 easier examples" },
];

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
  const [serverHintsMap, setServerHintsMap] = useState<Record<string, number>>({});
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
  const [usedVoiceMic, setUsedVoiceMic] = useState(false);
  const [listeningMic, setListeningMic] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Persistent Live AI Tutor Luma chat stream
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([]);
  const [askInput, setAskInput] = useState("");
  const [askingTutor, setAskingTutor] = useState(false);
  const [correctStreak, setCorrectStreak] = useState(0);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const block = session.blocks[activeIdx];

  // Auto-greet & coach learner whenever moving to a new block
  useEffect(() => {
    if (!block) return;
    const introText =
      block.inputMode === "CHOICE"
        ? t(
            `Question ${activeIdx + 1}/${session.blocks.length} (${block.cefrLevel}): Read carefully and pick the most natural option. Ask me anytime if a word looks unfamiliar!`,
            `Câu ${activeIdx + 1}/${session.blocks.length} (Cấp ${block.cefrLevel}): Bạn đọc kỹ câu rồi chọn đáp án tự nhiên nhất nhé. Có từ nào chưa rõ cứ nhắn hỏi Luma ngay bên dưới!`,
          )
        : block.inputMode === "VOICE_STT"
          ? t(
              `Question ${activeIdx + 1}/${session.blocks.length}: Tap "Record Voice" to speak your answer (or type it). I'll listen and give you gentle feedback right away!`,
              `Câu ${activeIdx + 1}/${session.blocks.length}: Bấm "Nói bằng Micro" để nói câu trả lời (hoặc gõ nếu đang ở chỗ yên tĩnh). Luma sẽ nghe và góp ý ngay cho bạn!`,
            )
          : t(
              `Question ${activeIdx + 1}/${session.blocks.length}: Write your English response in your own natural words — don't worry about being perfect, I'll guide you step by step!`,
              `Câu ${activeIdx + 1}/${session.blocks.length}: Hãy viết câu trả lời tiếng Anh theo cách tự nhiên nhất của bạn — đừng ngại sai, Luma sẽ sửa và giải thích chi tiết từng chỗ!`,
            );

    setTutorMessages([
      {
        id: `intro-${block.itemKey}-${Date.now()}`,
        role: "tutor",
        tone: "intro",
        text: introText,
      },
    ]);
  }, [activeIdx, block?.itemKey]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [tutorMessages, askingTutor]);

  if (!block) {
    return (
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          {t("No exercises in this lesson.", "Không có bài tập nào trong phiên học này.")}
        </p>
      </div>
    );
  }

  const serverHintsUsed = Math.max(
    block.serverHintsUsed,
    serverHintsMap[block.itemKey] ?? 0,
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
  const audioScript =
    typeof block.payload.audioScriptEn === "string"
      ? block.payload.audioScriptEn
      : null;
  const passageText =
    typeof block.payload.passageEn === "string" &&
    block.payload.passageEn !== promptText
      ? block.payload.passageEn
      : null;
  const options = Array.isArray(block.payload.options)
    ? block.payload.options.filter((x): x is string => typeof x === "string")
    : [];

  const appendTutorMsg = (msg: Omit<TutorMessage, "id">) => {
    setTutorMessages((prev) => [
      ...prev,
      { ...msg, id: `msg-${Date.now()}-${Math.random()}` },
    ]);
  };

  const handleRequestHint = async () => {
    setLoadingHint(true);
    setError(null);
    try {
      const res = await apiClient.requestCoachHint(session.id, {
        itemKey: block.itemKey,
      });
      setServerHintsMap((prev) => ({
        ...prev,
        [block.itemKey]: res.serverHintsUsed,
      }));
      appendTutorMsg({
        role: "tutor",
        tone: "hint",
        text: `💡 ${t(`Hint ${res.hintTier}:`, `Gợi ý ${res.hintTier}:`)} ${res.hintTextVi}`,
      });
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

  const handleAskTutor = async (questionOverride?: string) => {
    const q = (questionOverride ?? askInput).trim();
    if (q.length < 2 || askingTutor) return;
    setAskingTutor(true);
    setAskInput("");
    appendTutorMsg({ role: "user", text: q });
    try {
      const res = await apiClient.askCoachTutor(session.id, {
        itemKey: block.itemKey,
        question: q,
      });
      appendTutorMsg({ role: "tutor", tone: "qa", text: res.replyVi });
    } catch {
      appendTutorMsg({
        role: "tutor",
        tone: "qa",
        text: t(
          "I'm having a brief connection hiccup. Try tapping Hint or asking again in a second!",
          "Luma đang hơi lag mạng một chút — bạn thử bấm Gợi ý hoặc hỏi lại sau vài giây nhé!",
        ),
      });
    } finally {
      setAskingTutor(false);
    }
  };

  const handleSubmit = async () => {
    if (block.inputMode === "CHOICE" && selectedIndex === null) return;
    if (block.inputMode !== "CHOICE" && !answerText.trim()) return;

    setSubmitting(true);
    setError(null);
    setReportSent(null);

    const attemptIdx = attemptCounters[block.itemKey] ?? 1;
    const idemKey =
      pendingKey ?? `sub:${session.id}:${block.itemKey}:a${attemptIdx}`;
    setPendingKey(idemKey);

    try {
      const effectiveInputMode =
        block.inputMode === "VOICE_STT"
          ? usedVoiceMic
            ? "VOICE_STT"
            : "TEXT"
          : block.inputMode;
      const res = await apiClient.submitCoachAttempt(session.id, {
        idempotencyKey: idemKey,
        itemKey: block.itemKey,
        inputMode: effectiveInputMode,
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

      if (res.gradingStatus === "PENDING_GRADE") {
        appendTutorMsg({
          role: "tutor",
          tone: "pending",
          text: `⏳ ${res.explanationVi}`,
        });
      } else if (res.passed) {
        const nextStreak = correctStreak + 1;
        setCorrectStreak(nextStreak);
        appendTutorMsg({
          role: "tutor",
          tone: "success",
          text: `🎉 ${
            nextStreak >= 2
              ? t(`Awesome (${nextStreak} in a row)!`, `Xuất sắc (${nextStreak} câu đúng liên tiếp)!`)
              : t("Spot on!", "Chính xác rồi!")
          } (${res.effectiveScore}/100)\n${res.explanationVi}`,
        });
      } else {
        setCorrectStreak(0);
        appendTutorMsg({
          role: "tutor",
          tone: "retry",
          text: `💡 ${t("Not quite yet — let's look closely together:", "Chưa chính xác lắm — Luma giải thích lại dễ hiểu hơn nhé:")}\n${res.explanationVi}${
            res.teachingLoopAction === "REEXPLAIN_RETRY"
              ? `\n👉 ${t("Try answering once more!", "Bạn thử chọn/viết lại lần nữa nhé!")}`
              : ""
          }`,
        });
      }

      const refreshed = await apiClient.getCoachSession(session.id);
      onSessionUpdated(refreshed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t(
              "Network error while submitting. Click Submit again safely.",
              "Lỗi mạng khi nộp bài. Bạn có thể bấm Kiểm tra lại an toàn.",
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
          `Report sent (${res.reportStatus}). Thank you!`,
          "Đã gửi báo lỗi câu hỏi. Cảm ơn bạn đã góp ý!",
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

  const handleVoiceDictate = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any })
        .webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        t(
          "Your browser does not support Speech Recognition. You can type your response instead.",
          "Trình duyệt chưa hỗ trợ thu âm giọng nói. Bạn có thể gõ câu trả lời thay thế nhé.",
        ),
      );
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListeningMic(true);
    setError(null);
    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript;
      if (typeof transcript === "string" && transcript.trim()) {
        setAnswerText((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
        setUsedVoiceMic(true);
      }
      setListeningMic(false);
    };
    recognition.onerror = () => setListeningMic(false);
    recognition.onend = () => setListeningMic(false);
    recognition.start();
  };

  const moveToBlock = (nextIdx: number) => {
    setActiveIdx(nextIdx);
    setSelectedIndex(null);
    setAnswerText("");
    setLastResult(null);
    setPendingKey(null);
    setUsedVoiceMic(false);
    setListeningMic(false);
    setReportOpen(false);
    setReportSent(null);
    setError(null);
  };

  const isLastBlock = activeIdx >= session.blocks.length - 1;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Top Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSessionFinished}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            ← {t("Exit", "Thoát")}
          </button>
          <span className="text-sm font-extrabold text-[var(--text-primary)]">
            {t("Question", "Câu")} {activeIdx + 1} / {session.blocks.length}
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
              title={`${t("Question", "Câu")} ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Pending background AI grade banner */}
      {session.pendingGradeCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" />
            <span>
              {t(
                `${session.pendingGradeCount} answer(s) saved safely and waiting for AI grading.`,
                `${session.pendingGradeCount} câu trả lời đã được lưu an toàn và đang chờ AI chấm nền.`,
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

      {/* 2-Column 1-on-1 Tutor Studio: Exercise (Left) + Persistent Luma AI Tutor (Right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN (7 cols): Focused Exercise Card */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="rounded-full bg-[#A6A1D9]/20 px-3 py-1 font-semibold text-[#5E5696] dark:text-[#C5C1F0]">
              {t("Level", "Cấp độ")} {block.cefrLevel} ·{" "}
              {block.inputMode === "CHOICE"
                ? t("Choose the best answer", "Chọn đáp án đúng")
                : block.inputMode === "VOICE_STT"
                  ? t("Speak or type your answer", "Nói hoặc gõ câu trả lời")
                  : t("Write your English answer", "Viết câu trả lời tiếng Anh")}
            </span>
            {serverHintsUsed > 0 && (
              <span className="text-[var(--text-secondary)]">
                {t("Hints used:", "Đã dùng gợi ý:")} <strong>{serverHintsUsed}/3</strong>
              </span>
            )}
          </div>

          {block.completed && !lastResult && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#6B9D89]/15 px-3 py-1.5 text-xs font-semibold text-[#3E6A58] dark:text-[#8EC5AE]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {block.lastScore !== null
                ? t(`Completed · Score: ${block.lastScore}/100`, `Đã hoàn thành · Điểm: ${block.lastScore}/100`)
                : t("Submitted (grading in background)", "Đã nộp (đang chấm nền)")}
            </div>
          )}

          {audioScript && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#6B9D89]/40 bg-[#6B9D89]/10 p-3.5">
              <span className="text-xs text-[var(--text-secondary)]">
                {t("Tap Play to listen before answering.", "Bấm Nghe để nghe đoạn hội thoại trước khi trả lời.")}
              </span>
              <button
                type="button"
                onClick={() => speakText(audioScript)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3F6A58]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {t("Play Audio", "Nghe")}
              </button>
            </div>
          )}

          {passageText && (
            <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
              {passageText}
            </div>
          )}

          <h3 className="mt-4 text-lg font-bold leading-snug text-[var(--text-primary)]">
            {promptText}
          </h3>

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
            <div className="mt-4 space-y-2.5">
              {block.inputMode === "VOICE_STT" && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {usedVoiceMic
                      ? t("Voice captured!", "Đã thu âm giọng nói!")
                      : t("Tap Mic to speak, or type below.", "Bấm Micro để nói, hoặc gõ bên dưới.")}
                  </span>
                  <button
                    type="button"
                    disabled={listeningMic}
                    onClick={handleVoiceDictate}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold text-white ${
                      listeningMic ? "bg-rose-500 animate-pulse" : "bg-[#4E7E6A] hover:bg-[#3F6A58]"
                    }`}
                  >
                    {listeningMic ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    {listeningMic ? t("Listening...", "Đang nghe...") : t("Record Voice", "Nói bằng Micro")}
                  </button>
                </div>
              )}
              <textarea
                rows={4}
                value={answerText}
                onChange={(e) => {
                  setAnswerText(e.target.value);
                  if (!e.target.value.trim()) setUsedVoiceMic(false);
                }}
                placeholder={t(
                  "Write your English answer here...",
                  "Viết câu trả lời tiếng Anh của bạn tại đây...",
                )}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[#4E7E6A]"
              />
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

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
              {t("Ask Hint", "Xin gợi ý")} ({Math.min(3, serverHintsUsed + 1)}/3)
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
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#3F6A58] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {t("Check Answer", "Kiểm tra đáp án")}
            </button>
          </div>

          {/* Next / Retry / Report Footer after submitting */}
          {lastResult && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                    lastResult.passed ? "text-[#4E7E6A]" : "text-rose-600"
                  }`}
                >
                  {lastResult.passed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertTriangle className="h-4 w-4" />
                  )}
                  {lastResult.passed
                    ? t(`Passed · ${lastResult.effectiveScore}/100`, `Đạt · ${lastResult.effectiveScore}/100`)
                    : t(`Try again · ${lastResult.effectiveScore}/100`, `Thử lại nhé · ${lastResult.effectiveScore}/100`)}
                </span>
                <button
                  type="button"
                  onClick={() => setReportOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-rose-600"
                >
                  <Flag className="h-3 w-3" />
                  {t("Report", "Báo lỗi")}
                </button>
              </div>

              {!isLastBlock ? (
                <button
                  type="button"
                  onClick={() => moveToBlock(activeIdx + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-bold text-white hover:bg-[#3F6A58]"
                >
                  {t("Next Question", "Câu tiếp theo")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSessionFinished}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-bold text-white hover:bg-[#3F6A58]"
                >
                  {t("Finish Lesson", "Hoàn thành bài học")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {reportOpen && (
            <div className="mt-3 flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:flex-row">
              <input
                type="text"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder={t("Describe the issue (min 5 chars)...", "Mô tả lỗi câu hỏi (tối thiểu 5 ký tự)...")}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
              />
              <button
                type="button"
                disabled={reportReason.trim().length < 5}
                onClick={() => void handleSendReport()}
                className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {t("Send", "Gửi")}
              </button>
            </div>
          )}
          {reportSent && (
            <div className="mt-2 text-xs font-medium text-[#4E7E6A]">{reportSent}</div>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols): Persistent Live Luma AI 1-on-1 Tutor Companion */}
        <aside className="flex flex-col rounded-3xl border border-[#6B9D89]/40 bg-[var(--bg-card)] shadow-sm lg:sticky lg:top-20 lg:col-span-5">
          {/* Tutor Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <LumaRobotAvatar className="h-9 w-9 shrink-0" />
              <div>
                <div className="text-sm font-extrabold text-[var(--text-primary)]">
                  {t("Luma · AI 1-on-1 Tutor", "Gia sư Luma (Kèm 1-1)")}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#4E7E6A] dark:text-[#8EC5AE]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {t("Always here to help you", "Đang đồng hành cùng bạn")}
                </div>
              </div>
            </div>
            {correctStreak >= 2 && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                🔥 {correctStreak}
              </span>
            )}
          </div>

          {/* Live Chat Feed */}
          <div className="max-h-[340px] space-y-2.5 overflow-y-auto px-4 py-3.5 text-xs">
            {tutorMessages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[90%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#4E7E6A] text-white"
                      : m.tone === "success"
                        ? "border border-[#6B9D89]/50 bg-[#6B9D89]/12 text-[var(--text-primary)]"
                        : m.tone === "retry"
                          ? "border border-amber-300/70 bg-amber-50/80 text-[var(--text-primary)] dark:border-amber-600/40 dark:bg-amber-950/30"
                          : m.tone === "hint"
                            ? "border border-[#A6A1D9]/50 bg-[#A6A1D9]/12 text-[var(--text-primary)]"
                            : "bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {askingTutor && (
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4E7E6A]" />
                {t("Luma is thinking...", "Luma đang trả lời bạn...")}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick-Ask Chips + Free Chat Input */}
          <div className="border-t border-[var(--border-subtle)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_ASK_PROMPTS.map((qp, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={askingTutor}
                  onClick={() => void handleAskTutor(lang === "vi" ? qp.vi : qp.en)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[#6B9D89] hover:text-[var(--text-primary)] disabled:opacity-50"
                >
                  {lang === "vi" ? qp.vi : qp.en}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskTutor();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder={t(
                  "Ask Luma anything about this question...",
                  "Hỏi Luma bất kỳ điều gì về câu này...",
                )}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[#4E7E6A]"
              />
              <button
                type="submit"
                disabled={askingTutor || askInput.trim().length < 2}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#4E7E6A] text-white transition hover:bg-[#3F6A58] disabled:opacity-40"
                aria-label="Send question to Luma Tutor"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
