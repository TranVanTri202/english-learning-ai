"use client";

import { useState } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import type {
  CefrLevel,
  CoachExamDto,
  CoachExamResultDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { speakText, stopSpeech } from "@/lib/speech";
import { CoachVoiceInput } from "./coach-voice-input";

interface CoachExamRoomProps {
  lang: "en" | "vi";
  targetLevel: CefrLevel;
  examType: "LEVEL_UP" | "CHALLENGE" | "WEEKLY_CHECK" | "SUPPLEMENTAL_SPEAKING";
  hasMicrophone: boolean;
  onFinished: () => void;
  onCancel: () => void;
}

export function CoachExamRoom({
  lang,
  targetLevel,
  examType: initialExamType,
  hasMicrophone,
  onFinished,
  onCancel,
}: CoachExamRoomProps) {
  const t = (en: string, vi: string) => (lang === "vi" ? vi : en);
  const examTypeLabel = (code: string) => {
    const map: Record<string, { en: string; vi: string }> = {
      LEVEL_UP: { en: "Level-Up Exam", vi: "Thi lên cấp" },
      WEEKLY_CHECK: { en: "Weekly Checkup", vi: "Kiểm tra tuần" },
      CHALLENGE: { en: "Fast-Track Challenge", vi: "Thử thách nhanh" },
      SUPPLEMENTAL_SPEAKING: { en: "Speaking Verification", vi: "Thi bổ sung Nói" },
    };
    const m = map[code];
    return m ? (lang === "vi" ? m.vi : m.en) : code;
  };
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
  const verificationLabel = (status: string) => {
    if (status === "FULLY_VERIFIED") return t("Fully Verified", "Đã xác thực đầy đủ");
    if (status === "PARTIALLY_VERIFIED") return t("Partially Verified", "Xác thực một phần");
    return t("Unverified", "Chưa xác thực");
  };

  const [examType, setExamType] = useState(initialExamType);
  const [exam, setExam] = useState<CoachExamDto | null>(null);
  const [result, setResult] = useState<CoachExamResultDto | null>(null);
  const [answers, setAnswers] = useState<
    Record<
      string,
      {
        selectedIndex?: number;
        answerText?: string;
        usedVoice?: boolean;
        durationSec?: number;
        wordCount?: number;
      }
    >
  >({});
  const [confirmExit, setConfirmExit] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartExam = async () => {
    setLoading(true);
    setError(null);
    try {
      const started = await apiClient.startCoachExam({
        idempotencyKey: `exam-start:${examType}:${targetLevel}:${Date.now()}`,
        examType,
        targetLevel,
        hasMicrophone,
      });
      setExam(started);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Cannot start exam right now.", "Chưa thể mở phòng thi lúc này."),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!exam) return;
    setLoading(true);
    setError(null);
    try {
      const payloadAnswers = exam.items.map((it) => {
        const a = answers[it.itemKey] ?? {};
        const effectiveMode: "CHOICE" | "TEXT" | "VOICE_STT" =
          it.inputMode === "VOICE_STT"
            ? a.usedVoice
              ? "VOICE_STT"
              : "TEXT"
            : it.inputMode;
        return {
          itemKey: it.itemKey,
          inputMode: effectiveMode,
          selectedIndex:
            it.inputMode === "CHOICE" ? a.selectedIndex : undefined,
          answerText: it.inputMode !== "CHOICE" ? a.answerText : undefined,
          sttWordCount: a.usedVoice ? a.wordCount : undefined,
          audioDurationSec: a.usedVoice ? a.durationSec : undefined,
        };
      });

      const res = await apiClient.submitCoachExam(exam.id, {
        idempotencyKey: `exam-sub:${exam.id}`,
        answers: payloadAnswers,
      });
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Exam submission failed.", "Nộp bài thi thất bại."),
      );
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
            result.passed
              ? "bg-[#6B9D89]/15 text-[#4E7E6A] dark:text-[#8EC5AE]"
              : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          }`}
        >
          {result.passed ? (
            <Award className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {result.passed
            ? t("Exam Passed!", "Đạt bài thi!")
            : t("Remedial Plan Created", "Đã tạo lộ trình Ôn bù (Remedial)")}
        </div>

        <h2 className="mt-4 text-2xl font-bold text-[var(--text-primary)]">
          {result.overallScore}/100 · {examTypeLabel(result.examType)} ({result.targetLevel})
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {result.summaryVi}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Object.entries(result.skillResults).map(([skill, score]) => (
            <div
              key={skill}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
            >
              <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                {skillLabel(skill)}
              </div>
              <div className="mt-1 text-lg font-bold text-[var(--text-primary)]">
                {score}%
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--text-secondary)]">
          <div>
            {t("Verified Level:", "Trình độ đã xác thực:")}{" "}
            <strong className="text-[var(--text-primary)]">
              {result.promotedVerifiedLevel}
            </strong>{" "}
            · {t("Next Learning Level:", "Cấp học tiếp theo:")}{" "}
            <strong className="text-[#4E7E6A] dark:text-[#8EC5AE]">
              {result.newLearningLevel}
            </strong>{" "}
            · {verificationLabel(result.verificationStatus)}
          </div>
        </div>

        <button
          type="button"
          onClick={onFinished}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3F6A58]"
        >
          <CheckCircle2 className="h-4 w-4" />
          {result.remedialRequired
            ? t("Start Remedial Practice", "Bắt đầu ôn tập củng cố")
            : t("Return to Roadmap", "Quay lại Lộ trình học")}
        </button>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#F5D99B]/40 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          <ShieldCheck className="h-4 w-4" />
          {examTypeLabel(examType)} · CEFR {targetLevel}
        </div>
        <h2 className="mt-4 text-xl font-bold text-[var(--text-primary)]">
          {examType === "LEVEL_UP"
            ? t(`CEFR ${targetLevel} Level-Up Exam`, `Phòng thi Lên cấp CEFR ${targetLevel}`)
            : examType === "SUPPLEMENTAL_SPEAKING"
              ? t("Supplemental Voice Speaking Verification", "Thi bổ sung kỹ năng Nói (Voice)")
              : `${examTypeLabel(examType)} · CEFR ${targetLevel}`}
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t(
            "Questions are pulled strictly from the isolated Assessment Exam bank (zero overlap with practice items).",
            "Đề thi được lấy hoàn toàn từ Ngân hàng Đánh giá tách biệt (0 trùng lặp với bài luyện tập).",
          )}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: "LEVEL_UP", vi: "Thi lên cấp", en: "Level-Up" },
              { id: "WEEKLY_CHECK", vi: "Kiểm tra tuần", en: "Weekly Check" },
              { id: "CHALLENGE", vi: "Thử thách nhanh", en: "Challenge" },
              { id: "SUPPLEMENTAL_SPEAKING", vi: "Bổ sung Nói", en: "Speaking Check" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setExamType(opt.id);
                setError(null);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                examType === opt.id
                  ? "bg-[#4E7E6A] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              {lang === "vi" ? opt.vi : opt.en}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-2xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {t("Cancel", "Hủy")}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleStartExam()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4E7E6A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3F6A58] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {t("Enter Exam Room", "Vào phòng thi")}
          </button>
        </div>
      </div>
    );
  }

  const answeredCount = exam.items.filter((it) => {
    const a = answers[it.itemKey];
    return it.inputMode === "CHOICE"
      ? typeof a?.selectedIndex === "number"
      : Boolean(a?.answerText?.trim());
  }).length;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3.5">
        <span className="text-sm font-bold text-[var(--text-primary)]">
          {examTypeLabel(exam.examType)} · CEFR {exam.targetLevel}
        </span>
        <span className="text-xs font-semibold text-[#4E7E6A] dark:text-[#8EC5AE]">
          {t("Answered:", "Đã làm:")} {answeredCount}/{exam.items.length}
        </span>
      </div>

      {exam.items.map((it, idx) => {
        const promptText =
          (typeof it.payload.questionEn === "string" && it.payload.questionEn) ||
          (typeof it.payload.question === "string" && it.payload.question) ||
          (typeof it.payload.viPrompt === "string" && it.payload.viPrompt) ||
          (typeof it.payload.promptEn === "string" && it.payload.promptEn) ||
          (typeof it.payload.aiOpeningEn === "string" && it.payload.aiOpeningEn) ||
          (typeof it.payload.promptVi === "string" && it.payload.promptVi) ||
          it.itemCode;
        const passageText =
          typeof it.payload.passageEn === "string" &&
          it.payload.passageEn !== promptText
            ? it.payload.passageEn
            : null;
        const audioScript =
          typeof it.payload.audioScriptEn === "string"
            ? it.payload.audioScriptEn
            : null;
        const options = Array.isArray(it.payload.options)
          ? it.payload.options.filter((x): x is string => typeof x === "string")
          : [];
        const cur = answers[it.itemKey] ?? {};

        return (
          <div
            key={it.itemKey}
            className="luma-card p-6 sm:p-7"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A6A1D9]/18 px-3 py-1 text-xs font-bold text-[#5E5696] dark:text-[#C5C1F0]">
              {t(`Question ${idx + 1}`, `Câu ${idx + 1}`)} · {skillLabel(it.skill)} · {it.cefrLevel}
            </div>
            {audioScript && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#6B9D89]/35 bg-[#6B9D89]/10 px-4 py-3 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {t("Listening recording — listen carefully before choosing.", "Đoạn nghe đề thi — nghe kỹ trước khi chọn đáp án.")}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakText(audioScript, 1.0)}
                    className="btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-bold"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {t("Play", "Nghe")}
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(audioScript, 0.75)}
                    className="rounded-full border border-[#4E7E6A]/40 bg-[var(--bg-card)] px-2.5 py-1.5 font-bold text-[#3E6A58] dark:text-[#8EC5AE]"
                  >
                    0.75×
                  </button>
                </div>
              </div>
            )}
            {passageText && !audioScript && (
              <div className="mt-4 rounded-2xl border border-[#A6A1D9]/35 bg-[var(--bg-surface)]/80 p-4">
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#5E5696] dark:text-[#C5C1F0]">
                  {t("Reading Passage", "Đoạn văn đọc hiểu")}
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                  {passageText}
                </p>
              </div>
            )}
            <p className="mt-4 text-[16.5px] font-extrabold leading-relaxed text-[var(--text-primary)]">
              {promptText}
            </p>

            {it.inputMode === "CHOICE" && options.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {options.map((opt, optIdx) => {
                  const active = cur.selectedIndex === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [it.itemKey]: { selectedIndex: optIdx },
                        }))
                      }
                      className={`flex min-h-[52px] items-center gap-3 rounded-2xl border-[1.5px] px-4 py-3 text-left text-[13.5px] leading-snug transition-all hover:-translate-y-0.5 ${
                        active
                          ? "border-[#4E7E6A] bg-[#6B9D89]/15 font-semibold text-[var(--text-primary)] shadow-xs"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-primary)] hover:border-[#6B9D89]"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold ${
                          active
                            ? "border-[#4E7E6A] bg-[#4E7E6A] text-white"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : it.inputMode === "VOICE_STT" ? (
              <div className="mt-4">
                <CoachVoiceInput
                  lang={lang}
                  itemKey={it.itemKey}
                  value={cur.answerText ?? ""}
                  onChange={(txt, meta) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [it.itemKey]: {
                        answerText: txt,
                        usedVoice: meta.usedVoice,
                        durationSec: meta.durationSec,
                        wordCount: meta.wordCount,
                      },
                    }))
                  }
                />
              </div>
            ) : (
              <textarea
                rows={4}
                value={cur.answerText ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [it.itemKey]: { answerText: e.target.value },
                  }))
                }
                placeholder={t("Type your answer...", "Nhập câu trả lời của bạn...")}
                className="mt-4 w-full resize-none rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4 text-[14.5px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[#4E7E6A] focus:ring-2 focus:ring-[#6B9D89]/25"
              />
            )}
          </div>
        );
      })}

      {error && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => setConfirmExit(true)}
          className="rounded-2xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)]"
        >
          {t("Exit", "Thoát")}
        </button>
        <button
          type="button"
          disabled={loading || answeredCount === 0}
          onClick={() => {
            stopSpeech();
            void handleSubmitExam();
          }}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#4E7E6A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3F6A58] disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("Submit Exam", "Nộp bài thi")}
        </button>
      </div>

      {confirmExit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xl">
            <h3 className="text-base font-extrabold text-[var(--text-primary)]">
              {t("Leave the exam?", "Thoát khỏi phòng thi?")}
            </h3>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              {t(
                "Your unsubmitted answers in this exam will be discarded.",
                "Các câu bạn chưa nộp trong phòng thi này sẽ không được lưu.",
              )}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                {t("Continue Exam", "Làm tiếp")}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setConfirmExit(false);
                  onCancel();
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
              >
                {t("Leave", "Thoát phòng thi")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
