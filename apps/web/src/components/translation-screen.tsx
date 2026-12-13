"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Headphones,
  Keyboard,
  Languages,
  Lightbulb,
  List,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Puzzle,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type {
  CefrLevel,
  LessonDto,
  TopicTranslationItemDto,
  TranslationDirection,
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

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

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

const EN_STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "to",
  "of",
  "in",
  "on",
  "at",
  "for",
  "is",
  "am",
  "are",
  "was",
  "were",
  "be",
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "my",
  "your",
  "his",
  "her",
  "and",
  "or",
  "but",
  "this",
  "that",
  "with",
]);

const VI_STOP_WORDS = new Set([
  "tôi",
  "bạn",
  "của",
  "và",
  "là",
  "ở",
  "có",
  "một",
  "các",
  "những",
  "để",
  "cho",
  "trong",
  "này",
  "đó",
  "khi",
  "thì",
  "rất",
  "đã",
  "đang",
  "sẽ",
]);

type DiffSegment = {
  type: "equal" | "removed" | "added";
  text: string;
};

function normalizeTokenForDiff(word: string): string {
  return word
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");
}

function computeWordDiff(userText: string, targetText: string): DiffSegment[] {
  const userTokens = userText.trim().split(/\s+/).filter(Boolean);
  const targetTokens = targetText.trim().split(/\s+/).filter(Boolean);
  const m = userTokens.length;
  const n = targetTokens.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (
        normalizeTokenForDiff(userTokens[i]!) ===
        normalizeTokenForDiff(targetTokens[j]!)
      ) {
        dp[i]![j] = dp[i + 1]![j + 1]! + 1;
      } else {
        dp[i]![j] = Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
      }
    }
  }

  const result: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (
      normalizeTokenForDiff(userTokens[i]!) ===
      normalizeTokenForDiff(targetTokens[j]!)
    ) {
      result.push({ type: "equal", text: targetTokens[j]! });
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      result.push({ type: "removed", text: userTokens[i]! });
      i++;
    } else {
      result.push({ type: "added", text: targetTokens[j]! });
      j++;
    }
  }
  while (i < m) {
    result.push({ type: "removed", text: userTokens[i]! });
    i++;
  }
  while (j < n) {
    result.push({ type: "added", text: targetTokens[j]! });
    j++;
  }

  return result;
}

function buildKeywordHints(
  targetText: string,
  direction: TranslationDirection,
): string[] {
  const rawWords = targetText
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ""))
    .filter((w) => w.length >= 2 && /[\p{L}\p{N}]/u.test(w));
  const stopSet = direction === "vi-en" ? EN_STOP_WORDS : VI_STOP_WORDS;
  const unique: string[] = [];
  const seen = new Set<string>();

  for (const w of rawWords) {
    const key = w.toLowerCase();
    if (seen.has(key) || stopSet.has(key)) continue;
    seen.add(key);
    unique.push(w);
  }

  const pool = unique.length >= 2 ? unique : Array.from(new Set(rawWords));
  // Pick 1-3 hardest (longest) content words (~35% of pool) so short sentences are not spoiled
  const maxHints = Math.min(3, Math.max(1, Math.round(pool.length * 0.35)));
  return [...pool]
    .sort((a, b) => b.length - a.length)
    .slice(0, maxHints);
}

function buildSkeletonHint(targetText: string): string {
  return targetText
    .trim()
    .split(/\s+/)
    .map((token) => {
      const clean = token.replace(/[^\p{L}\p{N}']/gu, "");
      if (clean.length <= 1) return token;
      const trail = token.slice(token.lastIndexOf(clean[clean.length - 1]!) + 1);
      const firstChar = clean[0] ?? "";
      const maskLen = Math.min(Math.max(clean.length - 1, 1), 5);
      return `${firstChar}${"_".repeat(maskLen)}${trail}`;
    })
    .join("  ");
}

function extractOrderedWordTokens(targetText: string): string[] {
  return targetText
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^["""'‘’(\[]+|["""'‘’)\],.?!;:]+$/g, ""))
    .filter((w) => /[\p{L}\p{N}]/u.test(w));
}

function buildShuffledWordBank(
  targetText: string,
  seedKey: string,
): Array<{ id: string; text: string }> {
  const words = extractOrderedWordTokens(targetText);
  const tokens = words.map((text, idx) => ({ id: `${idx}-${text}`, text }));

  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextRand = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return ((hash >>> 0) % 10000) / 10000;
  };

  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = tokens[i]!;
    tokens[i] = tokens[j]!;
    tokens[j] = tmp;
  }

  return tokens;
}

type TopicGroup = {
  key: string;
  topic: string;
  cefrLevel: CefrLevel;
  isParagraph: boolean;
  items: TopicTranslationItemDto[];
  latestAt: string;
};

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

  const [sourceMode, setSourceMode] = useState<"packs" | "topics" | "lesson">(
    initialLessonId ? "lesson" : "packs",
  );
  const [direction, setDirection] = useState<TranslationDirection>("vi-en");
  const [inPractice, setInPractice] = useState<boolean>(Boolean(initialLessonId));
  const [showQuestionJump, setShowQuestionJump] = useState(false);

  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(defaultLevel);
  const [topicInput, setTopicInput] = useState("Công việc & Văn phòng");
  const [topicGenMode, setTopicGenMode] = useState<"sentences" | "paragraph">(
    "sentences",
  );
  const [activeTopicGroupKey, setActiveTopicGroupKey] = useState<string | null>(
    null,
  );
  const [lessonId, setLessonId] = useState<string>(
    initialLessonId ?? readyLessons[0]?.id ?? "",
  );

  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [itemFilter, setItemFilter] = useState<"todo" | "done" | "all">("all");
  const [inputMode, setInputMode] = useState<"typing" | "wordbank">("typing");
  const [userInput, setUserInput] = useState("");
  const [selectedBankIds, setSelectedBankIds] = useState<string[]>([]);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [usedAnswerReveal, setUsedAnswerReveal] = useState(false);
  const [submittedText, setSubmittedText] = useState("");
  const [evaluation, setEvaluation] =
    useState<TranslationEvaluationResultDto | null>(null);
  const [sessionCombo, setSessionCombo] = useState(0);
  const [isListeningVoice, setIsListeningVoice] = useState(false);

  // Quick vocabulary lookup & save modal state
  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [vocabTerm, setVocabTerm] = useState("");
  const [vocabLookup, setVocabLookup] =
    useState<VocabularyLookupResponseDto | null>(null);
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastResumedContextRef = useRef<string | null>(null);

  const PASS_SCORE = 70;

  const packsQuery = useQuery({
    queryKey: ["translation-packs"],
    queryFn: () => apiClient.getTranslationPacks(),
  });

  const topicsQuery = useQuery({
    queryKey: ["translation-topics"],
    queryFn: () => apiClient.listTopicTranslationItems(),
  });

  const translationQuery = useQuery({
    queryKey: ["translation-lesson", lessonId],
    queryFn: () => apiClient.getTranslationLesson(lessonId),
    enabled: sourceMode === "lesson" && Boolean(lessonId),
  });

  const activePack =
    packsQuery.data?.find((p) => p.cefrLevel === selectedLevel) ??
    packsQuery.data?.[0];

  // Group AI topic items cleanly into separate clickable topic/paragraph sets
  const topicGroups = useMemo<TopicGroup[]>(() => {
    const raw = topicsQuery.data ?? [];
    const map = new Map<string, TopicGroup>();
    for (const item of raw) {
      const isPara = Boolean(item.isParagraph);
      const key = `${isPara ? "para" : "sent"}::${item.topic}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
        if (item.createdAt > existing.latestAt) {
          existing.latestAt = item.createdAt;
        }
      } else {
        map.set(key, {
          key,
          topic: item.topic,
          cefrLevel: item.cefrLevel,
          isParagraph: isPara,
          items: [item],
          latestAt: item.createdAt,
        });
      }
    }
    const groups = Array.from(map.values());
    for (const g of groups) {
      // Keep story/creation chronological order inside each group
      g.items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }
    groups.sort((a, b) => b.latestAt.localeCompare(a.latestAt));
    return groups;
  }, [topicsQuery.data]);

  const activeTopicGroup =
    topicGroups.find((g) => g.key === activeTopicGroupKey) ?? topicGroups[0];

  const items: Array<{
    id: string;
    viPrompt: string;
    referenceEn?: string;
    cefrLevel: string | null;
    lastScore: number | null;
    topicLabel?: string;
  }> = useMemo(() => {
    if (sourceMode === "packs") {
      return (activePack?.items ?? []).map((i) => ({
        id: i.id,
        viPrompt: i.viPrompt,
        referenceEn: i.referenceEn,
        cefrLevel: i.cefrLevel,
        lastScore: i.lastScore,
      }));
    }
    if (sourceMode === "topics") {
      return (activeTopicGroup?.items ?? []).map((i) => ({
        id: i.id,
        viPrompt: i.viPrompt,
        referenceEn: i.referenceEn,
        cefrLevel: i.cefrLevel,
        lastScore: i.lastScore,
        topicLabel: i.topic,
      }));
    }
    return (translationQuery.data?.items ?? []).map((i) => ({
      id: i.sentenceId,
      viPrompt: i.viPrompt,
      referenceEn: i.referenceEn,
      cefrLevel: i.cefrLevel,
      lastScore: i.lastScore,
    }));
  }, [sourceMode, activePack, activeTopicGroup, translationQuery.data]);

  const isParagraphMode =
    sourceMode === "topics" && Boolean(activeTopicGroup?.isParagraph);

  const activeItem = items[sentenceIdx];
  const completedCount = items.filter(
    (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
  ).length;
  const todoCount = items.length - completedCount;
  const progressPct =
    items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const filteredIndices = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      if (itemFilter === "todo")
        return item.lastScore === null || item.lastScore < PASS_SCORE;
      if (itemFilter === "done")
        return item.lastScore !== null && item.lastScore >= PASS_SCORE;
      return true;
    })
    .map(({ idx }) => idx);

  const prevTargetIdx =
    filteredIndices.filter((idx) => idx < sentenceIdx).slice(-1)[0] ?? null;
  const nextTargetIdx =
    filteredIndices.find((idx) => idx > sentenceIdx) ??
    (filteredIndices.length > 0 && !filteredIndices.includes(sentenceIdx)
      ? filteredIndices[0]
      : null);

  // Source prompt & expected target according to chosen direction
  const sourcePromptText = activeItem
    ? direction === "vi-en"
      ? activeItem.viPrompt
      : (activeItem.referenceEn ?? activeItem.viPrompt)
    : "";
  const targetReferenceText = activeItem
    ? direction === "vi-en"
      ? (activeItem.referenceEn ?? "")
      : activeItem.viPrompt
    : "";

  const expectedBankWords = useMemo(() => {
    if (!targetReferenceText) return [];
    return extractOrderedWordTokens(targetReferenceText);
  }, [targetReferenceText]);

  const wordBankTokens = useMemo(() => {
    if (!activeItem || !targetReferenceText) return [];
    return buildShuffledWordBank(
      targetReferenceText,
      `${activeItem.id}:${direction}`,
    );
  }, [activeItem, targetReferenceText, direction]);

  const keywordHints = useMemo(() => {
    if (!targetReferenceText) return [];
    return buildKeywordHints(targetReferenceText, direction);
  }, [targetReferenceText, direction]);

  const skeletonHint = useMemo(() => {
    if (!targetReferenceText) return "";
    return buildSkeletonHint(targetReferenceText);
  }, [targetReferenceText]);

  const diffSegments = useMemo(() => {
    if (!evaluation || !submittedText.trim()) return [];
    return computeWordDiff(submittedText, evaluation.correctedSentence);
  }, [evaluation, submittedText]);

  const hasDiffChanges = useMemo(
    () => diffSegments.some((seg) => seg.type !== "equal"),
    [diffSegments],
  );

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListeningVoice(false);
  };

  const resetSentenceState = (nextIdx: number) => {
    stopVoiceInput();
    setSentenceIdx(nextIdx);
    setUserInput("");
    setSelectedBankIds([]);
    setHintLevel(0);
    setUsedAnswerReveal(false);
    setSubmittedText("");
    setEvaluation(null);
  };

  // Sync if parent jumps directly to a specific listening lesson
  useEffect(() => {
    if (!initialLessonId) return;
    setSourceMode("lesson");
    setLessonId(initialLessonId);
    lastResumedContextRef.current = null;
    resetSentenceState(0);
    setInPractice(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLessonId]);

  // Close vocabulary lookup popup on Escape
  useEffect(() => {
    if (!vocabModalOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVocabModalOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [vocabModalOpen]);

  const contextKey = `${sourceMode}:${
    sourceMode === "packs"
      ? selectedLevel
      : sourceMode === "lesson"
        ? lessonId
        : (activeTopicGroup?.key ?? "topics")
  }`;

  useEffect(() => {
    if (items.length === 0) return;
    if (lastResumedContextRef.current === contextKey) return;
    lastResumedContextRef.current = contextKey;
    const firstTodo = items.findIndex(
      (i) => i.lastScore === null || i.lastScore < PASS_SCORE,
    );
    setSentenceIdx(firstTodo >= 0 ? firstTodo : 0);
    setUserInput("");
    setSelectedBankIds([]);
    setHintLevel(0);
    setUsedAnswerReveal(false);
    setSubmittedText("");
    setEvaluation(null);
  }, [contextKey, items]);

  useEffect(() => {
    return () => {
      stopVoiceInput();
    };
  }, []);

  const handleWordBankNextHint = () => {
    if (expectedBankWords.length === 0 || wordBankTokens.length === 0) return;

    // Keep longest valid prefix already assembled by the learner
    let validPrefixLen = 0;
    while (
      validPrefixLen < selectedBankIds.length &&
      validPrefixLen < expectedBankWords.length
    ) {
      const pickedTok = wordBankTokens.find(
        (tok) => tok.id === selectedBankIds[validPrefixLen],
      );
      if (
        pickedTok &&
        pickedTok.text.toLowerCase() ===
          expectedBankWords[validPrefixLen]!.toLowerCase()
      ) {
        validPrefixLen++;
      } else {
        break;
      }
    }

    if (validPrefixLen >= expectedBankWords.length) {
      onToast?.(
        t(
          "Your sentence is ready — tap Check!",
          "Bạn đã ghép đủ câu rồi — bấm Kiểm tra nhé!",
        ),
      );
      return;
    }

    const prefixIds = selectedBankIds.slice(0, validPrefixLen);
    const neededWord = expectedBankWords[validPrefixLen]!;
    const nextTok = wordBankTokens.find(
      (tok) =>
        !prefixIds.includes(tok.id) &&
        tok.text.toLowerCase() === neededWord.toLowerCase(),
    );

    if (!nextTok) return;
    const nextIds = [...prefixIds, nextTok.id];
    setSelectedBankIds(nextIds);
    const sentence = nextIds
      .map((id) => wordBankTokens.find((tok) => tok.id === id)?.text ?? "")
      .filter(Boolean)
      .join(" ");
    setUserInput(sentence);
    if (nextIds.length === expectedBankWords.length) {
      setUsedAnswerReveal(true);
    }
  };

  // Keyboard shortcut Ctrl+H / Alt+H for progressive hint
  useEffect(() => {
    if (!inPractice) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.altKey) && e.key.toLowerCase() === "h") {
        e.preventDefault();
        if (inputMode === "wordbank") {
          handleWordBankNextHint();
        } else {
          setHintLevel((prev) => {
            const next = prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3;
            if (next === 3) setUsedAnswerReveal(true);
            return next;
          });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inPractice, inputMode, selectedBankIds, expectedBankWords, wordBankTokens]);

  const evaluateMutation = useMutation({
    mutationFn: ({ itemId, text }: { itemId: string; text: string }) =>
      sourceMode === "packs"
        ? apiClient.evaluatePackTranslation({
            packId: activePack?.id ?? "daily-life",
            itemId,
            userTranslation: text,
            direction,
          })
        : sourceMode === "topics"
          ? apiClient.evaluateTopicTranslation({
              itemId,
              userTranslation: text,
              direction,
            })
          : apiClient.evaluateTranslation({
              lessonId,
              sentenceId: itemId,
              userTranslation: text,
              direction,
            }),
    onSuccess: (res) => {
      setEvaluation(res);
      if (res.overallScore >= PASS_SCORE) {
        playSuccessSound(res.overallScore >= 95 && !usedAnswerReveal ? "big" : "normal");
        if (!usedAnswerReveal) {
          recordCorrect({ baseXp: res.overallScore >= 95 ? 20 : 15 });
          setSessionCombo((c) => c + 1);
        }
      } else {
        playErrorSound();
        recordWrong();
        setSessionCombo(0);
      }

      // Gently reveal feedback card on mobile after grading
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        window.setTimeout(() => {
          feedbackRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }, 80);
      }

      if (sourceMode === "packs") {
        void queryClient.invalidateQueries({ queryKey: ["translation-packs"] });
      } else if (sourceMode === "topics") {
        void queryClient.invalidateQueries({ queryKey: ["translation-topics"] });
      } else {
        void queryClient.invalidateQueries({
          queryKey: ["translation-lesson", lessonId],
        });
      }
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not grade translation right now.", "Chưa chấm được câu này, bạn thử lại nhé."),
      );
    },
  });

  const handleSubmitCheck = () => {
    const text = userInput.trim();
    if (!activeItem || !text || evaluateMutation.isPending) return;
    stopVoiceInput();
    setSubmittedText(text);
    evaluateMutation.mutate({ itemId: activeItem.id, text });
  };

  const handleToggleVoice = () => {
    if (isListeningVoice) {
      stopVoiceInput();
      return;
    }
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      onToast?.(
        t(
          "Your browser does not support voice input. Please use Chrome/Edge.",
          "Trình duyệt này chưa hỗ trợ nhập bằng giọng nói. Bạn dùng Chrome hoặc Edge nhé.",
        ),
      );
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = direction === "vi-en" ? "en-US" : "vi-VN";
      rec.continuous = false;
      rec.interimResults = true;
      rec.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i]?.[0]?.transcript;
          if (piece) transcript += piece;
        }
        if (transcript.trim()) {
          setInputMode("typing");
          setUserInput(transcript.trim());
        }
      };
      rec.onerror = (event) => {
        setIsListeningVoice(false);
        recognitionRef.current = null;
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          onToast?.(
            t(
              "Microphone permission denied. Please allow mic access in browser settings.",
              "Trình duyệt đang chặn Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ để cấp quyền Micro nhé.",
            ),
          );
        }
      };
      rec.onend = () => {
        setIsListeningVoice(false);
        recognitionRef.current = null;
      };
      recognitionRef.current = rec;
      setIsListeningVoice(true);
      rec.start();
    } catch {
      setIsListeningVoice(false);
      onToast?.(
        t("Could not start microphone.", "Không khởi động được Micro."),
      );
    }
  };

  const handleBankPick = (tokenId: string) => {
    if (selectedBankIds.includes(tokenId)) return;
    const nextIds = [...selectedBankIds, tokenId];
    setSelectedBankIds(nextIds);
    const sentence = nextIds
      .map((id) => wordBankTokens.find((tok) => tok.id === id)?.text ?? "")
      .filter(Boolean)
      .join(" ");
    setUserInput(sentence);
  };

  const handleBankRemove = (tokenId: string) => {
    const nextIds = selectedBankIds.filter((id) => id !== tokenId);
    setSelectedBankIds(nextIds);
    const sentence = nextIds
      .map((id) => wordBankTokens.find((tok) => tok.id === id)?.text ?? "")
      .filter(Boolean)
      .join(" ");
    setUserInput(sentence);
  };

  const handleInsertKeyword = (word: string) => {
    setInputMode("typing");
    setUserInput((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return word;
      return `${trimmed} ${word}`;
    });
    textareaRef.current?.focus();
  };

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
      setItemFilter("all");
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
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Failed to generate", "Không tạo thêm được câu"),
      );
    },
  });

  const generateTopicMutation = useMutation({
    mutationFn: () =>
      apiClient.generateTopicTranslation({
        topic: topicInput.trim() || "Công việc & Văn phòng",
        cefrLevel: selectedLevel,
        count: topicGenMode === "paragraph" ? 5 : 10,
        mode: topicGenMode,
      }),
    onSuccess: async (res) => {
      const createdTopic = res[0]?.topic ?? (topicInput.trim() || "Công việc & Văn phòng");
      const targetKey = `${topicGenMode === "paragraph" ? "para" : "sent"}::${createdTopic}`;
      await queryClient.invalidateQueries({ queryKey: ["translation-topics"] });
      setActiveTopicGroupKey(targetKey);
      lastResumedContextRef.current = null;
      resetSentenceState(0);
      setItemFilter("all");
      setInPractice(true);
      onToast?.(
        topicGenMode === "paragraph"
          ? t(
              `Generated a ${res.length}-sentence paragraph!`,
              `Đã tạo đoạn văn ${res.length} câu liền mạch!`,
            )
          : t(
              `Generated ${res.length} new sentences!`,
              `Đã tạo ${res.length} câu luyện dịch mới!`,
            ),
      );
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Failed to generate", "Không tạo được bài lúc này"),
      );
    },
  });

  const lookupVocabMutation = useMutation({
    mutationFn: ({
      term,
      contextSentence,
    }: {
      term: string;
      contextSentence?: string;
    }) =>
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
      if (!vocabLookup) throw new Error("No vocabulary selected");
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
      onToast?.(t("Saved to vocabulary list!", "Đã lưu vào Sổ tay từ vựng!"));
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Failed to save word", "Không lưu được từ"),
      );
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

  const handleToggleDirection = () => {
    const nextDir: TranslationDirection =
      direction === "vi-en" ? "en-vi" : "vi-en";
    setDirection(nextDir);
    stopVoiceInput();
    setUserInput("");
    setSelectedBankIds([]);
    setHintLevel(0);
    setUsedAnswerReveal(false);
    setSubmittedText("");
    setEvaluation(null);
  };

  const currentTitle =
    sourceMode === "packs" && activePack
      ? `${activePack.cefrLevel} · ${activePack.titleVi}`
      : sourceMode === "topics" && activeTopicGroup
        ? `${activeTopicGroup.cefrLevel} · ${activeTopicGroup.topic}`
        : (translationQuery.data?.lessonTitle ?? t("From lesson", "Từ bài nghe"));

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24 lg:pb-10 page-enter">
      {/* ================================================================ */}
      {/* VIEW 1: CLEAN HUB — CHỌN NGUỒN HỌC & CHIỀU DỊCH                 */}
      {/* ================================================================ */}
      {!inPractice ? (
        <>
          {/* Header + Direction Switcher */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <Languages className="h-3.5 w-3.5" />
                  <span>{t("AI Translation Studio", "Luyện dịch AI")}</span>
                </span>
              </div>
              <h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-tight leading-tight">
                {direction === "vi-en"
                  ? t("Vietnamese → English Practice", "Luyện dịch Việt → Anh")
                  : t("English → Vietnamese Practice", "Luyện dịch Anh → Việt")}
              </h1>
              <p
                className="max-w-xl text-[13px] sm:text-[13.5px]"
                style={{ color: "var(--text-secondary)" }}
              >
                {t(
                  "Translate naturally in your own words or tap Word Bank chips — AI understands every valid phrasing.",
                  "Tự gõ câu theo ý bạn hoặc bật chế độ Ghép từ — chỉ 1 nút Kiểm tra, AI tự hiểu mọi cách dịch đúng.",
                )}
              </p>
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-3">
              {/* Direction Segmented Control */}
              <div
                className="inline-flex items-center rounded-2xl p-1 border"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setDirection("vi-en")}
                  className="px-3 py-1.5 rounded-xl text-[12px] font-bold transition"
                  style={{
                    backgroundColor:
                      direction === "vi-en" ? "var(--bg-surface)" : "transparent",
                    color:
                      direction === "vi-en"
                        ? "var(--brand-primary-text)"
                        : "var(--text-muted)",
                    boxShadow:
                      direction === "vi-en"
                        ? "0 1px 4px rgba(0,0,0,0.08)"
                        : "none",
                  }}
                >
                  {t("VI → EN", "Việt → Anh")}
                </button>
                <button
                  type="button"
                  onClick={() => setDirection("en-vi")}
                  className="px-3 py-1.5 rounded-xl text-[12px] font-bold transition"
                  style={{
                    backgroundColor:
                      direction === "en-vi" ? "var(--bg-surface)" : "transparent",
                    color:
                      direction === "en-vi"
                        ? "var(--brand-primary-text)"
                        : "var(--text-muted)",
                    boxShadow:
                      direction === "en-vi"
                        ? "0 1px 4px rgba(0,0,0,0.08)"
                        : "none",
                  }}
                >
                  {t("EN → VI", "Anh → Việt")}
                </button>
              </div>

              <div className="hidden lg:flex shrink-0 items-end -mb-4 pointer-events-none select-none">
                <LumaRobotMascot variant="translation" className="h-28 w-48" />
              </div>
            </div>
          </div>

          {/* 3 Clean Source Mode Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSourceMode("packs")}
              className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 transition ${
                sourceMode === "packs"
                  ? "btn-accent shadow-sm"
                  : "glass-pill hover:opacity-85"
              }`}
              style={
                sourceMode === "packs"
                  ? undefined
                  : { color: "var(--text-secondary)" }
              }
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{t("By Level (A1–C2)", "Theo trình độ")}</span>
            </button>

            <button
              type="button"
              onClick={() => setSourceMode("topics")}
              className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 transition ${
                sourceMode === "topics"
                  ? "btn-accent shadow-sm"
                  : "glass-pill hover:opacity-85"
              }`}
              style={
                sourceMode === "topics"
                  ? undefined
                  : { color: "var(--text-secondary)" }
              }
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t("AI Topics", "Chủ đề AI")}</span>
              {topicGroups.length > 0 && (
                <span className="ml-0.5 rounded-full bg-white/20 px-1.5 py-0.2 text-[10.5px]">
                  {topicGroups.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSourceMode("lesson")}
              className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 transition ${
                sourceMode === "lesson"
                  ? "btn-accent shadow-sm"
                  : "glass-pill hover:opacity-85"
              }`}
              style={
                sourceMode === "lesson"
                  ? undefined
                  : { color: "var(--text-secondary)" }
              }
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>{t("From Listening", "Từ bài nghe")}</span>
            </button>
          </div>

          {/* Hub Content */}
          {sourceMode === "packs" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {CEFR_LEVELS.map(({ level, hintVi, hintEn }) => {
                const pack = packsQuery.data?.find((p) => p.cefrLevel === level);
                const total = pack?.items.length ?? 0;
                const done =
                  pack?.items.filter(
                    (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
                  ).length ?? 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const isAllDone = total > 0 && done === total;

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
                      lastResumedContextRef.current = `packs:${level}`;
                      resetSentenceState(firstTodo >= 0 ? firstTodo : 0);
                      setItemFilter("all");
                      setShowQuestionJump(false);
                      setInPractice(true);
                    }}
                    className="luma-card luma-card-interactive p-4 sm:p-5 text-left flex flex-col justify-between gap-3.5 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-[15px] font-extrabold"
                        style={{
                          backgroundColor: isAllDone
                            ? "var(--status-success-soft)"
                            : "var(--brand-primary-soft)",
                          color: isAllDone
                            ? "var(--status-success-text)"
                            : "var(--brand-primary-text)",
                        }}
                      >
                        {level}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 text-[11.5px] font-bold opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition"
                        style={{ color: "var(--brand-primary-text)" }}
                      >
                        <span>
                          {done > 0 && !isAllDone
                            ? t("Continue", "Học tiếp")
                            : t("Start", "Luyện")}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <div className="text-[14px] sm:text-[15.5px] font-extrabold leading-tight">
                        {pack?.titleVi ? pack.titleVi : t(hintEn, hintVi)}
                      </div>
                      <div
                        className="text-[11.5px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {t(hintEn, hintVi)}
                        {total > 0 ? ` · ${done}/${total} ${t("done", "câu")}` : ""}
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
                          backgroundColor: isAllDone
                            ? "var(--status-success-text)"
                            : "var(--brand-primary-action)",
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : sourceMode === "topics" ? (
            <div className="space-y-4">
              {/* Create Custom Topic Card */}
              <div className="luma-card p-4 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <div className="text-[15px] font-extrabold">
                      {t(
                        "Create your own AI translation set",
                        "Tạo bài luyện dịch theo chủ đề riêng",
                      )}
                    </div>
                    <p
                      className="text-[12.5px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {topicGenMode === "paragraph"
                        ? t(
                            "AI creates a cohesive 5-sentence short story so you translate in full context.",
                            "AI tạo 1 đoạn văn 5 câu liền mạch để bạn luyện dịch có ngữ cảnh.",
                          )
                        : t(
                            "AI generates 10 practical standalone sentences at your chosen CEFR level.",
                            "AI tạo 10 câu giao tiếp thực tế đúng trình độ bạn chọn.",
                          )}
                    </p>
                  </div>

                  {/* Mode Toggle: Sentences vs Cohesive Paragraph */}
                  <div
                    className="inline-flex shrink-0 items-center rounded-xl p-0.5 border self-start"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setTopicGenMode("sentences")}
                      className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          topicGenMode === "sentences"
                            ? "var(--bg-surface)"
                            : "transparent",
                        color:
                          topicGenMode === "sentences"
                            ? "var(--brand-primary-text)"
                            : "var(--text-muted)",
                      }}
                    >
                      {t("10 Sentences", "Câu đơn (10)")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTopicGenMode("paragraph")}
                      className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold transition"
                      style={{
                        backgroundColor:
                          topicGenMode === "paragraph"
                            ? "var(--bg-surface)"
                            : "transparent",
                        color:
                          topicGenMode === "paragraph"
                            ? "var(--brand-primary-text)"
                            : "var(--text-muted)",
                      }}
                    >
                      {t("Paragraph (5)", "Đoạn văn (5)")}
                    </button>
                  </div>
                </div>

                {/* Quick Preset Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_TOPICS.map((item) => {
                    const label = t(item.en, item.vi);
                    const active =
                      topicInput.trim().toLowerCase() === label.toLowerCase();
                    return (
                      <button
                        key={item.en}
                        type="button"
                        onClick={() => setTopicInput(label)}
                        className="px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors"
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
                      onChange={(e) =>
                        setSelectedLevel(e.target.value as CefrLevel)
                      }
                      className="px-3 py-2.5 rounded-xl border text-[13px] font-bold outline-none"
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
                      disabled={
                        generateTopicMutation.isPending ||
                        topicInput.trim().length < 2
                      }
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
                          : t("Create & Start", "Tạo & Luyện ngay")}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Saved AI Topic Sets — Grouped Cleanly */}
              {topicGroups.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-[13.5px] font-extrabold">
                      {t("Your saved AI topic sets", "Bộ chủ đề AI bạn đã tạo")}
                    </h2>
                    <span
                      className="text-[12px] font-semibold"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {topicGroups.length} {t("sets", "bộ bài")}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {topicGroups.map((group) => {
                      const done = group.items.filter(
                        (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
                      ).length;
                      const pct =
                        group.items.length > 0
                          ? Math.round((done / group.items.length) * 100)
                          : 0;
                      return (
                        <button
                          key={group.key}
                          type="button"
                          onClick={() => {
                            setActiveTopicGroupKey(group.key);
                            const firstTodo = group.items.findIndex(
                              (i) =>
                                i.lastScore === null || i.lastScore < PASS_SCORE,
                            );
                            lastResumedContextRef.current = `topics:${group.key}`;
                            resetSentenceState(firstTodo >= 0 ? firstTodo : 0);
                            setItemFilter("all");
                            setShowQuestionJump(false);
                            setInPractice(true);
                          }}
                          className="luma-card luma-card-interactive p-4 text-left space-y-2.5 group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="rounded-lg px-2 py-0.5 text-[11px] font-extrabold"
                                style={{
                                  backgroundColor: "var(--brand-primary-soft)",
                                  color: "var(--brand-primary-text)",
                                }}
                              >
                                {group.cefrLevel}
                              </span>
                              <span
                                className="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                                style={{
                                  backgroundColor: group.isParagraph
                                    ? "var(--accent-lavender-soft)"
                                    : "var(--bg-elevated)",
                                  color: group.isParagraph
                                    ? "var(--accent-lavender-text)"
                                    : "var(--text-secondary)",
                                }}
                              >
                                {group.isParagraph
                                  ? t("Paragraph", "Đoạn văn")
                                  : t("Sentences", "Câu đơn")}
                              </span>
                            </div>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition"
                              style={{ color: "var(--brand-primary-text)" }}
                            />
                          </div>
                          <div>
                            <div className="text-[14.5px] font-extrabold leading-snug line-clamp-1">
                              {group.topic}
                            </div>
                            <div
                              className="text-[11.5px] mt-0.5"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {done}/{group.items.length}{" "}
                              {t("sentences done", "câu đã đạt")} ({pct}%)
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
                </div>
              )}
            </div>
          ) : readyLessons.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {readyLessons.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setLessonId(l.id);
                    lastResumedContextRef.current = null;
                    resetSentenceState(0);
                    setItemFilter("all");
                    setShowQuestionJump(false);
                    setInPractice(true);
                  }}
                  className="luma-card luma-card-interactive p-4 text-left flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-extrabold truncate">
                      {l.title}
                    </div>
                    <div
                      className="text-[11.5px] mt-0.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {l.cefrLevel ?? "B1"} ·{" "}
                      {t(
                        "Translate lines from this listening lesson",
                        "Dịch lại các câu trong bài nghe này",
                      )}
                    </div>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 transition"
                    style={{ color: "var(--brand-primary-text)" }}
                  />
                </button>
              ))}
            </div>
          ) : (
            <div className="luma-card p-8 text-center space-y-2">
              <Headphones
                className="w-8 h-8 mx-auto"
                style={{ color: "var(--text-muted)" }}
              />
              <div className="text-[14px] font-bold">
                {t("No listening lessons yet", "Chưa có bài nghe nào sẵn sàng")}
              </div>
              <p
                className="text-[12.5px] max-w-md mx-auto"
                style={{ color: "var(--text-muted)" }}
              >
                {t(
                  "Add a YouTube video or audio in the Listening tab to practice translating its transcript here.",
                  "Hãy mở hoặc thêm 1 bài nghe ở tab Luyện nghe để có thể luyện dịch lại từng câu ngay tại đây.",
                )}
              </p>
            </div>
          )}
        </>
      ) : (
        /* ================================================================ */
        /* VIEW 2: STUDIO LUYỆN DỊCH (DESKTOP 2 CỘT / MOBILE 1 CỘT MƯỢT)   */
        /* ================================================================ */
        <div className="space-y-4">
          {/* Compact Top Navigation Bar (Mobile-first 2-tier on narrow screens) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  stopVoiceInput();
                  setInPractice(false);
                  setShowQuestionJump(false);
                }}
                className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold transition hover:opacity-80"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t("Back", "Đổi bài")}</span>
              </button>

              <span
                className="hidden sm:block flex-1 truncate px-2 text-[14.5px] font-extrabold"
                style={{ color: "var(--brand-primary-text)" }}
              >
                {currentTitle}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Quick Direction Flip */}
                <button
                  type="button"
                  onClick={handleToggleDirection}
                  className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[11.5px] font-bold transition hover:opacity-85"
                  title={t("Switch translation direction", "Đảo chiều dịch")}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 opacity-80" />
                  <span>{direction === "vi-en" ? "VI → EN" : "EN → VI"}</span>
                </button>

                {/* Question List Dropdown Toggle */}
                <button
                  type="button"
                  onClick={() => setShowQuestionJump((v) => !v)}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold transition hover:opacity-85"
                  style={{
                    color: showQuestionJump
                      ? "var(--brand-primary-text)"
                      : "var(--text-primary)",
                    borderColor: showQuestionJump
                      ? "var(--brand-primary)"
                      : undefined,
                  }}
                >
                  <List className="h-3.5 w-3.5 opacity-80" />
                  <span>
                    {items.length > 0 ? sentenceIdx + 1 : 0}/{items.length}
                  </span>
                  <span className="text-[10px] opacity-65">
                    {showQuestionJump ? "▲" : "▼"}
                  </span>
                </button>
              </div>
            </div>

            <div
              className="sm:hidden truncate text-[13.5px] font-extrabold px-0.5"
              style={{ color: "var(--brand-primary-text)" }}
            >
              {currentTitle}
            </div>
          </div>

          {/* Slim Overall Progress Bar */}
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
            <span
              className="text-[11.5px] font-bold shrink-0"
              style={{ color: "var(--text-muted)" }}
            >
              {completedCount}/{items.length} {t("passed", "đạt")}
            </span>
          </div>

          {/* Optional Collapsible Question Jump Drawer */}
          {showQuestionJump && (
            <div
              className="luma-card space-y-3 p-3.5 sm:p-4"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1 rounded-xl p-0.5 w-fit"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  {(
                    [
                      {
                        key: "all",
                        label: t(`All (${items.length})`, `Tất cả (${items.length})`),
                      },
                      {
                        key: "todo",
                        label: t(`To do (${todoCount})`, `Chưa đạt (${todoCount})`),
                      },
                      {
                        key: "done",
                        label: t(`Done (${completedCount})`, `Đã đạt (${completedCount})`),
                      },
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
                                ? item.lastScore === null ||
                                  item.lastScore < PASS_SCORE
                                : tab.key === "done"
                                  ? item.lastScore !== null &&
                                    item.lastScore >= PASS_SCORE
                                  : true,
                            )
                            .map(({ idx }) => idx);
                          if (
                            targetList.length > 0 &&
                            !targetList.includes(sentenceIdx)
                          ) {
                            resetSentenceState(targetList[0]!);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors"
                        style={{
                          backgroundColor: active
                            ? "var(--bg-surface)"
                            : "transparent",
                          color: active
                            ? "var(--brand-primary-text)"
                            : "var(--text-muted)",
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
                  >
                    {generatePackMutation.isPending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {generatePackMutation.isPending
                        ? t("Generating...", "Đang tạo...")
                        : t("+ 10 AI sentences", "+ Tạo 10 câu AI")}
                    </span>
                  </button>
                )}
              </div>

              {filteredIndices.length === 0 ? (
                <div
                  className="rounded-xl px-3 py-2.5 text-[12.5px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {itemFilter === "todo"
                    ? t(
                        "You have completed every sentence in this set!",
                        "Bạn đã hoàn thành hết tất cả câu ở bộ bài này!",
                      )
                    : t("No passed sentences yet.", "Chưa có câu nào đạt (≥70đ).")}
                </div>
              ) : (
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
                        className="h-8 min-w-[34px] px-2 rounded-lg text-[12px] font-bold border transition-colors"
                        style={{
                          backgroundColor: isCurrent
                            ? "var(--brand-primary-action)"
                            : isPassed
                              ? "var(--status-success-soft)"
                              : isNeedsWork
                                ? "var(--accent-warm-soft)"
                                : "var(--bg-canvas)",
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
              )}
            </div>
          )}

          {/* Main Studio Body */}
          {(sourceMode === "packs" && packsQuery.isLoading) ||
          (sourceMode === "topics" && topicsQuery.isLoading) ||
          (sourceMode === "lesson" && translationQuery.isLoading) ? (
            <div className="luma-card p-8 text-center text-[14px]">
              {t("Loading translation exercises...", "Đang tải bài tập dịch...")}
            </div>
          ) : activeItem ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* ======================================================== */}
              {/* LEFT COLUMN (7/12): FOCUS TRANSLATION WORKSPACE          */}
              {/* ======================================================== */}
              <div className="lg:col-span-7 space-y-3.5">
                {/* Paragraph Context Strip (only when practicing a cohesive paragraph) */}
                {isParagraphMode && items.length > 1 && (
                  <div
                    className="luma-card p-3.5 sm:p-4 space-y-2"
                    style={{ backgroundColor: "var(--bg-surface)" }}
                  >
                    <div
                      className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5" />
                        {t("Paragraph Context", "Ngữ cảnh cả đoạn văn")}
                      </span>
                      <span>
                        {t("Sentence", "Câu")} {sentenceIdx + 1}/{items.length}
                      </span>
                    </div>
                    <p className="text-[13px] sm:text-[13.5px] leading-relaxed">
                      {items.map((it, idx) => {
                        const text =
                          direction === "vi-en"
                            ? it.viPrompt
                            : (it.referenceEn ?? it.viPrompt);
                        const isCur = idx === sentenceIdx;
                        const isDone =
                          it.lastScore !== null && it.lastScore >= PASS_SCORE;
                        return (
                          <span
                            key={it.id}
                            onClick={() => resetSentenceState(idx)}
                            className="cursor-pointer rounded-md px-1 py-0.5 transition inline"
                            style={{
                              backgroundColor: isCur
                                ? "var(--brand-primary-soft)"
                                : "transparent",
                              color: isCur
                                ? "var(--brand-primary-text)"
                                : isDone
                                  ? "var(--status-success-text)"
                                  : "var(--text-muted)",
                              fontWeight: isCur ? 700 : 500,
                            }}
                          >
                            {text}{" "}
                          </span>
                        );
                      })}
                    </p>
                  </div>
                )}

                {/* Main Prompt + Input Card */}
                <div className="luma-card p-4 sm:p-6 space-y-4">
                  {/* Prompt Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <Languages className="h-3.5 w-3.5" />
                      <span>
                        {direction === "vi-en"
                          ? t("Translate to English", "Dịch sang tiếng Anh")
                          : t("Translate to Vietnamese", "Dịch sang tiếng Việt")}
                      </span>
                    </span>

                    <div className="flex items-center gap-2">
                      {activeItem.lastScore !== null && (
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                          style={{
                            backgroundColor:
                              activeItem.lastScore >= PASS_SCORE
                                ? "var(--status-success-soft)"
                                : "var(--accent-warm-soft)",
                            color:
                              activeItem.lastScore >= PASS_SCORE
                                ? "var(--status-success-text)"
                                : "var(--accent-warm-text)",
                          }}
                        >
                          {t("Best/Last", "Gần nhất")}: {activeItem.lastScore}/100
                        </span>
                      )}
                      {direction === "en-vi" && activeItem.referenceEn && (
                        <button
                          type="button"
                          onClick={() => speakText(activeItem.referenceEn!)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition hover:opacity-80"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                          title={t("Listen to English sentence", "Nghe câu tiếng Anh")}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Source Prompt Text (Hero Typography) */}
                  <div
                    className="rounded-2xl p-4 sm:p-5 border"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="text-[17px] sm:text-[20px] font-extrabold leading-snug tracking-tight">
                      {direction === "en-vi" ? (
                        <div className="flex flex-wrap gap-x-1.5 gap-y-0.5">
                          {sourcePromptText.split(/\s+/).map((w, i) => (
                            <span
                              key={`${w}-${i}`}
                              onClick={() =>
                                openVocabLookup(w, sourcePromptText)
                              }
                              className="cursor-pointer rounded px-0.5 hover:underline"
                              title={t(
                                "Tap word to look up & save",
                                "Bấm từ để tra nghĩa & lưu",
                              )}
                            >
                              {w}
                            </span>
                          ))}
                        </div>
                      ) : (
                        sourcePromptText
                      )}
                    </div>
                    {direction === "en-vi" && (
                      <div
                        className="mt-2 text-[11px] font-medium"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {t(
                          "Tip: Tap any English word above to see its meaning & save it.",
                          "Mẹo: Bấm vào bất kỳ từ tiếng Anh nào ở trên để tra nghĩa & lưu nhanh.",
                        )}
                      </div>
                    )}
                  </div>

                  {/* Progressive 3-Tier Hint Strip (Typing) OR Next-Word Hint (Word Bank) */}
                  {targetReferenceText && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {inputMode === "wordbank" ? (
                          <button
                            type="button"
                            onClick={handleWordBankNextHint}
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold border transition hover:opacity-85"
                            style={{
                              backgroundColor: "var(--accent-warm-soft)",
                              borderColor: "var(--accent-warm-text)",
                              color: "var(--accent-warm-text)",
                            }}
                          >
                            <Lightbulb className="h-3.5 w-3.5" />
                            <span>
                              {t("Fill next word", "Điền giúp 1 từ")}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setHintLevel((prev) => {
                                const next =
                                  prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 0;
                                if (next === 3) setUsedAnswerReveal(true);
                                return next;
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold border transition hover:opacity-85"
                            style={{
                              backgroundColor:
                                hintLevel > 0
                                  ? "var(--accent-warm-soft)"
                                  : "var(--bg-canvas)",
                              borderColor:
                                hintLevel > 0
                                  ? "var(--accent-warm-text)"
                                  : "var(--border-subtle)",
                              color:
                                hintLevel > 0
                                  ? "var(--accent-warm-text)"
                                  : "var(--text-secondary)",
                            }}
                          >
                            {hintLevel === 3 ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <Lightbulb className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {hintLevel === 0
                                ? t("Hint (1/3 · Keywords)", "Gợi ý (Từ khóa)")
                                : hintLevel === 1
                                  ? t("Hint (2/3 · Frame)", "Gợi ý thêm (Khung câu)")
                                  : hintLevel === 2
                                    ? t("Show answer (3/3)", "Xem đáp án mẫu")
                                    : t("Hide hints", "Ẩn gợi ý")}
                            </span>
                          </button>
                        )}

                        {/* Input Mode Switcher: Free Typing <-> Word Bank */}
                        <div
                          className="inline-flex items-center rounded-xl p-0.5 border"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setInputMode("typing")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold transition"
                            style={{
                              backgroundColor:
                                inputMode === "typing"
                                  ? "var(--bg-surface)"
                                  : "transparent",
                              color:
                                inputMode === "typing"
                                  ? "var(--brand-primary-text)"
                                  : "var(--text-muted)",
                            }}
                          >
                            <Keyboard className="h-3.5 w-3.5" />
                            <span>{t("Type", "Gõ tự do")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (inputMode !== "wordbank") {
                                setInputMode("wordbank");
                                setHintLevel(0);
                                setSelectedBankIds([]);
                                setUserInput("");
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold transition"
                            style={{
                              backgroundColor:
                                inputMode === "wordbank"
                                  ? "var(--bg-surface)"
                                  : "transparent",
                              color:
                                inputMode === "wordbank"
                                  ? "var(--brand-primary-text)"
                                  : "var(--text-muted)",
                            }}
                          >
                            <Puzzle className="h-3.5 w-3.5" />
                            <span>{t("Word Bank", "Ghép từ")}</span>
                          </button>
                        </div>
                      </div>

                      {/* Revealed Hint Box (Typing mode only) */}
                      {inputMode === "typing" && hintLevel > 0 && (
                        <div
                          className="rounded-2xl border p-3 sm:p-3.5 space-y-2.5 text-[12.5px]"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          {/* Tier 1: Clickable Keyword Chips */}
                          <div className="space-y-1.5">
                            <div
                              className="text-[11px] font-bold uppercase tracking-wider"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {t(
                                "Keywords (tap to insert)",
                                "Từ khóa gợi ý (bấm để chèn vào ô gõ)",
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {keywordHints.map((kw) => (
                                <button
                                  key={kw}
                                  type="button"
                                  onClick={() => handleInsertKeyword(kw)}
                                  className="px-2.5 py-1 rounded-lg border text-[12px] font-bold transition hover:opacity-80"
                                  style={{
                                    backgroundColor: "var(--bg-surface)",
                                    borderColor: "var(--border-subtle)",
                                    color: "var(--brand-primary-text)",
                                  }}
                                >
                                  + {kw}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Tier 2: Letter Skeleton Structure */}
                          {hintLevel >= 2 && (
                            <div
                              className="pt-2 border-t space-y-1"
                              style={{ borderColor: "var(--border-subtle)" }}
                            >
                              <div
                                className="text-[11px] font-bold uppercase tracking-wider"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {t("Sentence frame", "Khung chữ cái đầu")}
                              </div>
                              <div
                                className="font-mono text-[13px] font-semibold tracking-wide leading-relaxed"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {skeletonHint}
                              </div>
                            </div>
                          )}

                          {/* Tier 3: Full Sample Answer */}
                          {hintLevel >= 3 && (
                            <div
                              className="pt-2 border-t flex items-start justify-between gap-2"
                              style={{ borderColor: "var(--border-subtle)" }}
                            >
                              <div className="space-y-0.5">
                                <div
                                  className="text-[11px] font-bold uppercase tracking-wider"
                                  style={{ color: "var(--accent-warm-text)" }}
                                >
                                  {t("Sample answer", "Đáp án tham khảo")}
                                </div>
                                <div className="text-[13.5px] font-bold">
                                  {targetReferenceText}
                                </div>
                              </div>
                              {activeItem.referenceEn && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    speakText(activeItem.referenceEn!)
                                  }
                                  className="p-2 rounded-xl shrink-0 hover:opacity-80"
                                  style={{
                                    backgroundColor: "var(--bg-surface)",
                                    color: "var(--brand-primary-text)",
                                  }}
                                  title={t("Listen", "Nghe mẫu")}
                                >
                                  <Volume2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Input Area: Free Typing OR Word Bank */}
                  {inputMode === "typing" ? (
                    <div className="relative">
                      <textarea
                        ref={textareaRef}
                        rows={3}
                        maxLength={400}
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            if (
                              evaluation &&
                              evaluation.overallScore >= PASS_SCORE &&
                              userInput.trim() === submittedText &&
                              nextTargetIdx !== null
                            ) {
                              resetSentenceState(nextTargetIdx);
                              return;
                            }
                            handleSubmitCheck();
                          }
                        }}
                        placeholder={
                          direction === "vi-en"
                            ? t(
                                "Type your English translation here... (Press Enter to check)",
                                "Nhập câu tiếng Anh theo cách hiểu của bạn... (Nhấn Enter để kiểm tra)",
                              )
                            : t(
                                "Type your Vietnamese translation here... (Press Enter to check)",
                                "Nhập bản dịch tiếng Việt tự nhiên của bạn... (Nhấn Enter để kiểm tra)",
                              )
                        }
                        className="w-full rounded-2xl border bg-white/95 dark:bg-slate-900/60 p-4 pb-11 text-[15px] leading-relaxed shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                        style={{
                          borderColor: evaluation
                            ? evaluation.overallScore >= PASS_SCORE
                              ? "var(--status-success-text)"
                              : "var(--accent-warm-text)"
                            : "var(--border-subtle)",
                        }}
                      />

                      {/* Bottom Footer Inside Textarea: Word count + Mic button */}
                      <div className="absolute bottom-2.5 left-3.5 right-3 flex items-center justify-between gap-2">
                        <span
                          className="text-[11.5px] font-semibold"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {userInput.trim()
                            ? userInput.trim().split(/\s+/).length
                            : 0}{" "}
                          {t("words", "từ")}
                        </span>

                        <button
                          type="button"
                          onClick={handleToggleVoice}
                          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11.5px] font-bold transition ${
                            isListeningVoice ? "animate-pulse" : "hover:opacity-85"
                          }`}
                          style={{
                            backgroundColor: isListeningVoice
                              ? "var(--status-error-soft)"
                              : "var(--bg-elevated)",
                            color: isListeningVoice
                              ? "var(--status-error-text)"
                              : "var(--text-secondary)",
                          }}
                          title={t(
                            "Speak to type your translation",
                            "Nói để nhập nhanh bản dịch",
                          )}
                        >
                          {isListeningVoice ? (
                            <>
                              <MicOff className="h-3.5 w-3.5" />
                              <span>{t("Listening...", "Đang nghe...")}</span>
                            </>
                          ) : (
                            <>
                              <Mic className="h-3.5 w-3.5" />
                              <span>{t("Voice", "Nói")}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Word Bank Mode (Duolingo-style tappable chips) */
                    <div className="space-y-3">
                      {/* Assembled Sentence Zone */}
                      <div
                        className="min-h-[84px] rounded-2xl border-2 border-dashed p-3 flex flex-wrap items-start content-start gap-2 transition"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor:
                            selectedBankIds.length > 0
                              ? "var(--brand-primary)"
                              : "var(--border-subtle)",
                        }}
                      >
                        {selectedBankIds.length === 0 ? (
                          <span
                            className="text-[13px] py-2 px-1"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {t(
                              "Tap words below in order to build your translation...",
                              "Bấm lần lượt các từ bên dưới để ghép thành câu hoàn chỉnh...",
                            )}
                          </span>
                        ) : (
                          selectedBankIds.map((id) => {
                            const tok = wordBankTokens.find((x) => x.id === id);
                            if (!tok) return null;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => handleBankRemove(id)}
                                className="px-3 py-1.5 rounded-xl text-[13.5px] font-bold border shadow-xs transition active:scale-95"
                                style={{
                                  backgroundColor: "var(--brand-primary-soft)",
                                  borderColor: "var(--brand-primary)",
                                  color: "var(--brand-primary-text)",
                                }}
                              >
                                {tok.text}
                              </button>
                            );
                          })
                        )}
                      </div>

                      {/* Available Word Chips */}
                      <div className="flex flex-wrap gap-2">
                        {wordBankTokens.map((tok) => {
                          const used = selectedBankIds.includes(tok.id);
                          return (
                            <button
                              key={tok.id}
                              type="button"
                              disabled={used}
                              onClick={() => handleBankPick(tok.id)}
                              className="px-3 py-2 rounded-xl text-[13.5px] font-bold border transition active:scale-95 disabled:opacity-25 disabled:pointer-events-none"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                                color: "var(--text-primary)",
                              }}
                            >
                              {tok.text}
                            </button>
                          );
                        })}
                        {selectedBankIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBankIds([]);
                              setUserInput("");
                            }}
                            className="px-2.5 py-2 rounded-xl text-[12px] font-bold inline-flex items-center gap-1"
                            style={{ color: "var(--text-muted)" }}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>{t("Clear", "Xóa hết")}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Single Clear Action Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <div className="flex items-center gap-2 flex-1 sm:flex-none">
                      {evaluation &&
                      evaluation.overallScore >= PASS_SCORE &&
                      userInput.trim() === submittedText ? (
                        <>
                          {nextTargetIdx !== null ? (
                            <button
                              type="button"
                              onClick={() => resetSentenceState(nextTargetIdx)}
                              className="btn-accent flex-1 sm:flex-none min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-[13.5px] inline-flex items-center justify-center gap-1.5"
                            >
                              <span>{t("Next Sentence", "Qua câu tiếp")}</span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          ) : sourceMode === "packs" && activePack ? (
                            <button
                              type="button"
                              disabled={generatePackMutation.isPending}
                              onClick={() => generatePackMutation.mutate()}
                              className="btn-accent flex-1 sm:flex-none min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-[13.5px] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                            >
                              {generatePackMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Sparkles className="w-4 h-4" />
                              )}
                              <span>
                                {generatePackMutation.isPending
                                  ? t("Generating...", "Đang tạo...")
                                  : t("+ 10 More AI Sentences", "+ Tạo thêm 10 câu AI")}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                stopVoiceInput();
                                setInPractice(false);
                              }}
                              className="btn-accent flex-1 sm:flex-none min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-[13.5px] inline-flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{t("Choose Another Set", "Xong bộ bài · Chọn bài khác")}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEvaluation(null);
                              setSubmittedText("");
                              setUserInput("");
                              setSelectedBankIds([]);
                              setHintLevel(0);
                              setUsedAnswerReveal(false);
                            }}
                            className="glass-pill min-h-[44px] px-3.5 py-2.5 rounded-xl text-[12.5px] font-bold inline-flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t("Retry", "Dịch lại")}</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={
                            !userInput.trim() || evaluateMutation.isPending
                          }
                          onClick={handleSubmitCheck}
                          className="btn-accent flex-1 sm:flex-none min-h-[44px] px-6 py-2.5 rounded-xl font-bold text-[14px] inline-flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                        >
                          {evaluateMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>{t("Grading...", "Đang chấm...")}</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4" />
                              <span>
                                {evaluation
                                  ? t("Check Again", "Kiểm tra lại")
                                  : t("Check", "Kiểm tra")}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Prev / Next Navigation */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={prevTargetIdx === null}
                        onClick={() =>
                          prevTargetIdx !== null &&
                          resetSentenceState(prevTargetIdx)
                        }
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border disabled:opacity-35 transition hover:opacity-80"
                        style={{ borderColor: "var(--border-subtle)" }}
                        title={t("Previous sentence", "Câu trước")}
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={nextTargetIdx === null}
                        onClick={() =>
                          nextTargetIdx !== null &&
                          resetSentenceState(nextTargetIdx)
                        }
                        className="min-h-[44px] px-3.5 rounded-xl border font-bold text-[12.5px] inline-flex items-center gap-1 disabled:opacity-35 transition hover:opacity-80"
                        style={{
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-secondary)",
                        }}
                        title={t("Skip / Next sentence", "Qua câu tiếp")}
                      >
                        <span>{t("Skip", "Câu sau")}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ======================================================== */}
              {/* RIGHT COLUMN (5/12): LIVE AI FEEDBACK & DIFF PANEL       */}
              {/* ======================================================== */}
              <div ref={feedbackRef} className="lg:col-span-5 lg:sticky lg:top-4">
                {evaluateMutation.isPending ? (
                  <div className="luma-card p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[220px]">
                    <div
                      className="h-11 w-11 rounded-2xl flex items-center justify-center"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-[14.5px] font-extrabold">
                        {t("Luma AI is reviewing...", "Luma AI đang chấm câu của bạn...")}
                      </div>
                      <p
                        className="text-[12.5px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {t(
                          "Checking meaning, grammar & natural phrasing.",
                          "Đang kiểm tra ngữ nghĩa, ngữ pháp và độ tự nhiên.",
                        )}
                      </p>
                    </div>
                  </div>
                ) : evaluation ? (
                  <div
                    className="luma-card p-4 sm:p-5 space-y-4 border-2"
                    style={{
                      borderColor:
                        evaluation.overallScore >= PASS_SCORE
                          ? "var(--status-success-text)"
                          : "var(--accent-warm-text)",
                    }}
                  >
                    {/* Score Header */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-extrabold"
                        style={
                          evaluation.overallScore >= PASS_SCORE
                            ? {
                                backgroundColor: "var(--status-success-soft)",
                                color: "var(--status-success-text)",
                              }
                            : {
                                backgroundColor: "var(--accent-warm-soft)",
                                color: "var(--accent-warm-text)",
                              }
                        }
                      >
                        {evaluation.overallScore >= PASS_SCORE ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {evaluation.overallScore >= 95
                                ? t("Excellent!", "Xuất sắc!")
                                : t("Passed", "Đạt yêu cầu")}
                            </span>
                          </>
                        ) : (
                          <>
                            <Lightbulb className="w-4 h-4" />
                            <span>{t("Almost there", "Cần chỉnh nhẹ")}</span>
                          </>
                        )}
                      </span>

                      <div className="text-right">
                        <span
                          className="text-[22px] font-black tracking-tight"
                          style={{
                            color:
                              evaluation.overallScore >= PASS_SCORE
                                ? "var(--status-success-text)"
                                : "var(--accent-warm-text)",
                          }}
                        >
                          {evaluation.overallScore}
                        </span>
                        <span
                          className="text-[12px] font-bold"
                          style={{ color: "var(--text-muted)" }}
                        >
                          /100
                        </span>
                      </div>
                    </div>

                    {usedAnswerReveal && (
                      <div
                        className="rounded-xl px-3 py-2 text-[12px] font-semibold flex items-center gap-2"
                        style={{
                          backgroundColor: "var(--accent-warm-soft)",
                          color: "var(--accent-warm-text)",
                        }}
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {t(
                            "Sample answer was viewed — not counted toward Combo. Try Retry without hints!",
                            "Bạn đã xem đáp án mẫu (không cộng Combo). Bấm Dịch lại để tự gõ không cần gợi ý nhé!",
                          )}
                        </span>
                      </div>
                    )}

                    {/* Inline Word Diff (DeepL-style visual comparison) */}
                    {hasDiffChanges ? (
                      <div
                        className="rounded-xl p-3 border space-y-1.5"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Quick Diff", "So sánh từng từ")}
                        </div>
                        <div className="flex flex-wrap gap-x-1 gap-y-1 text-[13.5px] leading-relaxed">
                          {diffSegments.map((seg, i) =>
                            seg.type === "equal" ? (
                              <span key={i}>{seg.text}</span>
                            ) : seg.type === "removed" ? (
                              <span
                                key={i}
                                className="rounded px-1 line-through font-semibold"
                                style={{
                                  backgroundColor: "var(--status-error-soft)",
                                  color: "var(--status-error-text)",
                                }}
                              >
                                {seg.text}
                              </span>
                            ) : (
                              <span
                                key={i}
                                className="rounded px-1 font-bold"
                                style={{
                                  backgroundColor: "var(--status-success-soft)",
                                  color: "var(--status-success-text)",
                                }}
                              >
                                {seg.text}
                              </span>
                            ),
                          )}
                        </div>
                      </div>
                    ) : (
                      <div
                        className="rounded-xl px-3 py-2 text-[12.5px] font-bold flex items-center gap-2"
                        style={{
                          backgroundColor: "var(--status-success-soft)",
                          color: "var(--status-success-text)",
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          {t(
                            "Spot-on! Your translation matches naturally.",
                            "Chuẩn từng từ! Câu dịch của bạn rất tự nhiên.",
                          )}
                        </span>
                      </div>
                    )}

                    {/* 4-Axis Mini Breakdown */}
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          {
                            label: t("Meaning", "Ngữ nghĩa"),
                            value: evaluation.dimensions.semantic,
                          },
                          {
                            label: t("Grammar", "Ngữ pháp"),
                            value: evaluation.dimensions.grammar,
                          },
                          {
                            label: t("Vocabulary", "Từ vựng"),
                            value: evaluation.dimensions.vocabulary,
                          },
                          {
                            label: t("Naturalness", "Tự nhiên"),
                            value: evaluation.dimensions.naturalness,
                          },
                        ] as const
                      ).map((axis) => (
                        <div
                          key={axis.label}
                          className="rounded-xl p-2.5 border space-y-1"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span style={{ color: "var(--text-secondary)" }}>
                              {axis.label}
                            </span>
                            <span>{axis.value}%</span>
                          </div>
                          <div
                            className="h-1.5 w-full rounded-full overflow-hidden"
                            style={{ backgroundColor: "var(--bg-elevated)" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${axis.value}%`,
                                backgroundColor:
                                  axis.value >= 75
                                    ? "var(--status-success-text)"
                                    : axis.value >= 50
                                      ? "var(--accent-warm-text)"
                                      : "var(--status-error-text)",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Natural Suggested Sentence + Listen + Click-to-Save Vocab */}
                    <div
                      className="rounded-xl p-3.5 border space-y-1.5"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {direction === "vi-en"
                            ? t(
                                "Natural English (tap word to save)",
                                "Câu bản xứ gợi ý (bấm từ để lưu)",
                              )
                            : t("Natural Vietnamese", "Bản dịch tiếng Việt tự nhiên")}
                        </span>
                        {(direction === "vi-en" || evaluation.originalEnglish) && (
                          <button
                            type="button"
                            onClick={() =>
                              speakText(
                                direction === "vi-en"
                                  ? evaluation.correctedSentence
                                  : evaluation.originalEnglish,
                              )
                            }
                            className="p-1.5 rounded-lg hover:opacity-80"
                            style={{
                              backgroundColor: "var(--bg-surface)",
                              color: "var(--brand-primary-text)",
                            }}
                            title={t("Listen", "Nghe phát âm tiếng Anh")}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {direction === "vi-en" ? (
                        <div
                          className="text-[14.5px] font-bold flex flex-wrap gap-x-1 gap-y-0.5 leading-relaxed"
                          style={{ color: "var(--brand-primary-text)" }}
                        >
                          {evaluation.correctedSentence
                            .split(/\s+/)
                            .map((word, idx) => (
                              <span
                                key={`${word}-${idx}`}
                                onClick={() =>
                                  openVocabLookup(
                                    word,
                                    evaluation.correctedSentence,
                                  )
                                }
                                className="cursor-pointer rounded px-0.5 hover:underline"
                                title={t(
                                  "Click to look up & save",
                                  "Bấm để tra nghĩa & lưu từ",
                                )}
                              >
                                {word}
                              </span>
                            ))}
                        </div>
                      ) : (
                        <div
                          className="text-[14.5px] font-bold leading-relaxed"
                          style={{ color: "var(--brand-primary-text)" }}
                        >
                          {evaluation.correctedSentence}
                        </div>
                      )}
                    </div>

                    {/* Mistakes & Explanations in Vietnamese */}
                    {evaluation.mistakes.length > 0 && (
                      <div className="space-y-2">
                        <div
                          className="text-[11.5px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Why & How to improve", "Góp ý chi tiết")}
                        </div>
                        <div className="space-y-2">
                          {evaluation.mistakes.map((m, i) => (
                            <div
                              key={i}
                              className="p-3 rounded-xl border space-y-1 text-[12.5px]"
                              style={{
                                backgroundColor: "var(--bg-canvas)",
                                borderColor: "var(--border-subtle)",
                              }}
                            >
                              <div className="font-semibold">
                                <span className="line-through opacity-60">
                                  {m.originalText}
                                </span>{" "}
                                →{" "}
                                <span
                                  style={{ color: "var(--status-success-text)" }}
                                >
                                  {m.correction}
                                </span>
                              </div>
                              <div style={{ color: "var(--text-secondary)" }}>
                                {m.explanationVi}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Useful Vocabulary Chips */}
                    {evaluation.suggestedVocabulary.length > 0 && (
                      <div className="space-y-1.5">
                        <div
                          className="text-[11.5px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Save useful words", "Từ vựng hay (bấm để lưu)")}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {evaluation.suggestedVocabulary.map((term) => {
                            const isSaved = savedTerms[term.toLowerCase()];
                            return (
                              <button
                                key={term}
                                type="button"
                                onClick={() =>
                                  openVocabLookup(
                                    term,
                                    evaluation.originalEnglish ||
                                      evaluation.correctedSentence,
                                  )
                                }
                                className="px-2.5 py-1 rounded-full border text-[12px] font-bold inline-flex items-center gap-1 transition"
                                style={{
                                  backgroundColor: isSaved
                                    ? "var(--status-success-soft)"
                                    : "var(--bg-canvas)",
                                  borderColor: isSaved
                                    ? "var(--status-success-text)"
                                    : "var(--border-subtle)",
                                  color: isSaved
                                    ? "var(--status-success-text)"
                                    : "var(--accent-lavender-text)",
                                }}
                              >
                                {isSaved ? (
                                  <Check className="w-3 h-3" />
                                ) : (
                                  <Plus className="w-3 h-3" />
                                )}
                                <span>{term}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Alternative Natural Ways */}
                    {evaluation.alternatives.filter(
                      (a) =>
                        a.trim().toLowerCase() !==
                        evaluation.correctedSentence.trim().toLowerCase(),
                    ).length > 0 && (
                      <div className="space-y-1 text-[12.5px]">
                        <div
                          className="text-[11.5px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Other natural ways", "Cách diễn đạt khác")}
                        </div>
                        <ul
                          className="list-disc pl-4 space-y-0.5"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {evaluation.alternatives
                            .filter(
                              (a) =>
                                a.trim().toLowerCase() !==
                                evaluation.correctedSentence.trim().toLowerCase(),
                            )
                            .slice(0, 2)
                            .map((alt, i) => (
                              <li key={i}>{alt}</li>
                            ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Idle Right Panel (Clean & Calm — Keeps Studio Balanced) */
                  <div className="luma-card p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[12px] font-extrabold uppercase tracking-wider"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {t("Session Status", "Trạng thái phiên học")}
                      </span>
                      {sessionCombo >= 2 && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold"
                          style={{
                            backgroundColor: "var(--accent-warm-soft)",
                            color: "var(--accent-warm-text)",
                          }}
                        >
                          <Flame className="h-3.5 w-3.5" />
                          <span>
                            {sessionCombo} {t("in a row", "câu đúng liên tiếp")}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5 text-[13px]">
                      <div
                        className="flex items-start gap-2.5 rounded-xl p-3 border"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <Sparkles
                          className="h-4 w-4 shrink-0 mt-0.5"
                          style={{ color: "var(--brand-primary-text)" }}
                        />
                        <div style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Write naturally — AI accepts any valid translation and explains errors in Vietnamese.",
                            "Cứ dịch tự nhiên theo ý bạn — AI chấm đúng mọi cách diễn đạt hợp lý và chỉ rõ chỗ cần sửa.",
                          )}
                        </div>
                      </div>

                      <div
                        className="flex items-start gap-2.5 rounded-xl p-3 border"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <Lightbulb
                          className="h-4 w-4 shrink-0 mt-0.5"
                          style={{ color: "var(--accent-warm-text)" }}
                        />
                        <div style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Stuck? Tap Hint for keywords, sentence frame, or switch to Word Bank.",
                            "Bí từ? Bấm Gợi ý để xem từ khóa / khung câu, hoặc bật chế độ Ghép từ cho nhanh.",
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Desktop Keyboard Shortcuts */}
                    <div
                      className="hidden lg:flex items-center justify-between pt-2 border-t text-[11.5px] font-semibold"
                      style={{
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-muted)",
                      }}
                    >
                      <span>
                        <kbd className="rounded border px-1.5 py-0.5 text-[10.5px]">
                          Enter
                        </kbd>{" "}
                        {t("Check / Next", "Kiểm tra / Câu tiếp")}
                      </span>
                      <span>
                        <kbd className="rounded border px-1.5 py-0.5 text-[10.5px]">
                          Ctrl+H
                        </kbd>{" "}
                        {t("Hint", "Gợi ý")}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="luma-card p-8 text-center space-y-2">
              <Languages
                className="w-8 h-8 mx-auto"
                style={{ color: "var(--text-muted)" }}
              />
              <div
                className="text-[13.5px]"
                style={{ color: "var(--text-muted)" }}
              >
                {t("No sentences available yet.", "Chưa có câu luyện dịch nào.")}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* VOCABULARY MEANING & QUICK SAVE POPUP                            */}
      {/* ================================================================ */}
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
                  <div
                    className="text-[13px] mt-0.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {vocabLookup.ipa}
                    {vocabLookup.partOfSpeech
                      ? ` · ${vocabLookup.partOfSpeech}`
                      : ""}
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
              <div
                className="py-6 flex items-center justify-center gap-2 text-[13.5px]"
                style={{ color: "var(--text-secondary)" }}
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t("Looking up meaning...", "Đang tra nghĩa...")}</span>
              </div>
            ) : vocabLookup ? (
              <div className="space-y-3">
                <div
                  className="p-3.5 rounded-xl space-y-1"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  <div
                    className="text-[15px] font-semibold"
                    style={{ color: "var(--brand-primary-text)" }}
                  >
                    {vocabLookup.viMeaning}
                  </div>
                  <div
                    className="text-[13px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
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
                  <span>
                    {t("Add to Vocabulary List", "Thêm vào Sổ tay từ vựng")}
                  </span>
                </button>
              </div>
            ) : (
              <div
                className="text-[13px]"
                style={{ color: "var(--status-error-text)" }}
              >
                {t("Could not look up this word.", "Không tra được nghĩa từ này.")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
