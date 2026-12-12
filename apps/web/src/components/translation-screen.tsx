"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Languages,
  Lightbulb,
  List,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type {
  CefrLevel,
  LessonDto,
  TranslationEvaluationResultDto,
  VocabularyLookupResponseDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { LumaRobotMascot } from "@/components/luma-mascot";
import { useGamificationStore } from "@/stores/gamification-store";

interface TranslationScreenProps {
  t: (en: string, vi: string) => string;
  lessons: LessonDto[];
  initialLessonId?: string | null;
  defaultLevel?: CefrLevel;
  onToast?: (msg: string) => void;
}

const CEFR_LEVELS: Array<{ level: CefrLevel; hintVi: string; hintEn: string }> = [
  { level: "A1", hintVi: "Cơ bản", hintEn: "Starter" },
  { level: "A2", hintVi: "Giao tiếp", hintEn: "Elementary" },
  { level: "B1", hintVi: "Trung cấp", hintEn: "Intermediate" },
  { level: "B2", hintVi: "Nâng cao", hintEn: "Upper-Int" },
  { level: "C1", hintVi: "Thảo luận", hintEn: "Advanced" },
  { level: "C2", hintVi: "Thành thạo", hintEn: "Mastery" },
];

const PRESET_TOPICS = [
  { vi: "Công việc & Văn phòng", en: "Work & Office" },
  { vi: "Du lịch & Sân bay", en: "Travel & Airport" },
  { vi: "Công nghệ & AI", en: "Technology & AI" },
  { vi: "Kinh doanh & Marketing", en: "Business & Marketing" },
  { vi: "Sức khỏe & Đời sống", en: "Health & Lifestyle" },
  { vi: "Phỏng vấn xin việc", en: "Job Interview" },
  { vi: "Môi trường", en: "Environment" },
  { vi: "Giao tiếp hằng ngày", en: "Daily Life" },
];

export function TranslationScreen({
  t,
  lessons,
  initialLessonId,
  defaultLevel = "A2",
  onToast,
}: TranslationScreenProps) {
  const queryClient = useQueryClient();
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);
  const readyLessons = lessons.filter((l) => l.status === "READY");

  const [sourceMode, setSourceMode] = useState<"packs" | "topics" | "lesson">("packs");
  const [inPractice, setInPractice] = useState(false);
  const [showQuestionJump, setShowQuestionJump] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(defaultLevel);
  const [topicInput, setTopicInput] = useState("Công việc & Văn phòng");
  const [lessonId, setLessonId] = useState<string>(
    initialLessonId ?? readyLessons[0]?.id ?? "",
  );
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [itemFilter, setItemFilter] = useState<"todo" | "done" | "all">("todo");
  const [userInput, setUserInput] = useState("");
  const [evaluation, setEvaluation] = useState<TranslationEvaluationResultDto | null>(null);
  const [quickCheckState, setQuickCheckState] = useState<{
    passed: boolean;
    matchPct: number;
  } | null>(null);

  // Quick vocabulary lookup & save modal state
  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [showAiTipsModal, setShowAiTipsModal] = useState(false);
  const [vocabTerm, setVocabTerm] = useState("");
  const [vocabLookup, setVocabLookup] = useState<VocabularyLookupResponseDto | null>(null);
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});

  const packsQuery = useQuery({
    queryKey: ["translation-packs"],
    queryFn: () => apiClient.getTranslationPacks(),
  });

  const topicsQuery = useQuery({
    queryKey: ["translation-topics"],
    queryFn: () => apiClient.listTopicTranslationItems(),
    enabled: sourceMode === "topics",
  });

  const translationQuery = useQuery({
    queryKey: ["translation-lesson", lessonId],
    queryFn: () => apiClient.getTranslationLesson(lessonId),
    enabled: sourceMode === "lesson" && Boolean(lessonId),
  });

  const activePack =
    packsQuery.data?.find((p) => p.cefrLevel === selectedLevel) ?? packsQuery.data?.[0];

  const lastResumedContextRef = useRef<string | null>(null);
  const autoNextTimerRef = useRef<number | null>(null);

  const evaluateMutation = useMutation({
    mutationFn: (itemId: string) =>
      sourceMode === "packs"
        ? apiClient.evaluatePackTranslation({
            packId: activePack?.id ?? "daily-life",
            itemId,
            userTranslation: userInput,
          })
        : sourceMode === "topics"
          ? apiClient.evaluateTopicTranslation({
              itemId,
              userTranslation: userInput,
            })
          : apiClient.evaluateTranslation({
              lessonId,
              sentenceId: itemId,
              userTranslation: userInput,
            }),
    onSuccess: (res) => {
      setEvaluation(res);
      if (res.overallScore === 100) {
        playSuccessSound("big");
        recordCorrect({ baseXp: 20 });
      } else if (res.overallScore >= 70) {
        playSuccessSound("normal");
        recordCorrect({ baseXp: 15 });
      } else if (res.overallScore >= 50) {
        playSuccessSound("normal");
      } else {
        playErrorSound();
        recordWrong();
      }
      if (sourceMode === "packs") {
        void queryClient.invalidateQueries({ queryKey: ["translation-packs"] });
      } else if (sourceMode === "topics") {
        void queryClient.invalidateQueries({ queryKey: ["translation-topics"] });
      } else {
        void queryClient.invalidateQueries({ queryKey: ["translation-lesson", lessonId] });
      }
    },
  });

  const items: Array<{
    id: string;
    viPrompt: string;
    referenceEn?: string;
    cefrLevel: string | null;
    lastScore: number | null;
    topicLabel?: string;
  }> =
    sourceMode === "packs"
      ? (activePack?.items ?? []).map((i) => ({
          id: i.id,
          viPrompt: i.viPrompt,
          referenceEn: i.referenceEn,
          cefrLevel: i.cefrLevel,
          lastScore: i.lastScore,
        }))
      : sourceMode === "topics"
        ? (topicsQuery.data ?? []).map((i) => ({
            id: i.id,
            viPrompt: i.viPrompt,
            referenceEn: i.referenceEn,
            cefrLevel: i.cefrLevel,
            lastScore: i.lastScore,
            topicLabel: i.topic,
          }))
        : (translationQuery.data?.items ?? []).map((i) => ({
            id: i.sentenceId,
            viPrompt: i.viPrompt,
            referenceEn: i.referenceEn,
            cefrLevel: i.cefrLevel,
            lastScore: i.lastScore,
          }));

  const PASS_SCORE = 70;
  const activeItem = items[sentenceIdx];
  const completedCount = items.filter((i) => i.lastScore !== null && i.lastScore >= PASS_SCORE).length;
  const todoCount = items.length - completedCount;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const filteredIndices = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      if (itemFilter === "todo") return item.lastScore === null || item.lastScore < PASS_SCORE;
      if (itemFilter === "done") return item.lastScore !== null && item.lastScore >= PASS_SCORE;
      return true;
    })
    .map(({ idx }) => idx);

  const contextKey = `${sourceMode}:${
    sourceMode === "packs"
      ? selectedLevel
      : sourceMode === "lesson"
        ? lessonId
        : "topics"
  }`;

  useEffect(() => {
    if (items.length === 0) return;
    if (lastResumedContextRef.current === contextKey) return;
    lastResumedContextRef.current = contextKey;
    const firstTodo = items.findIndex((i) => i.lastScore === null || i.lastScore < PASS_SCORE);
    setSentenceIdx(firstTodo >= 0 ? firstTodo : 0);
    setUserInput("");
    setEvaluation(null);
  }, [contextKey, items]);

  const resetSentenceState = (nextIdx: number) => {
    if (autoNextTimerRef.current !== null) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
    setSentenceIdx(nextIdx);
    setUserInput("");
    setEvaluation(null);
    setQuickCheckState(null);
  };

  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current !== null) {
        window.clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  const lcsWordLength = (a: string[], b: string[]): number => {
    const m = a.length;
    const n = b.length;
    const dp: number[] = new Array(n + 1).fill(0);
    for (let i = 1; i <= m; i++) {
      let prevDiag = 0;
      for (let j = 1; j <= n; j++) {
        const temp = dp[j]!;
        if (a[i - 1] === b[j - 1]) {
          dp[j] = prevDiag + 1;
        } else {
          dp[j] = Math.max(dp[j]!, dp[j - 1]!);
        }
        prevDiag = temp;
      }
    }
    return dp[n]!;
  };

  const normalizeWords = (text: string) =>
    text
      .toLowerCase()
      .replace(/['’]s\b/g, " is")
      .replace(/n['’]t\b/g, " not")
      .replace(/['’]re\b/g, " are")
      .replace(/['’]ve\b/g, " have")
      .replace(/['’]ll\b/g, " will")
      .replace(/['’]m\b/g, " am")
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

  const handleQuickCheck = () => {
    if (!activeItem || !userInput.trim()) return;
    if (!activeItem.referenceEn) {
      evaluateMutation.mutate(activeItem.id);
      return;
    }
    const refWords = normalizeWords(activeItem.referenceEn);
    const usrWords = normalizeWords(userInput);
    if (refWords.length === 0) {
      evaluateMutation.mutate(activeItem.id);
      return;
    }
    // Order-preserving Longest Common Subsequence (prevents scrambled word order from passing)
    const orderedMatched = lcsWordLength(refWords, usrWords);
    const precision = orderedMatched / Math.max(1, usrWords.length);
    const recall = orderedMatched / Math.max(1, refWords.length);
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const matchPct = Math.round(f1 * 100);
    const passed = matchPct >= 88;

    setEvaluation(null);
    setQuickCheckState({ passed, matchPct });
    if (passed) {
      playSuccessSound();
      recordCorrect({ baseXp: 15 });
      // Persist attempt in background & advance smoothly after letting user see result
      evaluateMutation.mutate(activeItem.id);
      if (nextTargetIdx !== null) {
        const target = nextTargetIdx;
        if (autoNextTimerRef.current !== null) {
          window.clearTimeout(autoNextTimerRef.current);
        }
        autoNextTimerRef.current = window.setTimeout(() => {
          autoNextTimerRef.current = null;
          resetSentenceState(target);
        }, 1250);
      }
    } else {
      playErrorSound();
      recordWrong();
    }
  };

  const prevTargetIdx =
    filteredIndices.filter((idx) => idx < sentenceIdx).slice(-1)[0] ?? null;
  const nextTargetIdx =
    filteredIndices.find((idx) => idx > sentenceIdx) ??
    (filteredIndices.length > 0 && !filteredIndices.includes(sentenceIdx)
      ? filteredIndices[0]
      : null);

  const generatePackMutation = useMutation({
    mutationFn: () => {
      if (!activePack) throw new Error("No pack selected");
      return apiClient.generateTranslationPack({
        packId: activePack.id,
        cefrLevel: selectedLevel,
        count: 10,
      });
    },
    onSuccess: async (res) => {
      const nextStartIdx = items.length;
      await queryClient.invalidateQueries({ queryKey: ["translation-packs"] });
      setItemFilter("todo");
      setShowQuestionJump(false);
      resetSentenceState(nextStartIdx);
      onToast?.(
        t(
          `Generated ${res.items.length} new sentences!`,
          `Đã tạo thêm ${res.items.length} câu luyện dịch mới!`,
        ),
      );
    },
    onError: (err) => {
      onToast?.(err instanceof Error ? err.message : t("Failed to generate", "Không tạo thêm được câu"));
    },
  });

  const generateTopicMutation = useMutation({
    mutationFn: () =>
      apiClient.generateTopicTranslation({
        topic: topicInput.trim() || "Công việc & Văn phòng",
        cefrLevel: selectedLevel,
        count: 10,
      }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["translation-topics"] });
      resetSentenceState(0);
      setInPractice(true);
      onToast?.(
        t(
          `Generated ${res.length} new paragraphs!`,
          `Đã tạo ${res.length} đoạn văn luyện dịch mới!`,
        ),
      );
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Failed to generate paragraphs", "Không tạo được đoạn văn lúc này"),
      );
    },
  });

  const lookupVocabMutation = useMutation({
    mutationFn: ({ term, contextSentence }: { term: string; contextSentence?: string }) =>
      apiClient.lookupVocabulary({
        term,
        lessonId: sourceMode === "lesson" && lessonId ? lessonId : undefined,
        originalSentence: contextSentence,
      }),
    onSuccess: (res) => {
      setVocabLookup(res);
    },
  });

  const saveVocabMutation = useMutation({
    mutationFn: () => {
      if (!vocabLookup) {
        throw new Error("No vocabulary selected");
      }
      return apiClient.saveVocabulary({
        vocabularyItemId: vocabLookup.vocabularyItemId,
      });
    },
    onSuccess: (saved) => {
      setSavedTerms((prev) => ({ ...prev, [saved.term.toLowerCase()]: true }));
      void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      void queryClient.invalidateQueries({ queryKey: ["review-due"] });
      void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
      setVocabModalOpen(false);
      onToast?.(t("Saved to vocabulary list!", "Đã thêm vào danh sách từ vựng!"));
    },
    onError: (err) => {
      onToast?.(err instanceof Error ? err.message : t("Failed to save word", "Không lưu được từ"));
    },
  });

  const openVocabLookup = (rawWord: string, contextSentence?: string) => {
    const cleaned = rawWord.replace(/^[^\w']+|[^\w']+$/g, "").trim();
    if (!cleaned) return;
    setVocabTerm(cleaned);
    setVocabLookup(null);
    setVocabModalOpen(true);
    lookupVocabMutation.mutate({ term: cleaned, contextSentence });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10 page-enter">
      {/* ================================================================ */}
      {/* VIEW 1: CHỌN TRÌNH ĐỘ / CHỦ ĐỀ / BÀI HỌC (CLEAN HUB)             */}
      {/* ================================================================ */}
      {!inPractice ? (
        <>
          {/* Unified Compact Editorial Header + Cute Translation Robot Mascot */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-1 pb-1">
              <span
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary-text)",
                }}
              >
                <Languages className="h-3.5 w-3.5" />
                <span>{t("AI Translation Studio", "Luyện dịch AI")}</span>
              </span>
              <h1 className="text-[21px] sm:text-[28px] font-extrabold tracking-tight leading-tight">
                {t("Vietnamese → English Practice", "Luyện dịch Việt → Anh")}
              </h1>
              <p className="hidden sm:block max-w-xl text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Choose a CEFR level, AI topic, or lesson to enter distraction-free translation practice.",
                  "Chọn trình độ CEFR, chủ đề AI hoặc bài học để bắt đầu phòng luyện dịch tập trung.",
                )}
              </p>
            </div>
            <div className="hidden lg:flex shrink-0 items-end -mb-4 pointer-events-none select-none">
              <LumaRobotMascot variant="translation" className="h-32 w-56" />
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSourceMode("packs")}
                className={`px-3.5 sm:px-4 py-2 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 transition ${
                  sourceMode === "packs" ? "btn-accent shadow-sm" : "glass-pill hover:opacity-85"
                }`}
                style={sourceMode === "packs" ? undefined : { color: "var(--text-secondary)" }}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{t("By Level (CEFR)", "Theo trình độ (CEFR)")}</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("topics")}
                className={`px-3.5 sm:px-4 py-2 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 transition ${
                  sourceMode === "topics" ? "btn-accent shadow-sm" : "glass-pill hover:opacity-85"
                }`}
                style={sourceMode === "topics" ? undefined : { color: "var(--text-secondary)" }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t("AI Topic", "Theo chủ đề AI")}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowAiTipsModal(true)}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85"
              style={{ color: "var(--brand-primary-text)" }}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>{t("AI Tips", "Mẹo AI")}</span>
            </button>
          </div>

          {/* Hub Content */}
          {sourceMode === "packs" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {CEFR_LEVELS.map(({ level, hintVi, hintEn }) => {
                const pack = packsQuery.data?.find((p) => p.cefrLevel === level);
                const total = pack?.items.length ?? 0;
                const done =
                  pack?.items.filter((i) => i.lastScore !== null && i.lastScore >= PASS_SCORE)
                    .length ?? 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      setSelectedLevel(level);
                      const firstTodo =
                        pack?.items.findIndex(
                          (i) => i.lastScore === null || i.lastScore < PASS_SCORE,
                        ) ?? 0;
                      resetSentenceState(firstTodo >= 0 ? firstTodo : 0);
                      setShowQuestionJump(false);
                      setInPractice(true);
                    }}
                    className="luma-card luma-card-interactive p-4 sm:p-5 text-left flex flex-col justify-between gap-3.5 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-[15px] font-extrabold"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        {level}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 text-[11.5px] font-bold opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 transition"
                        style={{ color: "var(--brand-primary-text)" }}
                      >
                        <span>{t("Start", "Luyện")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <div className="text-[14.5px] sm:text-[15.5px] font-extrabold leading-tight">
                        {pack?.titleVi ? pack.titleVi : t(hintEn, hintVi)}
                      </div>
                      <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                        {t(hintEn, hintVi)} {total > 0 ? `· ${done}/${total} ${t("done", "câu")}` : ""}
                      </div>
                    </div>

                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--bg-elevated)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: "var(--brand-primary-action)",
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : sourceMode === "topics" ? (
            <div className="luma-card p-4 sm:p-6 space-y-4">
              <div className="space-y-1">
                <div className="text-[15px] font-extrabold">
                  {t("Pick or enter a topic for AI", "Chọn hoặc nhập chủ đề bạn muốn luyện dịch")}
                </div>
                <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                  {t("AI will generate 10 practical Vietnamese sentences at your chosen CEFR level.", "AI sẽ tạo 10 câu tiếng Việt thực tế theo đúng trình độ bạn chọn.")}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PRESET_TOPICS.map((item) => {
                  const label = t(item.en, item.vi);
                  const active = topicInput.trim().toLowerCase() === label.toLowerCase();
                  return (
                    <button
                      key={item.en}
                      type="button"
                      onClick={() => setTopicInput(label)}
                      className="px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors"
                      style={{
                        backgroundColor: active
                          ? "var(--brand-primary-soft)"
                          : "var(--bg-canvas)",
                        borderColor: active
                          ? "var(--brand-primary-action)"
                          : "var(--border-subtle)",
                        color: active
                          ? "var(--brand-primary-text)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder={t(
                    "Enter any topic (e.g. Booking a hotel, Tech interview)...",
                    "Nhập chủ đề bất kỳ (vd: Đặt phòng khách sạn, Họp dự án...)",
                  )}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
                <div className="flex items-center gap-2">
                  <select
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value as CefrLevel)}
                    className="px-3 py-2.5 rounded-xl border text-[13px] font-semibold outline-none"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {CEFR_LEVELS.map(({ level }) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={generateTopicMutation.isPending || topicInput.trim().length < 2}
                    onClick={() => generateTopicMutation.mutate()}
                    className="btn-accent flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-bold text-[13px] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {generateTopicMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>
                      {generateTopicMutation.isPending
                        ? t("Generating...", "Đang tạo...")
                        : t("Generate & Practice", "Tạo & Luyện ngay")}
                    </span>
                  </button>
                </div>
              </div>

              {(topicsQuery.data?.length ?? 0) > 0 && (
                <div className="pt-2 border-t flex items-center justify-between gap-3" style={{ borderColor: "var(--border-subtle)" }}>
                  <span className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                    {t(`You have ${topicsQuery.data?.length} saved AI topic sentences`, `Bạn đang có ${topicsQuery.data?.length} câu chủ đề AI đã tạo`)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuestionJump(false);
                      setInPractice(true);
                    }}
                    className="glass-pill px-3.5 py-1.5 rounded-xl text-[12.5px] font-bold inline-flex items-center gap-1"
                    style={{ color: "var(--brand-primary-text)" }}
                  >
                    <span>{t("Continue", "Tiếp tục dịch")}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {readyLessons.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setLessonId(l.id);
                    resetSentenceState(0);
                    setShowQuestionJump(false);
                    setInPractice(true);
                  }}
                  className="luma-card luma-card-interactive p-4 text-left flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-extrabold truncate">{l.title}</div>
                    <div className="text-[11.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {l.cefrLevel ?? "B1"} · {t("Practice translating lesson lines", "Dịch lại các câu trong bài học")}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0" style={{ color: "var(--brand-primary-text)" }} />
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        /* ================================================================ */
        /* VIEW 2: PHÒNG LUYỆN DỊCH TẬP TRUNG (DISTRACTION-FREE STUDIO)     */
        /* ================================================================ */
        <div className="mx-auto max-w-3xl space-y-3.5">
          {/* Compact 1-row Focus Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setInPractice(false);
                  setShowQuestionJump(false);
                }}
                className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold transition hover:opacity-80"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t("Levels", "Đổi trình độ")}</span>
              </button>
              <span className="truncate text-[13px] sm:text-[14px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                {sourceMode === "packs" && activePack
                  ? `${activePack.cefrLevel} · ${activePack.titleVi}`
                  : sourceMode === "topics"
                    ? `${activeItem?.cefrLevel ?? selectedLevel} · ${activeItem?.topicLabel ?? topicInput}`
                    : t("From lesson", "Từ bài học")}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowQuestionJump((v) => !v)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85"
                style={{
                  color: showQuestionJump ? "var(--brand-primary-text)" : "var(--text-primary)",
                  borderColor: showQuestionJump ? "var(--brand-primary)" : undefined,
                }}
              >
                <List className="h-3.5 w-3.5 opacity-80" />
                <span>
                  {t("List", "Danh sách")} · {t("Q", "Câu")}{" "}
                  {items.length > 0 ? sentenceIdx + 1 : 0}/{items.length}
                </span>
                <span className="text-[10px] opacity-65">{showQuestionJump ? "▲" : "▼"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAiTipsModal(true)}
                className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-xl transition hover:opacity-85"
                style={{ color: "var(--brand-primary-text)" }}
                title={t("AI Tips", "Mẹo AI")}
              >
                <Lightbulb className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Exercise Card */}
          {(sourceMode === "packs" && packsQuery.isLoading) ||
          (sourceMode === "topics" && topicsQuery.isLoading) ||
          (sourceMode === "lesson" && translationQuery.isLoading) ? (
            <div className="luma-card p-8 text-center text-[14px]">
              {t("Loading translation exercises...", "Đang tải bài tập dịch...")}
            </div>
          ) : activeItem ? (
            <div className="luma-card p-3.5 sm:p-6 md:p-7 space-y-4 sm:space-y-5">
              {/* Thin Progress Bar + Optional Collapsible Question Jump */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-1.5 flex-1 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-elevated)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${progressPct}%`,
                        backgroundColor: "var(--brand-primary-action)",
                      }}
                    />
                  </div>
                  <span className="text-[11.5px] font-semibold shrink-0" style={{ color: "var(--text-muted)" }}>
                    {completedCount}/{items.length} ({progressPct}%)
                  </span>
                </div>

                {showQuestionJump && (
                  <div
                    className="space-y-3 rounded-2xl border p-3.5"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-canvas)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1 rounded-xl p-0.5 w-fit"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        {(
                          [
                            { key: "todo", label: t(`To do (${todoCount})`, `Chưa dịch (${todoCount})`) },
                            { key: "done", label: t(`Done (${completedCount})`, `Đã dịch (${completedCount})`) },
                            { key: "all", label: t(`All (${items.length})`, `Tất cả (${items.length})`) },
                          ] as const
                        ).map((tab) => {
                          const active = itemFilter === tab.key;
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => {
                                setItemFilter(tab.key);
                                const targetList = items
                                  .map((item, idx) => ({ item, idx }))
                                  .filter(({ item }) =>
                                    tab.key === "todo"
                                      ? item.lastScore === null || item.lastScore < PASS_SCORE
                                      : tab.key === "done"
                                        ? item.lastScore !== null && item.lastScore >= PASS_SCORE
                                        : true,
                                  )
                                  .map(({ idx }) => idx);
                                if (targetList.length > 0 && !targetList.includes(sentenceIdx)) {
                                  resetSentenceState(targetList[0]);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors"
                              style={{
                                backgroundColor: active ? "var(--bg-surface)" : "transparent",
                                color: active ? "var(--brand-primary-text)" : "var(--text-muted)",
                              }}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      {sourceMode === "packs" && activePack && (
                        <button
                          type="button"
                          disabled={generatePackMutation.isPending}
                          onClick={() => generatePackMutation.mutate()}
                          className="px-3 py-1.5 rounded-xl font-bold text-[12px] inline-flex items-center gap-1.5 transition hover:opacity-90 disabled:opacity-50"
                          style={{
                            backgroundColor: "var(--accent-lavender-soft)",
                            color: "var(--accent-lavender-text)",
                          }}
                          title={t(
                            "Generate 10 more AI sentences at this level",
                            "Tạo thêm 10 câu mới bằng AI cho trình độ này",
                          )}
                        >
                          {generatePackMutation.isPending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {generatePackMutation.isPending
                              ? t("Generating...", "Đang tạo...")
                              : t("+ Generate 10 AI sentences", "+ Tạo 10 câu AI")}
                          </span>
                        </button>
                      )}
                    </div>

                    {filteredIndices.length === 0 ? (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[12.5px]"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <span>
                          {itemFilter === "todo"
                            ? t(
                                "🎉 You have translated all items here!",
                                "🎉 Bạn đã dịch hết tất cả câu ở mục này!",
                              )
                            : t("No completed items yet.", "Chưa có câu nào đạt (≥70đ).")}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {itemFilter === "todo" && completedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setItemFilter("done");
                                const firstDone = items.findIndex(
                                  (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
                                );
                                if (firstDone >= 0) resetSentenceState(firstDone);
                              }}
                              className="font-semibold underline"
                              style={{ color: "var(--brand-primary-text)" }}
                            >
                              {t("Review done items", "Xem lại câu đã dịch")}
                            </button>
                          )}
                          {itemFilter === "todo" && sourceMode === "packs" && activePack && (
                            <button
                              type="button"
                              disabled={generatePackMutation.isPending}
                              onClick={() => generatePackMutation.mutate()}
                              className="btn-accent px-3 py-1 rounded-lg text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              {generatePackMutation.isPending ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
                              <span>{t("+10 more AI", "+ Tạo thêm 10 câu AI")}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-0.5">
                          {filteredIndices.map((idx) => {
                            const item = items[idx];
                            const score = item?.lastScore ?? null;
                            const isCurrent = idx === sentenceIdx;
                            const isPassed = score !== null && score >= PASS_SCORE;
                            const isNeedsWork = score !== null && score < PASS_SCORE;
                            return (
                              <button
                                key={item?.id ?? idx}
                                type="button"
                                onClick={() => {
                                  resetSentenceState(idx);
                                  setShowQuestionJump(false);
                                }}
                                title={`${idx + 1}. ${item?.viPrompt ?? ""}${
                                  score !== null ? ` (${score}/100)` : ""
                                }`}
                                className="h-7 min-w-[30px] px-2 rounded-lg text-[11.5px] font-bold border transition-colors"
                                style={{
                                  backgroundColor: isCurrent
                                    ? "var(--brand-primary-action)"
                                    : isPassed
                                      ? "var(--status-success-soft)"
                                      : isNeedsWork
                                        ? "var(--accent-warm-soft)"
                                        : "var(--bg-surface)",
                                  borderColor: isCurrent
                                    ? "var(--brand-primary-action)"
                                    : isPassed || isNeedsWork
                                      ? "transparent"
                                      : "var(--border-subtle)",
                                  color: isCurrent
                                    ? "#FFFFFF"
                                    : isPassed
                                      ? "var(--status-success-text)"
                                      : isNeedsWork
                                        ? "var(--accent-warm-text)"
                                        : "var(--text-secondary)",
                                }}
                              >
                                {idx + 1}
                              </button>
                            );
                          })}
                        </div>
                        <div
                          className="flex flex-wrap items-center gap-3 text-[11px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: "var(--status-success-text)" }}
                            />
                            {t("Passed (≥70)", "Đạt (≥70đ)")}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: "var(--accent-warm-text)" }}
                            />
                            {t("Needs retry (<70)", "Chưa đạt (<70đ)")}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="inline-block h-2 w-2 rounded-full border"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                              }}
                            />
                            {t("Not started", "Chưa dịch")}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

          {/* Vietnamese Prompt */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold"
                  style={{
                    backgroundColor: "var(--accent-warm-soft)",
                    color: "var(--accent-warm-text)",
                  }}
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{t("Translate into English", "Dịch sang tiếng Anh")}</span>
                </span>
                {activeItem.referenceEn && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-bold"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    <span>
                      ~{activeItem.referenceEn.trim().split(/\s+/).length}{" "}
                      {t("English words", "từ tiếng Anh")}
                    </span>
                  </span>
                )}
              </div>
              {activeItem.lastScore !== null && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11.5px] font-bold"
                  style={{
                    backgroundColor:
                      activeItem.lastScore >= 50
                        ? "var(--status-success-soft)"
                        : "var(--status-error-soft)",
                    color:
                      activeItem.lastScore >= 50
                        ? "var(--status-success-text)"
                        : "var(--status-error-text)",
                  }}
                >
                  {t("Last score", "Lần trước")}: {activeItem.lastScore}/100
                </span>
              )}
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="text-[17px] sm:text-[21px] font-extrabold leading-snug tracking-tight">
                {activeItem.viPrompt}
              </div>
              {evaluation?.correctedSentence && (
                <button
                  type="button"
                  onClick={() => speakText(evaluation.correctedSentence)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition hover:opacity-80"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                  title={t("Listen to suggested English", "Nghe câu tiếng Anh gợi ý")}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Input */}
          <div className="relative">
            <textarea
              rows={3}
              maxLength={300}
              value={userInput}
              onChange={(e) => {
                setUserInput(e.target.value);
                if (quickCheckState) setQuickCheckState(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (evaluation && evaluation.overallScore >= PASS_SCORE && nextTargetIdx !== null) {
                    resetSentenceState(nextTargetIdx);
                    return;
                  }
                  if (userInput.trim() && !evaluateMutation.isPending) {
                    handleQuickCheck();
                  }
                }
              }}
              placeholder={t(
                "Type your English translation here... (Enter for instant check)",
                "Nhập câu tiếng Anh của bạn... (Nhấn Enter để kiểm tra nhanh)",
              )}
              className="w-full rounded-2xl border bg-white/95 dark:bg-slate-900/60 p-4 pb-8 text-[15px] shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
              style={{
                borderColor: quickCheckState
                  ? quickCheckState.passed
                    ? "var(--status-success-text)"
                    : "var(--status-error-text)"
                  : evaluation
                    ? evaluation.overallScore >= PASS_SCORE
                      ? "var(--status-success-text)"
                      : "var(--status-error-text)"
                    : "var(--border-subtle)",
              }}
            />
            <span
              className="pointer-events-none absolute bottom-3 left-4 text-[11.5px] font-semibold"
              style={{ color: "var(--text-muted)" }}
            >
              {userInput.trim() ? userInput.trim().split(/\s+/).length : 0} {t("words", "từ tiếng Anh")}
            </span>
            <span
              className="pointer-events-none absolute bottom-3 right-4 text-[11.5px] font-semibold"
              style={{ color: "var(--text-muted)" }}
            >
              {userInput.length} / 300
            </span>
          </div>

          {/* Primary Actions: Pass/Fail Smart Gating */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {evaluation && evaluation.overallScore >= PASS_SCORE ? (
                <>
                  <button
                    type="button"
                    disabled={nextTargetIdx === null}
                    onClick={() => nextTargetIdx !== null && resetSentenceState(nextTargetIdx)}
                    className="btn-accent px-5 py-2.5 rounded-xl font-bold text-[13.5px] inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <span>{t("Next Sentence", "Đúng rồi! Qua câu tiếp")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEvaluation(null);
                      setUserInput("");
                    }}
                    className="glass-pill px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t("Retry", "Dịch lại")}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!userInput.trim() || evaluateMutation.isPending}
                    onClick={handleQuickCheck}
                    className="btn-accent px-4 sm:px-5 py-2.5 rounded-xl font-bold text-[13px] sm:text-[13.5px] inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t("Quick Check", "Kiểm tra nhanh")}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!userInput.trim() || evaluateMutation.isPending}
                    onClick={() => {
                      setQuickCheckState(null);
                      evaluateMutation.mutate(activeItem.id);
                    }}
                    className="glass-pill px-3.5 sm:px-4 py-2.5 rounded-xl font-bold text-[13px] inline-flex items-center gap-1.5 disabled:opacity-50"
                    style={{ color: "var(--brand-primary-text)" }}
                  >
                    {evaluateMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>{t("AI Score", "Chấm điểm AI")}</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={prevTargetIdx === null}
                onClick={() => prevTargetIdx !== null && resetSentenceState(prevTargetIdx)}
                className="p-2.5 rounded-xl border disabled:opacity-40"
                style={{ borderColor: "var(--border-subtle)" }}
                title={t("Previous", "Câu trước")}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              {(!evaluation || evaluation.overallScore < PASS_SCORE) && (
                <button
                  type="button"
                  disabled={nextTargetIdx === null}
                  onClick={() => nextTargetIdx !== null && resetSentenceState(nextTargetIdx)}
                  className="px-3.5 py-2.5 rounded-xl font-semibold text-[13px] inline-flex items-center gap-1.5 disabled:opacity-40"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <span>{t("Next", "Câu tiếp")}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Instant Quick Check Banner (0ms Pass/Fail) */}
          {quickCheckState && !evaluation && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-[13px] font-bold"
              style={
                quickCheckState.passed
                  ? {
                      backgroundColor: "var(--status-success-soft)",
                      borderColor: "var(--status-success-text)",
                      color: "var(--status-success-text)",
                    }
                  : {
                      backgroundColor: "var(--status-error-soft)",
                      borderColor: "var(--status-error-text)",
                      color: "var(--status-error-text)",
                    }
              }
            >
              <div className="flex items-center gap-2">
                {quickCheckState.passed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      {t(
                        "Correct! Moving to next sentence...",
                        "Chính xác! Đang chuyển sang câu tiếp theo...",
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <X className="h-4 w-4 shrink-0" />
                    <span>
                      {t(
                        `Not an exact match (${quickCheckState.matchPct}%). Fix it or tap AI Score if your phrasing is valid!`,
                        `Chưa khớp đáp án mẫu (${quickCheckState.matchPct}%). Sửa lại hoặc bấm "Chấm điểm AI" nếu bạn dịch cách khác!`,
                      )}
                    </span>
                  </>
                )}
              </div>
              {!quickCheckState.passed && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickCheckState(null);
                    evaluateMutation.mutate(activeItem.id);
                  }}
                  className="rounded-xl bg-white/90 dark:bg-slate-900/70 px-3 py-1 text-[12px] font-bold inline-flex items-center gap-1"
                  style={{ color: "var(--brand-primary-text)" }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t("Grade with AI", "Chấm điểm AI")}</span>
                </button>
              )}
            </div>
          )}

          {/* Evaluation Feedback */}
          {evaluation && (
            <div
              className="p-4 sm:p-5 rounded-2xl border space-y-3.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor:
                  evaluation.overallScore >= PASS_SCORE
                    ? "var(--status-success-text)"
                    : "var(--status-error-text)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-extrabold text-[15px]">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-extrabold"
                    style={
                      evaluation.overallScore >= PASS_SCORE
                        ? {
                            backgroundColor: "var(--status-success-soft)",
                            color: "var(--status-success-text)",
                          }
                        : {
                            backgroundColor: "var(--status-error-soft)",
                            color: "var(--status-error-text)",
                          }
                    }
                  >
                    {evaluation.overallScore >= PASS_SCORE ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {t("Passed", "Chính xác")} · {evaluation.overallScore}/100
                        </span>
                      </>
                    ) : (
                      <>
                        <X className="w-4 h-4" />
                        <span>
                          {t("Needs revision", "Chưa đạt (<70đ)")} · {evaluation.overallScore}/100
                        </span>
                      </>
                    )}
                  </span>
                </div>
                {evaluation.overallScore >= PASS_SCORE ? (
                  <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {t("Press Enter for next sentence", "Nhấn Enter để qua câu tiếp")}
                  </span>
                ) : (
                  <span className="text-[11.5px] font-semibold" style={{ color: "var(--status-error-text)" }}>
                    {t("Fix mistakes above & re-check", "Sửa lỗi ở ô trên rồi bấm Kiểm tra lại")}
                  </span>
                )}
              </div>

              <div className="space-y-1 text-[14px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {t("Natural English (click any word to save):", "Câu gợi ý tự nhiên (bấm từ để xem nghĩa & lưu):")}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(evaluation.correctedSentence)}
                    className="p-1 rounded-lg hover:opacity-80"
                    style={{ color: "var(--brand-primary-text)" }}
                    title={t("Listen", "Nghe câu gợi ý")}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="font-semibold flex flex-wrap gap-x-1 gap-y-0.5 leading-relaxed" style={{ color: "var(--brand-primary-text)" }}>
                  {evaluation.correctedSentence.split(/\s+/).map((word, idx) => (
                    <span
                      key={`${word}-${idx}`}
                      onClick={() => openVocabLookup(word, evaluation.correctedSentence)}
                      className="cursor-pointer rounded px-0.5 hover:underline"
                      title={t("Click to look up & save", "Bấm để tra nghĩa & lưu từ")}
                    >
                      {word}
                    </span>
                  ))}
                </div>
              </div>

              {evaluation.suggestedVocabulary.length > 0 && (
                <div className="space-y-1.5 text-[13px]">
                  <div className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {t("Useful vocabulary (click to add):", "Từ vựng nên lưu (bấm để thêm):")}:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {evaluation.suggestedVocabulary.map((term) => {
                      const isSaved = savedTerms[term.toLowerCase()];
                      return (
                        <button
                          key={term}
                          type="button"
                          onClick={() => openVocabLookup(term, evaluation.correctedSentence)}
                          className="px-2.5 py-1 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1 transition-colors"
                          style={{
                            backgroundColor: isSaved
                              ? "var(--status-success-soft)"
                              : "var(--bg-surface)",
                            borderColor: isSaved
                              ? "var(--status-success)"
                              : "var(--border-subtle)",
                            color: isSaved
                              ? "var(--status-success-text)"
                              : "var(--accent-lavender-text)",
                          }}
                        >
                          <Plus className="w-3 h-3" />
                          <span>{term}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {evaluation.alternatives.length > 0 && (
                <div className="space-y-1 text-[13px]">
                  <div className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {t("Other ways to say it:", "Cách diễn đạt khác:")}
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5" style={{ color: "var(--text-secondary)" }}>
                    {evaluation.alternatives.map((alt, i) => (
                      <li key={i}>{alt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {evaluation.mistakes.length > 0 && (
                <div className="space-y-2 text-[13px]">
                  <div className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {t("Notes:", "Góp ý chi tiết:")}
                  </div>
                  {evaluation.mistakes.map((m, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border space-y-1"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div>
                        <span className="line-through opacity-65">{m.originalText}</span> →{" "}
                        <span className="font-semibold">{m.correction}</span>
                      </div>
                      <div style={{ color: "var(--text-secondary)" }}>{m.explanationVi}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="luma-card p-8 text-center space-y-2">
          <Languages className="w-8 h-8 mx-auto" style={{ color: "var(--text-muted)" }} />
          <div className="text-[13.5px]" style={{ color: "var(--text-muted)" }}>
            {sourceMode === "topics"
              ? t(
                  "Choose or enter a topic above and click 'Generate & Practice' to start!",
                  "Chọn hoặc nhập chủ đề ở trên rồi bấm 'Tạo & Luyện ngay' để bắt đầu!",
                )
              : t("No sentences available yet.", "Chưa có câu luyện dịch nào.")}
          </div>
        </div>
      )}

      {/* Vocabulary Meaning & Save Popup */}
      {vocabModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setVocabModalOpen(false)}
        >
          <div
            className="luma-card w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold">{vocabTerm}</h3>
                  <button
                    type="button"
                    onClick={() => speakText(vocabTerm)}
                    className="p-1.5 rounded-lg hover:opacity-80"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--brand-primary-text)",
                    }}
                    title={t("Pronounce", "Phát âm")}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                {vocabLookup?.ipa && (
                  <div className="text-[13px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {vocabLookup.ipa}
                    {vocabLookup.partOfSpeech ? ` · ${vocabLookup.partOfSpeech}` : ""}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setVocabModalOpen(false)}
                className="p-1.5 rounded-lg"
                style={{ color: "var(--text-muted)" }}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {lookupVocabMutation.isPending ? (
              <div className="py-6 flex items-center justify-center gap-2 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t("Looking up meaning...", "Đang tra nghĩa...")}</span>
              </div>
            ) : vocabLookup ? (
              <div className="space-y-3">
                <div
                  className="p-3.5 rounded-xl space-y-1"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  <div className="text-[15px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
                    {vocabLookup.viMeaning}
                  </div>
                  <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    {vocabLookup.enDefinition}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saveVocabMutation.isPending}
                  onClick={() => saveVocabMutation.mutate()}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-[13.5px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--brand-primary-action)",
                    color: "#FFFFFF",
                  }}
                >
                  {saveVocabMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                  <span>{t("Add to Vocabulary List", "Thêm vào danh sách từ vựng")}</span>
                </button>
              </div>
            ) : (
              <div className="text-[13px]" style={{ color: "var(--status-error-text)" }}>
                {t("Could not look up this word.", "Không tra được nghĩa từ này.")}
              </div>
            )}
          </div>
        </div>
      )}
        </div>
      )}

      {/* On-Demand Popup Modal for AI Translation Guide */}
      {showAiTipsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={() => setShowAiTipsModal(false)}
        >
          <div
            className="luma-card w-full max-w-sm overflow-hidden shadow-2xl"
            style={{ backgroundColor: "var(--bg-surface-strong)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative flex h-44 w-full items-center justify-center px-4 pt-2"
              style={{ backgroundColor: "var(--brand-primary-soft)" }}
            >
              <button
                type="button"
                onClick={() => setShowAiTipsModal(false)}
                className="absolute right-3 top-3 rounded-lg bg-white/80 dark:bg-slate-900/70 p-1.5"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
              <LumaRobotMascot variant="translation" className="h-40 w-full max-w-[260px]" />
            </div>
            <div className="p-5 space-y-3">
              <h3 className="text-[16px] font-extrabold">{t("Translate with AI", "Luyện dịch cùng AI")}</h3>
              <ul className="space-y-2.5 text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {[
                  t("Practice by CEFR level (A1–C2)", "Luyện dịch theo trình độ CEFR"),
                  t("Diverse real-world topics", "Đa dạng chủ đề thực tế"),
                  t("Instant AI scoring & suggestions", "AI chấm điểm và gợi ý cải thiện"),
                  t("Build natural English thinking", "Rèn tư duy và vốn từ vựng tiếng Anh"),
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--brand-primary)" }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
