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
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { type NeuralVoice, speakSequence, speakText, stopSpeech } from "@/lib/speech";

interface ToeicMiniTestProps {
  bank: ToeicBankResponseDto;
  rate: number;
  t: (en: string, vi: string) => string;
  onExit: () => void;
  onCompleted: () => void;
}

type ExamMode = "full" | "mini";
type ExamPart = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const LETTERS = ["A", "B", "C", "D"] as const;
const FULL_TEST_SECONDS = 120 * 60; // 2 hours
const MINI_TEST_SECONDS = 20 * 60; // 20 minutes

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

  const testSet = useMemo(() => {
    const isFull = examMode === "full";
    const step = testPreset * 5;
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
    if (phase !== "exam" || submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, submitted]);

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
    setPlayingKey(null);
    setAnswers({});
    setSubmitted(false);
    setActivePart(1);
    setSecondsLeft(examMode === "full" ? FULL_TEST_SECONDS : MINI_TEST_SECONDS);
    setPhase("exam");
  };

  const handleSubmit = () => {
    stopSpeech();
    setPlayingKey(null);
    setSubmitted(true);
    const pct = Math.round(
      (scoreSummary.totalCorrect / Math.max(1, scoreSummary.totalQuestions)) * 100,
    );
    if (pct >= 60) {
      playSuccessSound();
    } else {
      playErrorSound();
    }

    // Record aggregated per-part attempts cleanly to DB
    const partSummaries: Array<{ part: ExamPart; correct: number; total: number }> = ([
      1, 2, 3, 4, 5, 6, 7,
    ] as const).map((p) => ({
      part: p,
      correct: scoreSummary.byPart[p].correct,
      total: scoreSummary.byPart[p].total,
    }));

    void Promise.allSettled(
      partSummaries
        .filter((s) => s.total > 0)
        .map((s) =>
          apiClient.recordToeicAttempt({
            itemId: `${examMode}-test-${testPreset + 1}-p${s.part}`,
            part: s.part,
            correctCount: s.correct,
            totalCount: s.total,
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
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onExit();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] dark:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Back to Practice", "Quay lại luyện từng Part")}
          </button>
        </div>

        <div className="rounded-3xl border border-stone-200/80 bg-white p-6 md:p-8 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-primary-text)]">
              <Award className="h-3.5 w-3.5" />
              {t("ETS Official Format · 200 Questions · 990 Scale", "Cấu trúc chuẩn thi thật ETS · 200 câu · Thang điểm 990")}
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-zinc-100">
              {t("TOEIC Mock Exam Room", "Phòng Thi Thử TOEIC Chuẩn Quốc Tế")}
            </h2>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              {t(
                "Choose Full Test (2 hours, 200 questions) or Quick Mini Test (20 minutes) with authentic US/UK/AU/CA voices.",
                "Chọn đề thi Full Test chuẩn 2 giờ (100 câu Nghe + 100 câu Đọc) hoặc Mini Test 20 phút, chấm điểm thang 990 tự động.",
              )}
            </p>
          </div>

          {/* 4 Official Exam Stat Pills */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]">
              <div className="text-xs text-stone-500">{t("Duration", "Thời gian")}</div>
              <div className="mt-1 text-lg font-extrabold text-stone-900 dark:text-zinc-100">
                {examMode === "full" ? t("2 Hours", "2 giờ (120p)") : t("20 Min", "20 phút")}
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]">
              <div className="text-xs text-stone-500">Listening</div>
              <div className="mt-1 text-lg font-extrabold text-stone-900 dark:text-zinc-100">
                {examMode === "full" ? "100 câu" : "12 câu"}
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]">
              <div className="text-xs text-stone-500">Reading</div>
              <div className="mt-1 text-lg font-extrabold text-stone-900 dark:text-zinc-100">
                {examMode === "full" ? "100 câu" : "13 câu"}
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]">
              <div className="text-xs text-stone-500">{t("Max Score", "Điểm tối đa")}</div>
              <div className="mt-1 text-lg font-extrabold text-[var(--brand-primary-text)]">
                990 điểm
              </div>
            </div>
          </div>

          {/* Mode Selector: Full Test vs Mini Test */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setExamMode("full")}
              className={`rounded-2xl border p-4 text-left transition ${
                examMode === "full"
                  ? "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] ring-2 ring-[var(--brand-primary)]/25"
                  : "border-stone-200 bg-white hover:border-stone-300 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-stone-900 dark:text-zinc-100">
                  {t("Full Test (Official 200 Qs)", "Full Test Chuẩn Thi Thật (200 câu)")}
                </span>
                <span className="rounded-full bg-[var(--brand-primary-action)] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  120 phút
                </span>
              </div>
              <p className="mt-1.5 text-xs text-stone-500 dark:text-zinc-400">
                P1 (6) · P2 (25) · P3 (39) · P4 (30) · P5 (30) · P6 (16) · P7 (54)
              </p>
            </button>

            <button
              type="button"
              onClick={() => setExamMode("mini")}
              className={`rounded-2xl border p-4 text-left transition ${
                examMode === "mini"
                  ? "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)] ring-2 ring-[var(--brand-primary)]/25"
                  : "border-stone-200 bg-white hover:border-stone-300 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-stone-900 dark:text-zinc-100">
                  {t("Quick Mini Test (25 Qs)", "Mini Test Nhanh (25 câu)")}
                </span>
                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  20 phút
                </span>
              </div>
              <p className="mt-1.5 text-xs text-stone-500 dark:text-zinc-400">
                {t(
                  "Fast check across all 7 parts when short on time.",
                  "Trộn đủ cả 7 Part để kiểm tra nhanh trình độ trong 20 phút.",
                )}
              </p>
            </button>
          </div>

          {/* Preset Exam Set Selector */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-stone-700 dark:text-zinc-300">
              {t("Select Exam Set", "Chọn bộ đề thi thử")}:
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                { idx: 0 as const, name: "Bộ đề ETS Mock #1", desc: "Đề tiêu chuẩn tổng hợp" },
                { idx: 1 as const, name: "Bộ đề ETS Mock #2", desc: "Tập trung công sở & du lịch" },
                { idx: 2 as const, name: "Bộ đề ETS Mock #3 (AI Mix)", desc: "Trộn thêm đề mới do AI tạo" },
              ].map((s) => (
                <button
                  key={s.idx}
                  type="button"
                  onClick={() => setTestPreset(s.idx)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    testPreset === s.idx
                      ? "border-[var(--brand-primary-action)] bg-[var(--brand-primary-soft)]"
                      : "border-stone-200 bg-stone-50/70 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-zinc-100">
                    {s.idx === 2 && <Sparkles className="h-3.5 w-3.5 text-[var(--brand-primary-action)]" />}
                    {s.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-400">
                    {s.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startExam}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--brand-primary-action)] py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95"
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

  return (
    <div className="space-y-5">
      {/* Sticky Exam Control Bar */}
      <div className="sticky top-[70px] z-20 space-y-2.5 rounded-2xl border border-stone-200/80 bg-white/95 px-4 py-3 shadow-sm backdrop-blur dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setPhase("lobby");
              }}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("Exit", "Thoát")}
            </button>
            <span className="text-sm font-bold text-stone-900 dark:text-zinc-100">
              {examMode === "full" ? "TOEIC Full Test" : "TOEIC Mini Test"} #{testPreset + 1} ·{" "}
              {answeredCount}/{scoreSummary.totalQuestions}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                secondsLeft < 300
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                  : "bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {formatTimer(secondsLeft)}
            </span>

            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmit}
                className="rounded-xl bg-[var(--brand-primary-action)] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90"
              >
                {t("Submit Exam", "Nộp bài & Chấm điểm")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPhase("lobby")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary-action)] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t("New Exam", "Chọn đề khác")}
              </button>
            )}
          </div>
        </div>

        {/* Part 1 - Part 7 Fast Switcher */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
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
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[var(--brand-primary-action)] text-white shadow-sm"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-[var(--bg-elevated)] dark:text-zinc-300"
                }`}
              >
                Part {p} ({submitted ? `${partStat.correct}/${partStat.total}` : partCounts[p]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Score Report Banner */}
      {submitted && (
        <div className="rounded-3xl border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary-action)] text-white">
                <Trophy className="h-6 w-6" />
              </span>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-primary-text)]">
                  {t("Estimated TOEIC Score", "Điểm TOEIC ước lượng (thang 990)")}
                </div>
                <div className="text-3xl font-extrabold text-stone-900 dark:text-zinc-100">
                  {scoreSummary.estTotal} / 990
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <div className="rounded-2xl bg-white/90 px-4 py-2.5 dark:bg-[var(--bg-surface)]">
                <div className="text-stone-500">Listening (P1–P4)</div>
                <div className="text-base font-bold text-stone-900 dark:text-zinc-100">
                  {scoreSummary.listeningCorrect}/{scoreSummary.listeningTotal} (~{scoreSummary.estListening}/495)
                </div>
              </div>
              <div className="rounded-2xl bg-white/90 px-4 py-2.5 dark:bg-[var(--bg-surface)]">
                <div className="text-stone-500">Reading (P5–P7)</div>
                <div className="text-base font-bold text-stone-900 dark:text-zinc-100">
                  {scoreSummary.readingCorrect}/{scoreSummary.readingTotal} (~{scoreSummary.estReading}/495)
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {([1, 2, 3, 4, 5, 6, 7] as const).map((p) => {
              const st = scoreSummary.byPart[p];
              return (
                <div
                  key={p}
                  className="rounded-xl bg-white/85 px-2.5 py-2 text-center dark:bg-[var(--bg-surface)]"
                >
                  <div className="text-[11px] font-semibold text-stone-500">Part {p}</div>
                  <div className="text-xs font-extrabold text-stone-900 dark:text-zinc-100">
                    {st.correct}/{st.total}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART 1 */}
      {activePart === 1 && (
        <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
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
                    <span>{t("Question", "Câu")} {idx + 1}</span>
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
                          rate,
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
                      ({LETTERS[item.correctIndex]}) {item.statements[item.correctIndex]} — {item.explanationVi}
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
        <div className="space-y-3 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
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
                      {t("Question", "Câu")} {idx + 7}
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
                            rate,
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
          {(activePart === 3 ? testSet.part3 : testSet.part4).map((item, groupIdx) => {
            const audioKey = item.instanceKey;
            return (
              <div
                key={item.instanceKey}
                className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]"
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
                            rate,
                            undefined,
                            () => setPlayingKey(null),
                          );
                        } else {
                          speakText(item.transcript, rate, item.voice as NeuralVoice, () =>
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
                    return (
                      <div key={q.question} className="space-y-2">
                        <div className="text-xs font-bold">
                          {qIdx + 1}. {q.question}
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
                            {q.explanationVi}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PART 5 */}
      {activePart === 5 && (
        <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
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
                      {101 + idx}. {item.sentence}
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
                      {item.explanationVi}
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
          {testSet.part6.map((item, idx) => (
            <div
              key={item.instanceKey}
              className="grid gap-5 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] lg:grid-cols-12"
            >
              <div className="space-y-2 lg:col-span-6">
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
                  return (
                    <div key={q.blankNumber} className="space-y-1.5">
                      <div className="text-xs font-bold">[{q.blankNumber}]</div>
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
                          {q.explanationVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PART 7 */}
      {activePart === 7 && (
        <div className="space-y-4">
          {testSet.part7.map((item, idx) => (
            <div
              key={item.instanceKey}
              className="grid gap-5 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] lg:grid-cols-12"
            >
              <div className="space-y-3 lg:col-span-6">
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
                  return (
                    <div key={q.question} className="space-y-1.5">
                      <div className="text-xs font-bold">
                        {qIdx + 1}. {q.question}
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
                          {q.explanationVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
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
              onClick={handleSubmit}
              className="rounded-xl bg-[var(--brand-primary-action)] px-5 py-2 text-xs font-bold text-white"
            >
              {t("Finish & Grade Exam", "Nộp bài & Chấm điểm 990")}
            </button>
          )
        )}
      </div>
    </div>
  );
}
