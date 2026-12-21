"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  ToeicBankResponseDto,
  ToeicPart7ItemDto,
} from "@english-learning/contracts";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

import { apiClient } from "@/lib/api";
import { ThemeMascotImage } from "@/components/luma-mascot";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { type NeuralVoice, speakSequence, speakText, stopSpeech } from "@/lib/speech";

interface ToeicMiniTestProps {
  bank: ToeicBankResponseDto;
  rate: number;
  initialAutoResume?: boolean;
  t: (en: string, vi: string) => string;
  onExit: () => void;
  onCompleted: () => void;
}

type ExamMode = "full" | "mini";
type ExamPart = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const LETTERS = ["A", "B", "C", "D"] as const;
const FULL_TEST_SECONDS = 120 * 60; // 2 hours
const MINI_TEST_SECONDS = 20 * 60; // 20 minutes
const TOEIC_DRAFT_STORAGE_KEY = "luma_toeic_mock_draft_v1";

interface ToeicExamDraft {
  examMode: ExamMode;
  testPreset: 0 | 1 | 2;
  activePart: ExamPart;
  secondsLeft: number;
  answers: Record<string, number>;
  savedAt: string;
}

function loadToeicDraft(): ToeicExamDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOEIC_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ToeicExamDraft>;
    if (
      (parsed.examMode !== "full" && parsed.examMode !== "mini") ||
      (parsed.testPreset !== 0 && parsed.testPreset !== 1 && parsed.testPreset !== 2) ||
      typeof parsed.secondsLeft !== "number" ||
      parsed.secondsLeft <= 0 ||
      !parsed.answers ||
      typeof parsed.answers !== "object"
    ) {
      return null;
    }
    const part =
      typeof parsed.activePart === "number" && parsed.activePart >= 1 && parsed.activePart <= 7
        ? (parsed.activePart as ExamPart)
        : 1;
    return {
      examMode: parsed.examMode,
      testPreset: parsed.testPreset,
      activePart: part,
      secondsLeft: Math.floor(parsed.secondsLeft),
      answers: parsed.answers,
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function saveToeicDraft(draft: ToeicExamDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOEIC_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

function clearToeicDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOEIC_DRAFT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function formatTimer(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function selectWithOffset<T>(arr: T[], count: number, offsetStep: number): T[] {
  if (arr.length === 0) return [];
  const offset = offsetStep % arr.length;
  const rotated = [...arr.slice(offset), ...arr.slice(0, offset)];
  const result: T[] = [];
  for (let i = 0; i < count; i += 1) {
    result.push(rotated[i % rotated.length]!);
  }
  return result;
}

function buildPart7ForTargetQuestions(
  items: ToeicPart7ItemDto[],
  targetQuestions: number,
  offsetStep: number,
): Array<ToeicPart7ItemDto & { instanceKey: string }> {
  if (items.length === 0) return [];
  const offset = offsetStep % items.length;
  const rotated = [...items.slice(offset), ...items.slice(0, offset)];
  const selected: Array<ToeicPart7ItemDto & { instanceKey: string }> = [];
  let totalQ = 0;
  let idx = 0;

  while (totalQ < targetQuestions && idx < rotated.length * 3) {
    const base = rotated[idx % rotated.length]!;
    const remaining = targetQuestions - totalQ;
    const slicedQuestions =
      base.questions.length > remaining
        ? base.questions.slice(0, remaining)
        : base.questions;
    selected.push({
      ...base,
      questions: slicedQuestions,
      instanceKey: `${base.id}-${idx}`,
    });
    totalQ += slicedQuestions.length;
    idx += 1;
  }

  return selected;
}

export function ToeicMiniTest({
  bank,
  rate,
  initialAutoResume = false,
  t,
  onExit,
  onCompleted,
}: ToeicMiniTestProps) {
  const [phase, setPhase] = useState<"lobby" | "exam">("lobby");
  const [examMode, setExamMode] = useState<ExamMode>("full");
  const [testPreset, setTestPreset] = useState<0 | 1 | 2>(0);
  const [activePart, setActivePart] = useState<ExamPart>(1);
  const [secondsLeft, setSecondsLeft] = useState(FULL_TEST_SECONDS);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [savedDraft, setSavedDraft] = useState<ToeicExamDraft | null>(null);
  const [idleOnPartSec, setIdleOnPartSec] = useState(0);
  const [examRate, setExamRate] = useState<number>(rate);

  const isEnMode = t("__EN__", "__VI__") === "__EN__";
  const formatExplanation = (
    expVi: string,
    expEn: string | undefined,
    letter: string,
    correctText?: string,
  ) => {
    if (!isEnMode) return expVi;
    if (expEn && expEn.trim()) return expEn;
    return correctText
      ? `Correct answer: (${letter}) ${correctText}`
      : `Correct answer: (${letter})`;
  };

  useEffect(() => {
    const draft = loadToeicDraft();
    setSavedDraft(draft);
    if (initialAutoResume && draft) {
      setExamMode(draft.examMode);
      setTestPreset(draft.testPreset);
      setActivePart(draft.activePart);
      setSecondsLeft(draft.secondsLeft);
      setAnswers(draft.answers);
      setSubmitted(false);
      setPhase("exam");
    }
  }, [initialAutoResume]);

  const testSet = useMemo(() => {
    const isFull = examMode === "full";
    const offsetSeeds = [7, 13, 3];
    const step = offsetSeeds[testPreset] ?? 7;
    return {
      part1: selectWithOffset(bank.part1, isFull ? 6 : 2, step).map((item, i) => ({
        ...item,
        instanceKey: `p1-${item.id}-${i}`,
      })),
      part2: selectWithOffset(bank.part2, isFull ? 25 : 4, step).map((item, i) => ({
        ...item,
        instanceKey: `p2-${item.id}-${i}`,
      })),
      part3: selectWithOffset(bank.part3, isFull ? 13 : 1, step).map((item, i) => ({
        ...item,
        instanceKey: `p3-${item.id}-${i}`,
      })),
      part4: selectWithOffset(bank.part4, isFull ? 10 : 1, step).map((item, i) => ({
        ...item,
        instanceKey: `p4-${item.id}-${i}`,
      })),
      part5: selectWithOffset(bank.part5, isFull ? 30 : 6, step).map((item, i) => ({
        ...item,
        instanceKey: `p5-${item.id}-${i}`,
      })),
      part6: selectWithOffset(bank.part6, isFull ? 4 : 1, step).map((item, i) => ({
        ...item,
        instanceKey: `p6-${item.id}-${i}`,
      })),
      part7: buildPart7ForTargetQuestions(bank.part7, isFull ? 54 : 3, step),
    };
  }, [bank, examMode, testPreset]);

  useEffect(() => {
    if (phase !== "exam" || submitted || showExitConfirm) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
      setIdleOnPartSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, submitted, showExitConfirm]);

  useEffect(() => {
    setIdleOnPartSec(0);
  }, [activePart, answers, phase]);

  // Auto-save live exam progress so refreshing or stepping away never loses answers
  useEffect(() => {
    if (phase !== "exam" || submitted || secondsLeft <= 0) return;
    const draft: ToeicExamDraft = {
      examMode,
      testPreset,
      activePart,
      secondsLeft,
      answers,
      savedAt: new Date().toISOString(),
    };
    saveToeicDraft(draft);
    setSavedDraft(draft);
  }, [phase, submitted, examMode, testPreset, activePart, secondsLeft, answers]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const partCounts: Record<ExamPart, number> = useMemo(
    () => ({
      1: testSet.part1.length,
      2: testSet.part2.length,
      3: testSet.part3.reduce((acc, i) => acc + i.questions.length, 0),
      4: testSet.part4.reduce((acc, i) => acc + i.questions.length, 0),
      5: testSet.part5.length,
      6: testSet.part6.reduce((acc, i) => acc + i.questions.length, 0),
      7: testSet.part7.reduce((acc, i) => acc + i.questions.length, 0),
    }),
    [testSet],
  );

  const partStartNumber: Record<ExamPart, number> = useMemo(() => {
    const p1 = 1;
    const p2 = p1 + partCounts[1];
    const p3 = p2 + partCounts[2];
    const p4 = p3 + partCounts[3];
    const p5 = p4 + partCounts[4];
    const p6 = p5 + partCounts[5];
    const p7 = p6 + partCounts[6];
    return { 1: p1, 2: p2, 3: p3, 4: p4, 5: p5, 6: p6, 7: p7 };
  }, [partCounts]);

  const scoreSummary = useMemo(() => {
    const byPart: Record<ExamPart, { correct: number; total: number }> = {
      1: { correct: 0, total: 0 },
      2: { correct: 0, total: 0 },
      3: { correct: 0, total: 0 },
      4: { correct: 0, total: 0 },
      5: { correct: 0, total: 0 },
      6: { correct: 0, total: 0 },
      7: { correct: 0, total: 0 },
    };

    for (const item of testSet.part1) {
      byPart[1].total += 1;
      if (answers[item.instanceKey] === item.correctIndex) byPart[1].correct += 1;
    }
    for (const item of testSet.part2) {
      byPart[2].total += 1;
      if (answers[item.instanceKey] === item.correctIndex) byPart[2].correct += 1;
    }
    for (const item of testSet.part3) {
      item.questions.forEach((q, idx) => {
        byPart[3].total += 1;
        if (answers[`${item.instanceKey}:${idx}`] === q.correctIndex) byPart[3].correct += 1;
      });
    }
    for (const item of testSet.part4) {
      item.questions.forEach((q, idx) => {
        byPart[4].total += 1;
        if (answers[`${item.instanceKey}:${idx}`] === q.correctIndex) byPart[4].correct += 1;
      });
    }
    for (const item of testSet.part5) {
      byPart[5].total += 1;
      if (answers[item.instanceKey] === item.correctIndex) byPart[5].correct += 1;
    }
    for (const item of testSet.part6) {
      item.questions.forEach((q, idx) => {
        byPart[6].total += 1;
        if (answers[`${item.instanceKey}:${idx}`] === q.correctIndex) byPart[6].correct += 1;
      });
    }
    for (const item of testSet.part7) {
      item.questions.forEach((q, idx) => {
        byPart[7].total += 1;
        if (answers[`${item.instanceKey}:${idx}`] === q.correctIndex) byPart[7].correct += 1;
      });
    }

    const listeningCorrect =
      byPart[1].correct + byPart[2].correct + byPart[3].correct + byPart[4].correct;
    const listeningTotal =
      byPart[1].total + byPart[2].total + byPart[3].total + byPart[4].total;
    const readingCorrect = byPart[5].correct + byPart[6].correct + byPart[7].correct;
    const readingTotal = byPart[5].total + byPart[6].total + byPart[7].total;

    const estListening = Math.max(
      5,
      Math.min(495, Math.round(((listeningCorrect / Math.max(1, listeningTotal)) * 495) / 5) * 5),
    );
    const estReading = Math.max(
      5,
      Math.min(495, Math.round(((readingCorrect / Math.max(1, readingTotal)) * 495) / 5) * 5),
    );

    return {
      byPart,
      listeningCorrect,
      listeningTotal,
      readingCorrect,
      readingTotal,
      totalCorrect: listeningCorrect + readingCorrect,
      totalQuestions: listeningTotal + readingTotal,
      estListening,
      estReading,
      estTotal: estListening + estReading,
    };
  }, [answers, testSet]);

  const startExam = () => {
    stopSpeech();
    clearToeicDraft();
    setSavedDraft(null);
    setShowExitConfirm(false);
    setPlayingKey(null);
    setAnswers({});
    setSubmitted(false);
    setActivePart(1);
    setSecondsLeft(examMode === "full" ? FULL_TEST_SECONDS : MINI_TEST_SECONDS);
    setPhase("exam");
  };

  const resumeSavedDraft = () => {
    if (!savedDraft) return;
    stopSpeech();
    setShowExitConfirm(false);
    setPlayingKey(null);
    setExamMode(savedDraft.examMode);
    setTestPreset(savedDraft.testPreset);
    setActivePart(savedDraft.activePart);
    setSecondsLeft(savedDraft.secondsLeft);
    setAnswers(savedDraft.answers);
    setSubmitted(false);
    setPhase("exam");
  };

  const handlePauseAndSaveExit = () => {
    stopSpeech();
    setPlayingKey(null);
    const draft: ToeicExamDraft = {
      examMode,
      testPreset,
      activePart,
      secondsLeft,
      answers,
      savedAt: new Date().toISOString(),
    };
    saveToeicDraft(draft);
    setSavedDraft(draft);
    setShowExitConfirm(false);
    setPhase("lobby");
  };

  const handleDiscardAndExit = () => {
    stopSpeech();
    setPlayingKey(null);
    clearToeicDraft();
    setSavedDraft(null);
    setAnswers({});
    setShowExitConfirm(false);
    setPhase("lobby");
  };

  const handleSubmit = () => {
    stopSpeech();
    setPlayingKey(null);
    clearToeicDraft();
    setSavedDraft(null);
    setShowExitConfirm(false);
    setShowSubmitConfirm(false);
    setSubmitted(true);
    const pct = Math.round(
      (scoreSummary.totalCorrect / Math.max(1, scoreSummary.totalQuestions)) * 100,
    );
    if (pct >= 60) {
      playSuccessSound();
    } else {
      playErrorSound();
    }

    // Record only parts where the user actually answered at least 1 question
    const answeredByPart: Record<ExamPart, number> = {
      1: testSet.part1.filter((i) => answers[i.instanceKey] !== undefined).length,
      2: testSet.part2.filter((i) => answers[i.instanceKey] !== undefined).length,
      3: testSet.part3.reduce(
        (acc, i) => acc + i.questions.filter((_, qi) => answers[`${i.instanceKey}:${qi}`] !== undefined).length,
        0,
      ),
      4: testSet.part4.reduce(
        (acc, i) => acc + i.questions.filter((_, qi) => answers[`${i.instanceKey}:${qi}`] !== undefined).length,
        0,
      ),
      5: testSet.part5.filter((i) => answers[i.instanceKey] !== undefined).length,
      6: testSet.part6.reduce(
        (acc, i) => acc + i.questions.filter((_, qi) => answers[`${i.instanceKey}:${qi}`] !== undefined).length,
        0,
      ),
      7: testSet.part7.reduce(
        (acc, i) => acc + i.questions.filter((_, qi) => answers[`${i.instanceKey}:${qi}`] !== undefined).length,
        0,
      ),
    };

    const partSummaries: Array<{ part: ExamPart; correct: number; answered: number }> = ([
      1, 2, 3, 4, 5, 6, 7,
    ] as const).map((p) => ({
      part: p,
      correct: scoreSummary.byPart[p].correct,
      answered: answeredByPart[p],
    }));

    void Promise.allSettled(
      partSummaries
        .filter((s) => s.answered > 0)
        .map((s) =>
          apiClient.recordToeicAttempt({
            itemId: `${examMode}-test-${testPreset + 1}-p${s.part}`,
            part: s.part,
            correctCount: s.correct,
            totalCount: s.answered,
          }),
        ),
    ).then(() => {
      onCompleted();
    });
  };

  useEffect(() => {
    if (phase === "exam" && secondsLeft === 0 && !submitted) {
      handleSubmit();
    }
  }, [phase, secondsLeft]);

  // Smoothly scroll back to top when switching TOEIC exam parts or viewing results
  useEffect(() => {
    if (phase === "exam") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activePart, phase, submitted]);

  const togglePlay = (key: string, fn: () => void) => {
    if (playingKey === key) {
      stopSpeech();
      setPlayingKey(null);
      return;
    }
    setPlayingKey(key);
    fn();
  };

  // --- LOBBY SCREEN ---
  if (phase === "lobby") {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onExit();
            }}
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition hover:opacity-85"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Back to Practice", "Quay lại luyện từng Part")}
          </button>
        </div>

        {/* Saved In-Progress Exam Resume Banner */}
        {savedDraft && (
          <div
            className="luma-card p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border"
            style={{
              backgroundColor: "var(--accent-warm-soft)",
              borderColor: "var(--accent-warm)",
            }}
          >
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent-warm-text)" }}>
                <Clock className="h-3.5 w-3.5" />
                <span>{t("Paused Exam Saved", "Bài thi đang tạm dừng")}</span>
              </div>
              <div className="text-[15px] font-extrabold">
                {savedDraft.examMode === "full" ? "TOEIC Full Test" : "TOEIC Mini Test"} #{savedDraft.testPreset + 1} · Part {savedDraft.activePart}
              </div>
              <div className="text-[12px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                {t("Answered", "Đã làm")}: {Object.keys(savedDraft.answers).length}{" "}
                {t("questions", "câu")} · {t("Time left", "Còn lại")}: {formatTimer(savedDraft.secondsLeft)}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={resumeSavedDraft}
                className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-extrabold shadow-sm transition hover:opacity-95"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{t("Resume Exam", "Tiếp tục làm bài")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  clearToeicDraft();
                  setSavedDraft(null);
                }}
                className="glass-pill rounded-full px-3.5 py-2 text-[12px] font-bold transition hover:opacity-85"
                style={{ color: "var(--status-error-text)" }}
              >
                {t("Discard", "Xóa nháp")}
              </button>
            </div>
          </div>
        )}

        <div className="luma-card overflow-hidden p-4 sm:p-7 space-y-4 sm:space-y-6">
          {/* Lobby Hero Header with 3D TOEIC Robot */}
          <div
            className="rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 border"
            style={{
              background:
                "linear-gradient(135deg, var(--bg-surface-strong) 0%, var(--brand-primary-soft) 100%)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="space-y-2 max-w-lg">
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                style={{
                  backgroundColor: "var(--bg-surface-strong)",
                  color: "var(--brand-primary-text)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <Award className="h-3.5 w-3.5" />
                <span>{t("ETS Official Format · 200 Questions · 990 Scale", "Cấu trúc chuẩn ETS · 200 câu · Thang 990")}</span>
              </div>
              <h2 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
                {t("TOEIC Mock Exam Room", "Phòng Thi Thử TOEIC Chuẩn Quốc Tế")}
              </h2>
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Choose Full Test (2 hours, 200 questions) or Quick Mini Test (20 minutes) with authentic US/UK/AU/CA voices.",
                  "Chọn Full Test chuẩn 2 giờ (100 câu Nghe + 100 câu Đọc) hoặc Mini Test 20 phút, chấm điểm thang 990 tự động.",
                )}
              </p>
            </div>
            <ThemeMascotImage
              robotSrc="/illustrations/robots/robot-toeic.png?v=2"
              pandaVariant="toeic"
              alt="Luma TOEIC Exam Coach"
              className="hidden sm:block h-36 w-36 shrink-0 object-contain drop-shadow-md select-none pointer-events-none"
            />
          </div>

          {/* 4 Official Exam Stat Pills */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>{t("Duration", "Thời gian")}</div>
              <div className="mt-1 text-[17px] font-extrabold">
                {examMode === "full" ? t("2 Hours", "2 giờ (120p)") : t("20 Min", "20 phút")}
              </div>
            </div>
            <div className="rounded-2xl border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>Listening</div>
              <div className="mt-1 text-[17px] font-extrabold">
                {examMode === "full" ? t("100 Qs", "100 câu") : t("12 Qs", "12 câu")}
              </div>
            </div>
            <div className="rounded-2xl border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>Reading</div>
              <div className="mt-1 text-[17px] font-extrabold">
                {examMode === "full" ? t("100 Qs", "100 câu") : t("13 Qs", "13 câu")}
              </div>
            </div>
            <div className="rounded-2xl border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>{t("Max Score", "Điểm tối đa")}</div>
              <div className="mt-1 text-[17px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                {t("990 pts", "990 điểm")}
              </div>
            </div>
          </div>

          {/* Mode Selector: Full Test vs Mini Test */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setExamMode("full")}
              className="rounded-2xl border p-4 text-left transition"
              style={
                examMode === "full"
                  ? {
                      borderColor: "var(--brand-primary-action)",
                      backgroundColor: "var(--brand-primary-soft)",
                      boxShadow: "0 0 0 2px color-mix(in srgb, var(--brand-primary) 22%, transparent)",
                    }
                  : {
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-surface-strong)",
                    }
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[14px]">
                  {t("Full Test (Official 200 Qs)", "Full Test Chuẩn Thi Thật (200 câu)")}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shrink-0"
                  style={{ backgroundColor: "var(--brand-primary-action)" }}
                >
                  {t("120 min", "120 phút")}
                </span>
              </div>
              <p className="mt-1.5 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                P1 (6) · P2 (25) · P3 (39) · P4 (30) · P5 (30) · P6 (16) · P7 (54)
              </p>
            </button>

            <button
              type="button"
              onClick={() => setExamMode("mini")}
              className="rounded-2xl border p-4 text-left transition"
              style={
                examMode === "mini"
                  ? {
                      borderColor: "var(--brand-primary-action)",
                      backgroundColor: "var(--brand-primary-soft)",
                      boxShadow: "0 0 0 2px color-mix(in srgb, var(--brand-primary) 22%, transparent)",
                    }
                  : {
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-surface-strong)",
                    }
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[14px]">
                  {t("Quick Mini Test (25 Qs)", "Mini Test Nhanh (25 câu)")}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0"
                  style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}
                >
                  {t("20 min", "20 phút")}
                </span>
              </div>
              <p className="mt-1.5 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Fast check across all 7 parts when short on time.",
                  "Trộn đủ cả 7 Part để kiểm tra nhanh trình độ trong 20 phút.",
                )}
              </p>
            </button>
          </div>

          {/* Preset Exam Set Selector */}
          <div className="space-y-2">
            <div className="text-[12.5px] font-extrabold" style={{ color: "var(--text-secondary)" }}>
              {t("Select Exam Set", "Chọn bộ đề thi thử")}:
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                {
                  idx: 0 as const,
                  name: t("ETS Mock Set #1", "Bộ đề ETS Mock #1"),
                  desc: t("Standard balanced exam", "Đề tiêu chuẩn tổng hợp"),
                },
                {
                  idx: 1 as const,
                  name: t("ETS Mock Set #2", "Bộ đề ETS Mock #2"),
                  desc: t("Office & business travel focus", "Tập trung công sở & du lịch"),
                },
                {
                  idx: 2 as const,
                  name: t("ETS Mock Set #3 (AI Mix)", "Bộ đề ETS Mock #3 (AI Mix)"),
                  desc: t("Blended with AI-generated items", "Trộn thêm đề mới do AI tạo"),
                },
              ].map((s) => (
                <button
                  key={s.idx}
                  type="button"
                  onClick={() => setTestPreset(s.idx)}
                  className="rounded-2xl border p-3.5 text-left transition"
                  style={
                    testPreset === s.idx
                      ? {
                          borderColor: "var(--brand-primary-action)",
                          backgroundColor: "var(--brand-primary-soft)",
                        }
                      : {
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--bg-elevated)",
                        }
                  }
                >
                  <div className="flex items-center gap-1.5 text-[12.5px] font-extrabold">
                    {s.idx === 2 && <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--brand-primary-action)" }} />}
                    {s.name}
                  </div>
                  <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                    {s.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startExam}
            className="btn-accent inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[14px] font-extrabold shadow-md transition hover:opacity-95"
          >
            <Headphones className="h-4 w-4" />
            {examMode === "full"
              ? t("Start 2-Hour Full TOEIC Test (200 Qs)", "Bắt đầu Thi Thử Full TOEIC (200 câu · 120 phút)")
              : t("Start 20-Min Mini Test (25 Qs)", "Bắt đầu Mini Test (25 câu · 20 phút)")}
          </button>
        </div>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const answeredPct =
    scoreSummary.totalQuestions > 0
      ? Math.round((answeredCount / scoreSummary.totalQuestions) * 100)
      : 0;

  const requestSubmit = () => {
    if (answeredCount < scoreSummary.totalQuestions) {
      setShowSubmitConfirm(true);
      return;
    }
    handleSubmit();
  };

  return (
    <div className="space-y-5 pb-10 page-enter">
      {/* Upgraded Sticky Exam Control Bar */}
      <div className="luma-card sticky top-3 z-30 space-y-3 px-4 py-3.5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setPlayingKey(null);
                if (submitted) {
                  setPhase("lobby");
                } else {
                  setShowExitConfirm(true);
                }
              }}
              className="inline-flex h-8 items-center gap-1 rounded-full glass-pill px-3 text-xs font-bold hover:opacity-85 shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("Exit", "Thoát")}</span>
            </button>
            <div className="min-w-0">
              <div className="truncate text-[13.5px] font-extrabold">
                {examMode === "full" ? "TOEIC Full Test" : "TOEIC Mini Test"} #{testPreset + 1}
              </div>
              <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("Answered", "Đã chọn")}: {answeredCount}/{scoreSummary.totalQuestions} ({answeredPct}%)
                {answeredCount > 0 && (() => {
                  const totalBudget = examMode === "full" ? FULL_TEST_SECONDS : MINI_TEST_SECONDS;
                  const elapsed = Math.max(1, totalBudget - secondsLeft);
                  const avgSec = Math.round(elapsed / answeredCount);
                  return ` · ${t("Avg", "TB")} ${avgSec}s/${t("q", "câu")}`;
                })()}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setExamRate((r) => (r === 1 ? 0.85 : r === 0.85 ? 1.15 : 1.0))
              }
              title={t("Audio speed", "Tốc độ đọc")}
              className="glass-pill rounded-full px-2.5 py-1.5 text-[11px] font-extrabold hover:opacity-85"
            >
              {examRate === 1 ? "1.0x" : `${examRate}x`}
            </button>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold"
              style={
                secondsLeft < 300
                  ? { backgroundColor: "var(--status-error-soft)", color: "var(--status-error-text)" }
                  : { backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }
              }
            >
              <Clock className="h-3.5 w-3.5" />
              {formatTimer(secondsLeft)}
            </span>

            {!submitted ? (
              <button
                type="button"
                onClick={requestSubmit}
                className="btn-accent rounded-full px-4 py-1.5 text-xs font-extrabold shadow-sm hover:opacity-95"
              >
                {t("Submit Exam", "Nộp bài & Chấm điểm")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPhase("lobby")}
                className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold shadow-sm hover:opacity-95"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t("New Exam", "Chọn đề khác")}
              </button>
            )}
          </div>
        </div>

        {/* Live Exam Completion Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${answeredPct}%`,
              backgroundColor: "var(--brand-primary)",
            }}
          />
        </div>

        {!submitted &&
          ((activePart === 5 && idleOnPartSec >= 45) ||
            ((activePart === 6 || activePart === 7) && idleOnPartSec >= 75)) && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/15 px-3 py-1.5 text-[11.5px] font-bold text-amber-800 dark:text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {t(
                  `You've spent ${idleOnPartSec}s on Part ${activePart}. Consider picking an answer or moving on to manage time!`,
                  `Bạn đã dừng ${idleOnPartSec} giây ở Part ${activePart} — cân nhắc chọn nhanh hoặc sang câu tiếp theo để giữ nhịp thi!`,
                )}
              </span>
            </div>
          )}

        {/* Part 1 - Part 7 Fast Switcher */}
        <div className="flex flex-wrap gap-1.5 pb-0.5">
          {([1, 2, 3, 4, 5, 6, 7] as const).map((p) => {
            const active = activePart === p;
            const partStat = scoreSummary.byPart[p];
            return (
              <button
                key={p}
                type="button"
                onClick={() => {
                  stopSpeech();
                  setPlayingKey(null);
                  setActivePart(p);
                }}
                className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition"
                style={
                  active
                    ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                    : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                }
              >
                Part {p} ({submitted ? `${partStat.correct}/${partStat.total}` : partCounts[p]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Upgraded Score Report Banner */}
      {submitted && (
        <div
          className="luma-card p-5 sm:p-6 space-y-4"
          style={{
            background:
              "linear-gradient(135deg, var(--bg-surface-strong) 0%, var(--brand-primary-soft) 100%)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: "var(--brand-primary-action)" }}
              >
                <Trophy className="h-6 w-6" />
              </span>
              <div>
                <div className="text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--brand-primary-text)" }}>
                  {t("Estimated TOEIC Score", "Điểm TOEIC ước lượng (thang 990)")}
                </div>
                <div className="text-3xl font-extrabold">
                  {scoreSummary.estTotal} <span className="text-base font-bold opacity-60">/ 990</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
              <div className="rounded-2xl border px-4 py-2.5" style={{ backgroundColor: "var(--bg-surface-strong)", borderColor: "var(--border-subtle)" }}>
                <div style={{ color: "var(--text-muted)" }}>Listening (P1–P4)</div>
                <div className="text-[15px] font-extrabold">
                  {scoreSummary.listeningCorrect}/{scoreSummary.listeningTotal}{" "}
                  <span style={{ color: "var(--brand-primary-text)" }}>(~{scoreSummary.estListening}/495)</span>
                </div>
              </div>
              <div className="rounded-2xl border px-4 py-2.5" style={{ backgroundColor: "var(--bg-surface-strong)", borderColor: "var(--border-subtle)" }}>
                <div style={{ color: "var(--text-muted)" }}>Reading (P5–P7)</div>
                <div className="text-[15px] font-extrabold">
                  {scoreSummary.readingCorrect}/{scoreSummary.readingTotal}{" "}
                  <span style={{ color: "var(--brand-primary-text)" }}>(~{scoreSummary.estReading}/495)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {([1, 2, 3, 4, 5, 6, 7] as const).map((p) => {
              const st = scoreSummary.byPart[p];
              const ok = st.total > 0 && st.correct / st.total >= 0.7;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setActivePart(p)}
                  className="rounded-xl border px-2.5 py-2 text-center transition hover:opacity-90"
                  style={{
                    backgroundColor: "var(--bg-surface-strong)",
                    borderColor: activePart === p ? "var(--brand-primary)" : "var(--border-subtle)",
                  }}
                >
                  <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    Part {p}
                  </div>
                  <div
                    className="text-xs font-extrabold"
                    style={{ color: ok ? "var(--status-success-text)" : "var(--text-primary)" }}
                  >
                    {st.correct}/{st.total}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PART 1 */}
      {activePart === 1 && (
        <div className="space-y-4 luma-card p-5">
          <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
            Part 1 · Photographs ({testSet.part1.length} {t("questions", "câu")})
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {testSet.part1.map((item, idx) => {
              const key = item.instanceKey;
              const chosen = answers[key];
              return (
                <div
                  key={key}
                  className="space-y-3 rounded-2xl border border-stone-200/80 p-3.5 dark:border-[var(--border-subtle)]"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{t("Question", "Câu")} {partStartNumber[1] + idx}</span>
                  </div>
                  <img
                    src={item.imageUrl}
                    alt={`Part 1 #${idx + 1}`}
                    className="aspect-video w-full rounded-xl object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      togglePlay(key, () =>
                        speakSequence(
                          item.statements.map((s, si) => ({
                            text: `${LETTERS[si]}. ${s}`,
                            voice: item.voice as NeuralVoice,
                            pauseMs: 650,
                          })),
                          examRate,
                          undefined,
                          () => setPlayingKey(null),
                        ),
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary-action)] py-2 text-xs font-bold text-white"
                  >
                    {playingKey === key ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {playingKey === key ? t("Stop", "Dừng") : t("Play A–D", "Nghe A–D")}
                  </button>
                  <div className="grid grid-cols-4 gap-2">
                    {LETTERS.map((L, oi) => {
                      const isSelected = chosen === oi;
                      const isRight = item.correctIndex === oi;
                      let cls = "border-stone-200 bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)]";
                      if (submitted) {
                        if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
                        else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
                      } else if (isSelected) {
                        cls = "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]";
                      }
                      return (
                        <button
                          key={L}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((p) => ({ ...p, [key]: oi }))}
                          className={`rounded-xl border py-2 text-xs font-bold ${cls}`}
                        >
                          ({L})
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="text-[11.5px] text-stone-500 dark:text-zinc-400">
                      ({LETTERS[item.correctIndex]}) {item.statements[item.correctIndex]} —{" "}
                      {formatExplanation(
                        item.explanationVi,
                        item.explanationEn,
                        LETTERS[item.correctIndex]!,
                        item.statements[item.correctIndex],
                      )}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART 2 */}
      {activePart === 2 && (
        <div className="space-y-3 luma-card p-5">
          <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
            Part 2 · Question–Response ({testSet.part2.length} {t("questions", "câu")})
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {testSet.part2.map((item, idx) => {
              const key = item.instanceKey;
              const chosen = answers[key];
              return (
                <div
                  key={key}
                  className="space-y-2.5 rounded-2xl border border-stone-200/80 p-3.5 dark:border-[var(--border-subtle)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      {t("Question", "Câu")} {partStartNumber[2] + idx}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        togglePlay(key, () =>
                          speakSequence(
                            [
                              { text: item.questionText, voice: item.questionVoice as NeuralVoice, pauseMs: 700 },
                              ...item.responses.map((r, ri) => ({
                                text: `${LETTERS[ri]}. ${r}`,
                                voice: item.responseVoice as NeuralVoice,
                                pauseMs: 600,
                              })),
                            ],
                            examRate,
                            undefined,
                            () => setPlayingKey(null),
                          ),
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary-action)] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {playingKey === key ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {t("Play", "Nghe")}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(["A", "B", "C"] as const).map((L, oi) => {
                      const isSelected = chosen === oi;
                      const isRight = item.correctIndex === oi;
                      let cls = "border-stone-200 bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)]";
                      if (submitted) {
                        if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
                        else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
                      } else if (isSelected) {
                        cls = "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]";
                      }
                      return (
                        <button
                          key={L}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((p) => ({ ...p, [key]: oi }))}
                          className={`rounded-xl border py-2 text-xs font-bold ${cls}`}
                        >
                          ({L})
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="text-[11.5px] text-stone-500 dark:text-zinc-400">
                      Q: {item.questionText} → ({LETTERS[item.correctIndex]}) {item.responses[item.correctIndex]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART 3 & PART 4 */}
      {(activePart === 3 || activePart === 4) && (
        <div className="space-y-4">
          {(() => {
            const list = activePart === 3 ? testSet.part3 : testSet.part4;
            let runningQ = activePart === 3 ? partStartNumber[3] : partStartNumber[4];
            return list.map((item, groupIdx) => {
              const audioKey = item.instanceKey;
              const groupStart = runningQ;
              runningQ += item.questions.length;
              return (
              <div
                key={item.instanceKey}
                className="space-y-4 luma-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
                    Part {item.part} · #{groupIdx + 1} · {item.part === 3 ? item.contextLabel : item.talkType}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      togglePlay(audioKey, () => {
                        if (item.part === 3) {
                          speakSequence(
                            item.lines.map((l) => ({
                              text: l.text,
                              voice: l.voice as NeuralVoice,
                              pauseMs: 300,
                            })),
                            examRate,
                            undefined,
                            () => setPlayingKey(null),
                          );
                        } else {
                          speakText(item.transcript, examRate, item.voice as NeuralVoice, () =>
                            setPlayingKey(null),
                          );
                        }
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary-action)] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    {playingKey === audioKey ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {t("Play Audio", "Nghe đoạn")}
                  </button>
                </div>
                <div className="space-y-4">
                  {item.questions.map((q, qIdx) => {
                    const key = `${item.instanceKey}:${qIdx}`;
                    const chosen = answers[key];
                    const qNum = groupStart + qIdx;
                    return (
                      <div key={q.question} className="space-y-2">
                        <div className="text-xs font-bold">
                          {t("Question", "Câu")} {qNum}. {q.question}
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt, oi) => {
                            const isSelected = chosen === oi;
                            const isRight = q.correctIndex === oi;
                            let cls = "border-stone-200 bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)]";
                            if (submitted) {
                              if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
                              else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
                            } else if (isSelected) {
                              cls = "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]";
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={submitted}
                                onClick={() => setAnswers((p) => ({ ...p, [key]: oi }))}
                                className={`rounded-xl border px-3 py-2 text-left text-xs font-medium ${cls}`}
                              >
                                <span className="mr-1 font-bold">({LETTERS[oi]})</span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {submitted && (
                          <p className="text-[11.5px] text-stone-500 dark:text-zinc-400">
                            {formatExplanation(
                              q.explanationVi,
                              q.explanationEn,
                              LETTERS[q.correctIndex]!,
                              q.options[q.correctIndex],
                            )}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          });
          })()}
        </div>
      )}

      {/* PART 5 */}
      {activePart === 5 && (
        <div className="space-y-4 luma-card p-5">
          <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
            Part 5 · Incomplete Sentences ({testSet.part5.length} {t("questions", "câu")})
          </h3>
          <div className="space-y-4">
            {testSet.part5.map((item, idx) => {
              const key = item.instanceKey;
              const chosen = answers[key];
              return (
                <div
                  key={key}
                  className="space-y-2 border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-[var(--border-subtle)]"
                >
                  <div className="flex items-start gap-2 text-sm font-semibold">
                    <span>
                      {t("Question", "Câu")} {partStartNumber[5] + idx}. {item.sentence}
                    </span>
                    {submitted &&
                      (chosen === item.correctIndex ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-4">
                    {item.options.map((opt, oi) => {
                      const isSelected = chosen === oi;
                      const isRight = item.correctIndex === oi;
                      let cls = "border-stone-200 bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)]";
                      if (submitted) {
                        if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
                        else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
                      } else if (isSelected) {
                        cls = "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]";
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((p) => ({ ...p, [key]: oi }))}
                          className={`rounded-xl border px-3 py-2 text-left text-xs font-medium ${cls}`}
                        >
                          <span className="mr-1 font-bold">({LETTERS[oi]})</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="text-[11.5px] text-stone-500 dark:text-zinc-400">
                      {formatExplanation(
                        item.explanationVi,
                        item.explanationEn,
                        LETTERS[item.correctIndex]!,
                        item.options[item.correctIndex],
                      )}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART 6 */}
      {activePart === 6 && (
        <div className="space-y-4">
          {(() => {
            let runningQ6 = partStartNumber[6];
            return testSet.part6.map((item, idx) => {
              const groupStart = runningQ6;
              runningQ6 += item.questions.length;
              return (
            <div
              key={item.instanceKey}
              className="grid gap-5 luma-card p-5 lg:grid-cols-12 lg:items-start"
            >
              <div className="space-y-2 lg:col-span-6 lg:sticky lg:top-40 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto lg:pr-1">
                <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
                  Part 6 · #{idx + 1} · {item.title}
                </h3>
                <div className="whitespace-pre-line rounded-2xl bg-stone-50 p-4 text-xs leading-relaxed dark:bg-[var(--bg-canvas)]">
                  {item.passage}
                </div>
              </div>
              <div className="space-y-4 lg:col-span-6">
                {item.questions.map((q, qIdx) => {
                  const key = `${item.instanceKey}:${qIdx}`;
                  const chosen = answers[key];
                  const qNum = groupStart + qIdx;
                  return (
                    <div key={q.blankNumber} className="space-y-1.5">
                      <div className="text-xs font-bold">
                        {t("Question", "Câu")} {qNum} <span className="opacity-65">[{q.blankNumber}]</span>
                      </div>
                      <div className="grid gap-1.5">
                        {q.options.map((opt, oi) => {
                          const isSelected = chosen === oi;
                          const isRight = q.correctIndex === oi;
                          let cls = "border-stone-200 bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)]";
                          if (submitted) {
                            if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
                            else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
                          } else if (isSelected) {
                            cls = "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]";
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={submitted}
                              onClick={() => setAnswers((p) => ({ ...p, [key]: oi }))}
                              className={`rounded-xl border px-3 py-1.5 text-left text-xs ${cls}`}
                            >
                              <span className="mr-1 font-bold">({LETTERS[oi]})</span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {submitted && (
                        <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                          {formatExplanation(
                            q.explanationVi,
                            q.explanationEn,
                            LETTERS[q.correctIndex]!,
                            q.options[q.correctIndex],
                          )}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
            });
          })()}
        </div>
      )}

      {/* PART 7 */}
      {activePart === 7 && (
        <div className="space-y-4">
          {(() => {
            let runningQ7 = partStartNumber[7];
            return testSet.part7.map((item, idx) => {
              const groupStart = runningQ7;
              runningQ7 += item.questions.length;
              return (
            <div
              key={item.instanceKey}
              className="grid gap-5 luma-card p-5 lg:grid-cols-12 lg:items-start"
            >
              <div className="space-y-3 lg:col-span-6 lg:sticky lg:top-40 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto lg:pr-1">
                <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
                  Part 7 · #{idx + 1} · {item.title} ({item.passageType})
                </h3>
                {item.passages.map((p) => (
                  <div
                    key={p.label}
                    className="rounded-2xl bg-stone-50 p-3.5 text-xs leading-relaxed dark:bg-[var(--bg-canvas)]"
                  >
                    <div className="mb-1 font-bold text-[var(--brand-primary-text)]">
                      {p.label}
                    </div>
                    <div className="whitespace-pre-line">{p.content}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-4 lg:col-span-6">
                {item.questions.map((q, qIdx) => {
                  const key = `${item.instanceKey}:${qIdx}`;
                  const chosen = answers[key];
                  const qNum = groupStart + qIdx;
                  return (
                    <div key={q.question} className="space-y-1.5">
                      <div className="text-xs font-bold">
                        {t("Question", "Câu")} {qNum}. {q.question}
                      </div>
                      <div className="grid gap-1.5">
                        {q.options.map((opt, oi) => {
                          const isSelected = chosen === oi;
                          const isRight = q.correctIndex === oi;
                          let cls = "border-stone-200 bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)]";
                          if (submitted) {
                            if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
                            else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
                          } else if (isSelected) {
                            cls = "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]";
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={submitted}
                              onClick={() => setAnswers((p) => ({ ...p, [key]: oi }))}
                              className={`rounded-xl border px-3 py-1.5 text-left text-xs ${cls}`}
                            >
                              <span className="mr-1 font-bold">({LETTERS[oi]})</span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {submitted && (
                        <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                          {formatExplanation(
                            q.explanationVi,
                            q.explanationEn,
                            LETTERS[q.correctIndex]!,
                            q.options[q.correctIndex],
                          )}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
            });
          })()}
        </div>
      )}

      {/* Next Part Footer */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={activePart === 1}
          onClick={() => {
            stopSpeech();
            setPlayingKey(null);
            setActivePart((p) => Math.max(1, p - 1) as ExamPart);
          }}
          className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 disabled:opacity-40 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] dark:text-zinc-200"
        >
          ← {t("Previous Part", "Part trước")}
        </button>
        {activePart < 7 ? (
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setPlayingKey(null);
              setActivePart((p) => Math.min(7, p + 1) as ExamPart);
            }}
            className="rounded-xl bg-[var(--brand-primary-action)] px-4 py-2 text-xs font-bold text-white"
          >
            {t("Next Part", "Sang Part")} {activePart + 1} →
          </button>
        ) : (
          !submitted && (
            <button
              type="button"
              onClick={requestSubmit}
              className="rounded-xl bg-[var(--brand-primary-action)] px-5 py-2 text-xs font-bold text-white"
            >
              {t("Finish & Grade Exam", "Nộp bài & Chấm điểm 990")}
            </button>
          )
        )}
      </div>

      {/* Incomplete Submit Warning Modal */}
      {showSubmitConfirm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setShowSubmitConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-2xl"
            style={{ borderColor: "var(--border-subtle)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{
                  backgroundColor: "var(--accent-warm-soft)",
                  color: "var(--accent-warm-text)",
                }}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{t("Unfinished Exam", "Bài thi chưa làm hết")}</span>
              </span>
              <h3 className="text-[17px] font-extrabold leading-snug" style={{ color: "var(--text-primary)" }}>
                {t("Submit unfinished exam?", "Xác nhận nộp bài sớm?")}
              </h3>
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {t(
                  `You have only answered ${answeredCount}/${scoreSummary.totalQuestions} questions (${scoreSummary.totalQuestions - answeredCount} unanswered). Unanswered questions will be marked incorrect.`,
                  `Bạn mới làm ${answeredCount}/${scoreSummary.totalQuestions} câu (còn ${scoreSummary.totalQuestions - answeredCount} câu chưa chọn đáp án). Các câu bỏ trống sẽ tính là sai.`,
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="glass-pill rounded-full px-4 py-2 text-[13px] font-bold transition hover:opacity-90"
                style={{ color: "var(--text-primary)" }}
              >
                {t("Keep Working", "Quay lại làm tiếp")}
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="btn-accent rounded-full px-5 py-2 text-[13px] font-extrabold shadow-sm transition hover:opacity-95"
              >
                {t("Submit Anyway", "Vẫn nộp bài")}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Pause / Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="luma-card w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl"
            style={{ backgroundColor: "var(--bg-surface-strong)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{
                  backgroundColor: "var(--accent-warm-soft)",
                  color: "var(--accent-warm-text)",
                }}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{t("Timer Paused", "Đã tạm dừng đồng hồ")}</span>
              </span>
              <h3 className="text-[17px] font-extrabold leading-snug">
                {t("Leave this mock exam?", "Tạm dừng hoặc thoát bài thi?")}
              </h3>
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {t(
                  `You have answered ${answeredCount}/${scoreSummary.totalQuestions} questions with ${formatTimer(secondsLeft)} left. Save your progress to continue later!`,
                  `Bạn đã làm ${answeredCount}/${scoreSummary.totalQuestions} câu (còn lại ${formatTimer(secondsLeft)}). Bạn có thể tạm dừng & lưu lại để lát nữa quay lại làm tiếp!`,
                )}
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handlePauseAndSaveExit}
                className="btn-accent w-full rounded-full py-2.5 text-[13px] font-extrabold shadow-sm transition hover:opacity-95"
              >
                {t("Pause & Save Progress", "Tạm dừng & Lưu để làm tiếp sau")}
              </button>
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="glass-pill w-full rounded-full py-2.5 text-[13px] font-bold transition hover:opacity-90"
              >
                {t("Keep Taking Exam", "Ở lại làm tiếp")}
              </button>
              <button
                type="button"
                onClick={handleDiscardAndExit}
                className="w-full rounded-full py-2 text-[12px] font-bold transition hover:opacity-80"
                style={{ color: "var(--status-error-text)" }}
              >
                {t("Discard Draft & Exit", "Hủy bài thi (Xóa nháp)")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
