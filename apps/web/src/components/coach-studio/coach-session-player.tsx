"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type {
  CoachSessionDto,
  CoachSubmitAttemptResponseDto,
} from "@english-learning/contracts";
import { LumaRobotAvatar } from "@/components/luma-mascot";
import { apiClient } from "@/lib/api";
import { speakText, stopSpeech } from "@/lib/speech";
import { CoachMarkdown } from "./coach-markdown";
import { CoachVoiceInput } from "./coach-voice-input";

interface CoachSessionPlayerProps {
  lang: "en" | "vi";
  session: CoachSessionDto;
  onSessionUpdated: (next: CoachSessionDto) => void;
  onSessionFinished: () => void;
  onStartNextLesson?: () => void;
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
  onStartNextLesson,
}: CoachSessionPlayerProps) {
  const t = (en: string, vi: string) => (lang === "vi" ? vi : en);

  // Start on CONCEPT_BRIEF mini-lesson if provided & no blocks completed yet
  const anyCompleted = session.blocks.some((b) => b.completed);
  const [showConceptBrief, setShowConceptBrief] = useState(
    Boolean(session.conceptBrief) && !anyCompleted,
  );
  const [showSummary, setShowSummary] = useState(false);

  const firstUnfinishedIdx = Math.max(
    0,
    session.blocks.findIndex((b) => !b.completed),
  );
  const [activeIdx, setActiveIdx] = useState(firstUnfinishedIdx);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [voiceMeta, setVoiceMeta] = useState({
    usedVoice: false,
    durationSec: 0,
    wordCount: 0,
  });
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
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [mobileTutorOpen, setMobileTutorOpen] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Persistent Live AI Tutor Luma chat history per itemKey (so switching back never wipes chat)
  const [chatByBlock, setChatByBlock] = useState<Record<string, TutorMessage[]>>({});
  const [askInput, setAskInput] = useState("");
  const [askingTutor, setAskingTutor] = useState(false);
  const [correctStreak, setCorrectStreak] = useState(0);
  const [lastMasteryScore, setLastMasteryScore] = useState<number | null>(null);
  const [sessionMistakes, setSessionMistakes] = useState<
    Array<{ itemKey: string; questionNo: number; note: string }>
  >([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const block = session.blocks[activeIdx];
  const currentMessages = block ? (chatByBlock[block.itemKey] ?? []) : [];

  // Stop TTS audio & reset transcript toggle on unmount or block change
  useEffect(() => {
    stopSpeech();
    setShowTranscript(false);
    return () => stopSpeech();
  }, [activeIdx, showConceptBrief, showSummary]);

  // Seed friendly intro message once per block (and keep intro synced with lang if user hasn't chatted yet)
  useEffect(() => {
    if (!block || showConceptBrief || showSummary) return;
    setChatByBlock((prev) => {
      const existing = prev[block.itemKey] ?? [];
      if (
        existing.length > 1 ||
        (existing.length === 1 && existing[0]?.id !== `intro-${block.itemKey}`)
      ) {
        return prev;
      }
      const introText =
        block.inputMode === "CHOICE"
          ? t(
              `Question ${activeIdx + 1}/${session.blocks.length} (${block.cefrLevel}): Read carefully and choose the best answer. Ask Luma anytime if a word looks unfamiliar!`,
              `Câu ${activeIdx + 1}/${session.blocks.length} (Cấp ${block.cefrLevel}): Bạn đọc kỹ câu rồi chọn đáp án tự nhiên nhất nhé. Có từ nào chưa rõ cứ hỏi Luma ngay bên dưới!`,
            )
          : block.inputMode === "VOICE_STT"
            ? t(
                `Question ${activeIdx + 1}/${session.blocks.length}: Tap **Record Voice** to speak your answer (or type it). Luma will listen and guide you!`,
                `Câu ${activeIdx + 1}/${session.blocks.length}: Bấm **Nói bằng Micro** để nói câu trả lời (hoặc gõ nếu đang ở chỗ yên tĩnh). Luma sẽ nghe và góp ý ngay cho bạn!`,
              )
            : t(
                `Question ${activeIdx + 1}/${session.blocks.length}: Write your answer in your own natural English — don't worry about mistakes, Luma will correct and explain clearly!`,
                `Câu ${activeIdx + 1}/${session.blocks.length}: Hãy viết câu trả lời tiếng Anh theo cách tự nhiên nhất của bạn — đừng ngại sai, Luma sẽ sửa và giải thích chi tiết từng chỗ!`,
              );
      return {
        ...prev,
        [block.itemKey]: [
          {
            id: `intro-${block.itemKey}`,
            role: "tutor",
            tone: "intro",
            text: introText,
          },
        ],
      };
    });
  }, [activeIdx, block?.itemKey, showConceptBrief, showSummary, lang]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [currentMessages.length, askingTutor]);

  // --------------------------------------------------------------------------
  // 1. OPENING MINI-LESSON: CONCEPT_BRIEF
  // --------------------------------------------------------------------------
  if (showConceptBrief && session.conceptBrief) {
    const brief = session.conceptBrief;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-3xl border-2 border-[#6B9D89]/40 bg-[var(--bg-card)] p-6 shadow-sm sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6B9D89]/15 px-3 py-1 text-xs font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
              <BookOpen className="h-3.5 w-3.5" />
              {t("Step 1 · Quick Concept Brief (30s)", "Bước 1 · Giảng nhanh trước khi làm bài (30 giây)")}
            </span>
            <button
              type="button"
              onClick={onSessionFinished}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {t("Exit", "Thoát")}
            </button>
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-[var(--text-primary)]">
            {lang === "vi" ? brief.titleVi : brief.titleEn}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
            {brief.explanationVi}
          </p>

          {brief.teachingNotesVi && (
            <div className="mt-3 rounded-2xl bg-[#A6A1D9]/12 px-4 py-3 text-xs text-[var(--text-primary)]">
              <strong>{t("Luma's Tip:", "Mẹo từ Gia sư Luma:")}</strong>{" "}
              {brief.teachingNotesVi}
            </div>
          )}

          {brief.examples.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                {t("Examples (Tap to listen)", "Ví dụ mẫu (Bấm loa để nghe phát âm)")}
              </div>
              {brief.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                >
                  <div className="text-xs">
                    <div className="font-bold text-[var(--text-primary)]">{ex.en}</div>
                    <div className="mt-0.5 text-[var(--text-secondary)]">{ex.vi}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(ex.en, 0.95)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#6B9D89]/15 text-[#4E7E6A] hover:bg-[#6B9D89]/25"
                    title={t("Listen", "Nghe phát âm")}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {brief.commonMistakes.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                {t("Common Mistakes to Avoid", "Lỗi người Việt hay mắc")}
              </div>
              {brief.commonMistakes.map((m, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-rose-200/70 bg-rose-50/50 p-3.5 text-xs dark:border-rose-900/40 dark:bg-rose-950/20"
                >
                  <div className="line-through text-rose-600 dark:text-rose-400">
                    ✗ {m.wrongEn}
                  </div>
                  <div className="mt-0.5 font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
                    ✓ {m.rightEn}
                  </div>
                  <div className="mt-1 text-[var(--text-secondary)]">{m.whyVi}</div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setShowConceptBrief(false);
            }}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#3F6A58]"
          >
            {t("Got it! Start Practice", "Đã hiểu! Bắt đầu luyện tập")}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // 2. END-OF-LESSON SUMMARY SCREEN
  // --------------------------------------------------------------------------
  if (showSummary) {
    const scoredBlocks = session.blocks.filter((b) => typeof b.lastScore === "number");
    const avgScore = scoredBlocks.length
      ? Math.round(
          scoredBlocks.reduce((s, b) => s + (b.lastScore ?? 0), 0) /
            scoredBlocks.length,
        )
      : 0;
    const passedCount = scoredBlocks.filter((b) => (b.lastScore ?? 0) >= 65).length;

    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-7 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6B9D89]/20 text-[#4E7E6A]">
          <Award className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">
          {t("Lesson Complete!", "Hoàn thành bài học!")}
        </h2>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {t(
            "Luma has updated your mastery progress, spaced repetition schedule, and mistake bank.",
            "Luma đã cập nhật độ thành thạo, lịch ôn tập nhắc lại và sổ lỗi cho bạn.",
          )}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t("Average Score", "Điểm trung bình")}
            </div>
            <div className="mt-1 text-xl font-extrabold text-[#4E7E6A] dark:text-[#8EC5AE]">
              {avgScore}/100
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t("Passed", "Câu đạt")}
            </div>
            <div className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
              {passedCount}/{session.blocks.length}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t("Topic Mastery", "Độ thành thạo")}
            </div>
            <div className="mt-1 text-xl font-extrabold text-[#5E5696] dark:text-[#C5C1F0]">
              {lastMasteryScore !== null && lastMasteryScore > 0
                ? `${lastMasteryScore}%`
                : `${avgScore}%`}
            </div>
          </div>
        </div>

        {sessionMistakes.length > 0 && (
          <div className="mt-5 rounded-2xl border border-amber-200/70 bg-amber-50/50 p-4 text-left dark:border-amber-800/40 dark:bg-amber-950/20">
            <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
              {t(
                `Notes saved to Mistake Bank (${sessionMistakes.length}):`,
                `Điểm cần lưu ý đã lưu vào Sổ lỗi (${sessionMistakes.length}):`,
              )}
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
              {sessionMistakes.map((m) => (
                <li key={m.itemKey} className="flex items-start gap-2">
                  <span className="mt-0.5 font-bold text-amber-600">•</span>
                  <span>
                    <strong className="text-[var(--text-primary)]">
                      {t(`Q${m.questionNo}`, `Câu ${m.questionNo}`)}:
                    </strong>{" "}
                    {m.note}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          {onStartNextLesson && (
            <button
              type="button"
              onClick={onStartNextLesson}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-3 text-sm font-bold text-white hover:bg-[#3F6A58]"
            >
              <Sparkles className="h-4 w-4" />
              {t("Start Next Lesson", "Học bài tiếp theo")}
            </button>
          )}
          <button
            type="button"
            onClick={onSessionFinished}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-[#6B9D89]"
          >
            {t("Back to Today", "Về trang Học hôm nay")}
          </button>
        </div>
      </div>
    );
  }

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
    setChatByBlock((prev) => ({
      ...prev,
      [block.itemKey]: [
        ...(prev[block.itemKey] ?? []),
        { ...msg, id: `msg-${Date.now()}-${Math.random()}` },
      ],
    }));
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
      // Strip duplicate leading "Gợi ý 1:" if already present in curated hint
      const cleanedHint = res.hintTextVi.replace(/^Gợi ý\s*\d+\s*:\s*/i, "");
      appendTutorMsg({
        role: "tutor",
        tone: "hint",
        text: `💡 **${t(`Hint ${res.hintTier}`, `Gợi ý ${res.hintTier}`)}:** ${cleanedHint}`,
      });
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setMobileTutorOpen(true);
      }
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

    const historyForApi = currentMessages.slice(-6).map((m) => ({
      role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
      text: m.text,
    }));

    appendTutorMsg({ role: "user", text: q });
    try {
      const currentAnswerSample =
        block.inputMode === "CHOICE" && selectedIndex !== null
          ? options[selectedIndex]
          : answerText.trim() || undefined;
      const res = await apiClient.askCoachTutor(session.id, {
        itemKey: block.itemKey,
        question: q,
        lastAnswerText: currentAnswerSample,
        history: historyForApi,
      });
      appendTutorMsg({ role: "tutor", tone: "qa", text: res.replyVi });
    } catch {
      appendTutorMsg({
        role: "tutor",
        tone: "qa",
        text: t(
          "Luma had a brief connection hiccup. Try tapping Hint or asking again!",
          "Luma đang hơi lag mạng một chút — bạn thử bấm Xin gợi ý hoặc hỏi lại sau vài giây nhé!",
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
          ? voiceMeta.usedVoice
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
        sttWordCount: voiceMeta.usedVoice ? voiceMeta.wordCount : undefined,
        audioDurationSec: voiceMeta.usedVoice ? voiceMeta.durationSec : undefined,
      });

      setLastResult(res);
      setLastMasteryScore((prev) => Math.max(prev ?? 0, res.masteryScore));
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
          text: `🎉 **${
            nextStreak >= 2
              ? t(`Awesome (${nextStreak} in a row)!`, `Xuất sắc (${nextStreak} câu đúng liên tiếp)!`)
              : t("Spot on!", "Chính xác rồi!")
          }** (${res.rawScore ?? res.effectiveScore}/100)\n${res.explanationVi}`,
        });
      } else {
        setCorrectStreak(0);
        setSessionMistakes((prev) => {
          if (prev.some((x) => x.itemKey === block.itemKey)) return prev;
          const shortNote = res.explanationVi.replace(/\*\*/g, "").slice(0, 140);
          return [
            ...prev,
            {
              itemKey: block.itemKey,
              questionNo: activeIdx + 1,
              note: shortNote,
            },
          ];
        });
        appendTutorMsg({
          role: "tutor",
          tone: "retry",
          text: `💡 **${t("Not quite yet — let's try once more:", "Chưa chính xác lắm — Luma gợi ý thêm nhé:")}**\n${res.explanationVi}`,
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
      await apiClient.reportCoachAttempt(lastResult.attemptId, {
        reason: reportReason.trim(),
      });
      setReportSent(
        t(
          "Report submitted. Thank you for helping improve Luma!",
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

  const moveToBlock = (nextIdx: number) => {
    stopSpeech();
    setActiveIdx(nextIdx);
    setSelectedIndex(null);
    setAnswerText("");
    setVoiceMeta({ usedVoice: false, durationSec: 0, wordCount: 0 });
    setLastResult(null);
    setPendingKey(null);
    setReportOpen(false);
    setReportSent(null);
    setError(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const isLastBlock = activeIdx >= session.blocks.length - 1;
  const alreadyPassedThisBlock = Boolean(lastResult?.passed);
  const canSpeakPrompt = Boolean(promptText) && block.inputMode !== "VOICE_STT";

  const tutorPanel = (
    <div className="flex flex-col rounded-3xl border border-[#6B9D89]/40 bg-[var(--bg-card)] shadow-sm">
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
        <div className="flex items-center gap-2">
          {correctStreak >= 2 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              🔥 {correctStreak}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMobileTutorOpen(false)}
            className="lg:hidden rounded-lg p-1 text-[var(--text-secondary)]"
            aria-label="Close Tutor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="max-h-[340px] space-y-2.5 overflow-y-auto px-4 py-3.5 text-xs">
        {currentMessages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${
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
              <CoachMarkdown text={m.text} />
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

      <div className="space-y-2.5 border-t border-[var(--border-subtle)] p-3.5">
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
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Top Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmExitOpen(true)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            ← {t("Exit", "Thoát")}
          </button>
          <span className="text-sm font-extrabold text-[var(--text-primary)]">
            {t("Question", "Câu")} {activeIdx + 1} / {session.blocks.length}
          </span>
          {session.conceptBrief && (
            <button
              type="button"
              onClick={() => setShowConceptBrief(true)}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-[#6B9D89]/12 px-2.5 py-1 text-[11px] font-semibold text-[#3E6A58] hover:bg-[#6B9D89]/20 dark:text-[#8EC5AE]"
            >
              <BookOpen className="h-3 w-3" />
              {t("Review Brief", "Xem lại bài giảng")}
            </button>
          )}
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

      {/* Exit Confirmation Modal */}
      {confirmExitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xl">
            <h3 className="text-base font-extrabold text-[var(--text-primary)]">
              {t("Pause this lesson?", "Tạm dừng bài học này?")}
            </h3>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              {t(
                "Your progress is saved automatically — you can resume right where you left off.",
                "Tiến độ các câu bạn đã làm được lưu tự động — bạn có thể quay lại học tiếp bất cứ lúc nào.",
              )}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                {t("Keep Studying", "Học tiếp")}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setConfirmExitOpen(false);
                  onSessionFinished();
                }}
                className="rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-bold text-white"
              >
                {t("Save & Exit", "Lưu & Thoát")}
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* 2-Column 1-on-1 Tutor Studio */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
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

            {/* TTS Pronunciation buttons (1.0x & 0.75x slow) */}
            {canSpeakPrompt && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakText(audioScript ?? promptText, 1.0)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[#6B9D89]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#4E7E6A]" />
                  {t("Listen", "Nghe")}
                </button>
                <button
                  type="button"
                  onClick={() => speakText(audioScript ?? promptText, 0.75)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  title={t("Listen slowly (0.75x)", "Nghe chậm 0.75x")}
                >
                  0.75×
                </button>
              </div>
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
            <div className="mt-4 space-y-2.5 rounded-2xl border border-[#6B9D89]/40 bg-[#6B9D89]/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-bold text-[#3E6A58] dark:text-[#8EC5AE]">
                    {t("Listening Audio", "Đoạn nghe hiểu")}
                  </div>
                  <div className="mt-0.5 text-[var(--text-secondary)]">
                    {t(
                      "Listen carefully first — transcript unlocks after you check your answer.",
                      "Nghe kỹ đoạn hội thoại trước — bản chép lời (transcript) sẽ mở sau khi bạn kiểm tra đáp án.",
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakText(audioScript, 1.0)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3F6A58]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {t("Play Audio", "Nghe")}
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(audioScript, 0.75)}
                    className="rounded-xl border border-[#4E7E6A]/40 bg-white/70 px-2.5 py-1.5 text-xs font-semibold text-[#3E6A58] dark:bg-black/20 dark:text-[#8EC5AE]"
                  >
                    0.75×
                  </button>
                </div>
              </div>

              {(lastResult || block.completed) && (
                <div className="border-t border-[#6B9D89]/25 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="text-xs font-semibold text-[#3E6A58] underline-offset-2 hover:underline dark:text-[#8EC5AE]"
                  >
                    {showTranscript
                      ? t("Hide transcript", "Ẩn bản chép lời (transcript)")
                      : t("Show transcript", "Xem bản chép lời (transcript)")}
                  </button>
                  {showTranscript && (
                    <p className="mt-2 rounded-xl bg-[var(--bg-card)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
                      {audioScript}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {passageText && !audioScript && (
            <div className="mt-4 rounded-2xl border border-[#A6A1D9]/35 bg-[var(--bg-surface)] p-4">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5E5696] dark:text-[#C5C1F0]">
                {t("Reading Passage", "Đoạn văn đọc hiểu")}
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                {passageText}
              </p>
            </div>
          )}

          <h3 className="mt-4 text-lg font-bold leading-snug text-[var(--text-primary)]">
            {promptText}
          </h3>

          {block.inputMode === "CHOICE" && options.length > 0 ? (
            <div className="mt-4 space-y-2.5">
              {options.map((opt, idx) => {
                const isSelected = selectedIndex === idx;
                const isRevealedCorrect =
                  lastResult?.correctIndex !== undefined &&
                  lastResult?.correctIndex !== null &&
                  lastResult.correctIndex === idx;
                const isSelectedWrong =
                  isSelected && lastResult && !lastResult.passed;

                let stateClass =
                  "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[#6B9D89]/60";
                if (isRevealedCorrect) {
                  stateClass =
                    "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200";
                } else if (isSelectedWrong) {
                  stateClass =
                    "border-rose-500 bg-rose-50 font-semibold text-rose-900 dark:bg-rose-950/40 dark:text-rose-200";
                } else if (isSelected) {
                  stateClass =
                    "border-[#4E7E6A] bg-[#6B9D89]/15 font-semibold text-[var(--text-primary)]";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={alreadyPassedThisBlock}
                    onClick={() => setSelectedIndex(idx)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition disabled:cursor-default ${stateClass}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {isRevealedCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : block.inputMode === "VOICE_STT" ? (
            <div className="mt-4">
              <CoachVoiceInput
                lang={lang}
                itemKey={block.itemKey}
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
              disabled={alreadyPassedThisBlock}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder={t(
                "Write your English answer here...",
                "Viết câu trả lời tiếng Anh của bạn tại đây...",
              )}
              className="mt-4 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[#4E7E6A]"
            />
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={loadingHint || serverHintsUsed >= 3 || alreadyPassedThisBlock}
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
                alreadyPassedThisBlock ||
                (block.inputMode === "CHOICE"
                  ? selectedIndex === null
                  : !answerText.trim())
              }
              onClick={() => void handleSubmit()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#3F6A58] disabled:opacity-45"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {alreadyPassedThisBlock
                ? t("Answered ✓", "Đã hoàn thành ✓")
                : t("Check Answer", "Kiểm tra đáp án")}
            </button>
          </div>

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
                    ? t(`Passed · ${lastResult.rawScore ?? lastResult.effectiveScore}/100`, `Đạt · ${lastResult.rawScore ?? lastResult.effectiveScore}/100`)
                    : block.inputMode === "CHOICE"
                      ? t("Try another option", "Thử chọn lại nhé")
                      : block.inputMode === "VOICE_STT"
                        ? t("Try speaking again", "Thử nói lại nhé")
                        : t("Try rewriting", "Thử viết lại nhé")}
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
                  onClick={() => {
                    stopSpeech();
                    setShowSummary(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-4 py-2 text-xs font-bold text-white hover:bg-[#3F6A58]"
                >
                  {t("See Lesson Summary", "Xem tổng kết bài học")}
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

        {/* RIGHT COLUMN (5 cols, Desktop sticky): Persistent Luma AI 1-on-1 Tutor */}
        <aside className="hidden lg:block lg:sticky lg:top-20 lg:col-span-5">
          {tutorPanel}
        </aside>
      </div>

      {/* Mobile Floating Luma Tutor Pill + Slide-up Sheet */}
      <div className="lg:hidden">
        {!mobileTutorOpen ? (
          <button
            type="button"
            onClick={() => setMobileTutorOpen(true)}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#4E7E6A] px-4 py-3 text-xs font-bold text-white shadow-lg"
          >
            <MessageCircle className="h-4 w-4" />
            {t("Ask Luma Tutor", "Hỏi Gia sư Luma")}
          </button>
        ) : (
          <div className="fixed inset-0 z-50 flex items-end bg-black/40 p-3 backdrop-blur-xs">
            <div className="w-full">{tutorPanel}</div>
          </div>
        )}
      </div>
    </div>
  );
}
