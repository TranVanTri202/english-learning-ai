"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  Flame,
  Keyboard,
  Languages,
  Lightbulb,
  List,
  Loader2,
  Mic,
  MicOff,
  Play,
  Plus,
  Puzzle,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from "lucide-react";
import type {
  CefrLevel,
  TopicTranslationItemDto,
  TranslationEvaluationResultDto,
  TranslationGradingMode,
  VocabularyLookupResponseDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { LumaRobotMascot, ThemeMascotImage } from "@/components/luma-mascot";
import { useUiStore } from "@/stores/ui-store";
import { useGamificationStore } from "@/stores/gamification-store";

interface TranslationScreenProps {
  t: (en: string, vi: string) => string;
  defaultLevel?: CefrLevel;
  initialLessonTopic?: string | null;
  initialLessonLevel?: CefrLevel | null;
  onToast?: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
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

const CEFR_LEVELS: Array<{
  level: CefrLevel;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  icon: string;
  badgeBg: string;
  badgeColor: string;
}> = [
  {
    level: "A1",
    nameVi: "Sơ cấp",
    nameEn: "Beginner",
    descVi: "Câu đơn, giới thiệu, cấu trúc cơ bản",
    descEn: "Simple sentences, introductions, basic structures",
    icon: "/illustrations/cefr-a1.jpg",
    badgeBg: "var(--brand-primary-soft)",
    badgeColor: "var(--brand-primary-text)",
  },
  {
    level: "A2",
    nameVi: "Cơ bản",
    nameEn: "Elementary",
    descVi: "Giao tiếp thường ngày, câu hỏi",
    descEn: "Everyday communication & common questions",
    icon: "/illustrations/cefr-a2.jpg",
    badgeBg: "rgba(56, 189, 248, 0.16)",
    badgeColor: "#0284C7",
  },
  {
    level: "B1",
    nameVi: "Trung cấp",
    nameEn: "Intermediate",
    descVi: "Diễn đạt ý kiến, kể chuyện, công việc",
    descEn: "Expressing opinions, storytelling, workplace",
    icon: "/illustrations/cefr-b1.jpg",
    badgeBg: "var(--accent-lavender-soft)",
    badgeColor: "var(--accent-lavender-text)",
  },
  {
    level: "B2",
    nameVi: "Trung cao cấp",
    nameEn: "Upper-Intermediate",
    descVi: "Câu phức, diễn đạt chi tiết",
    descEn: "Complex clauses & detailed explanations",
    icon: "/illustrations/cefr-b2.jpg",
    badgeBg: "var(--accent-warm-soft)",
    badgeColor: "var(--accent-warm-text)",
  },
  {
    level: "C1",
    nameVi: "Cao cấp",
    nameEn: "Advanced",
    descVi: "Lập luận, phân tích, diễn đạt linh hoạt",
    descEn: "Argumentation, analysis, flexible phrasing",
    icon: "/illustrations/cefr-c1.jpg",
    badgeBg: "rgba(244, 63, 94, 0.14)",
    badgeColor: "#E11D48",
  },
  {
    level: "C2",
    nameVi: "Thành thạo",
    nameEn: "Proficiency",
    descVi: "Sắc thái ngôn ngữ, diễn đạt chuyên sâu",
    descEn: "Subtle nuance & native-level expression",
    icon: "/illustrations/cefr-c2.jpg",
    badgeBg: "rgba(139, 92, 246, 0.16)",
    badgeColor: "#7C3AED",
  },
];

const PRESET_TOPICS = [
  { emoji: "💼", vi: "Công việc", en: "Work & Office" },
  { emoji: "✈️", vi: "Du lịch", en: "Travel" },
  { emoji: "💻", vi: "Công nghệ", en: "Technology" },
  { emoji: "💬", vi: "Giao tiếp", en: "Daily Conversation" },
  { emoji: "📈", vi: "Kinh doanh", en: "Business" },
  { emoji: "🎓", vi: "Học tập", en: "Study & Education" },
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

function expandEnglishContractions(text: string): string {
  return text
    .replace(/\bi'm\b/gi, "i am")
    .replace(/\bit's\b/gi, "it is")
    .replace(/\bthat's\b/gi, "that is")
    .replace(/\bthere's\b/gi, "there is")
    .replace(/\bhe's\b/gi, "he is")
    .replace(/\bshe's\b/gi, "she is")
    .replace(/\bwe're\b/gi, "we are")
    .replace(/\byou're\b/gi, "you are")
    .replace(/\bthey're\b/gi, "they are")
    .replace(/\bdon't\b/gi, "do not")
    .replace(/\bdoesn't\b/gi, "does not")
    .replace(/\bdidn't\b/gi, "did not")
    .replace(/\bisn't\b/gi, "is not")
    .replace(/\baren't\b/gi, "are not")
    .replace(/\bwasn't\b/gi, "was not")
    .replace(/\bweren't\b/gi, "were not")
    .replace(/\bcan't\b/gi, "cannot")
    .replace(/\bcouldn't\b/gi, "could not")
    .replace(/\bwon't\b/gi, "will not")
    .replace(/\bwouldn't\b/gi, "would not")
    .replace(/\bshouldn't\b/gi, "should not")
    .replace(/\bi'll\b/gi, "i will")
    .replace(/\bi've\b/gi, "i have")
    .replace(/\bi'd\b/gi, "i would")
    .replace(/\blet's\b/gi, "let us");
}

function evaluateExactSlots(
  userText: string,
  targetText: string,
): ExactCheckFeedback {
  const normUser = normalizeForExactMatch(expandEnglishContractions(userText));
  const normRef = normalizeForExactMatch(expandEnglishContractions(targetText));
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

function buildKeywordHints(targetText: string): string[] {
  const rawWords = targetText
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ""))
    .filter((w) => w.length >= 2 && /[\p{L}\p{N}]/u.test(w));
  const stopSet = EN_STOP_WORDS;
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
    .map((w) => w.replace(/^["""'‘’([]+|["""'‘’)\],.?!;:]+$/g, ""))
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
  defaultLevel = "A2",
  initialLessonTopic = null,
  initialLessonLevel = null,
  onToast,
  onFocusModeChange,
}: TranslationScreenProps) {
  const queryClient = useQueryClient();
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);
  const darkMode = useUiStore((s) => s.darkMode);

  const [view, setView] = useState<"hub" | "pattern-levels" | "ai-setup" | "practice">("hub");

  useEffect(() => {
    onFocusModeChange?.(view === "practice");
    return () => onFocusModeChange?.(false);
  }, [view, onFocusModeChange]);
  const [sourceMode, setSourceMode] = useState<"packs" | "topics">("packs");
  const [gradingMode, setGradingMode] =
    useState<TranslationGradingMode>("exact");
  const inPractice = view === "practice";
  const [showQuestionJump, setShowQuestionJump] = useState(false);
  const [jumpVisibleCount, setJumpVisibleCount] = useState(10);

  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(defaultLevel);
  const [topicInput, setTopicInput] = useState("Công việc");
  const [topicGenMode, setTopicGenMode] = useState<
    "sentences" | "paragraph" | "dialogue"
  >("sentences");
  const [topicGenCount, setTopicGenCount] = useState<5 | 10 | 15>(10);
  const [mobileAiOpen, setMobileAiOpen] = useState(false);
  const [activeTopicGroupKey, setActiveTopicGroupKey] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (initialLessonTopic && initialLessonTopic.trim()) {
      setTopicInput(initialLessonTopic.trim());
      if (initialLessonLevel) {
        setSelectedLevel(initialLessonLevel);
      }
      setMobileAiOpen(true);
      setView("hub");
    }
  }, [initialLessonTopic, initialLessonLevel]);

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
    return (activeTopicGroup?.items ?? []).map((i) => ({
      id: i.id,
      viPrompt: i.viPrompt,
      referenceEn: i.referenceEn,
      cefrLevel: i.cefrLevel,
      lastScore: i.lastScore,
      topicLabel: i.topic,
    }));
  }, [sourceMode, activePack, activeTopicGroup]);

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

  const sourcePromptText = activeItem ? activeItem.viPrompt : "";
  const targetReferenceText = activeItem ? (activeItem.referenceEn ?? "") : "";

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
    return buildShuffledWordBank(targetReferenceText, `${activeItem.id}:vi-en`).map((tok) => ({
      ...tok,
      text: /^I('m|'ll|'ve|'d)?$/.test(tok.text) ? tok.text : tok.text.toLowerCase(),
    }));
  }, [activeItem, targetReferenceText]);

  const keywordHints = useMemo(() => {
    if (!targetReferenceText) return [];
    return buildKeywordHints(targetReferenceText);
  }, [targetReferenceText]);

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
      } else if (e.altKey && (e.key.toLowerCase() === "l" || e.key.toLowerCase() === "r") && targetReferenceText) {
        e.preventDefault();
        speakText(targetReferenceText);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inPractice, inputMode, selectedBankIds, expectedBankWords, wordBankTokens, targetReferenceText]);

  const invalidateCurrentSource = () => {
    if (sourceMode === "packs") {
      void queryClient.invalidateQueries({ queryKey: ["translation-packs"] });
    } else {
      void queryClient.invalidateQueries({ queryKey: ["translation-topics"] });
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
            direction: "vi-en",
            gradingMode: effectiveMode,
          })
        : apiClient.evaluateTopicTranslation({
            itemId,
            userTranslation: text,
            direction: "vi-en",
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
          block: "center",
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
          // Persist completion (100) silently in PostgreSQL DB only when solved from memory
          evaluateMutation.mutate({
            itemId: activeItem.id,
            text,
            modeOverride: "exact",
            silentPersist: true,
          });
        }
      } else {
        playErrorSound();
        recordWrong();
        setSessionCombo(0);
      }

      window.setTimeout(() => {
        feedbackRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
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
      rec.lang = "en-US";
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
        topic: topicInput.trim() || "Công việc",
        cefrLevel: selectedLevel,
        count: topicGenCount,
        mode: topicGenMode,
      }),
    onSuccess: async (res) => {
      const createdTopic = res[0]?.topic ?? (topicInput.trim() || "Công việc");
      const isCohesive =
        topicGenMode === "paragraph" || topicGenMode === "dialogue";
      const targetKey = `${isCohesive ? "para" : "sent"}::${createdTopic}`;
      await queryClient.invalidateQueries({ queryKey: ["translation-topics"] });
      setSourceMode("topics");
      setGradingMode("ai");
      setActiveTopicGroupKey(targetKey);
      lastResumedContextRef.current = null;
      resetSentenceState(0);
      setItemFilter("all");
      setView("practice");
      onToast?.(
        topicGenMode === "dialogue"
          ? t(
              `Generated a ${res.length}-turn dialogue!`,
              `Đã tạo bài hội thoại ${res.length} lượt nói!`,
            )
          : topicGenMode === "paragraph"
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
      : activeTopicGroup
        ? `${activeTopicGroup.cefrLevel} · ${activeTopicGroup.topic}`
        : t("AI Topic Creator", "AI tạo chủ đề");

  return (
    <div className="w-full space-y-5 pb-24 lg:pb-10 page-enter">
      {/* ================================================================ */}
      {/* VIEW 1: MÀN HÌNH CHÍNH — CHỌN 1 TRONG 2 LUỒNG LUYỆN DỊCH         */}
      {/* ================================================================ */}
      {view === "hub" ? (
        (() => {
          const allPackItems = (packsQuery.data ?? []).flatMap((p) => p.items);
          const allTopicItems = topicsQuery.data ?? [];
          const allTransItems = [...allPackItems, ...allTopicItems];
          const passedTransCount = allTransItems.filter(
            (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
          ).length;
          const totalTransCount = allTransItems.length;
          const overallTransPct =
            totalTransCount > 0
              ? Math.round((passedTransCount / totalTransCount) * 100)
              : 0;
          const scoredTransItems = allTransItems.filter((i) => i.lastScore !== null);
          const avgTransScore =
            scoredTransItems.length > 0
              ? Math.round(
                  scoredTransItems.reduce((acc, i) => acc + (i.lastScore ?? 0), 0) /
                    scoredTransItems.length,
                )
              : 0;
          const totalSetsCount = (packsQuery.data?.length ?? 6) + topicGroups.length;

          const openLevelPack = (level: CefrLevel) => {
            const pack = packsQuery.data?.find((p) => p.cefrLevel === level);
            setSourceMode("packs");
            setGradingMode("exact");
            setSelectedLevel(level);
            const firstTodo =
              pack?.items.findIndex(
                (i) => i.lastScore === null || i.lastScore < PASS_SCORE,
              ) ?? 0;
            lastResumedContextRef.current = `packs:${level}`;
            resetSentenceState(firstTodo >= 0 ? firstTodo : 0);
            setItemFilter("all");
            setShowQuestionJump(false);
            setView("practice");
          };

          const activeLevelMeta =
            CEFR_LEVELS.find((c) => c.level === (activePack?.cefrLevel ?? selectedLevel)) ??
            CEFR_LEVELS[0]!;
          const activePackTotal = activePack?.items.length ?? 0;
          const activePackDone =
            activePack?.items.filter(
              (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
            ).length ?? 0;
          const activePackPct =
            activePackTotal > 0
              ? Math.round((activePackDone / activePackTotal) * 100)
              : 0;

          return (
            <div className="space-y-3.5 sm:space-y-5 pb-28 sm:pb-10 page-enter">
              {/* Row 1: Hero Banner (8 cols) + Translation Progress Card (4 cols) */}
              <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
                {/* Hero Banner Card */}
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
                      <Languages className="h-3.5 w-3.5" />
                      <span>{t("AI Translation Studio", "Luyện dịch AI")}</span>
                    </span>

                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-2">
                        <h1 className="text-[20px] sm:text-[27px] font-extrabold tracking-tight leading-tight">
                          {t(
                            "Translate Naturally from Vietnamese to English",
                            "Luyện dịch Việt → Anh chuẩn tự nhiên",
                          )}
                        </h1>

                        <p
                          className="text-[12.5px] sm:text-[13.5px] leading-relaxed"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {t(
                            "Build core sentence reflexes from A1 to C2 or practice free topics with instant AI scoring and native phrasing tips.",
                            "Rèn phản xạ đặt câu chuẩn từ A1–C2 hoặc luyện chủ đề tự do với AI chấm điểm, sửa lỗi và gợi ý cách diễn đạt tự nhiên.",
                          )}
                        </p>
                      </div>
                      <ThemeMascotImage
                        pandaVariant="translate"
                        alt={t("Luma Translation Panda", "Gấu trúc Luma luyện dịch")}
                        className="sm:hidden h-24 w-28 shrink-0 object-contain drop-shadow-sm select-none pointer-events-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => openLevelPack(activeLevelMeta.level)}
                        className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 text-[13px] font-bold shadow-sm transition hover:opacity-95"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>
                          {t(
                            `Continue ${activeLevelMeta.level}`,
                            `Tiếp tục luyện ${activeLevelMeta.level}`,
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSourceMode("topics");
                          setGradingMode("ai");
                          setView("ai-setup");
                        }}
                        className="glass-pill inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition hover:opacity-90"
                        style={{
                          backgroundColor: "var(--bg-surface-strong)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <Sparkles className="h-4 w-4" style={{ color: "var(--accent-lavender)" }} />
                        <span>{t("AI Advanced Setup", "Tùy chỉnh AI nâng cao")}</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Translation Mascot + Speech Bubble (Desktop) */}
                  <div className="hidden sm:flex relative shrink-0 items-end justify-end self-end -mr-1 select-none pointer-events-none pt-8 -mb-3">
                    <div
                      className="absolute top-0 right-1 z-20 rounded-2xl rounded-bl-sm px-3 py-1.5 text-[11.5px] font-bold shadow-sm whitespace-nowrap"
                      style={{
                        backgroundColor: "var(--bg-surface-strong)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      VI ⇄ EN naturally! ✨
                    </div>
                    <ThemeMascotImage
                      pandaVariant="translate"
                      alt={t("Luma Translation Panda", "Gấu trúc Luma luyện dịch")}
                      className="h-40 w-44 lg:h-44 lg:w-48 object-contain drop-shadow-md"
                    />
                  </div>
                </section>

                {/* Translation Progress Card */}
                <section className="luma-card lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
                        <BarChart3 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                        <span>{t("Translation Progress", "Tiến độ luyện dịch")}</span>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        {selectedLevel}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-[13.5px]">
                          <span className="text-[16px] font-extrabold" style={{ color: "var(--text-primary)" }}>
                            {passedTransCount}/{totalTransCount}
                          </span>{" "}
                          <span style={{ color: "var(--text-secondary)" }}>
                            {t("sentences", "câu đã đạt")}
                          </span>
                        </div>
                        <span className="text-[13px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                          {overallTransPct}%
                        </span>
                      </div>

                      <div
                        className="h-2.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${overallTransPct}%`,
                            backgroundColor: "var(--brand-primary)",
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                    <div className="rounded-xl p-2.5 text-center border bg-sky-50/90 dark:bg-sky-500/15 border-sky-200/70 dark:border-sky-400/25">
                      <div
                        className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 dark:bg-sky-400/20 text-sky-600 dark:text-sky-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </div>
                      <div className="text-[14px] font-extrabold leading-tight">
                        {passedTransCount}
                      </div>
                      <div className="text-[10.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {t("Mastered", "Đã dịch")}
                      </div>
                    </div>

                    <div className="rounded-xl p-2.5 text-center border bg-violet-50/90 dark:bg-violet-500/15 border-violet-200/70 dark:border-violet-400/25">
                      <div
                        className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-400/20 text-violet-600 dark:text-violet-300"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                      </div>
                      <div className="text-[14px] font-extrabold leading-tight">
                        {totalSetsCount}
                      </div>
                      <div className="text-[10.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {t("Sets", "Bộ bài")}
                      </div>
                    </div>

                    <div className="rounded-xl p-2.5 text-center border bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/70 dark:border-amber-400/25">
                      <div
                        className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-400/20 text-amber-600 dark:text-amber-300"
                      >
                        <Trophy className="h-3.5 w-3.5" />
                      </div>
                      <div className="text-[14px] font-extrabold leading-tight">
                        {avgTransScore > 0 ? `${avgTransScore}%` : "—"}
                      </div>
                      <div className="text-[10.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {t("Avg. Score", "Điểm TB")}
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Row 2: Continue Practicing (Full-width compact strip) + Collapsible AI Topic Generator */}
              <div className="space-y-3.5">
                {/* Continue Practicing Card — Compact Horizontal Strip */}
                <section
                  className="luma-card p-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                  style={{
                    background: darkMode
                      ? "#181c2c"
                      : "linear-gradient(135deg, #eef1ff 0%, #f7f8ff 100%)",
                    borderColor: darkMode ? "rgba(104, 121, 240, 0.22)" : "#d5ddf8",
                  }}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <img
                      src={activeLevelMeta.icon}
                      alt={activeLevelMeta.level}
                      className="h-12 w-14 sm:h-14 sm:w-16 shrink-0 rounded-xl object-cover shadow-xs"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--brand-primary-text)" }}>
                          <Play className="h-3 w-3 fill-current" />
                          {t("Continue Practicing", "Tiếp tục luyện dịch")}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                          style={{
                            backgroundColor: activeLevelMeta.badgeBg,
                            color: activeLevelMeta.badgeColor,
                          }}
                        >
                          {activeLevelMeta.level}
                        </span>
                      </div>
                      <div className="truncate text-[14px] sm:text-[15px] font-extrabold leading-snug">
                        {activeLevelMeta.level} • {t(activeLevelMeta.nameEn, activeLevelMeta.nameVi)}
                      </div>
                      <div className="flex items-center gap-2.5 w-full max-w-2xl">
                        <div
                          className="h-1.5 flex-1 overflow-hidden rounded-full"
                          style={{ backgroundColor: "var(--bg-elevated)" }}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${activePackPct}%`,
                              backgroundColor: "var(--brand-primary)",
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-bold shrink-0" style={{ color: "var(--text-muted)" }}>
                          {activePackDone}/{activePackTotal} ({activePackPct}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLevelPack(activeLevelMeta.level)}
                    className="btn-primary inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-[13px] font-bold shadow-sm transition hover:opacity-95"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{t("Continue", "Tiếp tục học")}</span>
                  </button>
                </section>

                {/* Inline AI Topic Generator Bar -> Opens Modal Popup */}
                <section
                  className="luma-card p-3.5 sm:px-5 sm:py-4"
                  style={{
                    background: darkMode
                      ? "linear-gradient(135deg, rgba(76, 52, 138, 0.34) 0%, rgba(28, 25, 48, 0.94) 100%)"
                      : "linear-gradient(135deg, #f4efff 0%, #faf6ff 100%)",
                    borderColor: darkMode ? "rgba(167, 139, 250, 0.32)" : "#dfd2fc",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setMobileAiOpen(true)}
                    className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}
                      >
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14.5px] font-extrabold leading-snug">
                          {t("Create Custom AI Translation", "Luyện dịch theo chủ đề với AI")}
                        </div>
                        <div
                          className="text-[12px] mt-0.5 leading-snug [text-wrap:balance]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t(
                            "Enter any topic and level — AI generates sentences & grades naturalness.",
                            "Nhập chủ đề bạn muốn luyện — AI tự tạo bộ câu dịch và chấm độ tự nhiên.",
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex w-full sm:w-auto justify-center shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold btn-ai-magic">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t("Create AI", "Tạo bài AI")}</span>
                    </span>
                  </button>
                </section>

                {/* AI Custom Translation Modal Popup */}
                {mobileAiOpen && (
                  <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                    onClick={() => setMobileAiOpen(false)}
                  >
                    <div
                      className="luma-card w-full max-w-xl p-5 sm:p-6 space-y-4 shadow-2xl border luma-pop-in"
                      style={{
                        backgroundColor: "var(--bg-surface-strong)",
                        borderColor: "var(--border-subtle)",
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                            style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}
                          >
                            <Sparkles className="h-4 w-4" />
                          </span>
                          <div>
                            <h3 className="text-[16px] font-extrabold leading-tight">
                              {t("Create Custom AI Translation", "Luyện dịch theo chủ đề với AI")}
                            </h3>
                            <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                              {t(
                                "Enter any topic and level — AI generates natural sentences & grades you.",
                                "Nhập chủ đề và trình độ — AI tự tạo bộ câu dịch & chấm độ tự nhiên.",
                              )}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMobileAiOpen(false)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition hover:opacity-80"
                          style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                          aria-label={t("Close", "Đóng")}
                        >
                          ✕
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={topicInput}
                          onChange={(e) => setTopicInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !generateTopicMutation.isPending && topicInput.trim().length >= 2) {
                              setGradingMode("ai");
                              setMobileAiOpen(false);
                              generateTopicMutation.mutate();
                            }
                          }}
                          placeholder={t("Enter topic (e.g. Job interview, Travel)...", "Nhập chủ đề (vd: Phỏng vấn, Du lịch, Công nghệ)...")}
                          className="w-full sm:flex-1 rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none transition focus:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />
                        <select
                          value={selectedLevel}
                          onChange={(e) => setSelectedLevel(e.target.value as CefrLevel)}
                          aria-label={t("CEFR level", "Trình độ")}
                          className="rounded-xl border px-3 py-2.5 text-[13px] font-bold outline-none transition focus:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          {CEFR_LEVELS.map((c) => (
                            <option key={c.level} value={c.level}>
                              {c.level}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Format (Câu đơn / Đoạn văn / Hội thoại) + Question Count (5 / 10 / 15) */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11.5px] font-semibold mr-0.5" style={{ color: "var(--text-muted)" }}>
                            {t("Format:", "Dạng bài:")}
                          </span>
                          {(
                            [
                              { id: "sentences", labelVi: "Câu đơn", labelEn: "Sentences" },
                              { id: "paragraph", labelVi: "Đoạn văn", labelEn: "Paragraph" },
                              { id: "dialogue", labelVi: "Hội thoại", labelEn: "Dialogue" },
                            ] as const
                          ).map((m) => {
                            const active = topicGenMode === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setTopicGenMode(m.id)}
                                className="rounded-full px-3 py-1 text-[11.5px] font-bold transition"
                                style={
                                  active
                                    ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                    : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                                }
                              >
                                {t(m.labelEn, m.labelVi)}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[11.5px] font-semibold mr-0.5" style={{ color: "var(--text-muted)" }}>
                            {t("Count:", "Số câu:")}
                          </span>
                          {([5, 10, 15] as const).map((cnt) => {
                            const active = topicGenCount === cnt;
                            return (
                              <button
                                key={cnt}
                                type="button"
                                onClick={() => setTopicGenCount(cnt)}
                                className="rounded-full px-2.5 py-1 text-[11.5px] font-bold transition"
                                style={
                                  active
                                    ? { backgroundColor: "var(--accent-lavender-action)", color: "#ffffff" }
                                    : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                                }
                              >
                                {cnt} {t("qs", "câu")}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Quick Topic Chips */}
                      <div className="space-y-1.5">
                        <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                          {t("Quick topics:", "Gợi ý nhanh:")}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {PRESET_TOPICS.map((item) => {
                            const label = t(item.en, item.vi);
                            return (
                              <button
                                key={item.en}
                                type="button"
                                onClick={() => setTopicInput(label)}
                                className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition hover:opacity-90"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                <span>{item.emoji}</span>
                                <span>{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                        <button
                          type="button"
                          onClick={() => setMobileAiOpen(false)}
                          className="rounded-xl px-4 py-2 text-[13px] font-semibold transition hover:opacity-80"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {t("Cancel", "Hủy")}
                        </button>
                        <button
                          type="button"
                          disabled={generateTopicMutation.isPending || topicInput.trim().length < 2}
                          onClick={() => {
                            setGradingMode("ai");
                            setMobileAiOpen(false);
                            generateTopicMutation.mutate();
                          }}
                          className="btn-ai-magic inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-[13px] font-bold disabled:opacity-60"
                        >
                          {generateTopicMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                          <span>
                            {generateTopicMutation.isPending
                              ? t("Generating...", "Đang tạo...")
                              : t("Generate & Start", "Tạo & Luyện ngay")}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Row 3: 6 CEFR Level Roadmap Cards (Direct 1-Click Launch) */}
              <section className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <h2 className="text-[16.5px] font-extrabold tracking-tight">
                    {t("Pattern Translation Roadmap (A1 – C2)", "Lộ trình luyện dịch theo mẫu (A1 – C2)")}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                  {CEFR_LEVELS.map(({ level, nameVi, nameEn, descVi, descEn, icon, badgeBg, badgeColor }) => {
                    const pack = packsQuery.data?.find((p) => p.cefrLevel === level);
                    const total = pack?.items.length ?? 0;
                    const done =
                      pack?.items.filter(
                        (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
                      ).length ?? 0;
                    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                    const isActiveLevel = level === activeLevelMeta.level;
                    const pandaThemeMap: Record<
                      CefrLevel,
                      {
                        lightBg: string;
                        lightBorder: string;
                        darkBg: string;
                        darkBorder: string;
                        accent: string;
                        track: string;
                      }
                    > = {
                      A1: {
                        lightBg: "linear-gradient(135deg, #fff9e6 0%, #fffdf5 100%)",
                        lightBorder: "#f0da9e",
                        darkBg: "linear-gradient(135deg, rgba(120, 82, 20, 0.32) 0%, rgba(24, 28, 44, 0.94) 100%)",
                        darkBorder: "rgba(245, 190, 75, 0.32)",
                        accent: "#de9f35",
                        track: "rgba(222, 159, 53, 0.18)",
                      },
                      A2: {
                        lightBg: "linear-gradient(135deg, #ebf9f1 0%, #f6fdf9 100%)",
                        lightBorder: "#b5e4c9",
                        darkBg: "linear-gradient(135deg, rgba(18, 96, 72, 0.34) 0%, rgba(24, 28, 44, 0.94) 100%)",
                        darkBorder: "rgba(59, 174, 130, 0.34)",
                        accent: "#3bae82",
                        track: "rgba(59, 174, 130, 0.18)",
                      },
                      B1: {
                        lightBg: "linear-gradient(135deg, #eef1ff 0%, #f7f8ff 100%)",
                        lightBorder: "#c5d0fa",
                        darkBg: "linear-gradient(135deg, rgba(52, 66, 148, 0.42) 0%, rgba(24, 28, 44, 0.94) 100%)",
                        darkBorder: "rgba(104, 121, 240, 0.42)",
                        accent: "#5b6ee1",
                        track: "rgba(91, 110, 225, 0.18)",
                      },
                      B2: {
                        lightBg: "linear-gradient(135deg, #fff2e6 0%, #fff9f4 100%)",
                        lightBorder: "#f5cba8",
                        darkBg: "linear-gradient(135deg, rgba(132, 68, 24, 0.34) 0%, rgba(24, 28, 44, 0.94) 100%)",
                        darkBorder: "rgba(232, 138, 72, 0.34)",
                        accent: "#e58745",
                        track: "rgba(229, 135, 69, 0.18)",
                      },
                      C1: {
                        lightBg: "linear-gradient(135deg, #ffefef 0%, #fff8f8 100%)",
                        lightBorder: "#f4c2c2",
                        darkBg: "linear-gradient(135deg, rgba(132, 42, 54, 0.34) 0%, rgba(24, 28, 44, 0.94) 100%)",
                        darkBorder: "rgba(224, 101, 106, 0.34)",
                        accent: "#e0656a",
                        track: "rgba(224, 101, 106, 0.18)",
                      },
                      C2: {
                        lightBg: "linear-gradient(135deg, #f5edff 0%, #fbf7ff 100%)",
                        lightBorder: "#dac2fa",
                        darkBg: "linear-gradient(135deg, rgba(94, 52, 148, 0.36) 0%, rgba(24, 28, 44, 0.94) 100%)",
                        darkBorder: "rgba(155, 107, 242, 0.36)",
                        accent: "#9363ed",
                        track: "rgba(147, 99, 237, 0.18)",
                      },
                    };

                      const pt = pandaThemeMap[level];
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => openLevelPack(level)}
                          className="rounded-[20px] border-[1.5px] p-4 text-left flex flex-col justify-between gap-3.5 group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                          style={{
                            background: darkMode ? pt.darkBg : pt.lightBg,
                            borderColor: isActiveLevel ? pt.accent : darkMode ? pt.darkBorder : pt.lightBorder,
                            boxShadow: isActiveLevel ? `0 0 0 1.5px ${pt.accent}44` : undefined,
                          }}
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={icon}
                              alt={level}
                              className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-xs transition-transform duration-300 group-hover:scale-105"
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-[11.5px] font-bold" style={{ color: pt.accent }}>
                                {level} · {t(nameEn, nameVi)}
                              </div>
                              <div className="text-[15px] font-extrabold leading-snug" style={{ color: "var(--text-primary)" }}>
                                {t(nameEn, nameVi)}
                              </div>
                              <p
                                className="text-[12px] leading-snug line-clamp-1"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {t(descEn, descVi)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-1">
                            <div className="flex-1 min-w-0 space-y-1">
                              <div
                                className="h-1.5 w-full overflow-hidden rounded-full"
                                style={{ backgroundColor: pt.track }}
                              >
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{ width: `${Math.max(pct, done > 0 ? 6 : 0)}%`, backgroundColor: pt.accent }}
                                />
                              </div>
                              <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                                {done}/{total} · {pct}%
                              </div>
                            </div>

                            <span
                              className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-1.5 text-[12px] font-bold text-white shadow-xs transition group-hover:brightness-105"
                              style={{ backgroundColor: pt.accent }}
                            >
                              <span>{done > 0 ? t("Continue", "Học tiếp") : t("Practice", "Luyện ngay")}</span>
                              <Play className="h-2.5 w-2.5 fill-current" />
                            </span>
                          </div>
                        </button>
                      );
                  })}
                </div>
              </section>

              {/* Row 4: Saved AI Topics (if any) */}
              {topicGroups.length > 0 && (
                <section className="space-y-3 pt-1">
                  <h2 className="text-[16.5px] font-extrabold tracking-tight px-0.5">
                    {t("Your AI Translation Topics", "Chủ đề AI bạn đã tạo")}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {topicGroups.slice(0, 6).map((group, idx) => {
                      const gDone = group.items.filter(
                        (i) => i.lastScore !== null && i.lastScore >= PASS_SCORE,
                      ).length;
                      const gPct =
                        group.items.length > 0
                          ? Math.round((gDone / group.items.length) * 100)
                          : 0;
                      const aiPastels = [
                        {
                          lightBg: "linear-gradient(135deg, #f5edff 0%, #fbf8ff 100%)",
                          lightBorder: "#dac2fa",
                          darkBg: "linear-gradient(135deg, rgba(94, 52, 148, 0.34) 0%, rgba(24, 28, 44, 0.94) 100%)",
                          darkBorder: "rgba(155, 107, 242, 0.34)",
                          accent: "#9363ed",
                          track: "rgba(147, 99, 237, 0.18)",
                        },
                        {
                          lightBg: "linear-gradient(135deg, #eef1ff 0%, #f7f8ff 100%)",
                          lightBorder: "#c5d0fa",
                          darkBg: "linear-gradient(135deg, rgba(52, 66, 148, 0.38) 0%, rgba(24, 28, 44, 0.94) 100%)",
                          darkBorder: "rgba(104, 121, 240, 0.36)",
                          accent: "#5b6ee1",
                          track: "rgba(91, 110, 225, 0.18)",
                        },
                        {
                          lightBg: "linear-gradient(135deg, #ebf9f1 0%, #f6fdf9 100%)",
                          lightBorder: "#b5e4c9",
                          darkBg: "linear-gradient(135deg, rgba(18, 96, 72, 0.32) 0%, rgba(24, 28, 44, 0.94) 100%)",
                          darkBorder: "rgba(59, 174, 130, 0.34)",
                          accent: "#3bae82",
                          track: "rgba(59, 174, 130, 0.18)",
                        },
                        {
                          lightBg: "linear-gradient(135deg, #fff2e6 0%, #fff9f4 100%)",
                          lightBorder: "#f5cba8",
                          darkBg: "linear-gradient(135deg, rgba(132, 68, 24, 0.32) 0%, rgba(24, 28, 44, 0.94) 100%)",
                          darkBorder: "rgba(232, 138, 72, 0.34)",
                          accent: "#e58745",
                          track: "rgba(229, 135, 69, 0.18)",
                        },
                      ];
                      const ap = aiPastels[idx % aiPastels.length];
                      return (
                        <button
                          key={group.key}
                          type="button"
                          onClick={() => {
                            setSourceMode("topics");
                            setGradingMode("ai");
                            setActiveTopicGroupKey(group.key);
                            const firstTodo = group.items.findIndex(
                              (i) => i.lastScore === null || i.lastScore < PASS_SCORE,
                            );
                            resetSentenceState(firstTodo >= 0 ? firstTodo : 0);
                            setItemFilter("all");
                            setShowQuestionJump(false);
                            setView("practice");
                          }}
                          className="rounded-[20px] border-[1.5px] p-4 text-left flex flex-col justify-between gap-3 group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                          style={{
                            background: darkMode ? ap.darkBg : ap.lightBg,
                            borderColor: darkMode ? ap.darkBorder : ap.lightBorder,
                          }}
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold"
                                style={{ backgroundColor: `${ap.accent}22`, color: ap.accent }}
                              >
                                {group.cefrLevel}
                              </span>
                              <span className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                                {gDone}/{group.items.length} ({gPct}%)
                              </span>
                            </div>
                            <div className="truncate text-[14.5px] font-extrabold">
                              {group.topic}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-0.5">
                            <div
                              className="h-1.5 flex-1 overflow-hidden rounded-full"
                              style={{ backgroundColor: ap.track }}
                            >
                              <div
                                className="h-full rounded-full transition-all"
                                style={{ width: `${Math.max(gPct, gDone > 0 ? 6 : 0)}%`, backgroundColor: ap.accent }}
                              />
                            </div>
                            <span
                              className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11.5px] font-bold text-white shadow-xs transition group-hover:brightness-105"
                              style={{ backgroundColor: ap.accent }}
                            >
                              <span>{gDone > 0 ? t("Continue", "Học tiếp") : t("Practice", "Luyện ngay")}</span>
                              <Play className="h-2.5 w-2.5 fill-current" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          );
        })()
      ) : view === "pattern-levels" ? (
        /* ================================================================ */
        /* LUỒNG 1: LUYỆN DỊCH THEO MẪU — CHỌN TRÌNH ĐỘ A1–C2               */
        /* ================================================================ */
        <div className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setView("hub")}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-85"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t("Translation Hub", "Luyện dịch")}</span>
              </button>
              <div className="space-y-1">
                <h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-tight leading-tight">
                  {t("Choose your CEFR level", "Chọn trình độ luyện tập")}
                </h1>
                <p
                  className="text-[13px] sm:text-[13.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t(
                    "Pick a level from A1 to C2 to practice core vocabulary and sentence patterns.",
                    "Chọn trình độ từ A1 đến C2 để luyện từ vựng và cấu trúc câu theo mẫu.",
                  )}
                </p>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-4 shrink-0">
              <ThemeMascotImage
                robotSrc="/illustrations/robots/robot-translate.png"
                pandaVariant="translate"
                alt={t("Luma Translation Robot", "Robot Luma chọn trình độ")}
                className="h-28 w-auto object-contain drop-shadow-md select-none pointer-events-none"
              />
              <div className="max-w-[220px] space-y-1.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-extrabold"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  🎯 {t("Pattern Translation", "Luyện dịch theo mẫu")}
                </span>
                <p
                  className="text-[12px] leading-snug"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t(
                    "Build a solid foundation with structured step-by-step lessons.",
                    "Xây dựng nền tảng vững chắc với lộ trình bài học bài bản.",
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CEFR_LEVELS.map(({ level, nameVi, nameEn, descVi, descEn, icon, badgeBg, badgeColor }) => {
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
                    setSourceMode("packs");
                    setGradingMode("exact");
                    setSelectedLevel(level);
                    const firstTodo =
                      pack?.items.findIndex(
                        (i) => i.lastScore === null || i.lastScore < PASS_SCORE,
                      ) ?? 0;
                    lastResumedContextRef.current = `packs:${level}`;
                    resetSentenceState(firstTodo >= 0 ? firstTodo : 0);
                    setItemFilter("all");
                    setShowQuestionJump(false);
                    setView("practice");
                  }}
                  className="luma-card luma-card-interactive p-5 text-left flex flex-col justify-between gap-4 group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <span
                        className="inline-block rounded-lg px-2.5 py-0.5 text-[11.5px] font-extrabold"
                        style={{ backgroundColor: badgeBg, color: badgeColor }}
                      >
                        {level}
                      </span>
                      <div className="text-[16px] font-extrabold leading-tight">
                        {level} • {t(nameEn, nameVi)}
                      </div>
                      <p
                        className="text-[12.5px] leading-snug line-clamp-2"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {t(descEn, descVi)}
                      </p>
                    </div>
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl shadow-sm ring-1 ring-black/5">
                      <img
                        src={icon}
                        alt={`${level} ${nameVi}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-3 pt-1">
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <div
                        className="flex items-center justify-between text-[11.5px] font-bold"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <span className="truncate">
                          {total > 0
                            ? `${done} / ${total} ${t("done", "câu đã xong")}`
                            : t("Ready", "Sẵn sàng")}
                        </span>
                        <span style={{ color: "var(--text-primary)" }}>{pct}%</span>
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
                    </div>

                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold transition"
                      style={{
                        backgroundColor: done > 0 ? "var(--brand-primary-action)" : "var(--brand-primary-soft)",
                        color: done > 0 ? "#FFFFFF" : "var(--brand-primary-text)",
                      }}
                    >
                      <span>{done > 0 && !isAllDone ? t("Continue", "Tiếp tục") : t("Practice", "Luyện tập")}</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : view === "ai-setup" ? (
        /* ================================================================ */
        /* LUỒNG 2: LUYỆN DỊCH CÙNG AI — THIẾT LẬP BÀI LUYỆN TẬP            */
        /* ================================================================ */
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setView("hub")}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition hover:opacity-85"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t("Translation Hub", "Luyện dịch")}</span>
            </button>
            <span
              className="rounded-full px-3 py-1 text-[12px] font-extrabold"
              style={{
                backgroundColor: "var(--accent-lavender-soft)",
                color: "var(--accent-lavender-text)",
              }}
            >
              ✨ {t("Practice with AI", "Luyện dịch cùng AI")}
            </span>
          </div>

          {/* Setup Card */}
          <div className="luma-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-[20px] sm:text-[24px] font-extrabold tracking-tight">
                  ✨ {t("Practice with AI", "Luyện dịch cùng AI")}
                </h1>
                <p
                  className="text-[13px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t(
                    "Train natural English expression with personalized AI scoring & feedback.",
                    "Rèn luyện khả năng diễn đạt tiếng Anh tự nhiên với AI chấm điểm và góp ý chi tiết.",
                  )}
                </p>
              </div>
              <div className="hidden sm:block shrink-0 pointer-events-none select-none">
                <ThemeMascotImage
                  robotSrc="/illustrations/robots/robot-translate.png"
                  pandaVariant="translate"
                  alt={t("Luma AI Setup Robot", "Robot Luma thiết lập AI")}
                  className="luma-robot-adaptive h-24 w-auto object-contain drop-shadow-md"
                />
              </div>
            </div>

            {/* 1. Trình độ */}
            <div className="space-y-2">
              <label className="text-[12.5px] font-extrabold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                {t("Your CEFR Level", "Trình độ của bạn")}
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {CEFR_LEVELS.map(({ level, nameVi, nameEn }) => {
                  const active = selectedLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSelectedLevel(level)}
                      className="rounded-xl border px-3 py-2 text-center transition"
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
                      <div className="text-[14px] font-extrabold">{level}</div>
                      <div className="text-[10.5px] opacity-80 truncate">
                        {t(nameEn, nameVi)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Chủ đề */}
            <div className="space-y-2.5">
              <label className="text-[12.5px] font-extrabold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                {t("What topic do you want to practice?", "Bạn muốn luyện dịch về chủ đề gì?")}
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_TOPICS.map((item) => {
                  const label = t(item.en, item.vi);
                  const active =
                    topicInput.trim().toLowerCase() === label.toLowerCase();
                  return (
                    <button
                      key={item.en}
                      type="button"
                      onClick={() => setTopicInput(label)}
                      className="px-3.5 py-2 rounded-xl text-[12.5px] font-bold border transition"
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
                      <span className="mr-1.5">{item.emoji}</span>
                      {label}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder={t(
                  "Or enter your own custom topic (e.g. Tech interview, Booking a hotel)...",
                  "Hoặc nhập chủ đề riêng của bạn (vd: Phỏng vấn IT, Đặt phòng khách sạn...)",
                )}
                className="w-full px-4 py-3 rounded-xl border text-[13.5px] outline-none transition focus:border-[var(--brand-primary)]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                }}
              />
            </div>

            {/* 3. Dạng bài & Số lượng */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[12.5px] font-extrabold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  {t("Exercise Format", "Dạng bài")}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "sentences", vi: "Câu đơn", en: "Sentences" },
                      { id: "paragraph", vi: "Đoạn văn", en: "Paragraph" },
                      { id: "dialogue", vi: "Hội thoại", en: "Dialogue" },
                    ] as const
                  ).map((fmt) => {
                    const active = topicGenMode === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setTopicGenMode(fmt.id)}
                        className="rounded-xl border px-2.5 py-2.5 text-[12.5px] font-bold transition"
                        style={{
                          backgroundColor: active
                            ? "var(--accent-lavender-soft)"
                            : "var(--bg-canvas)",
                          borderColor: active
                            ? "var(--accent-lavender-text)"
                            : "var(--border-subtle)",
                          color: active
                            ? "var(--accent-lavender-text)"
                            : "var(--text-secondary)",
                        }}
                      >
                        {t(fmt.en, fmt.vi)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[12.5px] font-extrabold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  {t("Number of Questions", "Số lượng câu")}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([5, 10, 15] as const).map((cnt) => {
                    const active = topicGenCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setTopicGenCount(cnt)}
                        className="rounded-xl border px-2.5 py-2.5 text-[13px] font-extrabold transition"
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
                        {cnt} {t("q", "câu")}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              disabled={
                generateTopicMutation.isPending || topicInput.trim().length < 2
              }
              onClick={() => generateTopicMutation.mutate()}
              className="btn-accent w-full py-3.5 rounded-2xl font-extrabold text-[14.5px] inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              {generateTopicMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {generateTopicMutation.isPending
                  ? t("Generating your AI exercise...", "AI đang tạo bộ bài tập...")
                  : t("Create & Start Practicing →", "Tạo bài & Luyện ngay →")}
              </span>
            </button>
          </div>

          {/* Saved AI Topic Sets */}
          {topicGroups.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[14px] font-extrabold">
                  {t("Your saved AI sets", "Bộ bài AI đã tạo gần đây")}
                </h2>
                <span
                  className="text-[12px] font-semibold"
                  style={{ color: "var(--text-muted)" }}
                >
                  {topicGroups.length} {t(topicGroups.length === 1 ? "set" : "sets", "bộ bài")}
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
                        setSourceMode("topics");
                        setGradingMode("ai");
                        setActiveTopicGroupKey(group.key);
                        const firstTodo = group.items.findIndex(
                          (i) =>
                            i.lastScore === null || i.lastScore < PASS_SCORE,
                        );
                        lastResumedContextRef.current = `topics:${group.key}`;
                        resetSentenceState(firstTodo >= 0 ? firstTodo : 0);
                        setItemFilter("all");
                        setShowQuestionJump(false);
                        setView("practice");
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
                              ? t("Context", "Ngữ cảnh")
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
      ) : (
        /* ================================================================ */
        /* VIEW 2: PHÒNG LUYỆN DỊCH TẬP TRUNG (DÙNG CHUNG CHO CẢ 2 LUỒNG)   */
        /* ================================================================ */
        <div className="mx-auto max-w-[920px] space-y-5 px-3 pt-2.5 pb-6 lg:px-0 lg:pt-0 lg:pb-0">
          {/* Upgraded Unified Focus Studio Top Bar */}
          <div
            className="sticky top-14 sm:top-16 z-20 -mx-3 px-3 py-2.5 lg:mx-0 lg:px-0 backdrop-blur-md space-y-3"
            style={{ backgroundColor: "color-mix(in srgb, var(--bg-canvas) 88%, transparent)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    stopVoiceInput();
                    setView("hub");
                    setShowQuestionJump(false);
                  }}
                  className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition hover:opacity-80"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{t("Back", "Đổi bài")}</span>
                </button>

                <h1 className="hidden sm:block truncate text-[18px] sm:text-[21px] font-extrabold tracking-tight">
                  {currentTitle}
                </h1>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className="hidden sm:inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-extrabold"
                  style={{
                    backgroundColor:
                      gradingMode === "exact"
                        ? "var(--brand-primary-soft)"
                        : "var(--accent-lavender-soft)",
                    color:
                      gradingMode === "exact"
                        ? "var(--brand-primary-text)"
                        : "var(--accent-lavender-text)",
                  }}
                >
                  {gradingMode === "exact"
                    ? `🎯 ${t("Pattern", "Theo mẫu")}`
                    : `✨ ${t("AI Coach", "Cùng AI")}`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowQuestionJump((v) => !v)}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85"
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

            {/* Slim Progress Bar + Inline Combo Pill */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[13px] font-bold">
                <span>
                  {t("Progress:", "Tiến độ:")} {completedCount} / {items.length}{" "}
                  {t("sentences", "câu")} ({progressPct}%) 🏁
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
              <div
                className="h-2.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: "var(--bg-elevated)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(progressPct, completedCount > 0 ? 4 : 0)}%`,
                    backgroundColor: "var(--brand-primary)",
                  }}
                />
              </div>
            </div>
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
                          setJumpVisibleCount(10);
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
                <div className="space-y-2 pt-0.5">
                  <div className="flex flex-wrap gap-1.5">
                    {filteredIndices.slice(0, jumpVisibleCount).map((idx) => {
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
                  {(filteredIndices.length > jumpVisibleCount || jumpVisibleCount > 10) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {filteredIndices.length > jumpVisibleCount && (
                        <button
                          type="button"
                          onClick={() => setJumpVisibleCount((c) => c + 10)}
                          className="glass-pill rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition hover:opacity-85"
                          style={{ color: "var(--brand-primary-text)" }}
                        >
                          {t(
                            `Show more (+${Math.min(10, filteredIndices.length - jumpVisibleCount)})`,
                            `Xem thêm (+${Math.min(10, filteredIndices.length - jumpVisibleCount)})`,
                          )}
                        </button>
                      )}
                      {jumpVisibleCount > 10 && (
                        <button
                          type="button"
                          onClick={() => setJumpVisibleCount(10)}
                          className="rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition hover:opacity-85"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Show less", "Thu gọn")}
                        </button>
                      )}
                    </div>
                  )}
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
                  const text = it.viPrompt;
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
          (sourceMode === "topics" && topicsQuery.isLoading) ? (
            <div className="luma-card p-8 text-center text-[14px]">
              {t("Loading translation exercises...", "Đang tải bài tập dịch...")}
            </div>
          ) : activeItem ? (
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
                  {t("Translate into English! ✏️✨", "Dịch sang tiếng Anh nào! ✏️✨")}
                </div>
                <img
                  src="/illustrations/panda/panda-peek-bare.png"
                  alt="Luma Panda"
                  className="h-14 sm:h-24 w-auto object-contain drop-shadow-sm"
                />
              </div>
            <div className="luma-card p-4 sm:p-7 space-y-4 relative z-0">
              {/* Source Sentence Hero (clean, focused, zero clutter) */}
              <div
                className="rounded-2xl p-4 sm:p-5 border"
                style={{
                  backgroundColor: darkMode ? "#1E2336" : "#F3F3FB",
                  borderColor: darkMode ? "rgba(148, 163, 224, 0.16)" : "#E6E4F4",
                }}
              >
                <div className="text-[18px] sm:text-[20px] font-extrabold leading-snug tracking-tight">
                  {sourcePromptText}
                </div>
              </div>

              {/* Progressive Hint + Input Mode Toolbar */}
              {targetReferenceText && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakText(targetReferenceText)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold border transition hover:opacity-85"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          borderColor: "var(--brand-primary)",
                          color: "var(--brand-primary-text)",
                        }}
                        title={t("Listen to English sentence (Alt+L)", "Nghe câu tiếng Anh (Alt+L)")}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>{t("Listen", "Nghe mẫu")}</span>
                        <kbd
                          className="hidden sm:inline-block rounded px-1.5 py-0.5 text-[10px] font-bold border leading-none"
                          style={{
                            borderColor: "var(--brand-primary)",
                            backgroundColor: "var(--bg-surface)",
                            color: "var(--brand-primary-text)",
                          }}
                        >
                          Alt+L
                        </kbd>
                      </button>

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
                            backgroundColor: darkMode
                              ? "rgba(245, 158, 11, 0.16)"
                              : "#FFF7DF",
                            borderColor: darkMode
                              ? "rgba(251, 191, 36, 0.34)"
                              : "#F0DA9E",
                            color: darkMode ? "#FCD34D" : "#B87A14",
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
                    </div>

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
                    placeholder={t(
                      "Type your English translation... (Press Enter to check)",
                      "Nhập câu tiếng Anh của bạn... (Nhấn Enter để kiểm tra)",
                    )}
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
                            setView(sourceMode === "packs" ? "pattern-levels" : "ai-setup");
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
                  {!isPassedCurrent && (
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
                  )}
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
                            "Sample answer was viewed (not marked completed) — tap Retry to type it from memory!",
                            "Bạn đã xem đáp án mẫu nên câu này chưa tính hoàn thành — bấm Dịch lại để tự nhớ không cần gợi ý nhé!",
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
                              openVocabLookup(
                                slot.displayText,
                                targetReferenceText,
                              )
                            }
                            className={`rounded-lg px-2 py-1 font-bold ${
                              exactFeedback.matched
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

                    {exactFeedback.matched && (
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
                          {
                            label: t("Spelling", "Chính tả"),
                            value: aiEvaluation.dimensions.spelling,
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
                          {t(
                            "Natural English (tap word to save)",
                            "Câu bản xứ gợi ý (bấm từ để lưu)",
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakText(aiEvaluation.correctedSentence)}
                          className="p-1.5 rounded-lg hover:opacity-80"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            color: "var(--brand-primary-text)",
                          }}
                          title={t("Listen", "Nghe phát âm tiếng Anh")}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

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
