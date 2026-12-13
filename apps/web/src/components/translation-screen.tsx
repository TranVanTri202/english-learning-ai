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
  TranslationGradingMode,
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

type ExactSlotCheck = {
  status: "correct" | "wrong" | "missing";
  displayText: string;
  targetLen: number;
};

type ExactCheckFeedback = {
  matched: boolean;
  correctCount: number;
  totalCount: number;
  slots: ExactSlotCheck[];
  extraWords: string[];
};

function normalizeForExactMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/\bwon['’]t\b/g, "will not")
    .replace(/\bcan['’]t\b/g, "cannot")
    .replace(/\bshan['’]t\b/g, "shall not")
    .replace(/n['’]t\b/g, " not")
    .replace(/['’]re\b/g, " are")
    .replace(/['’]ve\b/g, " have")
    .replace(/['’]ll\b/g, " will")
    .replace(/['’]m\b/g, " am")
    .replace(/\blet['’]s\b/g, "let us")
    .replace(/\b(it|he|she|that|there|here|what|who|where)['’]s\b/g, "$1 is")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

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

function evaluateExactSlots(
  userText: string,
  targetText: string,
): ExactCheckFeedback {
  const normUser = normalizeForExactMatch(userText);
  const normRef = normalizeForExactMatch(targetText);
  const targetTokens = extractOrderedWordTokens(targetText);
  const userTokens = extractOrderedWordTokens(userText);

  if (normUser.length > 0 && normUser === normRef) {
    return {
      matched: true,
      correctCount: targetTokens.length,
      totalCount: targetTokens.length,
      slots: targetTokens.map((tok) => ({
        status: "correct",
        displayText: tok,
        targetLen: tok.length,
      })),
      extraWords: [],
    };
  }

  // Align via LCS on normalized tokens so matched words light up green in place
  // while wrong/missing slots stay hidden (learner fixes them until 100% right!)
  const normU = userTokens.map((w) => normalizeForExactMatch(w));
  const normT = targetTokens.map((w) => normalizeForExactMatch(w));
  const m = normU.length;
  const n = normT.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i]![j] =
        normU[i] && normU[i] === normT[j]
          ? dp[i + 1]![j + 1]! + 1
          : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }

  const matchedTargetIndices = new Set<number>();
  const matchedUserIndices = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (normU[i] && normU[i] === normT[j]) {
      matchedUserIndices.add(i);
      matchedTargetIndices.add(j);
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      i++;
    } else {
      j++;
    }
  }

  const unmatchedUserWords = userTokens.filter(
    (_, idx) => !matchedUserIndices.has(idx),
  );
  let wrongPoolCursor = 0;

  const slots: ExactSlotCheck[] = targetTokens.map((tok, idx) => {
    if (matchedTargetIndices.has(idx)) {
      return {
        status: "correct",
        displayText: tok,
        targetLen: tok.length,
      };
    }
    if (wrongPoolCursor < unmatchedUserWords.length) {
      const wrongWord = unmatchedUserWords[wrongPoolCursor++]!;
      return {
        status: "wrong",
        displayText: wrongWord,
        targetLen: tok.length,
      };
    }
    return {
      status: "missing",
      displayText: "",
      targetLen: tok.length,
    };
  });

  const extraWords = unmatchedUserWords.slice(wrongPoolCursor);

  return {
    matched: false,
    correctCount: matchedTargetIndices.size,
    totalCount: targetTokens.length,
    slots,
    extraWords,
  };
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
  const maxHints = Math.min(3, Math.max(1, Math.round(pool.length * 0.35)));
  return [...pool].sort((a, b) => b.length - a.length).slice(0, maxHints);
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
  const [gradingMode, setGradingMode] =
    useState<TranslationGradingMode>("exact");
  const [inPractice, setInPractice] = useState<boolean>(
    Boolean(initialLessonId),
  );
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

  // Exact mode feedback (no /100 score — retry until 100% right)
  const [exactFeedback, setExactFeedback] = useState<ExactCheckFeedback | null>(
    null,
  );
  // AI mode evaluation (score /100, 4-axis breakdown, mistakes & explanations)
  const [aiEvaluation, setAiEvaluation] =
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

  const typedWordCount = useMemo(
    () => extractOrderedWordTokens(userInput).length,
    [userInput],
  );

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

  const aiDiffSegments = useMemo(() => {
    if (!aiEvaluation || !submittedText.trim()) return [];
    return computeWordDiff(submittedText, aiEvaluation.correctedSentence);
  }, [aiEvaluation, submittedText]);

  const hasAiDiffChanges = useMemo(
    () => aiDiffSegments.some((seg) => seg.type !== "equal"),
    [aiDiffSegments],
  );

  const isPassedCurrent =
    (exactFeedback?.matched === true && userInput.trim() === submittedText) ||
    (aiEvaluation !== null &&
      aiEvaluation.overallScore >= PASS_SCORE &&
      userInput.trim() === submittedText);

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
    setExactFeedback(null);
    setAiEvaluation(null);
  };

  useEffect(() => {
    if (!initialLessonId) return;
    setSourceMode("lesson");
    setLessonId(initialLessonId);
    lastResumedContextRef.current = null;
    resetSentenceState(0);
    setInPractice(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLessonId]);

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
    setExactFeedback(null);
    setAiEvaluation(null);
  }, [contextKey, items]);

  useEffect(() => {
    return () => {
      stopVoiceInput();
    };
  }, []);

  const handleWordBankNextHint = () => {
    if (expectedBankWords.length === 0 || wordBankTokens.length === 0) return;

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

  const invalidateCurrentSource = () => {
    if (sourceMode === "packs") {
      void queryClient.invalidateQueries({ queryKey: ["translation-packs"] });
    } else if (sourceMode === "topics") {
      void queryClient.invalidateQueries({ queryKey: ["translation-topics"] });
    } else {
      void queryClient.invalidateQueries({
        queryKey: ["translation-lesson", lessonId],
      });
    }
  };

  const evaluateMutation = useMutation({
    mutationFn: ({
      itemId,
      text,
      modeOverride,
    }: {
      itemId: string;
      text: string;
      modeOverride?: TranslationGradingMode;
      silentPersist?: boolean;
    }) => {
      const effectiveMode = modeOverride ?? gradingMode;
      return sourceMode === "packs"
        ? apiClient.evaluatePackTranslation({
            packId: activePack?.id ?? "daily-life",
            itemId,
            userTranslation: text,
            direction,
            gradingMode: effectiveMode,
          })
        : sourceMode === "topics"
          ? apiClient.evaluateTopicTranslation({
              itemId,
              userTranslation: text,
              direction,
              gradingMode: effectiveMode,
            })
          : apiClient.evaluateTranslation({
              lessonId,
              sentenceId: itemId,
              userTranslation: text,
              direction,
              gradingMode: effectiveMode,
            });
    },
    onSuccess: (res, variables) => {
      invalidateCurrentSource();
      // When silentPersist is true, exact-mode already rendered its green match UI immediately
      if (variables.silentPersist) {
        return;
      }

      setExactFeedback(null);
      setAiEvaluation(res);
      if (res.overallScore >= PASS_SCORE) {
        playSuccessSound(
          res.overallScore >= 95 && !usedAnswerReveal ? "big" : "normal",
        );
        if (!usedAnswerReveal) {
          recordCorrect({ baseXp: res.overallScore >= 95 ? 20 : 15 });
          setSessionCombo((c) => c + 1);
        }
      } else {
        playErrorSound();
        recordWrong();
        setSessionCombo(0);
      }

      window.setTimeout(() => {
        feedbackRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }, 60);
    },
    onError: (err, variables) => {
      if (variables.silentPersist) return;
      onToast?.(
        err instanceof Error
          ? err.message
          : t(
              "Could not grade translation right now.",
              "Chưa chấm được câu này, bạn thử lại nhé.",
            ),
      );
    },
  });

  const handleSubmitCheck = () => {
    const text = userInput.trim();
    if (!activeItem || !text || evaluateMutation.isPending) return;
    stopVoiceInput();
    setSubmittedText(text);

    // MODE 1: DỊCH SÁT MẪU — No /100 score, instant slot check until 100% right!
    if (gradingMode === "exact" && targetReferenceText) {
      setAiEvaluation(null);
      const check = evaluateExactSlots(text, targetReferenceText);
      setExactFeedback(check);

      if (check.matched) {
        playSuccessSound(!usedAnswerReveal ? "big" : "normal");
        if (!usedAnswerReveal) {
          recordCorrect({ baseXp: 15 });
          setSessionCombo((c) => c + 1);
        }
        // Persist completion (100) silently in PostgreSQL DB
        evaluateMutation.mutate({
          itemId: activeItem.id,
          text,
          modeOverride: "exact",
          silentPersist: true,
        });
      } else {
        playErrorSound();
        recordWrong();
        setSessionCombo(0);
      }

      window.setTimeout(() => {
        feedbackRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }, 40);
      return;
    }

    // MODE 2: AI CHẤM TỰ DO — Full semantic grading + /100 score + Vietnamese explanations
    setExactFeedback(null);
    evaluateMutation.mutate({ itemId: activeItem.id, text, modeOverride: "ai" });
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
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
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
      const createdTopic =
        res[0]?.topic ?? (topicInput.trim() || "Công việc & Văn phòng");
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
    setExactFeedback(null);
    setAiEvaluation(null);
  };

  const handleSwitchGradingMode = (mode: TranslationGradingMode) => {
    if (mode === gradingMode) return;
    setGradingMode(mode);
    setExactFeedback(null);
    setAiEvaluation(null);
    setSubmittedText("");
  };

  const currentTitle =
    sourceMode === "packs" && activePack
      ? `${activePack.cefrLevel} · ${activePack.titleVi}`
      : sourceMode === "topics" && activeTopicGroup
        ? `${activeTopicGroup.cefrLevel} · ${activeTopicGroup.topic}`
        : (translationQuery.data?.lessonTitle ?? t("From lesson", "Từ bài nghe"));

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-24 lg:pb-10 page-enter">
      {/* ================================================================ */}
      {/* VIEW 1: CLEAN HUB — GỌN SẠCH, CHỌN BÀI LÀ VÀO HỌC NGAY           */}
      {/* ================================================================ */}
      {!inPractice ? (
        <>
          {/* Friendly Header with 3D Illustration + Mascot */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-2xl shadow-md ring-2 ring-white/60 dark:ring-white/10">
                <img
                  src="/illustrations/translate-hero.jpg"
                  alt={t("Translation Practice", "Luyện dịch")}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-1">
                <h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-tight leading-tight">
                  {t("Translation Practice", "Luyện dịch Tiếng Anh")}
                </h1>
                <p
                  className="max-w-lg text-[13px] sm:text-[13.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t(
                    "Pick a level, custom AI topic, or listening lesson to start practicing.",
                    "Chọn trình độ, chủ đề AI hoặc bài nghe để bắt đầu luyện dịch ngay.",
                  )}
                </p>
              </div>
            </div>

            <div className="hidden lg:flex shrink-0 items-end -mb-4 pointer-events-none select-none">
              <LumaRobotMascot variant="translation" className="h-28 w-48" />
            </div>
          </div>

          {/* 3 Clean Source Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSourceMode("packs")}
              className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-bold inline-flex items-center gap-1.5 transition ${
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
              <span>{t("By Level (A1–C2)", "Theo trình độ")}</span>
            </button>

            <button
              type="button"
              onClick={() => setSourceMode("topics")}
              className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-bold inline-flex items-center gap-1.5 transition ${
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
              <span>{t("AI Topic Creator", "AI tạo chủ đề")}</span>
              {topicGroups.length > 0 && (
                <span className="ml-0.5 rounded-full bg-white/20 px-1.5 py-0.2 text-[10.5px]">
                  {topicGroups.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSourceMode("lesson")}
              className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-bold inline-flex items-center gap-1.5 transition ${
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
                            "Creates a cohesive 5-sentence short story so you translate in full context.",
                            "Tạo 1 đoạn văn 5 câu liền mạch để bạn luyện dịch có ngữ cảnh.",
                          )
                        : t(
                            "Creates 10 practical standalone sentences at your chosen level.",
                            "Tạo 10 câu giao tiếp thực tế đúng trình độ bạn chọn.",
                          )}
                    </p>
                  </div>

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

              {topicGroups.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-[13.5px] font-extrabold">
                      {t("Your saved AI topics", "Bộ bài AI đã tạo")}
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
                              {t("sentences done", "câu đã xong")} ({pct}%)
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
        /* VIEW 2: PHÒNG LUYỆN DỊCH CĂN GIỮA TUYỆT ĐỐI (MAX-W-2XL)          */
        /* ================================================================ */
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Compact Top Navigation Bar */}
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
                className="hidden sm:block flex-1 truncate px-2 text-center text-[14.5px] font-extrabold"
                style={{ color: "var(--brand-primary-text)" }}
              >
                {currentTitle}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleDirection}
                  className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[11.5px] font-bold transition hover:opacity-85"
                  title={t("Switch translation direction", "Đảo chiều dịch")}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 opacity-80" />
                  <span>{direction === "vi-en" ? "Việt → Anh" : "Anh → Việt"}</span>
                </button>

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

          {/* Slim Progress Bar + Inline Combo Pill */}
          <div className="flex items-center gap-2.5">
            <div
              className="h-2 flex-1 rounded-full overflow-hidden"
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
              {completedCount}/{items.length}
            </span>
            {sessionCombo >= 2 && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{
                  backgroundColor: "var(--accent-warm-soft)",
                  color: "var(--accent-warm-text)",
                }}
              >
                <Flame className="h-3 w-3" />
                <span>{sessionCombo}</span>
              </span>
            )}
          </div>

          {/* 2 Illustrated 3D Mode Cards (Exact Match vs AI Coach) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleSwitchGradingMode("exact")}
              className="rounded-2xl border p-2.5 sm:p-3 text-left flex items-center gap-2.5 sm:gap-3 transition"
              style={{
                backgroundColor:
                  gradingMode === "exact"
                    ? "var(--brand-primary-soft)"
                    : "var(--bg-surface)",
                borderColor:
                  gradingMode === "exact"
                    ? "var(--brand-primary-action)"
                    : "var(--border-subtle)",
              }}
            >
              <img
                src="/illustrations/translate-exact.jpg"
                alt={t("Exact Match", "Dịch sát mẫu")}
                className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <div className="min-w-0">
                <div
                  className="text-[12.5px] sm:text-[13.5px] font-extrabold leading-tight truncate"
                  style={{
                    color:
                      gradingMode === "exact"
                        ? "var(--brand-primary-text)"
                        : "var(--text-primary)",
                  }}
                >
                  {t("Exact Match", "Dịch sát mẫu")}
                </div>
                <div
                  className="hidden sm:block text-[11px] mt-0.5 truncate"
                  style={{ color: "var(--text-muted)" }}
                >
                  {t("Check each word until right", "Luyện khớp từng từ đến khi đúng")}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchGradingMode("ai")}
              className="rounded-2xl border p-2.5 sm:p-3 text-left flex items-center gap-2.5 sm:gap-3 transition"
              style={{
                backgroundColor:
                  gradingMode === "ai"
                    ? "var(--accent-lavender-soft)"
                    : "var(--bg-surface)",
                borderColor:
                  gradingMode === "ai"
                    ? "var(--accent-lavender-text)"
                    : "var(--border-subtle)",
              }}
            >
              <img
                src="/illustrations/translate-ai.jpg"
                alt={t("AI Grading", "AI chấm tự do")}
                className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <div className="min-w-0">
                <div
                  className="text-[12.5px] sm:text-[13.5px] font-extrabold leading-tight truncate"
                  style={{
                    color:
                      gradingMode === "ai"
                        ? "var(--accent-lavender-text)"
                        : "var(--text-primary)",
                  }}
                >
                  {t("AI Free Grade", "AI chấm tự do")}
                </div>
                <div
                  className="hidden sm:block text-[11px] mt-0.5 truncate"
                  style={{ color: "var(--text-muted)" }}
                >
                  {t("Score & grammar feedback", "Chấm điểm & sửa ngữ pháp chi tiết")}
                </div>
              </div>
            </button>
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
                        label: t(`To do (${todoCount})`, `Chưa xong (${todoCount})`),
                      },
                      {
                        key: "done",
                        label: t(`Done (${completedCount})`, `Đã xong (${completedCount})`),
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
                    : t("No completed sentences yet.", "Chưa có câu nào hoàn thành.")}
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
                        title={`${idx + 1}. ${item?.viPrompt ?? ""}`}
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

          {/* Main Centered Exercise Card */}
          {(sourceMode === "packs" && packsQuery.isLoading) ||
          (sourceMode === "topics" && topicsQuery.isLoading) ||
          (sourceMode === "lesson" && translationQuery.isLoading) ? (
            <div className="luma-card p-8 text-center text-[14px]">
              {t("Loading translation exercises...", "Đang tải bài tập dịch...")}
            </div>
          ) : activeItem ? (
            <div className="luma-card p-4 sm:p-6 space-y-4">
              {/* Source Sentence Hero */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-[12px] font-bold"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {direction === "vi-en"
                      ? t("Translate into English", "Dịch câu sau sang tiếng Anh")
                      : t(
                          "Translate into Vietnamese",
                          "Dịch câu sau sang tiếng Việt",
                        )}
                  </span>

                  <div className="flex items-center gap-2">
                    {gradingMode === "exact" && expectedBankWords.length > 0 && (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        {expectedBankWords.length}{" "}
                        {direction === "vi-en"
                          ? t("English words", "từ tiếng Anh")
                          : t("Vietnamese words", "từ tiếng Việt")}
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
                        title={t("Listen", "Nghe phát âm tiếng Anh")}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className="rounded-2xl p-4 sm:p-5 border"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="text-[18px] sm:text-[21px] font-extrabold leading-snug tracking-tight">
                    {direction === "en-vi" ? (
                      <div className="flex flex-wrap gap-x-1.5 gap-y-0.5">
                        {sourcePromptText.split(/\s+/).map((w, i) => (
                          <span
                            key={`${w}-${i}`}
                            onClick={() => openVocabLookup(w, sourcePromptText)}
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

                  {/* Exact Mode Visual Word-Count Slots (Shows count & rhythm without spoiling letters) */}
                  {gradingMode === "exact" &&
                    expectedBankWords.length > 0 &&
                    !exactFeedback && (
                      <div className="mt-3 pt-3 border-t flex flex-wrap items-center gap-1.5" style={{ borderColor: "var(--border-subtle)" }}>
                        {expectedBankWords.map((word, idx) => {
                          const filled = idx < typedWordCount;
                          const pillWidth = Math.min(
                            Math.max(word.length * 7 + 12, 24),
                            68,
                          );
                          return (
                            <span
                              key={idx}
                              className="inline-block h-2 rounded-full transition-all duration-200"
                              style={{
                                width: `${pillWidth}px`,
                                backgroundColor: filled
                                  ? "var(--brand-primary-action)"
                                  : "var(--border-subtle)",
                                opacity: filled ? 0.9 : 0.75,
                              }}
                              title={`${t("Word", "Từ")} ${idx + 1}: ${word.length} ${t("letters", "ký tự")}`}
                            />
                          );
                        })}
                        <span
                          className="ml-auto text-[11px] font-bold"
                          style={{
                            color:
                              typedWordCount === expectedBankWords.length
                                ? "var(--status-success-text)"
                                : "var(--text-muted)",
                          }}
                        >
                          {typedWordCount}/{expectedBankWords.length}{" "}
                          {t("words", "từ")}
                        </span>
                      </div>
                    )}
                </div>
              </div>

              {/* Progressive Hint + Input Mode Toolbar */}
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
                        <span>{t("Fill next word", "Điền giúp 1 từ")}</span>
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
                            ? t("Hint (Keywords)", "Gợi ý (Từ khóa)")
                            : hintLevel === 1
                              ? t("More hint (Frame)", "Gợi ý thêm (Khung câu)")
                              : hintLevel === 2
                                ? t("Show sample answer", "Xem đáp án mẫu")
                                : t("Hide hints", "Ẩn gợi ý")}
                        </span>
                      </button>
                    )}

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

                  {inputMode === "typing" && hintLevel > 0 && (
                    <div
                      className="rounded-2xl border p-3 sm:p-3.5 space-y-2.5 text-[12.5px]"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="space-y-1.5">
                        <div
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t(
                            "Keywords (tap to insert)",
                            "Từ khóa gợi ý (bấm để chèn)",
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
                              {t("Sample answer", "Đáp án mẫu")}
                            </div>
                            <div className="text-[13.5px] font-bold">
                              {targetReferenceText}
                            </div>
                          </div>
                          {activeItem.referenceEn && (
                            <button
                              type="button"
                              onClick={() => speakText(activeItem.referenceEn!)}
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
                        if (isPassedCurrent && nextTargetIdx !== null) {
                          resetSentenceState(nextTargetIdx);
                          return;
                        }
                        handleSubmitCheck();
                      }
                    }}
                    placeholder={
                      direction === "vi-en"
                        ? t(
                            "Type your English translation... (Press Enter to check)",
                            "Nhập câu tiếng Anh của bạn... (Nhấn Enter để kiểm tra)",
                          )
                        : t(
                            "Type your Vietnamese translation... (Press Enter to check)",
                            "Nhập câu tiếng Việt của bạn... (Nhấn Enter để kiểm tra)",
                          )
                    }
                    className="w-full rounded-2xl border bg-white/95 dark:bg-slate-900/60 p-4 pb-11 text-[15.5px] leading-relaxed shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                    style={{
                      borderColor: isPassedCurrent
                        ? "var(--status-success-text)"
                        : exactFeedback && !exactFeedback.matched
                          ? "var(--status-error-text)"
                          : aiEvaluation && aiEvaluation.overallScore < PASS_SCORE
                            ? "var(--accent-warm-text)"
                            : "var(--border-subtle)",
                    }}
                  />

                  <div className="absolute bottom-2.5 left-3.5 right-3 flex items-center justify-between gap-2">
                    <span
                      className="text-[11.5px] font-semibold"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {gradingMode === "exact" && expectedBankWords.length > 0
                        ? `${typedWordCount}/${expectedBankWords.length} ${t("words", "từ")}`
                        : `${typedWordCount} ${t("words", "từ")}`}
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
                <div className="space-y-3">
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
                  {isPassedCurrent ? (
                    <>
                      {nextTargetIdx !== null ? (
                        <button
                          type="button"
                          onClick={() => resetSentenceState(nextTargetIdx)}
                          className="btn-accent flex-1 sm:flex-none min-h-[44px] px-6 py-2.5 rounded-xl font-bold text-[14px] inline-flex items-center justify-center gap-1.5"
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
                          <span>
                            {t("Done! Pick Next Set", "Xong bộ bài · Chọn bài khác")}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setExactFeedback(null);
                          setAiEvaluation(null);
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
                      disabled={!userInput.trim() || evaluateMutation.isPending}
                      onClick={handleSubmitCheck}
                      className="btn-accent flex-1 sm:flex-none min-h-[44px] px-6 py-2.5 rounded-xl font-bold text-[14px] inline-flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                    >
                      {evaluateMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t("Checking...", "Đang chấm AI...")}</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>
                            {exactFeedback || aiEvaluation
                              ? t("Check Again", "Kiểm tra lại")
                              : t("Check", "Kiểm tra")}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={prevTargetIdx === null}
                    onClick={() =>
                      prevTargetIdx !== null && resetSentenceState(prevTargetIdx)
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
                      nextTargetIdx !== null && resetSentenceState(nextTargetIdx)
                    }
                    className="min-h-[44px] px-3.5 rounded-xl border font-bold text-[12.5px] inline-flex items-center gap-1 disabled:opacity-35 transition hover:opacity-80"
                    style={{
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                    title={t("Skip / Next sentence", "Qua câu sau")}
                  >
                    <span>{t("Skip", "Bỏ qua")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* ========================================================== */}
              {/* INLINE FEEDBACK AREA (APPEARS RIGHT BELOW ONLY AFTER CHECK) */}
              {/* ========================================================== */}
              <div ref={feedbackRef}>
                {/* CASE A: DỊCH SÁT MẪU FEEDBACK (NO /100 SCORE — CHECK UNTIL RIGHT) */}
                {exactFeedback && (
                  <div
                    className="rounded-2xl border-2 p-4 space-y-3"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: exactFeedback.matched
                        ? "var(--status-success-text)"
                        : "var(--status-error-text)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {exactFeedback.matched ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-extrabold"
                          style={{
                            backgroundColor: "var(--status-success-soft)",
                            color: "var(--status-success-text)",
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {t(
                              "Exact match! Well done!",
                              "Chính xác hoàn toàn!",
                            )}
                          </span>
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-extrabold"
                          style={{
                            backgroundColor: "var(--status-error-soft)",
                            color: "var(--status-error-text)",
                          }}
                        >
                          <X className="h-4 w-4" />
                          <span>
                            {t(
                              `Matched ${exactFeedback.correctCount}/${exactFeedback.totalCount} words — fix the red slots & try again!`,
                              `Đúng ${exactFeedback.correctCount}/${exactFeedback.totalCount} từ — sửa chỗ bôi đỏ rồi kiểm tra lại nhé!`,
                            )}
                          </span>
                        </span>
                      )}

                      {exactFeedback.matched && activeItem.referenceEn && (
                        <button
                          type="button"
                          onClick={() => speakText(activeItem.referenceEn!)}
                          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-bold transition hover:opacity-80"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{t("Listen", "Nghe câu")}</span>
                        </button>
                      )}
                    </div>

                    {usedAnswerReveal && exactFeedback.matched && (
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
                            "Sample answer was viewed — tap Retry to type it from memory!",
                            "Bạn đã xem đáp án mẫu — bấm Dịch lại để tự nhớ không cần gợi ý nhé!",
                          )}
                        </span>
                      </div>
                    )}

                    {/* Slot-by-slot progress chips */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[14px]">
                      {exactFeedback.slots.map((slot, idx) =>
                        slot.status === "correct" ? (
                          <span
                            key={idx}
                            onClick={() =>
                              exactFeedback.matched &&
                              direction === "vi-en" &&
                              openVocabLookup(
                                slot.displayText,
                                targetReferenceText,
                              )
                            }
                            className={`rounded-lg px-2 py-1 font-bold ${
                              exactFeedback.matched && direction === "vi-en"
                                ? "cursor-pointer hover:underline"
                                : ""
                            }`}
                            style={{
                              backgroundColor: "var(--status-success-soft)",
                              color: "var(--status-success-text)",
                            }}
                          >
                            {slot.displayText}
                          </span>
                        ) : slot.status === "wrong" ? (
                          <span
                            key={idx}
                            className="rounded-lg px-2 py-1 font-bold line-through"
                            style={{
                              backgroundColor: "var(--status-error-soft)",
                              color: "var(--status-error-text)",
                            }}
                            title={t("Wrong word at this spot", "Từ này chưa khớp câu mẫu")}
                          >
                            {slot.displayText}
                          </span>
                        ) : (
                          <span
                            key={idx}
                            className="rounded-lg border-2 border-dashed px-2.5 py-1 text-[12px] font-bold"
                            style={{
                              borderColor: "var(--status-error-text)",
                              color: "var(--status-error-text)",
                              opacity: 0.75,
                            }}
                            title={t("Missing word", "Còn thiếu 1 từ ở vị trí này")}
                          >
                            {"_".repeat(Math.min(Math.max(slot.targetLen, 2), 6))}
                          </span>
                        ),
                      )}
                      {exactFeedback.extraWords.map((extra, idx) => (
                        <span
                          key={`extra-${idx}`}
                          className="rounded-lg px-2 py-1 text-[13px] font-bold line-through opacity-80"
                          style={{
                            backgroundColor: "var(--status-error-soft)",
                            color: "var(--status-error-text)",
                          }}
                          title={t("Extra word", "Từ dư so với câu mẫu")}
                        >
                          {extra}
                        </span>
                      ))}
                    </div>

                    {exactFeedback.matched && direction === "vi-en" && (
                      <div
                        className="text-[11.5px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {t(
                          "Tip: Tap any green English word above to look up & save it.",
                          "Mẹo: Bấm vào bất kỳ từ tiếng Anh màu xanh nào ở trên để tra nghĩa & lưu vào Sổ tay.",
                        )}
                      </div>
                    )}

                    {/* Optional switch to AI if learner phrased it differently */}
                    {!exactFeedback.matched && (
                      <div
                        className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-2"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <span
                          className="text-[12px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t(
                            "Phrased it another valid way?",
                            "Bạn dịch theo cách khác vẫn đúng nghĩa?",
                          )}
                        </span>
                        <button
                          type="button"
                          disabled={evaluateMutation.isPending}
                          onClick={() =>
                            evaluateMutation.mutate({
                              itemId: activeItem.id,
                              text: submittedText,
                              modeOverride: "ai",
                            })
                          }
                          className="px-3 py-1.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 transition hover:opacity-90 disabled:opacity-50"
                          style={{
                            backgroundColor: "var(--accent-lavender-soft)",
                            color: "var(--accent-lavender-text)",
                          }}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{t("Ask AI to grade", "Nhờ AI chấm câu này")}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* CASE B: AI CHẤM TỰ DO FEEDBACK (SCORE /100 + 4 AXES + EXPLANATION) */}
                {aiEvaluation && (
                  <div
                    className="rounded-2xl border-2 p-4 sm:p-5 space-y-4"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor:
                        aiEvaluation.overallScore >= PASS_SCORE
                          ? "var(--status-success-text)"
                          : "var(--accent-warm-text)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-extrabold"
                        style={
                          aiEvaluation.overallScore >= PASS_SCORE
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
                        {aiEvaluation.overallScore >= PASS_SCORE ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {aiEvaluation.overallScore >= 95
                                ? t("Excellent!", "Xuất sắc!")
                                : t("Passed", "Đạt yêu cầu")}
                            </span>
                          </>
                        ) : (
                          <>
                            <Lightbulb className="w-4 h-4" />
                            <span>{t("Needs revision", "Cần chỉnh nhẹ")}</span>
                          </>
                        )}
                      </span>

                      <div className="text-right">
                        <span
                          className="text-[22px] font-black tracking-tight"
                          style={{
                            color:
                              aiEvaluation.overallScore >= PASS_SCORE
                                ? "var(--status-success-text)"
                                : "var(--accent-warm-text)",
                          }}
                        >
                          {aiEvaluation.overallScore}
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
                            "Sample answer was viewed — not counted toward Combo.",
                            "Bạn đã xem đáp án mẫu (không cộng Combo).",
                          )}
                        </span>
                      </div>
                    )}

                    {/* Inline Word Diff */}
                    {hasAiDiffChanges && (
                      <div
                        className="rounded-xl p-3 border space-y-1.5"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Comparison", "So sánh từng từ")}
                        </div>
                        <div className="flex flex-wrap gap-x-1 gap-y-1 text-[13.5px] leading-relaxed">
                          {aiDiffSegments.map((seg, i) =>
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
                    )}

                    {/* 4-Axis Score Breakdown */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          {
                            label: t("Meaning", "Ngữ nghĩa"),
                            value: aiEvaluation.dimensions.semantic,
                          },
                          {
                            label: t("Grammar", "Ngữ pháp"),
                            value: aiEvaluation.dimensions.grammar,
                          },
                          {
                            label: t("Vocabulary", "Từ vựng"),
                            value: aiEvaluation.dimensions.vocabulary,
                          },
                          {
                            label: t("Naturalness", "Tự nhiên"),
                            value: aiEvaluation.dimensions.naturalness,
                          },
                        ] as const
                      ).map((axis) => (
                        <div
                          key={axis.label}
                          className="rounded-xl p-2.5 border space-y-1"
                          style={{
                            backgroundColor: "var(--bg-surface)",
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
                            : t(
                                "Natural Vietnamese",
                                "Bản dịch tiếng Việt tự nhiên",
                              )}
                        </span>
                        {(direction === "vi-en" ||
                          aiEvaluation.originalEnglish) && (
                          <button
                            type="button"
                            onClick={() =>
                              speakText(
                                direction === "vi-en"
                                  ? aiEvaluation.correctedSentence
                                  : aiEvaluation.originalEnglish,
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
                          {aiEvaluation.correctedSentence
                            .split(/\s+/)
                            .map((word, idx) => (
                              <span
                                key={`${word}-${idx}`}
                                onClick={() =>
                                  openVocabLookup(
                                    word,
                                    aiEvaluation.correctedSentence,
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
                          {aiEvaluation.correctedSentence}
                        </div>
                      )}
                    </div>

                    {/* Mistakes & Explanations in Vietnamese */}
                    {aiEvaluation.mistakes.length > 0 && (
                      <div className="space-y-2">
                        <div
                          className="text-[11.5px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Detailed feedback", "Góp ý chi tiết")}
                        </div>
                        <div className="space-y-2">
                          {aiEvaluation.mistakes.map((m, i) => (
                            <div
                              key={i}
                              className="p-3 rounded-xl border space-y-1 text-[12.5px]"
                              style={{
                                backgroundColor: "var(--bg-surface)",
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
                    {aiEvaluation.suggestedVocabulary.length > 0 && (
                      <div className="space-y-1.5">
                        <div
                          className="text-[11.5px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Save useful words", "Từ vựng hay (bấm để lưu)")}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {aiEvaluation.suggestedVocabulary.map((term) => {
                            const isSaved = savedTerms[term.toLowerCase()];
                            return (
                              <button
                                key={term}
                                type="button"
                                onClick={() =>
                                  openVocabLookup(
                                    term,
                                    aiEvaluation.originalEnglish ||
                                      aiEvaluation.correctedSentence,
                                  )
                                }
                                className="px-2.5 py-1 rounded-full border text-[12px] font-bold inline-flex items-center gap-1 transition"
                                style={{
                                  backgroundColor: isSaved
                                    ? "var(--status-success-soft)"
                                    : "var(--bg-surface)",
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
                    {aiEvaluation.alternatives.filter(
                      (a) =>
                        a.trim().toLowerCase() !==
                        aiEvaluation.correctedSentence.trim().toLowerCase(),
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
                          {aiEvaluation.alternatives
                            .filter(
                              (a) =>
                                a.trim().toLowerCase() !==
                                aiEvaluation.correctedSentence
                                  .trim()
                                  .toLowerCase(),
                            )
                            .slice(0, 2)
                            .map((alt, i) => (
                              <li key={i}>{alt}</li>
                            ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="luma-card p-8 text-center space-y-2">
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
