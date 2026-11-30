"use client";

import { useEffect, useMemo, useState } from "react";
import type { ToeicBankResponseDto } from "@english-learning/contracts";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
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

const LETTERS = ["A", "B", "C", "D"] as const;
const MINI_TEST_SECONDS = 20 * 60;

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ToeicMiniTest({
  bank,
  rate,
  t,
  onExit,
  onCompleted,
}: ToeicMiniTestProps) {
  const [seed, setSeed] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(MINI_TEST_SECONDS);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const testSet = useMemo(() => {
    const pick = <T,>(arr: T[], n: number): T[] => {
      if (arr.length <= n) return [...arr];
      const offset = (seed * 3) % arr.length;
      const rotated = [...arr.slice(offset), ...arr.slice(0, offset)];
      return rotated.slice(0, n);
    };
    return {
      part1: pick(bank.part1, 2),
      part2: pick(bank.part2, 4),
      part3: pick(bank.part3, 1),
      part4: pick(bank.part4, 1),
      part5: pick(bank.part5, 6),
      part6: pick(bank.part6, 1),
      part7: pick(bank.part7, 1),
    };
  }, [bank, seed]);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [submitted, seed]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const scoreSummary = useMemo(() => {
    let listeningCorrect = 0;
    let listeningTotal = 0;
    let readingCorrect = 0;
    let readingTotal = 0;

    for (const item of testSet.part1) {
      listeningTotal += 1;
      if (answers[`p1:${item.id}`] === item.correctIndex) listeningCorrect += 1;
    }
    for (const item of testSet.part2) {
      listeningTotal += 1;
      if (answers[`p2:${item.id}`] === item.correctIndex) listeningCorrect += 1;
    }
    for (const item of testSet.part3) {
      item.questions.forEach((q, idx) => {
        listeningTotal += 1;
        if (answers[`p3:${item.id}:${idx}`] === q.correctIndex) listeningCorrect += 1;
      });
    }
    for (const item of testSet.part4) {
      item.questions.forEach((q, idx) => {
        listeningTotal += 1;
        if (answers[`p4:${item.id}:${idx}`] === q.correctIndex) listeningCorrect += 1;
      });
    }
    for (const item of testSet.part5) {
      readingTotal += 1;
      if (answers[`p5:${item.id}`] === item.correctIndex) readingCorrect += 1;
    }
    for (const item of testSet.part6) {
      item.questions.forEach((q, idx) => {
        readingTotal += 1;
        if (answers[`p6:${item.id}:${idx}`] === q.correctIndex) readingCorrect += 1;
      });
    }
    for (const item of testSet.part7) {
      item.questions.forEach((q, idx) => {
        readingTotal += 1;
        if (answers[`p7:${item.id}:${idx}`] === q.correctIndex) readingCorrect += 1;
      });
    }

    const estListening = Math.max(
      5,
      Math.round((listeningCorrect / Math.max(1, listeningTotal)) * 495 / 5) * 5,
    );
    const estReading = Math.max(
      5,
      Math.round((readingCorrect / Math.max(1, readingTotal)) * 495 / 5) * 5,
    );

    return {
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

    // Record per-part attempts in background
    const records: Array<{ itemId: string; part: 1 | 2 | 3 | 4 | 5 | 6 | 7; correctCount: number; totalCount: number }> = [];
    for (const item of testSet.part1) {
      records.push({
        itemId: item.id,
        part: 1,
        correctCount: answers[`p1:${item.id}`] === item.correctIndex ? 1 : 0,
        totalCount: 1,
      });
    }
    for (const item of testSet.part2) {
      records.push({
        itemId: item.id,
        part: 2,
        correctCount: answers[`p2:${item.id}`] === item.correctIndex ? 1 : 0,
        totalCount: 1,
      });
    }
    for (const item of testSet.part3) {
      const c = item.questions.filter((q, idx) => answers[`p3:${item.id}:${idx}`] === q.correctIndex).length;
      records.push({ itemId: item.id, part: 3, correctCount: c, totalCount: item.questions.length });
    }
    for (const item of testSet.part4) {
      const c = item.questions.filter((q, idx) => answers[`p4:${item.id}:${idx}`] === q.correctIndex).length;
      records.push({ itemId: item.id, part: 4, correctCount: c, totalCount: item.questions.length });
    }
    for (const item of testSet.part5) {
      records.push({
        itemId: item.id,
        part: 5,
        correctCount: answers[`p5:${item.id}`] === item.correctIndex ? 1 : 0,
        totalCount: 1,
      });
    }
    for (const item of testSet.part6) {
      const c = item.questions.filter((q, idx) => answers[`p6:${item.id}:${idx}`] === q.correctIndex).length;
      records.push({ itemId: item.id, part: 6, correctCount: c, totalCount: item.questions.length });
    }
    for (const item of testSet.part7) {
      const c = item.questions.filter((q, idx) => answers[`p7:${item.id}:${idx}`] === q.correctIndex).length;
      records.push({ itemId: item.id, part: 7, correctCount: c, totalCount: item.questions.length });
    }

    void Promise.allSettled(records.map((r) => apiClient.recordToeicAttempt(r))).then(() => {
      onCompleted();
    });
  };

  useEffect(() => {
    if (secondsLeft === 0 && !submitted) {
      handleSubmit();
    }
  }, [secondsLeft]);

  const togglePlay = (key: string, fn: () => void) => {
    if (playingKey === key) {
      stopSpeech();
      setPlayingKey(null);
      return;
    }
    setPlayingKey(key);
    fn();
  };

  const resetMiniTest = () => {
    stopSpeech();
    setPlayingKey(null);
    setAnswers({});
    setSubmitted(false);
    setSecondsLeft(MINI_TEST_SECONDS);
    setSeed((s) => s + 1);
  };

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="space-y-5">
      {/* Sticky Mini-Test Bar */}
      <div className="sticky top-[70px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white/95 px-4 py-3 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onExit();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Back", "Quay lại")}
          </button>
          <span className="text-sm font-bold text-stone-900 dark:text-zinc-100">
            TOEIC Mini Test ({answeredCount}/{scoreSummary.totalQuestions})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
              secondsLeft < 180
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
              className="rounded-xl bg-[var(--brand-primary-action)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-90"
            >
              {t("Submit Test", "Nộp bài & Chấm điểm")}
            </button>
          ) : (
            <button
              type="button"
              onClick={resetMiniTest}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary-action)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t("New Mini Test", "Đề Mini Test mới")}
            </button>
          )}
        </div>
      </div>

      {/* Score Summary Banner after Submit */}
      {submitted && (
        <div className="rounded-3xl border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary-action)] text-white">
                <Trophy className="h-6 w-6" />
              </span>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-primary-text)]">
                  {t("Estimated TOEIC Score", "Điểm TOEIC ước lượng")}
                </div>
                <div className="text-3xl font-extrabold text-stone-900 dark:text-zinc-100">
                  {scoreSummary.estTotal} / 990
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <div className="rounded-2xl bg-white/90 px-4 py-2.5 dark:bg-zinc-900/90">
                <div className="text-stone-500">Listening</div>
                <div className="text-base font-bold text-stone-900 dark:text-zinc-100">
                  {scoreSummary.listeningCorrect}/{scoreSummary.listeningTotal} (~{scoreSummary.estListening})
                </div>
              </div>
              <div className="rounded-2xl bg-white/90 px-4 py-2.5 dark:bg-zinc-900/90">
                <div className="text-stone-500">Reading</div>
                <div className="text-base font-bold text-stone-900 dark:text-zinc-100">
                  {scoreSummary.readingCorrect}/{scoreSummary.readingTotal} (~{scoreSummary.estReading})
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LISTENING: PART 1 */}
      <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
          Part 1 · Photographs ({testSet.part1.length} {t("questions", "câu")})
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {testSet.part1.map((item, idx) => {
            const key = `p1:${item.id}`;
            const chosen = answers[key];
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-2xl border border-stone-200/80 p-3.5 dark:border-zinc-800"
              >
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
                    let cls = "border-stone-200 bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800";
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
                    ({LETTERS[item.correctIndex]}) {item.statements[item.correctIndex]}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* LISTENING: PART 2 */}
      <div className="space-y-3 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
          Part 2 · Question–Response ({testSet.part2.length} {t("questions", "câu")})
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          {testSet.part2.map((item, idx) => {
            const key = `p2:${item.id}`;
            const chosen = answers[key];
            return (
              <div
                key={item.id}
                className="space-y-2.5 rounded-2xl border border-stone-200/80 p-3.5 dark:border-zinc-800"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">#{idx + 1}</span>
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
                    let cls = "border-stone-200 bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800";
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

      {/* LISTENING: PART 3 & PART 4 */}
      {[...testSet.part3, ...testSet.part4].map((item) => {
        const prefix = item.part === 3 ? "p3" : "p4";
        const audioKey = `${prefix}:${item.id}`;
        return (
          <div
            key={item.id}
            className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
                Part {item.part} · {item.part === 3 ? item.contextLabel : item.talkType}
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
                const key = `${prefix}:${item.id}:${qIdx}`;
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
                        let cls = "border-stone-200 bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800";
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
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* READING: PART 5 */}
      <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
          Part 5 · Incomplete Sentences ({testSet.part5.length} {t("questions", "câu")})
        </h3>
        <div className="space-y-4">
          {testSet.part5.map((item, idx) => {
            const key = `p5:${item.id}`;
            const chosen = answers[key];
            return (
              <div
                key={item.id}
                className="space-y-2 border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-zinc-800"
              >
                <div className="flex items-start gap-2 text-sm font-semibold">
                  <span>
                    {idx + 1}. {item.sentence}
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
                    let cls = "border-stone-200 bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800";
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

      {/* READING: PART 6 */}
      {testSet.part6.map((item) => (
        <div
          key={item.id}
          className="grid gap-5 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:grid-cols-12"
        >
          <div className="space-y-2 lg:col-span-6">
            <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
              Part 6 · {item.title}
            </h3>
            <div className="whitespace-pre-line rounded-2xl bg-stone-50 p-4 text-xs leading-relaxed dark:bg-zinc-950/60">
              {item.passage}
            </div>
          </div>
          <div className="space-y-4 lg:col-span-6">
            {item.questions.map((q, qIdx) => {
              const key = `p6:${item.id}:${qIdx}`;
              const chosen = answers[key];
              return (
                <div key={q.blankNumber} className="space-y-1.5">
                  <div className="text-xs font-bold">[{q.blankNumber}]</div>
                  <div className="grid gap-1.5">
                    {q.options.map((opt, oi) => {
                      const isSelected = chosen === oi;
                      const isRight = q.correctIndex === oi;
                      let cls = "border-stone-200 bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800";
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
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* READING: PART 7 */}
      {testSet.part7.map((item) => (
        <div
          key={item.id}
          className="grid gap-5 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:grid-cols-12"
        >
          <div className="space-y-3 lg:col-span-6">
            <h3 className="text-sm font-bold text-[var(--brand-primary-text)]">
              Part 7 · {item.title} ({item.passageType})
            </h3>
            {item.passages.map((p) => (
              <div
                key={p.label}
                className="rounded-2xl bg-stone-50 p-3.5 text-xs leading-relaxed dark:bg-zinc-950/60"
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
              const key = `p7:${item.id}:${qIdx}`;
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
                      let cls = "border-stone-200 bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800";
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
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
