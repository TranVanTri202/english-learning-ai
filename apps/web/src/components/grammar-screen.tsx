"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import type {
  GrammarDifficultyDto,
  GrammarExerciseDto,
} from "@english-learning/contracts";
import {
  GRAMMAR_TOPICS,
  type GrammarGroup,
  type GrammarTopic,
  type TimelineVariant,
} from "@/data/grammar-tenses";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { useGamificationStore } from "@/stores/gamification-store";
import { useUiStore } from "@/stores/ui-store";

interface GrammarScreenProps {
  t: (en: string, vi: string) => string;
  onToast?: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
}

interface StoredGrammarProgress {
  /** topicId -> array of mastered exercise IDs */
  solvedByTopic: Record<string, string[]>;
  /** wrong exercises saved for quick review */
  wrongBank: Array<{ topicId: string; exercise: GrammarExerciseDto }>;
  totalAttempts: number;
  correctAttempts: number;
  lastTopicId?: string;
}

const STORAGE_KEY = "luma_grammar_progress_v1";

function loadGrammarProgress(): StoredGrammarProgress {
  if (typeof window === "undefined") {
    return { solvedByTopic: {}, wrongBank: [], totalAttempts: 0, correctAttempts: 0 };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { solvedByTopic: {}, wrongBank: [], totalAttempts: 0, correctAttempts: 0 };
    const parsed = JSON.parse(raw) as Partial<StoredGrammarProgress>;
    return {
      solvedByTopic: parsed.solvedByTopic ?? {},
      wrongBank: Array.isArray(parsed.wrongBank) ? parsed.wrongBank : [],
      totalAttempts: typeof parsed.totalAttempts === "number" ? parsed.totalAttempts : 0,
      correctAttempts: typeof parsed.correctAttempts === "number" ? parsed.correctAttempts : 0,
      lastTopicId: parsed.lastTopicId,
    };
  } catch {
    return { solvedByTopic: {}, wrongBank: [], totalAttempts: 0, correctAttempts: 0 };
  }
}

function saveGrammarProgress(data: StoredGrammarProgress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\b(won't)\b/g, "will not")
    .replace(/\b(can't)\b/g, "cannot")
    .replace(/\b(don't)\b/g, "do not")
    .replace(/\b(doesn't)\b/g, "does not")
    .replace(/\b(didn't)\b/g, "did not")
    .replace(/\b(isn't)\b/g, "is not")
    .replace(/\b(aren't)\b/g, "are not")
    .replace(/\b(wasn't)\b/g, "was not")
    .replace(/\b(weren't)\b/g, "were not")
    .replace(/\b(haven't)\b/g, "have not")
    .replace(/\b(hasn't)\b/g, "has not")
    .replace(/\b(hadn't)\b/g, "had not")
    .replace(/\b(couldn't)\b/g, "could not")
    .replace(/\b(wouldn't)\b/g, "would not")
    .replace(/\b(shouldn't)\b/g, "should not")
    .replace(/\s+/g, " ")
    .replace(/[.?!]+$/, "");
}

function isAnswerCorrect(userInput: string, ex: GrammarExerciseDto): boolean {
  const norm = normalizeAnswer(userInput);
  if (!norm) return false;
  const targets = [ex.answer, ...(ex.acceptedAnswers ?? [])].map(normalizeAnswer);
  return targets.includes(norm);
}

/**
 * Clean visual Timeline SVG to help Vietnamese learners grasp each tense intuitively.
 */
function TenseTimelineSvg({
  variant,
  t,
}: {
  variant: TimelineVariant;
  t: (en: string, vi: string) => string;
}) {
  return (
    <svg
      viewBox="0 0 420 92"
      className="w-full max-w-[460px] h-auto mx-auto select-none"
      fill="none"
      aria-hidden="true"
    >
      {/* Base timeline axis */}
      <line x1="24" y1="48" x2="392" y2="48" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M388 42L398 48L388 54" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* NOW vertical divider */}
      <line x1="210" y1="22" x2="210" y2="66" stroke="#5c5ce6" strokeWidth="2" strokeDasharray="3 3" strokeOpacity="0.55" />

      {/* Labels */}
      <text x="58" y="82" textAnchor="middle" fill="currentColor" fillOpacity="0.55" fontSize="11" fontWeight="700">
        {t("PAST", "QUÁ KHỨ")}
      </text>
      <text x="210" y="82" textAnchor="middle" fill="#5c5ce6" fontSize="11" fontWeight="800">
        {t("NOW", "HIỆN TẠI")}
      </text>
      <text x="356" y="82" textAnchor="middle" fill="currentColor" fillOpacity="0.55" fontSize="11" fontWeight="700">
        {t("FUTURE", "TƯƠNG LAI")}
      </text>

      {/* Variant overlays */}
      {variant === "present-simple" && (
        <g>
          {[80, 145, 210, 275, 340].map((cx) => (
            <circle key={cx} cx={cx} cy="48" r="6" fill="#5c5ce6" />
          ))}
        </g>
      )}
      {variant === "present-continuous" && (
        <g>
          <path d="M175 48 Q192 34 210 48 T245 48" stroke="#5c5ce6" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="210" cy="48" r="7" fill="#5c5ce6" />
        </g>
      )}
      {variant === "present-perfect" && (
        <g>
          <line x1="115" y1="48" x2="210" y2="48" stroke="#5c5ce6" strokeWidth="5" strokeLinecap="round" />
          <circle cx="115" cy="48" r="6.5" fill="#5c5ce6" />
          <circle cx="210" cy="48" r="7.5" fill="#10b981" />
        </g>
      )}
      {variant === "present-perfect-continuous" && (
        <g>
          <path d="M105 48 Q122 36 140 48 T175 48 T210 48" stroke="#5c5ce6" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <circle cx="105" cy="48" r="6" fill="#5c5ce6" />
          <circle cx="210" cy="48" r="7.5" fill="#10b981" />
        </g>
      )}
      {variant === "past-simple" && (
        <g>
          <circle cx="115" cy="48" r="8" fill="#f59e0b" />
          <circle cx="115" cy="48" r="14" stroke="#f59e0b" strokeOpacity="0.3" strokeWidth="2.5" />
        </g>
      )}
      {variant === "past-continuous" && (
        <g>
          <path d="M75 48 Q95 35 115 48 T155 48" stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <line x1="125" y1="30" x2="125" y2="62" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="125" cy="48" r="5" fill="#ef4444" />
        </g>
      )}
      {variant === "past-perfect" && (
        <g>
          <circle cx="80" cy="48" r="7.5" fill="#5c5ce6" />
          <line x1="88" y1="48" x2="146" y2="48" stroke="#5c5ce6" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx="154" cy="48" r="6.5" fill="#f59e0b" />
          <text x="80" y="28" textAnchor="middle" fill="#5c5ce6" fontSize="10" fontWeight="800">1</text>
          <text x="154" y="28" textAnchor="middle" fill="#f59e0b" fontSize="10" fontWeight="800">2</text>
        </g>
      )}
      {variant === "past-perfect-continuous" && (
        <g>
          <path d="M62 48 Q78 36 94 48 T126 48 T152 48" stroke="#5c5ce6" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="155" cy="48" r="7" fill="#f59e0b" />
        </g>
      )}
      {variant === "future-simple" && (
        <g>
          <circle cx="310" cy="48" r="8" fill="#5c5ce6" />
          <circle cx="310" cy="48" r="14" stroke="#5c5ce6" strokeOpacity="0.28" strokeWidth="2.5" />
        </g>
      )}
      {variant === "be-going-to" && (
        <g>
          <line x1="210" y1="48" x2="296" y2="48" stroke="#5c5ce6" strokeWidth="3.5" strokeDasharray="5 4" />
          <circle cx="210" cy="48" r="5.5" fill="#10b981" />
          <circle cx="304" cy="48" r="8" fill="#5c5ce6" />
        </g>
      )}
      {variant === "future-continuous" && (
        <g>
          <path d="M270 48 Q290 35 310 48 T350 48" stroke="#5c5ce6" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <circle cx="310" cy="48" r="6.5" fill="#5c5ce6" />
        </g>
      )}
      {variant === "future-perfect" && (
        <g>
          <line x1="210" y1="48" x2="318" y2="48" stroke="#10b981" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="322" cy="48" r="7.5" fill="#10b981" />
          <line x1="342" y1="28" x2="342" y2="64" stroke="#f59e0b" strokeWidth="2.5" />
        </g>
      )}
      {variant === "compare" && (
        <g>
          <circle cx="115" cy="48" r="7" fill="#f59e0b" />
          <line x1="150" y1="48" x2="210" y2="48" stroke="#5c5ce6" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="210" cy="48" r="7" fill="#5c5ce6" />
          <circle cx="305" cy="48" r="7" fill="#10b981" />
        </g>
      )}
    </svg>
  );
}

export function GrammarScreen({ t, onToast, onFocusModeChange }: GrammarScreenProps) {
  const darkMode = useUiStore((s) => s.darkMode);
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);

  const [progress, setProgress] = useState<StoredGrammarProgress>(() => loadGrammarProgress());
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [studyTab, setStudyTab] = useState<"theory" | "practice">("theory");

  // Active exercise queue (starts with built-in exercises, can be extended by AI or wrong-review)
  const [exerciseQueue, setExerciseQueue] = useState<GrammarExerciseDto[]>([]);
  const [isWrongReviewMode, setIsWrongReviewMode] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [checkedResult, setCheckedResult] = useState<{
    correct: boolean;
    submitted: string;
  } | null>(null);
  const [sessionScore, setSessionScore] = useState({ correct: 0, total: 0 });
  const [sessionWrongItems, setSessionWrongItems] = useState<GrammarExerciseDto[]>([]);
  const [sessionFinished, setSessionFinished] = useState(false);

  // AI Generate Modal & Difficulty
  const [aiDifficulty, setAiDifficulty] = useState<GrammarDifficultyDto>("MEDIUM");
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiModalTopicId, setAiModalTopicId] = useState<string>("present-perfect");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    present: true,
    past: false,
    future: false,
    compare: false,
  });

  const selectedTopic = useMemo(
    () => GRAMMAR_TOPICS.find((item) => item.id === selectedTopicId) ?? null,
    [selectedTopicId],
  );

  useEffect(() => {
    onFocusModeChange?.(Boolean(selectedTopicId) || isWrongReviewMode);
    return () => onFocusModeChange?.(false);
  }, [selectedTopicId, isWrongReviewMode, onFocusModeChange]);

  const updateProgress = (updater: (prev: StoredGrammarProgress) => StoredGrammarProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveGrammarProgress(next);
      return next;
    });
  };

  const buildPracticeBatch = (topic: GrammarTopic, solvedIds: string[], batchSize = 10) => {
    const solvedSet = new Set(solvedIds);
    const unsolved = topic.exercises.filter((ex) => !solvedSet.has(ex.id));
    if (unsolved.length > 0) {
      return unsolved.slice(0, batchSize);
    }
    return topic.exercises.slice(0, batchSize);
  };

  const openTopic = (topic: GrammarTopic, tab: "theory" | "practice" = "theory") => {
    setIsWrongReviewMode(false);
    setSelectedTopicId(topic.id);
    setStudyTab(tab);
    const solvedIds = progress.solvedByTopic[topic.id] ?? [];
    setExerciseQueue(buildPracticeBatch(topic, solvedIds, 10));
    setCurrentIdx(0);
    setUserInput("");
    setCheckedResult(null);
    setSessionScore({ correct: 0, total: 0 });
    setSessionWrongItems([]);
    setSessionFinished(false);
    updateProgress((p) => ({ ...p, lastTopicId: topic.id }));
  };

  const openWrongBankReview = () => {
    if (progress.wrongBank.length === 0) return;
    setIsWrongReviewMode(true);
    setSelectedTopicId(null);
    setStudyTab("practice");
    setExerciseQueue(progress.wrongBank.map((w) => w.exercise));
    setCurrentIdx(0);
    setUserInput("");
    setCheckedResult(null);
    setSessionScore({ correct: 0, total: 0 });
    setSessionWrongItems([]);
    setSessionFinished(false);
  };

  const generateAiMutation = useMutation({
    mutationFn: (params: {
      topic: GrammarTopic;
      difficulty: GrammarDifficultyDto;
      existingPrompts: string[];
    }) =>
      apiClient.generateGrammarExercises({
        tenseId: params.topic.id,
        tenseNameEn: params.topic.nameEn,
        tenseNameVi: params.topic.nameVi,
        difficulty: params.difficulty,
        count: 8,
        existingPrompts: params.existingPrompts,
      }),
    onSuccess: (res, vars) => {
      setAiModalOpen(false);
      setIsWrongReviewMode(false);
      setSelectedTopicId(vars.topic.id);
      setStudyTab("practice");
      setExerciseQueue(res.items);
      setCurrentIdx(0);
      setUserInput("");
      setCheckedResult(null);
      setSessionScore({ correct: 0, total: 0 });
      setSessionWrongItems([]);
      setSessionFinished(false);
      updateProgress((p) => ({ ...p, lastTopicId: vars.topic.id }));
      onToast?.(
        t(
          `AI generated ${res.items.length} fresh exercises!`,
          `AI đã tạo xong ${res.items.length} câu bài tập mới tinh!`,
        ),
      );
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not generate exercises right now", "AI tạm thời bận, bạn thử lại sau nhé!"),
      );
    },
  });

  const handleCheckAnswer = (submittedRaw?: string) => {
    const currentEx = exerciseQueue[currentIdx];
    if (!currentEx || checkedResult) return;
    const submitted = (submittedRaw ?? userInput).trim();
    if (!submitted) return;

    const correct = isAnswerCorrect(submitted, currentEx);
    setCheckedResult({ correct, submitted });
    setSessionScore((prev) => ({
      correct: prev.correct + (correct ? 1 : 0),
      total: prev.total + 1,
    }));

    if (correct) {
      playSuccessSound();
      recordCorrect({ baseXp: 10 });
    } else {
      playErrorSound();
      recordWrong();
      setSessionWrongItems((prev) =>
        prev.some((w) => w.id === currentEx.id) ? prev : [...prev, currentEx],
      );
    }

    const activeTopicId = selectedTopic?.id ?? progress.wrongBank.find((w) => w.exercise.id === currentEx.id)?.topicId ?? "general";

    updateProgress((prev) => {
      const prevSolved = prev.solvedByTopic[activeTopicId] ?? [];
      const nextSolved =
        correct && !prevSolved.includes(currentEx.id)
          ? [...prevSolved, currentEx.id]
          : prevSolved;

      const nextWrongBank = correct
        ? prev.wrongBank.filter((w) => w.exercise.id !== currentEx.id)
        : prev.wrongBank.some((w) => w.exercise.id === currentEx.id)
          ? prev.wrongBank
          : [{ topicId: activeTopicId, exercise: currentEx }, ...prev.wrongBank].slice(0, 40);

      return {
        ...prev,
        solvedByTopic: {
          ...prev.solvedByTopic,
          [activeTopicId]: nextSolved,
        },
        wrongBank: nextWrongBank,
        totalAttempts: prev.totalAttempts + 1,
        correctAttempts: prev.correctAttempts + (correct ? 1 : 0),
      };
    });
  };

  const handleNextQuestion = () => {
    if (currentIdx < exerciseQueue.length - 1) {
      setCurrentIdx((i) => i + 1);
      setUserInput("");
      setCheckedResult(null);
    } else {
      setSessionFinished(true);
      playSuccessSound("big");
    }
  };

  // Allow pressing Enter to advance after checking (since the input becomes disabled)
  useEffect(() => {
    if (!checkedResult || sessionFinished) return;
    if (!selectedTopic && !isWrongReviewMode) return;
    if (studyTab !== "practice" && !isWrongReviewMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [checkedResult, sessionFinished, selectedTopic, isWrongReviewMode, studyTab, currentIdx, exerciseQueue.length]);

  // Summary metrics for Hub
  const masteredTopicsCount = GRAMMAR_TOPICS.filter((topic) => {
    const solved = progress.solvedByTopic[topic.id]?.length ?? 0;
    return solved >= topic.exercises.length;
  }).length;
  const overallPct = Math.round((masteredTopicsCount / GRAMMAR_TOPICS.length) * 100);
  const accuracyPct =
    progress.totalAttempts > 0
      ? Math.round((progress.correctAttempts / progress.totalAttempts) * 100)
      : 0;
  const resumeTopic =
    GRAMMAR_TOPICS.find((tItem) => tItem.id === progress.lastTopicId) ?? GRAMMAR_TOPICS[0]!;

  // =========================================================================
  // VIEW 2: TENSE STUDY ROOM (THEORY + PRACTICE + AI GENERATOR)
  // =========================================================================
  if (selectedTopic || isWrongReviewMode) {
    const currentEx = exerciseQueue[currentIdx];
    const currentTopicIndex = selectedTopic
      ? GRAMMAR_TOPICS.findIndex((item) => item.id === selectedTopic.id)
      : -1;
    const nextTopic =
      currentTopicIndex >= 0 && currentTopicIndex < GRAMMAR_TOPICS.length - 1
        ? GRAMMAR_TOPICS[currentTopicIndex + 1]
        : null;
    const practicePct =
      exerciseQueue.length > 0
        ? Math.round(
            ((sessionFinished ? exerciseQueue.length : currentIdx + (checkedResult ? 1 : 0)) /
              exerciseQueue.length) *
              100,
          )
        : 0;

    return (
      <div className="mx-auto max-w-[1060px] space-y-5 px-4 pt-4 pb-10 sm:px-0 sm:pt-1 page-enter">
        {/* Top Study Bar */}
        <div className="space-y-3">
          <div>
            <button
              type="button"
              onClick={() => {
                setSelectedTopicId(null);
                setIsWrongReviewMode(false);
              }}
              className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-85"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("12 Tenses", "12 Thì")}</span>
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h1 className="truncate text-[20px] sm:text-[22px] font-extrabold tracking-tight">
                {isWrongReviewMode
                  ? t("Review Wrong Answers", "Ôn lại các câu làm sai")
                  : `${t(selectedTopic!.nameEn, selectedTopic!.nameVi)}`}
              </h1>
              {selectedTopic && (
                <p className="text-[12.5px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
                  {selectedTopic.nameEn} · {selectedTopic.cefr}
                </p>
              )}
            </div>

            {selectedTopic && (
              <div
                className="grid grid-cols-2 sm:inline-flex items-center rounded-2xl border p-1 shadow-xs"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setStudyTab("theory")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 sm:py-1.5 text-[12.5px] font-bold transition ${
                    studyTab === "theory" ? "btn-primary shadow-xs" : ""
                  }`}
                  style={studyTab === "theory" ? undefined : { color: "var(--text-secondary)" }}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{t("Theory", "Lý thuyết")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudyTab("practice")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 sm:py-1.5 text-[12.5px] font-bold transition ${
                    studyTab === "practice" ? "btn-primary shadow-xs" : ""
                  }`}
                  style={studyTab === "practice" ? undefined : { color: "var(--text-secondary)" }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {t("Practice", "Luyện tập")} ({exerciseQueue.length})
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* TAB 1: THEORY VIEW */}
        {selectedTopic && studyTab === "theory" && (
          <div className="space-y-4">
            {/* Visual Timeline Card */}
            <div className="luma-card p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[14px] font-extrabold">
                  {t("Visual Timeline", "Trục thời gian bản chất")}
                </div>
                <span
                  className="rounded-full px-3 py-1 text-[12px] font-bold font-mono"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  {selectedTopic.shortFormula}
                </span>
              </div>
              <div
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: darkMode ? "rgba(255,255,255,0.03)" : "#faf9ff",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <TenseTimelineSvg variant={selectedTopic.timeline} t={t} />
                <p
                  className="mt-2 text-center text-[12.5px] font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t(selectedTopic.timelineCaptionEn, selectedTopic.timelineCaptionVi)}
                </p>
              </div>
              <ul className="space-y-1.5 pt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {(t("en", "vi") === "vi" ? selectedTopic.usageVi : selectedTopic.usageEn).map(
                  (line) => (
                    <li key={line} className="flex items-start gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 mt-0.5"
                        style={{ color: "var(--brand-primary)" }}
                      />
                      <span>{line}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>

            {/* 3 Pastel Formula Cards (+ / - / ?) */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {selectedTopic.formulas.map((row) => {
                const cfg =
                  row.kind === "affirmative"
                    ? {
                        badge: t("+ Affirmative", "+ Khẳng định"),
                        cls: "bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25",
                        accent: "text-emerald-700 dark:text-emerald-300",
                      }
                    : row.kind === "negative"
                      ? {
                          badge: t("- Negative", "- Phủ định"),
                          cls: "bg-rose-50/90 dark:bg-rose-500/15 border-rose-200/80 dark:border-rose-400/25",
                          accent: "text-rose-700 dark:text-rose-300",
                        }
                      : {
                          badge: t("? Question", "? Nghi vấn"),
                          cls: "bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/25",
                          accent: "text-indigo-700 dark:text-indigo-300",
                        };
                return (
                  <div
                    key={row.kind}
                    className={`rounded-[20px] border p-4 flex flex-col justify-between gap-3 ${cfg.cls}`}
                  >
                    <div className="space-y-1.5">
                      <div className={`text-[11.5px] font-extrabold uppercase tracking-wider ${cfg.accent}`}>
                        {cfg.badge}
                      </div>
                      <div className="text-[14px] font-extrabold font-mono leading-snug">
                        {row.formula}
                      </div>
                    </div>
                    <div
                      className="rounded-xl p-2.5 space-y-1"
                      style={{
                        backgroundColor: darkMode
                          ? "rgba(17,20,32,0.5)"
                          : "rgba(255,255,255,0.78)",
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-bold leading-snug">{row.exampleEn}</span>
                        <button
                          type="button"
                          onClick={() => speakText(row.exampleEn)}
                          className="shrink-0 rounded-lg p-1 hover:opacity-80"
                          style={{ color: "var(--brand-primary)" }}
                          title={t("Listen", "Nghe mẫu")}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-[11.5px]" style={{ color: "var(--text-secondary)" }}>
                        {row.exampleVi}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Signal Words + Vietnamese Pitfall Tip */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              <div className="luma-card p-4 sm:p-5 space-y-2.5">
                <div className="text-[13.5px] font-extrabold">
                  {t("Signal Words", "Dấu hiệu nhận biết")} 🔎
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTopic.signals.map((sig) => (
                    <span
                      key={sig}
                      className="rounded-full px-3 py-1 text-[12px] font-bold"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      {sig}
                    </span>
                  ))}
                </div>
              </div>

              <div
                className="rounded-[22px] border p-4 sm:p-5 space-y-1.5"
                style={{
                  backgroundColor: darkMode ? "rgba(245, 158, 11, 0.12)" : "#FFFBEB",
                  borderColor: darkMode ? "rgba(251, 191, 36, 0.25)" : "#FDE68A",
                }}
              >
                <div
                  className="flex items-center gap-1.5 text-[13.5px] font-extrabold"
                  style={{ color: darkMode ? "#FCD34D" : "#92400E" }}
                >
                  <Lightbulb className="h-4 w-4 shrink-0" />
                  <span>{t("Common Pitfall", "Lưu ý dễ sai của người Việt")}</span>
                </div>
                <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                  {t(selectedTopic.pitfallEn, selectedTopic.pitfallVi)}
                </p>
              </div>
            </div>

            {/* Bottom Start Practice CTA */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStudyTab("practice")}
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold shadow-sm transition hover:opacity-95"
              >
                <span>
                  {t(
                    `Start ${exerciseQueue.length} Practice Exercises`,
                    `Bắt đầu làm ${exerciseQueue.length} câu bài tập`,
                  )}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PRACTICE VIEW */}
        {(studyTab === "practice" || isWrongReviewMode) && (
          <div className="mx-auto max-w-[760px] space-y-4">
            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[12.5px] font-bold">
                <span>
                  {t("Progress:", "Tiến độ:")}{" "}
                  {Math.min(currentIdx + (sessionFinished ? 0 : 1), exerciseQueue.length)} /{" "}
                  {exerciseQueue.length} {t("questions", "câu")} 🏁
                </span>
                <span style={{ color: "var(--brand-primary-text)" }}>{practicePct}%</span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--bg-elevated)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(practicePct, 4)}%`,
                    backgroundColor: "var(--brand-primary)",
                  }}
                />
              </div>
            </div>

            {sessionFinished ? (
              /* END-OF-SET SUMMARY + AI GENERATE MORE EXERCISES */
              <div className="luma-card p-6 sm:p-8 text-center space-y-5">
                <img
                  src="/illustrations/panda/panda-star.png"
                  alt="Luma Panda"
                  className="mx-auto h-24 w-24 object-contain drop-shadow-sm"
                />
                <div className="space-y-1">
                  <h2 className="text-[20px] sm:text-[22px] font-extrabold">
                    {t("Practice Complete!", "Hoàn thành bộ bài tập! 🎉")}
                  </h2>
                  <p className="text-[14px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                    {t("Score:", "Kết quả:")}{" "}
                    <span className="font-black" style={{ color: "var(--brand-primary)" }}>
                      {sessionScore.correct}/{sessionScore.total}
                    </span>{" "}
                    (
                    {sessionScore.total > 0
                      ? Math.round((sessionScore.correct / sessionScore.total) * 100)
                      : 0}
                    %)
                  </p>
                </div>

                {/* Continue Built-in Bank (if unsolved questions remain) */}
                {selectedTopic && (() => {
                  const solvedSet = new Set(progress.solvedByTopic[selectedTopic.id] ?? []);
                  const remainingUnsolved = selectedTopic.exercises.filter(
                    (ex) => !solvedSet.has(ex.id),
                  );
                  if (remainingUnsolved.length === 0) return null;
                  const nextBatchCount = Math.min(10, remainingUnsolved.length);
                  return (
                    <div
                      className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left"
                      style={{
                        backgroundColor: darkMode ? "rgba(16, 185, 129, 0.12)" : "#ECFDF5",
                        borderColor: darkMode ? "rgba(52, 211, 153, 0.3)" : "#A7F3D0",
                      }}
                    >
                      <div>
                        <div className="text-[14px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          {t(
                            `${remainingUnsolved.length} more curated questions available`,
                            `Còn ${remainingUnsolved.length} câu chuẩn chưa làm trong kho`,
                          )}
                        </div>
                        <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Keep practicing from the built-in bank without waiting for AI.",
                            "Luyện tiếp ngay từ kho bài tập có sẵn, không cần chờ AI tạo.",
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExerciseQueue(remainingUnsolved.slice(0, 10));
                          setCurrentIdx(0);
                          setUserInput("");
                          setCheckedResult(null);
                          setSessionScore({ correct: 0, total: 0 });
                          setSessionWrongItems([]);
                          setSessionFinished(false);
                        }}
                        className="btn-primary shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
                      >
                        <span>
                          {t(
                            `Practice next ${nextBatchCount} →`,
                            `Làm tiếp ${nextBatchCount} câu mới →`,
                          )}
                        </span>
                      </button>
                    </div>
                  );
                })()}

                {/* AI Generate More Exercises Box */}
                {selectedTopic && (
                  <div
                    className="rounded-2xl border p-4 space-y-3 text-left"
                    style={{
                      background: darkMode
                        ? "linear-gradient(135deg, rgba(76, 52, 138, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)"
                        : "linear-gradient(135deg, #f3f1ff 0%, #faf8ff 100%)",
                      borderColor: darkMode ? "rgba(167, 139, 250, 0.3)" : "#dcd4fc",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[14px] font-extrabold flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                          <span>{t("Want more practice?", "Muốn luyện thêm cho chắc tay?")}</span>
                        </div>
                        <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "AI will create 8 brand-new exercises for this tense without repeating old ones.",
                            "AI sẽ tạo thêm 8 câu bài tập mới tinh đúng thì này, không trùng câu cũ.",
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(["EASY", "MEDIUM", "HARD"] as const).map((diff) => (
                          <button
                            key={diff}
                            type="button"
                            onClick={() => setAiDifficulty(diff)}
                            className={`rounded-lg px-2.5 py-1 text-[11.5px] font-bold border transition ${
                              aiDifficulty === diff ? "btn-primary border-transparent" : ""
                            }`}
                            style={
                              aiDifficulty === diff
                                ? undefined
                                : {
                                    backgroundColor: "var(--bg-surface)",
                                    borderColor: "var(--border-subtle)",
                                    color: "var(--text-secondary)",
                                  }
                            }
                          >
                            {diff === "EASY"
                              ? t("Easy", "Dễ")
                              : diff === "MEDIUM"
                                ? t("Medium", "Vừa")
                                : t("Hard", "Khó")}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={generateAiMutation.isPending}
                      onClick={() =>
                        generateAiMutation.mutate({
                          topic: selectedTopic,
                          difficulty: aiDifficulty,
                          existingPrompts: exerciseQueue.map((e) => e.prompt),
                        })
                      }
                      className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-bold shadow-sm transition hover:opacity-95 disabled:opacity-60"
                    >
                      {generateAiMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      <span>
                        {generateAiMutation.isPending
                          ? t("AI is generating 8 questions...", "AI đang tạo 8 câu mới...")
                          : t("AI Generate 8 New Questions", "AI tạo thêm 8 câu mới")}
                      </span>
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  {sessionWrongItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setExerciseQueue([...sessionWrongItems]);
                        setCurrentIdx(0);
                        setUserInput("");
                        setCheckedResult(null);
                        setSessionScore({ correct: 0, total: 0 });
                        setSessionWrongItems([]);
                        setSessionFinished(false);
                      }}
                      className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>
                        {t(
                          `Retry ${sessionWrongItems.length} wrong`,
                          `Làm lại ${sessionWrongItems.length} câu sai`,
                        )}
                      </span>
                    </button>
                  )}
                  {nextTopic && (
                    <button
                      type="button"
                      onClick={() => openTopic(nextTopic, "theory")}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-[13px] font-bold"
                    >
                      <span>{t("Next tense", "Thì tiếp theo")}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTopicId(null);
                      setIsWrongReviewMode(false);
                    }}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
                  >
                    <span>{t("Back to 12 Tenses", "Về danh sách 12 Thì")}</span>
                  </button>
                </div>
              </div>
            ) : currentEx ? (
              /* ACTIVE EXERCISE CARD WITH PEEKING PANDA */
              <div className="relative">
                <div className="flex items-end justify-end gap-1.5 sm:gap-2 pr-2 sm:pr-4 -mb-2.5 sm:-mb-3.5 relative z-10 pointer-events-none select-none">
                  <div
                    className="rounded-2xl rounded-br-sm border px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-[12px] font-bold shadow-xs whitespace-nowrap mb-3.5 sm:mb-7"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {t("Spot the time signal! ✏️✨", "Nhìn kỹ dấu hiệu nhận biết nhé! ✏️✨")}
                  </div>
                  <img
                    src="/illustrations/panda/panda-peek-bare.png"
                    alt="Luma Panda"
                    className="h-14 sm:h-24 w-auto object-contain drop-shadow-sm"
                  />
                </div>

                <div className="luma-card p-5 sm:p-7 space-y-5 relative z-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      {currentEx.type === "fill"
                        ? t("Verb Conjugation", "Chia động từ")
                        : t("Multiple Choice", "Trắc nghiệm")}
                    </span>
                    {currentEx.verbHint && (
                      <span className="rounded-full px-3 py-1 text-[11.5px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300">
                        {t("Verb:", "Động từ:")} ({currentEx.verbHint})
                      </span>
                    )}
                  </div>

                  {/* Question Prompt */}
                  <div
                    className="rounded-2xl border p-4 sm:p-5 text-[17px] sm:text-[19px] font-extrabold leading-relaxed"
                    style={{
                      backgroundColor: darkMode ? "#1E2336" : "#F3F3FB",
                      borderColor: darkMode ? "rgba(148, 163, 224, 0.16)" : "#E6E4F4",
                    }}
                  >
                    {currentEx.prompt}
                  </div>

                  {/* Input or MCQ Options */}
                  {currentEx.type === "mcq" && currentEx.options ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {currentEx.options.map((opt, idx) => {
                        const isSelected = checkedResult?.submitted === opt;
                        const isRight = normalizeAnswer(opt) === normalizeAnswer(currentEx.answer);
                        let cardStyle: React.CSSProperties = {
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        };
                        if (checkedResult) {
                          if (isRight) {
                            cardStyle = {
                              backgroundColor: darkMode ? "rgba(16,185,129,0.2)" : "#E8F9EE",
                              borderColor: "#10b981",
                            };
                          } else if (isSelected && !isRight) {
                            cardStyle = {
                              backgroundColor: darkMode ? "rgba(239,68,68,0.2)" : "#FDECEC",
                              borderColor: "#ef4444",
                            };
                          }
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(checkedResult)}
                            onClick={() => handleCheckAnswer(opt)}
                            className="flex items-center gap-3 rounded-2xl border p-3.5 text-left text-[14px] font-bold transition hover:border-[var(--brand-primary)] disabled:cursor-default"
                            style={cardStyle}
                          >
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] font-extrabold"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="min-w-0 flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        autoFocus
                        disabled={Boolean(checkedResult)}
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            if (checkedResult) handleNextQuestion();
                            else handleCheckAnswer();
                          }
                        }}
                        placeholder={t("Type the correct verb form...", "Nhập dạng đúng của động từ...")}
                        className="flex-1 rounded-2xl border px-4 py-3 text-[15px] font-semibold outline-none transition focus:border-[var(--brand-primary)]"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          borderColor: "var(--border-subtle)",
                        }}
                      />
                      {!checkedResult && (
                        <button
                          type="button"
                          disabled={!userInput.trim()}
                          onClick={() => handleCheckAnswer()}
                          className="btn-primary rounded-2xl px-6 py-3 text-[14px] font-bold disabled:opacity-50"
                        >
                          {t("Check →", "Kiểm tra →")}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Instant Feedback & Explanation */}
                  {checkedResult && (
                    <div
                      className={`rounded-2xl border p-4 space-y-2 ${
                        checkedResult.correct
                          ? "bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/30"
                          : "bg-rose-50/90 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/30"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[14px] font-extrabold">
                          {checkedResult.correct ? (
                            <>
                              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-700 dark:text-emerald-300">
                                {t("Spot on!", "Chính xác! 🎉")}
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                              <span className="text-rose-700 dark:text-rose-300">
                                {t("Answer:", "Đáp án đúng:")} <u>{currentEx.answer}</u>
                              </span>
                            </>
                          )}
                        </div>
                        {currentEx.signalWord && (
                          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-white/80 dark:bg-black/25">
                            🔎 {currentEx.signalWord}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                        {t(currentEx.explanationEn, currentEx.explanationVi)}
                      </p>
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-[13px] font-bold"
                        >
                          <span>
                            {currentIdx < exerciseQueue.length - 1
                              ? t("Next question", "Câu tiếp theo")
                              : t("See results", "Xem tổng kết")}
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: GRAMMAR HUB (HERO + PROGRESS + 12 TENSES + 3 CONFUSED PAIRS)
  // =========================================================================
  const groupConfigs: Array<{
    id: GrammarGroup;
    titleVi: string;
    titleEn: string;
    emoji: string;
    lightBg: string;
    lightBorder: string;
    darkBg: string;
    darkBorder: string;
    accent: string;
    darkAccent: string;
  }> = [
    {
      id: "present",
      titleVi: "Nhóm Hiện tại (4 thì)",
      titleEn: "Present Tenses (4)",
      emoji: "🟢",
      lightBg: "linear-gradient(135deg, #ebf9f1 0%, #f6fdf9 100%)",
      lightBorder: "#b5e4c9",
      darkBg: "linear-gradient(135deg, rgba(16, 100, 74, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)",
      darkBorder: "rgba(52, 211, 153, 0.3)",
      accent: "#16a34a",
      darkAccent: "#4ade80",
    },
    {
      id: "past",
      titleVi: "Nhóm Quá khứ (4 thì)",
      titleEn: "Past Tenses (4)",
      emoji: "🟡",
      lightBg: "linear-gradient(135deg, #fff8e6 0%, #fffdf5 100%)",
      lightBorder: "#f3d89b",
      darkBg: "linear-gradient(135deg, rgba(132, 86, 20, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)",
      darkBorder: "rgba(251, 191, 36, 0.3)",
      accent: "#d97706",
      darkAccent: "#fbbf24",
    },
    {
      id: "future",
      titleVi: "Nhóm Tương lai (4 thì)",
      titleEn: "Future Tenses (4)",
      emoji: "🔵",
      lightBg: "linear-gradient(135deg, #eef1ff 0%, #f7f8ff 100%)",
      lightBorder: "#c5d0fa",
      darkBg: "linear-gradient(135deg, rgba(58, 72, 168, 0.32) 0%, rgba(24, 28, 44, 0.94) 100%)",
      darkBorder: "rgba(129, 140, 248, 0.32)",
      accent: "#5c5ce6",
      darkAccent: "#818cf8",
    },
    {
      id: "compare",
      titleVi: "So sánh các cặp thì hay nhầm",
      titleEn: "Commonly Confused Tense Pairs",
      emoji: "🟣",
      lightBg: "linear-gradient(135deg, #f5edff 0%, #fbf8ff 100%)",
      lightBorder: "#dac2fa",
      darkBg: "linear-gradient(135deg, rgba(94, 52, 148, 0.3) 0%, rgba(24, 28, 44, 0.94) 100%)",
      darkBorder: "rgba(167, 139, 250, 0.32)",
      accent: "#7c3aed",
      darkAccent: "#c084fc",
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5 pb-10 page-enter">
      {/* ROW 1: HERO BANNER (8 cols) + PROGRESS CARD (4 cols) */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12">
        <section
          className="luma-card lg:col-span-8 relative overflow-hidden p-4 sm:p-6 flex flex-col justify-between gap-3 sm:gap-4 sm:flex-row sm:items-center"
          style={{
            background: darkMode
              ? "linear-gradient(135deg, #191e34 0%, #232a4b 100%)"
              : "linear-gradient(135deg, #ececf9 0%, #f4f4fc 100%)",
            borderColor: !darkMode ? "#e2e0f4" : undefined,
          }}
        >
          <div className="relative z-10 w-full sm:max-w-lg space-y-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--bg-surface-strong)",
                color: "var(--brand-primary-text)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{t("GRAMMAR & 12 TENSES", "NGỮ PHÁP & 12 THÌ")}</span>
            </span>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <h1 className="text-[20px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
                  {t(
                    "Master 12 English Tenses Visually",
                    "Làm chủ 12 Thì & Ngữ pháp cốt lõi",
                  )}
                </h1>
                <p
                  className="text-[12.5px] sm:text-[13.5px] leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t(
                    "Understand every tense through visual timelines, clear formulas, instant drills, and unlimited AI-generated exercises.",
                    "Hiểu bản chất từng thì qua trục thời gian trực quan, công thức dễ nhớ, bài tập chấm tức thì và AI tạo thêm đề không giới hạn.",
                  )}
                </p>
              </div>
              <img
                src="/illustrations/panda/panda-study.png"
                alt="Luma Panda Grammar"
                className="sm:hidden h-24 w-24 shrink-0 object-contain drop-shadow-sm select-none pointer-events-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => openTopic(resumeTopic, "theory")}
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 text-[13px] font-bold shadow-sm transition hover:opacity-95"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>
                  {t("Practice:", "Ôn tiếp:")} {t(resumeTopic.nameEn, resumeTopic.nameVi)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className="glass-pill inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--bg-surface-strong)",
                  color: "var(--text-primary)",
                }}
              >
                <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                <span>{t("AI Generate Drills", "AI tạo thêm bài tập")}</span>
              </button>
            </div>
          </div>

          <div className="hidden sm:flex relative shrink-0 items-end justify-end self-end -mb-3 -mr-1 select-none pointer-events-none">
            <img
              src="/illustrations/panda/panda-study.png"
              alt="Luma Panda Grammar"
              className="h-40 w-40 lg:h-44 lg:w-44 object-contain drop-shadow-md"
            />
          </div>
        </section>

        {/* Grammar Progress Card */}
        <section className="luma-card lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
              <BarChart3 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
              <span>{t("Grammar Progress", "Tiến độ ngữ pháp")}</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-[13.5px]">
                  <span className="text-[16px] font-extrabold">
                    {masteredTopicsCount}/{GRAMMAR_TOPICS.length}
                  </span>{" "}
                  <span style={{ color: "var(--text-secondary)" }}>
                    {t("topics mastered", "chủ đề đã vững")}
                  </span>
                </div>
                <span className="text-[13px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                  {overallPct}%
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--bg-elevated)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${overallPct}%`,
                    backgroundColor: "var(--brand-primary)",
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="rounded-xl p-2.5 text-center border bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-emerald-700 dark:text-emerald-300">
                <Check className="h-4 w-4 shrink-0" />
                <span>{masteredTopicsCount}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Mastered", "Đã vững")}
              </div>
            </div>

            <div className="rounded-xl p-2.5 text-center border bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-indigo-700 dark:text-indigo-300">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>{progress.totalAttempts}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Answered", "Câu đã làm")}
              </div>
            </div>

            <div className="rounded-xl p-2.5 text-center border bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-amber-700 dark:text-amber-300">
                <Award className="h-4 w-4 shrink-0" />
                <span>{accuracyPct > 0 ? `${accuracyPct}%` : "—"}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Accuracy", "Chính xác")}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ROW 2: WRONG ANSWERS REVIEW BANNER */}
      {progress.wrongBank.length > 0 && (
        <section
          className="rounded-[22px] border-[1.5px] border-dashed p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            background: darkMode
              ? "linear-gradient(135deg, rgba(110, 66, 30, 0.32) 0%, rgba(28, 26, 46, 0.94) 100%)"
              : "linear-gradient(135deg, #fff6ea 0%, #fff0dc 100%)",
            borderColor: darkMode ? "rgba(245, 168, 92, 0.42)" : "#f3cfa6",
          }}
        >
          <div className="space-y-0.5">
            <div className="text-[14.5px] font-extrabold">
              {t(
                `You have ${progress.wrongBank.length} missed grammar questions`,
                `Bạn có ${progress.wrongBank.length} câu ngữ pháp làm sai cần ôn lại`,
              )}
            </div>
            <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
              {t(
                "Reviewing mistakes right away locks in the right tense reflex.",
                "Làm lại đúng các câu từng sai giúp nhớ bản chất thì nhanh gấp đôi.",
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={openWrongBankReview}
            className="btn-primary shrink-0 rounded-xl px-4 py-2 text-[13px] font-bold"
          >
            {t("Review Mistakes →", "Ôn câu sai ngay →")}
          </button>
        </section>
      )}

      {/* ROW 3+: 12 TENSES + 3 CONFUSED PAIRS */}
      <div className="space-y-5">
        {/* Compact Group Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: t("All (15)", "Tất cả (15)") },
            ...groupConfigs.map((g) => ({
              id: g.id,
              label: `${g.emoji} ${t(g.titleEn, g.titleVi)}`,
            })),
          ].map((tab) => {
            const active = selectedGroup === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSelectedGroup(tab.id);
                  if (tab.id !== "all") {
                    setExpandedGroups((prev) => ({ ...prev, [tab.id]: true }));
                  }
                }}
                className="rounded-full px-3 py-1.5 text-[12px] font-bold border transition"
                style={
                  active
                    ? {
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                        borderColor: "var(--brand-primary)",
                      }
                    : {
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--text-secondary)",
                        borderColor: "var(--border-subtle)",
                      }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {groupConfigs
          .filter((grp) => selectedGroup === "all" || grp.id === selectedGroup)
          .map((grp) => {
          const items = GRAMMAR_TOPICS.filter((item) => item.group === grp.id);
          const completedInGroup = items.filter(
            (item) => (progress.solvedByTopic[item.id]?.length ?? 0) >= item.exercises.length,
          ).length;
          const isExpanded = selectedGroup !== "all" || Boolean(expandedGroups[grp.id]);
          return (
            <section
              key={grp.id}
              className="rounded-[22px] border p-3.5 sm:p-4 space-y-3"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedGroups((prev) => ({ ...prev, [grp.id]: !isExpanded }))
                }
                className="w-full flex items-center justify-between gap-2 px-0.5 text-left"
                aria-expanded={isExpanded}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[16px] shrink-0">{grp.emoji}</span>
                  <h2 className="text-[15.5px] sm:text-[17px] font-extrabold tracking-tight truncate">
                    {t(grp.titleEn, grp.titleVi)}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: `${darkMode ? grp.darkAccent : grp.accent}1a`,
                      color: darkMode ? grp.darkAccent : grp.accent,
                    }}
                  >
                    {completedInGroup}/{items.length} {t("topics", "chủ đề")}
                  </span>
                  <span
                    className={`text-[12px] transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                    style={{ color: "var(--text-muted)" }}
                  >
                    ▾
                  </span>
                </div>
              </button>

              {isExpanded && (
              <div
                className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 ${
                  grp.id === "compare" ? "lg:grid-cols-3" : "xl:grid-cols-4"
                }`}
              >
                {items.map((topic) => {
                  const solved = progress.solvedByTopic[topic.id]?.length ?? 0;
                  const total = topic.exercises.length;
                  const pct = Math.min(100, Math.round((solved / Math.max(1, total)) * 100));
                  return (
                    <div
                      key={topic.id}
                      className="rounded-[20px] border-[1.5px] p-4 flex flex-col justify-between gap-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                      style={{
                        background: darkMode ? grp.darkBg : grp.lightBg,
                        borderColor: darkMode ? grp.darkBorder : grp.lightBorder,
                      }}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="rounded-md px-2 py-0.5 text-[10.5px] font-extrabold"
                            style={{
                              backgroundColor: `${darkMode ? grp.darkAccent : grp.accent}22`,
                              color: darkMode ? grp.darkAccent : grp.accent,
                            }}
                          >
                            {topic.cefr}
                          </span>
                          <span className="text-[11px] font-bold" style={{ color: "var(--text-muted)" }}>
                            {solved > total
                              ? `${total}/${total} (+${solved - total} AI)`
                              : `${solved}/${total} ${t("done", "câu")}`}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-[15px] font-extrabold leading-snug">
                            {t(topic.nameEn, topic.nameVi)}
                          </h3>
                          <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                            {topic.nameEn}
                          </div>
                        </div>

                        <div
                          className="rounded-xl px-3 py-2 text-[11px] sm:text-[11.5px] font-mono font-bold leading-snug break-words"
                          style={{
                            backgroundColor: darkMode
                              ? "rgba(17,20,32,0.55)"
                              : "rgba(255,255,255,0.78)",
                            color: "var(--text-primary)",
                          }}
                        >
                          {topic.shortFormula}
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div
                          className="h-1.5 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: `${grp.accent}22` }}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: grp.accent }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => openTopic(topic, "theory")}
                          className="w-full inline-flex items-center justify-between rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition hover:opacity-90"
                          style={{
                            backgroundColor: `${darkMode ? grp.darkAccent : grp.accent}1f`,
                            color: darkMode ? grp.darkAccent : grp.accent,
                          }}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Play className="h-3 w-3 fill-current" />
                            <span>{t("Study & Practice", "Học & Luyện")}</span>
                          </span>
                          <span>→</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </section>
          );
        })}
      </div>

      {/* AI GENERATE DRILLS MODAL */}
      {aiModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setAiModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: "var(--bg-surface-strong)",
              borderColor: "var(--border-subtle)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[16px] font-extrabold leading-tight">
                    {t("AI Grammar Drill Generator", "AI tạo đề ngữ pháp mới")}
                  </h3>
                  <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {t(
                      "Pick any tense & difficulty for 8 fresh exercises.",
                      "Chọn thì và độ khó — AI tạo ngay 8 câu mới tinh.",
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded-xl p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                  {t("Choose Tense / Topic", "Chọn Thì / Chủ đề")}
                </label>
                <select
                  value={aiModalTopicId}
                  onChange={(e) => setAiModalTopicId(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-[13.5px] font-semibold outline-none focus:border-[var(--brand-primary)]"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {GRAMMAR_TOPICS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nameVi} ({item.nameEn})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                  {t("Difficulty", "Độ khó")}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(["EASY", "MEDIUM", "HARD"] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setAiDifficulty(diff)}
                      className={`rounded-xl border py-2 text-[12.5px] font-bold transition ${
                        aiDifficulty === diff ? "btn-primary border-transparent" : ""
                      }`}
                      style={
                        aiDifficulty === diff
                          ? undefined
                          : {
                              backgroundColor: "var(--bg-elevated)",
                              borderColor: "var(--border-subtle)",
                              color: "var(--text-secondary)",
                            }
                      }
                    >
                      {diff === "EASY"
                        ? t("Easy", "Dễ (A1–A2)")
                        : diff === "MEDIUM"
                          ? t("Medium", "Vừa (B1)")
                          : t("Hard", "Khó (B2+)")}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded-xl border px-4 py-2 text-[13px] font-bold"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {t("Cancel", "Hủy")}
              </button>
              <button
                type="button"
                disabled={generateAiMutation.isPending}
                onClick={() => {
                  const target =
                    GRAMMAR_TOPICS.find((item) => item.id === aiModalTopicId) ?? GRAMMAR_TOPICS[0]!;
                  generateAiMutation.mutate({
                    topic: target,
                    difficulty: aiDifficulty,
                    existingPrompts: target.exercises.map((e) => e.prompt),
                  });
                }}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-[13px] font-bold disabled:opacity-60"
              >
                {generateAiMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {generateAiMutation.isPending
                    ? t("Generating...", "Đang tạo đề...")
                    : t("Generate & Start", "Tạo & làm ngay")}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
