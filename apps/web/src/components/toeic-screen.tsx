"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ThemeMascotImage } from "@/components/luma-mascot";
import { useUiStore } from "@/stores/ui-store";
import type {
  ToeicBankResponseDto,
  ToeicPart1ItemDto,
  ToeicPart2ItemDto,
  ToeicPart3ItemDto,
  ToeicPart4ItemDto,
  ToeicPart5ItemDto,
  VocabularyLookupResponseDto,
} from "@english-learning/contracts";
import {
  AlertTriangle,
  AlignLeft,
  ArrowRight,
  BarChart3,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Image as ImageIcon,
  Info,
  Loader2,
  MessageSquare,
  Mic,
  Pause,
  Pencil,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";

import { ToeicMiniTest } from "@/components/toeic-mini-test";
import { ClayIcon } from "@/components/luma-clay-icons";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { type NeuralVoice, speakSequence, speakText, stopSpeech } from "@/lib/speech";
import { useAuthStore } from "@/stores/auth-store";
import { useGamificationStore } from "@/stores/gamification-store";

interface ToeicScreenProps {
  t: (en: string, vi: string) => string;
  onToast: (message: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
  initialResumeExam?: boolean;
}

type ToeicPartNum = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

const PART_FOCUS_HINTS: Record<ToeicPartNum, { en: string; vi: string }> = {
  1: { en: "action verbs & prepositions of place", vi: "động từ mô tả hành động & giới từ vị trí" },
  2: { en: "Wh-questions & indirect responses", vi: "câu hỏi Wh- & câu trả lời gián tiếp" },
  3: { en: "paraphrasing & speaker intent", vi: "từ đồng nghĩa (paraphrase) & ý định người nói" },
  4: { en: "announcement details & purpose", vi: "chi tiết thông báo & mục đích bài nói" },
  5: { en: "Word Form, parts of speech & prepositions", vi: "Word Form, Từ loại & Giới từ" },
  6: { en: "context clues & sentence insertion", vi: "ngữ cảnh đoạn văn & điền câu liên kết" },
  7: { en: "keyword scanning & inference", vi: "đọc lướt tìm từ khóa & suy luận" },
};

function splitTranscriptSentences(text: string): string[] {
  const DOT_PLACEHOLDER = "\u0000";
  // Protect internal dots in abbreviations (P.M., A.M., U.S., e.g., i.e.) and titles (Mr., Dr., etc.)
  const protectedText = text
    .replace(/\b(A\.M|P\.M|a\.m|p\.m|U\.S|e\.g|i\.e)\./g, (_, prefix: string) =>
      `${prefix.replace(/\./g, DOT_PLACEHOLDER)}.`,
    )
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|Inc|Ltd|Co|No)\./g, `$1${DOT_PLACEHOLDER}`);
  const matches = protectedText.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
  return (matches ?? [protectedText])
    .map((s) => s.replaceAll(DOT_PLACEHOLDER, ".").trim())
    .filter(Boolean);
}

function computeDictationDiff(
  expected: string,
  actual: string,
): Array<{ word: string; matched: boolean }> {
  const rawWords = expected.trim().split(/\s+/).filter(Boolean);
  const actualTokens = normalizeText(actual).split(" ").filter(Boolean);
  let aIdx = 0;
  return rawWords.map((word) => {
    const norm = normalizeText(word);
    if (!norm) return { word, matched: true };
    // Look ahead up to 2 tokens in actual so 1 missed word doesn't cascade red
    for (let look = aIdx; look < Math.min(actualTokens.length, aIdx + 3); look++) {
      if (actualTokens[look] === norm) {
        aIdx = look + 1;
        return { word, matched: true };
      }
    }
    return { word, matched: false };
  });
}

function extractEnglishKeywords(text: string, limit = 8): string[] {
  const stop = new Set([
    "the", "and", "for", "that", "this", "with", "from", "have", "has", "had",
    "was", "were", "are", "is", "will", "would", "could", "should", "been",
    "they", "their", "them", "you", "your", "our", "she", "her", "his", "him",
    "not", "but", "all", "can", "into", "about", "more", "than", "when", "what",
  ]);
  const words = text.match(/[A-Za-z]{4,}/g) ?? [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const w of words) {
    const low = w.toLowerCase();
    if (stop.has(low) || seen.has(low)) continue;
    seen.add(low);
    result.push(w);
    if (result.length >= limit) break;
  }
  return result;
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function computeWordAccuracy(expected: string, actual: string): number {
  const expWords = normalizeText(expected).split(" ").filter(Boolean);
  const actWords = normalizeText(actual).split(" ").filter(Boolean);
  if (expWords.length === 0) return 0;
  if (actWords.length === 0) return 0;

  let matched = 0;
  const used = new Array<boolean>(actWords.length).fill(false);
  for (const w of expWords) {
    const idx = actWords.findIndex((aw, i) => !used[i] && aw === w);
    if (idx !== -1) {
      used[idx] = true;
      matched += 1;
    }
  }
  return Math.round((matched / expWords.length) * 100);
}

function formatVoiceLabel(voice: string): string {
  if (voice.startsWith("en-US")) return "US";
  if (voice.startsWith("en-GB")) return "UK";
  if (voice.startsWith("en-AU")) return "AU";
  if (voice.startsWith("en-CA")) return "CA";
  return "EN";
}

export function ToeicScreen({ t, onToast, onFocusModeChange, initialResumeExam = false }: ToeicScreenProps) {
  const queryClient = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const setAuthUser = useAuthStore((s) => s.setUser);
  const darkMode = useUiStore((s) => s.darkMode);
  const [targetScore, setTargetScore] = useState<number>(
    authUser?.preference?.toeicTargetScore ?? 750,
  );
  const [editingTarget, setEditingTarget] = useState(false);
  const [savingTarget, setSavingTarget] = useState(false);

  useEffect(() => {
    if (typeof authUser?.preference?.toeicTargetScore === "number") {
      setTargetScore(authUser.preference.toeicTargetScore);
    }
  }, [authUser?.preference?.toeicTargetScore]);

  const handleSaveTargetScore = async (nextScore: number) => {
    setTargetScore(nextScore);
    setEditingTarget(false);
    setSavingTarget(true);
    try {
      const updated = await apiClient.updateMyPreferences({
        toeicTargetScore: nextScore,
      });
      const cur = useAuthStore.getState().user;
      if (cur) {
        setAuthUser({ ...cur, preference: updated });
      }
      onToast(
        t(
          `TOEIC target updated to ${nextScore}!`,
          `Đã cập nhật mục tiêu TOEIC: ${nextScore} điểm!`,
        ),
      );
    } catch {
      onToast(
        t("Could not save target score", "Không lưu được mục tiêu lúc này"),
      );
    } finally {
      setSavingTarget(false);
    }
  };

  const [part, setPart] = useState<ToeicPartNum>(1);
  const [inPractice, setInPractice] = useState(false);
  const [showQuestionList, setShowQuestionList] = useState(false);
  const [bank, setBank] = useState<ToeicBankResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [topicInput, setTopicInput] = useState("");
  const [rate, setRate] = useState<number>(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);

  // Per-part active item index & completed tracker
  const [indices, setIndices] = useState<Record<ToeicPartNum, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
  });
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [wrongIds, setWrongIds] = useState<Record<string, boolean>>({});
  const [itemFilter, setItemFilter] = useState<"todo" | "wrong" | "done" | "all">("todo");
  const [vocabModal, setVocabModal] = useState<{
    open: boolean;
    term: string;
    contextSentence: string;
    suggestions: string[];
    loading: boolean;
    saving: boolean;
    saved: boolean;
    error: string | null;
    data: VocabularyLookupResponseDto | null;
  }>({
    open: false,
    term: "",
    contextSentence: "",
    suggestions: [],
    loading: false,
    saving: false,
    saved: false,
    error: null,
    data: null,
  });

  // Part 1 state
  const [p1Choice, setP1Choice] = useState<number | null>(null);
  const [p1Dictation, setP1Dictation] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
  const [p1Revealed, setP1Revealed] = useState<[boolean, boolean, boolean, boolean]>([
    false,
    false,
    false,
    false,
  ]);
  const [p1Checked, setP1Checked] = useState(false);

  // Part 2 state
  const [p2Choice, setP2Choice] = useState<number | null>(null);
  const [p2DictationQ, setP2DictationQ] = useState("");
  const [p2DictationR, setP2DictationR] = useState<[string, string, string]>(["", "", ""]);
  const [p2RevealedQ, setP2RevealedQ] = useState(false);
  const [p2RevealedR, setP2RevealedR] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [p2Checked, setP2Checked] = useState(false);

  // Part 3, 4, 6 & 7 state
  const [multiChoices, setMultiChoices] = useState<Record<number, number>>({});
  const [multiChecked, setMultiChecked] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  // Part 5 state
  const [p5Choice, setP5Choice] = useState<number | null>(null);
  const [p5Checked, setP5Checked] = useState(false);
  const [miniTestMode, setMiniTestMode] = useState(initialResumeExam);

  useEffect(() => {
    if (initialResumeExam) {
      setMiniTestMode(true);
    }
  }, [initialResumeExam]);
  const [showEstInfo, setShowEstInfo] = useState(false);
  const [showDictationPractice, setShowDictationPractice] = useState(false);
  const [listVisibleLimit, setListVisibleLimit] = useState(18);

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
    onFocusModeChange?.(inPractice || miniTestMode);
    return () => onFocusModeChange?.(false);
  }, [inPractice, miniTestMode, onFocusModeChange]);

  const hydrateBankMeta = (data: ToeicBankResponseDto) => {
    const doneMap: Record<string, boolean> = {};
    for (const id of data.completedIds ?? []) doneMap[id] = true;
    setCompletedIds(doneMap);
    const wrongMap: Record<string, boolean> = {};
    for (const id of data.wrongIds ?? []) wrongMap[id] = true;
    setWrongIds(wrongMap);
  };

  const loadBank = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await apiClient.getToeicBank();
      setBank(data);
      hydrateBankMeta(data);
    } catch (error) {
      if (!silent) {
        onToast(
          error instanceof Error
            ? error.message
            : t("Failed to load TOEIC exercises.", "Không tải được bài tập TOEIC."),
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const computeResumeIndices = (data: ToeicBankResponseDto): Record<ToeicPartNum, number> => {
    const doneSet = new Set(data.completedIds ?? []);
    const firstUnfinished = (items: Array<{ id: string }>) => {
      const idx = items.findIndex((item) => !doneSet.has(item.id));
      return idx === -1 ? 0 : idx;
    };
    return {
      1: firstUnfinished(data.part1),
      2: firstUnfinished(data.part2),
      3: firstUnfinished(data.part3),
      4: firstUnfinished(data.part4),
      5: firstUnfinished(data.part5),
      6: firstUnfinished(data.part6),
      7: firstUnfinished(data.part7),
    };
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .getToeicBank()
      .then((data) => {
        if (active) {
          setBank(data);
          hydrateBankMeta(data);
          setIndices(computeResumeIndices(data));
        }
      })
      .catch((error: unknown) => {
        if (active) {
          onToast(
            error instanceof Error
              ? error.message
              : t("Failed to load TOEIC exercises.", "Không tải được bài tập TOEIC."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      stopSpeech();
    };
  }, []);

  const resetCurrentAttempt = () => {
    stopSpeech();
    setIsPlaying(false);
    setActiveStep(null);
    setP1Choice(null);
    setP1Dictation(["", "", "", ""]);
    setP1Revealed([false, false, false, false]);
    setP1Checked(false);
    setP2Choice(null);
    setP2DictationQ("");
    setP2DictationR(["", "", ""]);
    setP2RevealedQ(false);
    setP2RevealedR([false, false, false]);
    setP2Checked(false);
    setMultiChoices({});
    setMultiChecked(false);
    setShowTranscript(false);
    setP5Choice(null);
    setP5Checked(false);
    if (typeof window !== "undefined" && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSelectPart = (nextPart: ToeicPartNum) => {
    resetCurrentAttempt();
    setPart(nextPart);
    setInPractice(true);
    setShowQuestionList(false);
    setListVisibleLimit(18);
  };

  const currentList = useMemo(() => {
    if (!bank) return [];
    if (part === 1) return bank.part1;
    if (part === 2) return bank.part2;
    if (part === 3) return bank.part3;
    if (part === 4) return bank.part4;
    if (part === 5) return bank.part5;
    if (part === 6) return bank.part6;
    return bank.part7;
  }, [bank, part]);

  const currentIndex = Math.min(
    indices[part],
    Math.max(0, currentList.length - 1),
  );

  const currentItem = currentList[currentIndex] ?? null;

  const goToIndex = (nextIdx: number) => {
    if (currentList.length === 0) return;
    const clamped = (nextIdx + currentList.length) % currentList.length;
    resetCurrentAttempt();
    setIndices((prev) => ({ ...prev, [part]: clamped }));
  };

  const goToStep = (delta: 1 | -1) => {
    if (currentList.length === 0) return;
    if (itemFilter !== "all") {
      const matchingIndices = currentList
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => {
          const isDone = Boolean(completedIds[item.id]);
          const isWrong = Boolean(wrongIds[item.id]);
          if (itemFilter === "wrong") return isWrong;
          if (itemFilter === "done") return isDone;
          return !isDone;
        })
        .map(({ idx }) => idx);
      if (matchingIndices.length > 0) {
        const curPos = matchingIndices.indexOf(currentIndex);
        if (curPos !== -1) {
          const nextPos =
            (curPos + delta + matchingIndices.length) % matchingIndices.length;
          goToIndex(matchingIndices[nextPos]!);
          return;
        }
        goToIndex(delta > 0 ? matchingIndices[0]! : matchingIndices[matchingIndices.length - 1]!);
        return;
      }
    }
    goToIndex(currentIndex + delta);
  };

  const handleStopAudio = () => {
    stopSpeech();
    setIsPlaying(false);
    setActiveStep(null);
  };

  const handlePlaySingle = (text: string, voice: string) => {
    stopSpeech();
    setIsPlaying(true);
    setActiveStep(null);
    speakText(text, rate, voice as NeuralVoice, () => {
      setIsPlaying(false);
    });
  };

  const handlePlayPart1Full = (item: ToeicPart1ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    const segments = item.statements.map((stmt, idx) => ({
      text: `${OPTION_LETTERS[idx]}. ${stmt}`,
      voice: item.voice as NeuralVoice,
      pauseMs: 800,
    }));
    speakSequence(
      segments,
      rate,
      (idx) => setActiveStep(idx),
      () => {
        setIsPlaying(false);
        setActiveStep(null);
      },
    );
  };

  const handlePlayPart2Full = (item: ToeicPart2ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    const segments = [
      {
        text: item.questionText,
        voice: item.questionVoice as NeuralVoice,
        pauseMs: 850,
      },
      ...item.responses.map((resp, idx) => ({
        text: `${OPTION_LETTERS[idx]}. ${resp}`,
        voice: item.responseVoice as NeuralVoice,
        pauseMs: 700,
      })),
    ];
    speakSequence(
      segments,
      rate,
      (idx) => setActiveStep(idx),
      () => {
        setIsPlaying(false);
        setActiveStep(null);
      },
    );
  };

  const handlePlayPart3Full = (item: ToeicPart3ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    const segments = item.lines.map((line) => ({
      text: line.text,
      voice: line.voice as NeuralVoice,
      pauseMs: 350,
    }));
    speakSequence(
      segments,
      rate,
      (idx) => setActiveStep(idx),
      () => {
        setIsPlaying(false);
        setActiveStep(null);
      },
    );
  };

  const handlePlayPart4Full = (item: ToeicPart4ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    speakText(item.transcript, rate, item.voice as NeuralVoice, () => {
      setIsPlaying(false);
      setActiveStep(null);
    });
  };

  const handleGenerateNew = async () => {
    setGenerating(true);
    try {
      const res = await apiClient.generateToeicItem({
        part,
        topic: topicInput.trim() || undefined,
        count: 10,
      });
      await loadBank();
      setTopicInput("");
      resetCurrentAttempt();
      setIndices((prev) => ({
        ...prev,
        [part]: 0,
      }));
      const createdCount =
        typeof (res as { count?: unknown } | null)?.count === "number"
          ? ((res as { count: number }).count)
          : 10;
      onToast(
        t(
          `Generated ${createdCount} new Part ${part} exercises!`,
          `Đã tạo thêm ${createdCount} bài Part ${part} mới bằng AI!`,
        ),
      );
    } catch (error) {
      onToast(
        error instanceof Error
          ? error.message
          : t("Failed to generate TOEIC item.", "Không thể tạo đề mới lúc này."),
      );
    } finally {
      setGenerating(false);
    }
  };

  const updateWrongState = (itemId: string, isAllCorrect: boolean) => {
    setWrongIds((prev) => {
      const next = { ...prev };
      if (isAllCorrect) {
        delete next[itemId];
      } else {
        next[itemId] = true;
      }
      return next;
    });
  };

  const lookupVocabTerm = async (rawTerm: string, contextSentence: string) => {
    const clean = rawTerm.replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, "").trim();
    if (!clean) return;
    setVocabModal((prev) => ({
      ...prev,
      open: true,
      term: clean,
      contextSentence,
      loading: true,
      saved: false,
      error: null,
      data: null,
    }));
    try {
      const data = await apiClient.lookupVocabulary({
        term: clean,
        originalSentence: contextSentence.slice(0, 280) || clean,
      });
      setVocabModal((prev) => ({ ...prev, loading: false, data }));
    } catch (error) {
      setVocabModal((prev) => ({
        ...prev,
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : t("Could not look up word.", "Không tra được từ vựng lúc này."),
      }));
    }
  };

  const openVocabPicker = (sourceText: string, contextSentence: string, autoTerm?: string) => {
    const suggestions = extractEnglishKeywords(sourceText, 10);
    const cleanedAuto = autoTerm?.trim() ?? "";
    const isShortTerm =
      cleanedAuto.length > 0 &&
      cleanedAuto.length <= 28 &&
      cleanedAuto.split(/\s+/).length <= 2;
    const initial = isShortTerm ? cleanedAuto : "";
    setVocabModal({
      open: true,
      term: initial,
      contextSentence,
      suggestions,
      loading: false,
      saving: false,
      saved: false,
      error: null,
      data: null,
    });
    if (initial) {
      void lookupVocabTerm(initial, contextSentence);
    }
  };

  const saveVocabFromModal = async () => {
    if (!vocabModal.data || vocabModal.saving || vocabModal.saved) return;
    setVocabModal((prev) => ({ ...prev, saving: true }));
    try {
      await apiClient.saveVocabulary({
        vocabularyItemId: vocabModal.data.vocabularyItemId,
      });
      setVocabModal((prev) => ({ ...prev, saving: false, saved: true }));
      void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
      onToast(
        t(
          `Saved "${vocabModal.data.term}" to your vocabulary notebook!`,
          `Đã lưu "${vocabModal.data.term}" vào sổ tay từ vựng!`,
        ),
      );
    } catch (error) {
      setVocabModal((prev) => ({ ...prev, saving: false }));
      onToast(
        error instanceof Error
          ? error.message
          : t("Failed to save vocabulary.", "Không lưu được từ vựng."),
      );
    }
  };

  const checkPart1 = (item: ToeicPart1ItemDto) => {
    if (p1Choice === null && p1Dictation.every((d) => d.trim() === "")) {
      onToast(
        t(
          "Please select A/B/C/D or type what you heard first.",
          "Hãy chọn đáp án A/B/C/D hoặc gõ lại câu bạn nghe được trước nhé.",
        ),
      );
      return;
    }
    setP1Checked(true);
    setCompletedIds((prev) => ({ ...prev, [item.id]: true }));
    const isCorrect = p1Choice === item.correctIndex;
    if (p1Choice !== null) {
      updateWrongState(item.id, isCorrect);
    }
    void apiClient
      .recordToeicAttempt({
        itemId: item.id,
        part: 1,
        correctCount: isCorrect ? 1 : 0,
        totalCount: 1,
      })
      .then(() => loadBank(true))
      .catch(() => {});
    if (isCorrect) {
      playSuccessSound();
      useGamificationStore.getState().recordCorrect({ baseXp: 12 });
    } else if (p1Choice !== null) {
      playErrorSound();
      useGamificationStore.getState().recordWrong();
    } else {
      playSuccessSound();
    }
  };

  const checkPart2 = (item: ToeicPart2ItemDto) => {
    if (p2Choice === null) {
      onToast(t("Select A, B, or C first.", "Hãy chọn đáp án A, B hoặc C trước."));
      return;
    }
    setP2Checked(true);
    setCompletedIds((prev) => ({ ...prev, [item.id]: true }));
    const isCorrect = p2Choice === item.correctIndex;
    updateWrongState(item.id, isCorrect);
    void apiClient
      .recordToeicAttempt({
        itemId: item.id,
        part: 2,
        correctCount: isCorrect ? 1 : 0,
        totalCount: 1,
      })
      .then(() => loadBank(true))
      .catch(() => {});
    if (isCorrect) {
      playSuccessSound();
      useGamificationStore.getState().recordCorrect({ baseXp: 12 });
    } else {
      playErrorSound();
      useGamificationStore.getState().recordWrong();
    }
  };

  const checkPart3Or4 = (questions: Array<{ correctIndex: number }>) => {
    if (Object.keys(multiChoices).length < questions.length) {
      onToast(
        t(
          "Please answer all questions before checking.",
          "Hãy chọn đáp án cho tất cả các câu hỏi trước khi kiểm tra.",
        ),
      );
      return;
    }
    setMultiChecked(true);
    const score = questions.filter(
      (q, idx) => multiChoices[idx] === q.correctIndex,
    ).length;
    if (currentItem) {
      setCompletedIds((prev) => ({ ...prev, [currentItem.id]: true }));
      updateWrongState(currentItem.id, score === questions.length);
      void apiClient
        .recordToeicAttempt({
          itemId: currentItem.id,
          part: currentItem.part,
          correctCount: score,
          totalCount: questions.length,
        })
        .then(() => loadBank(true))
        .catch(() => {});
    }
    if (score >= 2) {
      playSuccessSound();
      useGamificationStore.getState().recordCorrect({ baseXp: score * 8 });
    } else {
      playErrorSound();
      useGamificationStore.getState().recordWrong();
    }
  };

  const checkPart5 = (item: ToeicPart5ItemDto) => {
    if (p5Choice === null) {
      onToast(t("Select A, B, C, or D first.", "Hãy chọn đáp án A, B, C hoặc D trước."));
      return;
    }
    setP5Checked(true);
    const isCorrect = p5Choice === item.correctIndex;
    if (isCorrect) {
      setCompletedIds((prev) => ({ ...prev, [item.id]: true }));
    }
    updateWrongState(item.id, isCorrect);
    void apiClient
      .recordToeicAttempt({
        itemId: item.id,
        part: 5,
        correctCount: isCorrect ? 1 : 0,
        totalCount: 1,
      })
      .then(() => loadBank(true))
      .catch(() => {});
    if (isCorrect) {
      playSuccessSound();
      useGamificationStore.getState().recordCorrect({ baseXp: 12 });
    } else {
      playErrorSound();
      useGamificationStore.getState().recordWrong();
    }
  };

  const partTabs: Array<{
    id: ToeicPartNum;
    title: string;
    subtitle: string;
    icon: typeof ImageIcon;
    count: number;
  }> = [
    {
      id: 1,
      title: "Part 1",
      subtitle: t("Photographs", "Mô tả tranh"),
      icon: ImageIcon,
      count: bank?.part1.length ?? 0,
    },
    {
      id: 2,
      title: "Part 2",
      subtitle: t("Question-Response", "Hỏi - Đáp"),
      icon: MessageSquare,
      count: bank?.part2.length ?? 0,
    },
    {
      id: 3,
      title: "Part 3",
      subtitle: t("Conversations", "Hội thoại"),
      icon: Headphones,
      count: bank?.part3.length ?? 0,
    },
    {
      id: 4,
      title: "Part 4",
      subtitle: t("Talks", "Bài nói đơn"),
      icon: Mic,
      count: bank?.part4.length ?? 0,
    },
    {
      id: 5,
      title: "Part 5",
      subtitle: t("Incomplete Sentences", "Điền câu"),
      icon: PenTool,
      count: bank?.part5?.length ?? 0,
    },
    {
      id: 6,
      title: "Part 6",
      subtitle: t("Text Completion", "Điền đoạn văn"),
      icon: AlignLeft,
      count: bank?.part6?.length ?? 0,
    },
    {
      id: 7,
      title: "Part 7",
      subtitle: t("Reading Comp.", "Đọc hiểu"),
      icon: BookOpen,
      count: bank?.part7?.length ?? 0,
    },
  ];

  if (miniTestMode && bank) {
    return (
      <div className="mx-auto max-w-5xl pb-10">
        <ToeicMiniTest
          bank={bank}
          rate={rate}
          initialAutoResume={initialResumeExam}
          t={t}
          onExit={() => setMiniTestMode(false)}
          onCompleted={() => void loadBank()}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 pb-8 page-enter">
      {/* Header & Part Tabs (only shown on Part Picker screen) — Exact Match to Reference */}
      {!inPractice && (() => {
        const allItems = bank
          ? [
              ...bank.part1,
              ...bank.part2,
              ...bank.part3,
              ...bank.part4,
              ...bank.part5,
              ...bank.part6,
              ...bank.part7,
            ]
          : [];
        const totalDone = allItems.filter((it) => Boolean(completedIds[it.id])).length;
        const totalCount = allItems.length || 1;
        const overallPct = Math.round((totalDone / totalCount) * 100);
        const estimatedToeic = totalDone === 0 ? 450 : Math.min(990, 450 + Math.round((totalDone / totalCount) * 450));

        const partItemsMap: Record<ToeicPartNum, Array<{ id: string }>> = {
          1: bank?.part1 ?? [],
          2: bank?.part2 ?? [],
          3: bank?.part3 ?? [],
          4: bank?.part4 ?? [],
          5: bank?.part5 ?? [],
          6: bank?.part6 ?? [],
          7: bank?.part7 ?? [],
        };

        const partDescMap: Record<ToeicPartNum, { vi: string; en: string }> = {
          1: { vi: "Nhận diện nội dung và tình huống trong hình ảnh.", en: "Identify actions and details in photographs." },
          2: { vi: "Nghe câu hỏi và chọn đáp án phù hợp.", en: "Listen to questions and choose the best response." },
          3: { vi: "Hiểu nội dung chính và chi tiết trong hội thoại.", en: "Understand main ideas & details in conversations." },
          4: { vi: "Nghe bài nói và trả lời các câu hỏi liên quan.", en: "Listen to short talks and answer questions." },
          5: { vi: "Chọn từ/cụm từ thích hợp để hoàn thành câu.", en: "Choose the right word or phrase to complete sentences." },
          6: { vi: "Chọn câu/từ thích hợp để hoàn thiện đoạn văn.", en: "Complete texts with grammar & context clues." },
          7: { vi: "Đọc đoạn văn, email, thông báo... và trả lời câu hỏi.", en: "Read passages, emails, and notices to answer questions." },
        };

        const listeningTotal = (bank?.part1.length ?? 0) + (bank?.part2.length ?? 0) + (bank?.part3.length ?? 0) + (bank?.part4.length ?? 0);
        const readingTotal = (bank?.part5.length ?? 0) + (bank?.part6.length ?? 0) + (bank?.part7.length ?? 0);

        const listeningDone = [...(bank?.part1 ?? []), ...(bank?.part2 ?? []), ...(bank?.part3 ?? []), ...(bank?.part4 ?? [])].filter((it) => Boolean(completedIds[it.id])).length;
        const readingDone = [...(bank?.part5 ?? []), ...(bank?.part6 ?? []), ...(bank?.part7 ?? [])].filter((it) => Boolean(completedIds[it.id])).length;
        const listeningPct = listeningTotal > 0 ? Math.round((listeningDone / listeningTotal) * 100) : 0;
        const readingPct = readingTotal > 0 ? Math.round((readingDone / readingTotal) * 100) : 0;

        const renderPartArt = (partId: ToeicPartNum) => {
          switch (partId) {
            case 1:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="var(--brand-primary-soft)" />
                  <rect x="10" y="12" width="28" height="24" rx="5" fill="#FFFFFF" stroke="var(--brand-primary-action)" strokeWidth="1.8" />
                  <circle cx="18" cy="20" r="3" fill="#F59E0B" />
                  <path d="M12 33L20 24L26 30L31 25L36 33H12Z" fill="var(--brand-primary)" />
                </svg>
              );
            case 2:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="var(--brand-primary-soft)" />
                  <path d="M12 18C12 14.7 14.7 12 18 12H30C33.3 12 36 14.7 36 18V26C36 29.3 33.3 32 30 32H22L15 37V32H18C14.7 32 12 29.3 12 26V18Z" fill="var(--brand-primary)" />
                  <text x="20" y="27" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="sans-serif">?</text>
                </svg>
              );
            case 3:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#FEF3C7" fillOpacity="0.7" />
                  <rect x="15" y="9" width="18" height="12" rx="6" fill="#F59E0B" />
                  <circle cx="21" cy="15" r="1.5" fill="#FFFFFF" />
                  <circle cx="27" cy="15" r="1.5" fill="#FFFFFF" />
                  <circle cx="17" cy="27" r="4" fill="var(--brand-primary-action)" />
                  <path d="M11 38C11 34.5 13.7 32 17 32C20.3 32 23 34.5 23 38" fill="var(--brand-primary-action)" />
                  <circle cx="31" cy="27" r="4" fill="var(--brand-primary)" />
                  <path d="M25 38C25 34.5 27.7 32 31 32C34.3 32 37 34.5 37 38" fill="var(--brand-primary)" />
                </svg>
              );
            case 4:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#FEF3C7" fillOpacity="0.8" />
                  <path d="M13 22L29 14V32L13 26V22Z" fill="#F59E0B" />
                  <rect x="29" y="13" width="4" height="20" rx="2" fill="#D97706" />
                  <rect x="15" y="26" width="4" height="8" rx="2" fill="#92400E" />
                  <path d="M36 18C38 20 38 26 36 28" stroke="var(--brand-primary-action)" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              );
            case 5:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="var(--brand-primary-soft)" />
                  <rect x="11" y="11" width="22" height="26" rx="4" fill="#FFFFFF" stroke="var(--brand-primary-action)" strokeWidth="1.6" />
                  <rect x="15" y="17" width="12" height="2.5" rx="1.2" fill="#94A3B8" />
                  <rect x="15" y="23" width="14" height="2.5" rx="1.2" fill="#94A3B8" />
                  <rect x="15" y="29" width="9" height="2.5" rx="1.2" fill="#94A3B8" />
                  <path d="M27 32L36 23L39 26L30 35L26 36L27 32Z" fill="#F59E0B" />
                </svg>
              );
            case 6:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="var(--brand-primary-soft)" />
                  <rect x="13" y="10" width="22" height="28" rx="5" fill="#FFFFFF" stroke="var(--brand-primary-action)" strokeWidth="1.8" />
                  <rect x="18" y="8" width="12" height="5" rx="2.5" fill="var(--brand-primary-action)" />
                  <circle cx="19" cy="20" r="2" fill="var(--brand-primary)" />
                  <rect x="23" y="18.8" width="8" height="2.4" rx="1.2" fill="#CBD5E1" />
                  <circle cx="19" cy="26" r="2" fill="var(--brand-primary)" />
                  <rect x="23" y="24.8" width="8" height="2.4" rx="1.2" fill="#CBD5E1" />
                  <circle cx="19" cy="32" r="2" fill="var(--brand-primary)" />
                  <rect x="23" y="30.8" width="6" height="2.4" rx="1.2" fill="#CBD5E1" />
                </svg>
              );
            default:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#E0F2FE" fillOpacity="0.8" />
                  <path d="M10 15C10 13.3 11.3 12 13 12H23V35H13C11.3 35 10 33.7 10 32V15Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
                  <path d="M38 15C38 13.3 36.7 12 35 12H25V35H35C36.7 35 38 33.7 38 32V15Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
                  <rect x="13" y="17" width="7" height="2.2" rx="1" fill="#38BDF8" />
                  <rect x="13" y="22" width="7" height="2.2" rx="1" fill="#BAE6FD" />
                  <rect x="28" y="17" width="7" height="2.2" rx="1" fill="#38BDF8" />
                  <rect x="28" y="22" width="7" height="2.2" rx="1" fill="#BAE6FD" />
                </svg>
              );
          }
        };

        const partAcc = bank?.partAccuracy ?? {};
        const listeningAccVals = ([1, 2, 3, 4] as const)
          .map((p) => partAcc[String(p)])
          .filter((v): v is number => typeof v === "number");
        const readingAccVals = ([5, 6, 7] as const)
          .map((p) => partAcc[String(p)])
          .filter((v): v is number => typeof v === "number");
        const listeningAvgAcc =
          listeningAccVals.length > 0
            ? Math.round(
                listeningAccVals.reduce((s, v) => s + v, 0) /
                  listeningAccVals.length,
              )
            : null;
        const readingAvgAcc =
          readingAccVals.length > 0
            ? Math.round(
                readingAccVals.reduce((s, v) => s + v, 0) /
                  readingAccVals.length,
              )
            : null;

        const hasPositiveAccuracy =
          (listeningAvgAcc !== null && listeningAvgAcc > 0) ||
          (readingAvgAcc !== null && readingAvgAcc > 0);
        const estimatedToeicLabel = (() => {
          if (!hasPositiveAccuracy) return "—";
          const lAcc = listeningAvgAcc ?? readingAvgAcc ?? 0;
          const rAcc = readingAvgAcc ?? listeningAvgAcc ?? 0;
          const estL = Math.max(5, Math.min(495, Math.round(((lAcc / 100) * 495) / 5) * 5));
          const estR = Math.max(5, Math.min(495, Math.round(((rAcc / 100) * 495) / 5) * 5));
          return String(estL + estR);
        })();

        // Smart recommendation: pick lowest-accuracy attempted part, else Part 2 (or first unstarted)
        const recPartId: ToeicPartNum = (() => {
          const attempted = ([1, 2, 3, 4, 5, 6, 7] as ToeicPartNum[])
            .filter((p) => typeof partAcc[String(p)] === "number")
            .sort((a, b) => (partAcc[String(a)] ?? 100) - (partAcc[String(b)] ?? 100));
          if (attempted.length > 0 && (partAcc[String(attempted[0])] ?? 100) < 85) {
            return attempted[0]!;
          }
          const unstarted = ([2, 5, 1, 3, 4, 6, 7] as ToeicPartNum[]).find(
            (p) => partItemsMap[p].every((it) => !completedIds[it.id]),
          );
          return unstarted ?? 2;
        })();
        const recTab = partTabs.find((x) => x.id === recPartId) ?? partTabs[1]!;

        return (
          <div className="space-y-3.5 sm:space-y-5 pb-10 page-enter">
            {/* Row 1: Hero Banner (8 cols) + TOEIC Progress Card (4 cols) */}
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
                <div className="relative z-10 max-w-lg space-y-3">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                    style={{
                      backgroundColor: "var(--bg-surface-strong)",
                      color: "var(--brand-primary-text)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span>{t("TOEIC Studio", "Luyện thi TOEIC")}</span>
                  </span>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <h1
                        className="text-[20px] sm:text-[27px] font-extrabold tracking-tight leading-tight"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {t("TOEIC Listening & Reading", "Chinh phục TOEIC 990")}
                      </h1>

                      <p className="text-[12.5px] sm:text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                        {t(
                          "Practice all 7 authentic ETS parts (227 sets · 430+ questions) with detailed explanations and 200-question mock exams.",
                          "Luyện đủ 7 Part bám sát đề thật ETS (227 bài · 430+ câu hỏi) kèm giải thích chi tiết và phòng thi thử 200 câu chấm điểm tự động.",
                        )}
                      </p>
                    </div>
                    <ThemeMascotImage
                      pandaVariant="toeic"
                      alt={t("Luma TOEIC Panda", "Gấu trúc Luma luyện thi TOEIC")}
                      className="sm:hidden h-24 w-24 shrink-0 object-contain drop-shadow-sm select-none pointer-events-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                    <button
                      type="button"
                      disabled={!bank}
                      onClick={() => {
                        if (!bank) return;
                        stopSpeech();
                        setMiniTestMode(true);
                      }}
                      className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 text-[13px] font-bold shadow-sm transition hover:opacity-95 disabled:opacity-70"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>
                        {!bank
                          ? t("Loading exam...", "Đang tải đề...")
                          : t("Start Full Mock Exam", "Thi thử Full TOEIC")}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectPart(recPartId)}
                      className="glass-pill inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition hover:opacity-90"
                      style={{
                        backgroundColor: "var(--bg-surface-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                      <span>
                        {t(`Practice ${recTab.title}`, `Luyện đề xuất: ${recTab.title}`)}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Right Panda TOEIC Mascot + Speech Bubble (Desktop) */}
                <div className="hidden sm:flex relative shrink-0 items-end justify-end self-end -mr-1 select-none pointer-events-none pt-7 -mb-3">
                  <div
                    className="absolute top-0 right-1 z-20 rounded-2xl rounded-bl-sm px-3 py-1.5 text-[11.5px] font-bold shadow-sm whitespace-nowrap"
                    style={{
                      backgroundColor: "var(--bg-surface-strong)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    {t(`Target: ${targetScore}+ pts! 🎯`, `Mục tiêu: ${targetScore}+ điểm! 🎯`)}
                  </div>
                  <ThemeMascotImage
                    pandaVariant="toeic"
                    alt={t("Luma TOEIC Panda", "Gấu trúc Luma luyện thi TOEIC")}
                    className="h-40 w-40 lg:h-44 lg:w-44 object-contain drop-shadow-md"
                  />
                </div>
              </section>

              {/* TOEIC Progress & Target Score Card */}
              <section className="luma-card lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4 relative z-20">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-2 text-[14.5px] font-extrabold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <BarChart3 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                      <span>{t("TOEIC Progress", "Tiến độ TOEIC")}</span>
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        disabled={savingTarget}
                        onClick={() => setEditingTarget((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-extrabold transition hover:opacity-85"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                        title={t("Edit target score", "Đổi mục tiêu điểm TOEIC")}
                      >
                        <span>{t("Goal", "Mục tiêu")}: {targetScore}</span>
                        <Pencil className="h-3 w-3" />
                      </button>

                      {editingTarget && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={() => setEditingTarget(false)}
                          />
                          <div
                            className="absolute right-0 top-full mt-2 z-40 w-48 rounded-2xl border bg-white dark:bg-slate-900 p-2.5 shadow-2xl space-y-2"
                            style={{
                              borderColor: "var(--border-subtle)",
                            }}
                          >
                            <div className="text-[11px] font-extrabold px-1" style={{ color: "var(--text-secondary)" }}>
                              {t("Select TOEIC target", "Chọn mục tiêu TOEIC")}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[450, 550, 650, 750, 850, 900].map((sc) => (
                                <button
                                  key={sc}
                                  type="button"
                                  onClick={() => void handleSaveTargetScore(sc)}
                                  className="rounded-lg py-1.5 text-[12px] font-extrabold transition"
                                  style={{
                                    backgroundColor:
                                      targetScore === sc
                                        ? "var(--brand-primary-action)"
                                        : "var(--bg-elevated)",
                                    color:
                                      targetScore === sc
                                        ? "#FFFFFF"
                                        : "var(--text-primary)",
                                  }}
                                >
                                  {sc}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-[13.5px]">
                        <span className="text-[16px] font-extrabold" style={{ color: "var(--text-primary)" }}>
                          {totalDone}/{allItems.length}
                        </span>{" "}
                        <span style={{ color: "var(--text-secondary)" }}>
                          {t("items", "bài tập")}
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

                <div className="grid grid-cols-3 gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                  <button
                    type="button"
                    onClick={() => setShowEstInfo((v) => !v)}
                    className="rounded-xl p-2 text-center transition hover:opacity-90 border bg-sky-50/90 dark:bg-sky-500/15 border-sky-200/70 dark:border-sky-400/25"
                    title={t(
                      "Estimated from your Listening & Reading practice accuracy (10–990 scale)",
                      "Ước tính từ tỷ lệ làm đúng khi luyện tập Listening & Reading (thang 10–990)",
                    )}
                  >
                    <div
                      className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: "rgba(14, 165, 233, 0.14)",
                        color: darkMode ? "#7DD3FC" : "#0284C7",
                      }}
                    >
                      <Trophy className="h-3.5 w-3.5" />
                    </div>
                    <div className="text-[13px] font-extrabold leading-tight" style={{ color: "var(--text-primary)" }}>
                      {estimatedToeicLabel}
                    </div>
                    <div className="text-[10.5px] mt-0.5 inline-flex items-center justify-center gap-0.5" style={{ color: "var(--text-secondary)" }}>
                      <span>{t("Est. Score", "Điểm dự kiến")}</span>
                      <Info className="h-2.5 w-2.5 opacity-70" />
                    </div>
                  </button>

                  <div className="rounded-xl p-2 text-center border bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/70 dark:border-indigo-400/25">
                    <div
                      className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full"
                      style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                    >
                      <Headphones className="h-3.5 w-3.5" />
                    </div>
                    <div className="text-[13px] font-extrabold leading-tight" style={{ color: "var(--text-primary)" }}>
                      {listeningAvgAcc !== null ? `${listeningAvgAcc}%` : "—"}
                    </div>
                    <div className="text-[10.5px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                      Listening
                    </div>
                  </div>

                  <div className="rounded-xl p-2 text-center border bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/70 dark:border-amber-400/25">
                    <div
                      className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: "var(--accent-warm-soft)",
                        color: "var(--accent-warm-text)",
                      }}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                    </div>
                    <div className="text-[13px] font-extrabold leading-tight" style={{ color: "var(--text-primary)" }}>
                      {readingAvgAcc !== null ? `${readingAvgAcc}%` : "—"}
                    </div>
                    <div className="text-[10.5px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                      Reading
                    </div>
                  </div>
                </div>
                {showEstInfo && (
                  <p
                    className="rounded-xl px-3 py-2 text-[11px] font-medium leading-relaxed"
                    style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                  >
                    {t(
                      "Est. Score is calculated from your latest practice accuracy in Listening (P1–P4) & Reading (P5–P7) on the 10–990 scale. Mock exams do not distort this score.",
                      "Điểm dự kiến tính từ độ chính xác luyện tập gần nhất ở Listening (P1–P4) & Reading (P5–P7) trên thang 10–990. Thi thử bỏ dở sẽ không làm tụt chỉ số này.",
                    )}
                  </p>
                )}
              </section>
            </div>

            {/* Row 1.5: Weakness Diagnosis & Error Bank */}
            {(() => {
              const wrongParts = ([1, 2, 3, 4, 5, 6, 7] as ToeicPartNum[])
                .map((p) => ({
                  part: p,
                  items: partItemsMap[p],
                  wrongIdx: partItemsMap[p].findIndex((it) => Boolean(wrongIds[it.id])),
                  wrongCount: partItemsMap[p].filter((it) => Boolean(wrongIds[it.id])).length,
                }))
                .filter((x) => x.wrongCount > 0);
              const totalWrong = wrongParts.reduce((s, x) => s + x.wrongCount, 0);

              const attemptedAccList = ([1, 2, 3, 4, 5, 6, 7] as ToeicPartNum[])
                .map((p) => {
                  const done = partItemsMap[p].filter((it) => Boolean(completedIds[it.id])).length;
                  const acc = partAcc[String(p)];
                  return done > 0 && typeof acc === "number" ? { part: p, acc } : null;
                })
                .filter((x): x is { part: ToeicPartNum; acc: number } => x !== null)
                .sort((a, b) => a.acc - b.acc);

              const weakest = attemptedAccList[0] ?? null;
              if (totalWrong === 0 && !weakest) return null;

              return (
                <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {weakest && (
                    <div
                      className={`luma-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        totalWrong > 0 ? "lg:col-span-7" : "lg:col-span-12"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:text-amber-300">
                          <Target className="h-3.5 w-3.5" />
                          <span>{t("Weakness Diagnosis", "Chẩn đoán điểm yếu")}</span>
                        </div>
                        <p className="text-[13.5px] font-bold leading-snug" style={{ color: "var(--text-primary)" }}>
                          {hasPositiveAccuracy && Number(estimatedToeicLabel) >= targetScore
                            ? t(
                                `Part ${weakest.part} is at ${weakest.acc}% — polish ${PART_FOCUS_HINTS[weakest.part].en} to push beyond your ${targetScore} goal.`,
                                `Part ${weakest.part} đạt ${weakest.acc}% — ôn thêm ${PART_FOCUS_HINTS[weakest.part].vi} để bứt phá vượt mốc ${targetScore}.`,
                              )
                            : t(
                                `Part ${weakest.part} is at ${weakest.acc}% — focus on ${PART_FOCUS_HINTS[weakest.part].en} to reach ${targetScore}.`,
                                `Part ${weakest.part} đạt ${weakest.acc}% — cần ưu tiên ôn ${PART_FOCUS_HINTS[weakest.part].vi} để chạm mốc ${targetScore}.`,
                              )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setItemFilter("todo");
                          handleSelectPart(weakest.part);
                        }}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
                        style={{ backgroundColor: "var(--brand-primary-action)" }}
                      >
                        <span>{t(`Practice Part ${weakest.part}`, `Luyện Part ${weakest.part} ngay`)}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {totalWrong > 0 && (
                    <div
                      className={`luma-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        weakest ? "lg:col-span-5" : "lg:col-span-12"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-600 dark:text-rose-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>{t("Error Bank", "Câu cần ôn lại")}</span>
                        </div>
                        <p className="text-[13.5px] font-bold leading-snug" style={{ color: "var(--text-primary)" }}>
                          {t(
                            `${totalWrong} missed items across ${wrongParts.map((x) => `P${x.part}`).join(", ")}.`,
                            `${totalWrong} câu làm sai ở ${wrongParts.map((x) => `P${x.part}`).join(", ")} đang chờ ôn lại.`,
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const first = wrongParts[0];
                          if (!first) return;
                          setItemFilter("wrong");
                          setPart(first.part);
                          setIndices((prev) => ({
                            ...prev,
                            [first.part]: first.wrongIdx >= 0 ? first.wrongIdx : 0,
                          }));
                          resetCurrentAttempt();
                          setShowQuestionList(false);
                          setInPractice(true);
                        }}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{t("Review Mistakes", "Ôn câu làm sai")}</span>
                      </button>
                    </div>
                  )}
                </section>
              );
            })()}

            {/* Row 2: Listening (Part 1 – Part 4) Floating Frosted Glass Cards (Matches Dashboard) */}
            <section className="space-y-3.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <ClayIcon name="headphones" className="h-8 w-8 shrink-0" />
                  <h3
                    className="text-[15px] sm:text-[16px] font-extrabold tracking-tight whitespace-nowrap"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Listening (Part 1–4)
                  </h3>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
                    style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                  >
                    {t("Done", "Đã làm")} {listeningDone}/{listeningTotal}
                    {listeningDone > 0 && listeningAvgAcc !== null
                      ? ` · ${t("Acc", "Đúng")} ${listeningAvgAcc}%`
                      : ""}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                    {t("Listening speed (Practice):", "Tốc độ nghe (Luyện tập):")}
                  </span>
                  {[0.85, 1.0, 1.15].map((spd) => {
                    const active = rate === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setRate(spd)}
                        className={`rounded-full px-3 py-1 text-[11.5px] font-bold transition ${
                          active ? "btn-accent shadow-sm" : "glass-pill"
                        }`}
                        style={active ? undefined : { color: "var(--text-primary)" }}
                      >
                        {spd === 1 ? "1.0x" : `${spd}x`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {partTabs.filter((tab) => tab.id <= 4).map((tab) => {
                  const items = partItemsMap[tab.id];
                  const done = items.filter((it) => Boolean(completedIds[it.id])).length;
                  const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
                  const acc = partAcc[String(tab.id)];
                  const desc = partDescMap[tab.id];
                  return (
                    <div
                      key={tab.id}
                      onClick={() => handleSelectPart(tab.id)}
                      className="luma-card luma-card-interactive group cursor-pointer p-3.5 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="space-y-1">
                          <span
                            className="inline-block rounded-md px-2 py-0.5 text-[10.5px] font-extrabold"
                            style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                          >
                            {tab.title}
                          </span>
                          <div className="text-[15.5px] font-extrabold tracking-tight" style={{ color: "var(--text-primary)" }}>{tab.subtitle}</div>
                          <p className="text-[12px] leading-relaxed line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                            {t(desc.en, desc.vi)}
                          </p>
                        </div>
                        {renderPartArt(tab.id)}
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[11.5px] font-bold">
                            <span style={{ color: "var(--text-primary)" }}>{done} / {tab.count} {t("items", "bài")}</span>
                            <span style={{ color: "var(--brand-primary-text)" }}>
                              {pct}% · {done > 0 && typeof acc === "number" ? `${t("Acc", "Đúng")} ${acc}%` : "—"}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: "var(--brand-primary)" }} />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectPart(tab.id)}
                          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[12.5px] font-bold transition-all group-hover:shadow-sm"
                          style={{
                            backgroundColor: done > 0 ? "var(--brand-primary-action)" : "var(--brand-primary-soft)",
                            color: done > 0 ? "#FFFFFF" : "var(--brand-primary-text)",
                          }}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>{done > 0 ? t("Continue", "Tiếp tục") : t("Practice", "Luyện tập")}</span>
                          </span>
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Row 3: Reading (Part 5 – Part 7) Floating Frosted Glass Cards (Matches Dashboard) */}
            <section className="space-y-3.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <ClayIcon name="book" className="h-8 w-8 shrink-0" />
                  <h3
                    className="text-[15px] sm:text-[16px] font-extrabold tracking-tight whitespace-nowrap"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Reading (Part 5–7)
                  </h3>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
                    style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                  >
                    {t("Done", "Đã làm")} {readingDone}/{readingTotal}
                    {readingDone > 0 && readingAvgAcc !== null
                      ? ` · ${t("Acc", "Đúng")} ${readingAvgAcc}%`
                      : ""}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {partTabs.filter((tab) => tab.id >= 5).map((tab) => {
                  const items = partItemsMap[tab.id];
                  const done = items.filter((it) => Boolean(completedIds[it.id])).length;
                  const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
                  const acc = partAcc[String(tab.id)];
                  const desc = partDescMap[tab.id];
                  return (
                    <div
                      key={tab.id}
                      onClick={() => handleSelectPart(tab.id)}
                      className="luma-card luma-card-interactive group cursor-pointer p-3.5 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="space-y-1">
                          <span
                            className="inline-block rounded-md px-2 py-0.5 text-[10.5px] font-extrabold"
                            style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                          >
                            {tab.title}
                          </span>
                          <div className="text-[15.5px] font-extrabold tracking-tight" style={{ color: "var(--text-primary)" }}>{tab.subtitle}</div>
                          <p className="text-[12px] leading-relaxed line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                            {t(desc.en, desc.vi)}
                          </p>
                        </div>
                        {renderPartArt(tab.id)}
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[11.5px] font-bold">
                            <span style={{ color: "var(--text-primary)" }}>{done} / {tab.count} {t("items", "bài")}</span>
                            <span style={{ color: "var(--brand-primary-text)" }}>
                              {pct}% · {done > 0 && typeof acc === "number" ? `${t("Acc", "Đúng")} ${acc}%` : "—"}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: "var(--brand-primary)" }} />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectPart(tab.id)}
                          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[12.5px] font-bold transition-all group-hover:shadow-sm"
                          style={{
                            backgroundColor: done > 0 ? "var(--brand-primary-action)" : "var(--brand-primary-soft)",
                            color: done > 0 ? "#FFFFFF" : "var(--brand-primary-text)",
                          }}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>{done > 0 ? t("Continue", "Tiếp tục") : t("Practice", "Luyện tập")}</span>
                          </span>
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        );
      })()}

      {/* Main Exercise Area (only shown after picking a Part) */}
      {inPractice && (loading ? (
        <div className="flex min-h-[300px] items-center justify-center luma-card">
          <div className="flex items-center gap-3 text-sm font-medium text-stone-500">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary-action)]" />
            {t("Loading TOEIC Listening bank...", "Đang tải ngân hàng đề nghe TOEIC...")}
          </div>
        </div>
      ) : !currentItem ? (
        <div className="luma-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {t("No exercises found for this part.", "Chưa có bài tập cho phần này.")}
        </div>
      ) : (
        <div className="space-y-4 px-3 pt-2.5 lg:px-0 lg:pt-0">
          {/* Compact Focus Top Bar + Collapsible Question List */}
          {(() => {
            const doneCount = currentList.filter((item) => Boolean(completedIds[item.id])).length;
            const wrongCount = currentList.filter((item) => Boolean(wrongIds[item.id])).length;
            const todoCount = currentList.length - doneCount;
            const partPct = currentList.length > 0 ? Math.round((doneCount / currentList.length) * 100) : 0;
            const visibleEntries = currentList
              .map((item, idx) => ({
                item,
                idx,
                isDone: Boolean(completedIds[item.id]),
                isWrong: Boolean(wrongIds[item.id]),
              }))
              .filter((e) =>
                itemFilter === "todo"
                  ? !e.isDone
                  : itemFilter === "wrong"
                    ? e.isWrong
                    : itemFilter === "done"
                      ? e.isDone
                      : true,
              );

            return (
              <div className="space-y-3">
                {/* Upgraded Focus Study Studio Top Bar */}
                <div className="luma-card px-4 py-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          stopSpeech();
                          setInPractice(false);
                          void loadBank(true);
                        }}
                        className="inline-flex h-8 w-8 sm:w-auto items-center justify-center sm:justify-start gap-1 rounded-full glass-pill sm:px-3 text-xs font-bold hover:opacity-85 shrink-0"
                        title={t("TOEIC Hub", "Tổng quan")}
                        aria-label={t("TOEIC Hub", "Tổng quan")}
                      >
                        <ChevronLeft className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        <span className="hidden sm:inline">{t("TOEIC Hub", "Tổng quan")}</span>
                      </button>
                      <span
                        className="rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-[11.5px] font-extrabold shrink-0"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        <span className="sm:hidden">P{part}</span>
                        <span className="hidden sm:inline">Part {part}</span>
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold truncate" style={{ color: "var(--text-primary)" }}>
                        <span className="sm:hidden">{currentIndex + 1}/{currentList.length}</span>
                        <span className="hidden sm:inline">{t("Q", "Câu")} {currentIndex + 1} / {currentList.length}</span>
                      </span>
                      <span className="hidden sm:inline-block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                        · {doneCount}/{currentList.length} ({partPct}%)
                      </span>
                    </div>

                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                      {part <= 4 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setRate((r) => (r === 1 ? 0.85 : r === 0.85 ? 1.15 : 1.0))
                            }
                            title={t("Playback speed", "Tốc độ nghe")}
                            className="flex sm:hidden h-8 items-center justify-center rounded-full glass-pill px-2 text-[11px] font-extrabold hover:opacity-85"
                          >
                            {rate === 1 ? "1.0x" : `${rate}x`}
                          </button>
                          <div className="hidden sm:flex items-center gap-1 mr-1 rounded-full p-0.5" style={{ backgroundColor: "var(--bg-elevated)" }}>
                            {[0.85, 1.0, 1.15].map((spd) => (
                              <button
                                key={spd}
                                type="button"
                                onClick={() => setRate(spd)}
                                className="rounded-full px-2.5 py-1 text-[11px] font-bold transition"
                                style={
                                  rate === spd
                                    ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                    : { color: "var(--text-secondary)" }
                                }
                              >
                                {spd === 1 ? "1.0x" : `${spd}x`}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => goToStep(-1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full glass-pill hover:opacity-85"
                        title={t("Previous", "Câu trước")}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full glass-pill hover:opacity-85"
                        title={t("Next", "Câu tiếp")}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQuestionList((v) => !v)}
                        title={t("List & AI", "Danh sách & AI")}
                        aria-label={t("List & AI", "Danh sách & AI")}
                        className="inline-flex h-8 w-8 sm:w-auto items-center justify-center gap-1.5 rounded-full sm:px-3 text-xs font-bold transition"
                        style={
                          showQuestionList
                            ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                            : {
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }
                        }
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t("List & AI", "Danh sách & AI")}</span>
                        <span className="hidden sm:inline text-[10px] opacity-75">
                          {showQuestionList ? "▲" : "▼"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Smooth Progress Bar + Quick Part 1-7 Switcher (desktop only) */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1 md:max-w-md">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${partPct}%`,
                            backgroundColor: "var(--brand-primary)",
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-extrabold shrink-0" style={{ color: "var(--brand-primary-text)" }}>
                        {partPct}%
                      </span>
                    </div>

                    <div className="hidden md:flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                      {([1, 2, 3, 4, 5, 6, 7] as const).map((p) => {
                        const isCur = p === part;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => handleSelectPart(p)}
                            className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition"
                            style={
                              isCur
                                ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                            }
                          >
                            P{p}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {showQuestionList && (
                  <div
                    className="luma-card p-3.5 sm:p-4 space-y-3"
                    style={{ backgroundColor: "var(--bg-surface-strong)" }}
                  >
                    {/* Top Row: Filter Tabs + Inline AI Generator */}
                    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                      <div
                        className="flex items-center gap-1 rounded-xl p-0.5 w-fit"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        {(
                          [
                            { id: "todo", label: `${t("To Do", "Chưa làm")} (${todoCount})` },
                            { id: "wrong", label: `${t("Wrong", "Làm sai")} (${wrongCount})` },
                            { id: "done", label: `${t("Done", "Đã làm")} (${doneCount})` },
                            { id: "all", label: `${t("All", "Tất cả")} (${currentList.length})` },
                          ] as const
                        ).map((tab) => {
                          const active = itemFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setItemFilter(tab.id);
                                setListVisibleLimit(18);
                              }}
                              className="rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition"
                              style={{
                                backgroundColor: active ? "var(--bg-surface-strong)" : "transparent",
                                color: active ? "var(--brand-primary-text)" : "var(--text-muted)",
                              }}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 lg:max-w-md">
                        <input
                          type="text"
                          value={topicInput}
                          onChange={(e) => setTopicInput(e.target.value)}
                          placeholder={t(
                            "Optional topic (e.g. Airport, Office)",
                            "Chủ đề tuỳ chọn (vd: Sân bay, Văn phòng)",
                          )}
                          className="h-8 flex-1 rounded-xl border px-3 text-xs outline-none transition focus:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />
                        <button
                          type="button"
                          disabled={generating}
                          onClick={() => void handleGenerateNew()}
                          className="btn-ai-magic inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold disabled:opacity-60"
                        >
                          {generating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          {generating
                            ? t("Generating 10...", "Đang tạo 10 bài...")
                            : t("Generate 10 New (AI)", "Tạo 10 bài mới (AI)")}
                        </button>
                      </div>
                    </div>

                    {/* Question Jump Grid */}
                    {visibleEntries.length > 0 ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {visibleEntries
                            .slice(0, listVisibleLimit)
                            .map(({ item, idx, isDone, isWrong }) => {
                              const isActive = idx === currentIndex;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    goToIndex(idx);
                                    setShowQuestionList(false);
                                  }}
                                  className="inline-flex h-8 min-w-[36px] items-center justify-center rounded-xl px-2 text-xs font-bold transition"
                                  style={
                                    isActive
                                      ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                      : isWrong
                                        ? {
                                            backgroundColor: "rgba(244, 63, 94, 0.14)",
                                            color: "#E11D48",
                                            border: "1px solid rgba(244, 63, 94, 0.35)",
                                          }
                                        : isDone
                                          ? { backgroundColor: "var(--status-success-soft)", color: "var(--status-success-text)" }
                                          : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                                  }
                                >
                                  {idx + 1}
                                </button>
                              );
                            })}
                        </div>
                        {(visibleEntries.length > listVisibleLimit || listVisibleLimit > 18) && (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {visibleEntries.length > listVisibleLimit && (
                              <button
                                type="button"
                                onClick={() => setListVisibleLimit((n) => n + 24)}
                                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-bold transition hover:opacity-85"
                                style={{
                                  backgroundColor: "var(--brand-primary-soft)",
                                  color: "var(--brand-primary-text)",
                                }}
                              >
                                {t(
                                  `Show more (+${Math.min(24, visibleEntries.length - listVisibleLimit)} · ${visibleEntries.length - listVisibleLimit} left)`,
                                  `Xem thêm (+${Math.min(24, visibleEntries.length - listVisibleLimit)} · còn ${visibleEntries.length - listVisibleLimit})`,
                                )}
                              </button>
                            )}
                            {listVisibleLimit > 18 && visibleEntries.length > 18 && (
                              <button
                                type="button"
                                onClick={() => setListVisibleLimit(18)}
                                className="glass-pill rounded-full px-3 py-1 text-[11.5px] font-bold hover:opacity-85"
                              >
                                {t("Collapse", "Thu gọn")}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        className="rounded-xl p-3 text-center text-xs font-medium"
                        style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                      >
                        {t("No questions in this filter.", "Không có câu nào trong mục lọc này.")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* PART 1: PHOTOGRAPHS + 4-SENTENCE DICTATION */}
          {currentItem.part === 1 && (
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-12 lg:items-start">
              <div className="space-y-4 lg:col-span-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-1">
                <div className="luma-card overflow-hidden">
                  <div className="relative aspect-video w-full bg-stone-100 dark:bg-[var(--bg-elevated)]">
                    <img
                      src={currentItem.imageUrl}
                      alt={`TOEIC Part 1 Scene ${currentIndex + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {t(
                        `${formatVoiceLabel(currentItem.voice)} Voice`,
                        `Giọng ${formatVoiceLabel(currentItem.voice)}`,
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
                    <button
                      type="button"
                      onClick={() => handlePlayPart1Full(currentItem)}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--brand-primary-action)] px-3.5 text-[13px] font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)]"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4 shrink-0" />
                          <span>{t("Stop Audio", "Dừng phát")}</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 shrink-0" />
                          <span>{t("Play (A → D)", "Nghe cả 4 câu")}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl glass-pill px-3 text-[12.5px] font-bold hover:opacity-85"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                      <span>{t("Reset", "Làm lại")}</span>
                    </button>
                  </div>
                </div>

                {/* Quick Choice A/B/C/D */}
                <div className="luma-card p-3.5 sm:p-5">
                  <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                    {t(
                      "1. Select the best description (A–D)",
                      "1. Chọn câu mô tả đúng nhất bức ảnh (A–D)",
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2.5">
                    {OPTION_LETTERS.map((letter, idx) => {
                      const selected = p1Choice === idx;
                      const isCorrect = currentItem.correctIndex === idx;
                      let style =
                        "glass-pill hover:border-[var(--brand-primary)] text-slate-800 dark:text-slate-100";
                      if (p1Checked) {
                        if (isCorrect) {
                          style =
                            "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                        } else if (selected) {
                          style =
                            "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                        }
                      } else if (selected) {
                        style =
                          "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-2 ring-[var(--brand-primary)]/30 dark:text-[var(--brand-primary-text)]";
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => !p1Checked && setP1Choice(idx)}
                          className={`flex items-center justify-center gap-1.5 rounded-2xl border py-3 text-sm font-bold transition ${style}`}
                        >
                          ({letter})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4-Sentence Dictation Panel */}
              <div className="space-y-4 lg:col-span-6">
                <div className="luma-card p-3.5 sm:p-5">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                      {t(
                        "2. Dictation (optional)",
                        "2. Chép chính tả 4 câu (tùy chọn)",
                      )}
                    </h3>
                    <p className="hidden sm:block mt-0.5 text-xs text-stone-500 dark:text-zinc-400">
                      {t(
                        "Click the speaker to replay one statement, or the eye icon to peek at that line.",
                        "Bấm loa để nghe lại từng câu, hoặc bấm biểu tượng mắt để xem riêng lời thoại câu đó.",
                      )}
                    </p>
                  </div>

                  <div className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-3">
                    {currentItem.statements.map((stmt, idx) => {
                      const letter = OPTION_LETTERS[idx];
                      const accuracy = p1Checked
                        ? computeWordAccuracy(stmt, p1Dictation[idx])
                        : null;
                      const isActiveAudio = activeStep === idx;
                      const isRevealed = p1Revealed[idx];

                      return (
                        <div
                          key={letter}
                          className={`rounded-xl sm:rounded-2xl border p-2.5 sm:p-3 space-y-2 transition ${
                            isActiveAudio
                              ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10"
                              : "border-[var(--border-subtle)] bg-white/55 dark:bg-slate-900/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handlePlaySingle(stmt, currentItem.voice)
                                }
                                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-white px-2.5 text-xs font-bold text-[var(--brand-primary-action)] shadow-sm ring-1 ring-stone-200 hover:bg-stone-50 dark:bg-[var(--bg-elevated)] dark:text-[var(--brand-primary-text)] dark:ring-zinc-700"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>{t(`Listen (${letter})`, `Nghe (${letter})`)}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setP1Revealed((prev) => {
                                    const next: [boolean, boolean, boolean, boolean] = [...prev];
                                    next[idx] = !next[idx];
                                    return next;
                                  })
                                }
                                aria-label={
                                  isRevealed
                                    ? t(`Hide script (${letter})`, `Ẩn lời thoại (${letter})`)
                                    : t(`Show script (${letter})`, `Xem lời thoại (${letter})`)
                                }
                                title={
                                  isRevealed
                                    ? t(`Hide script (${letter})`, `Ẩn lời thoại (${letter})`)
                                    : t(`Show script (${letter})`, `Xem lời thoại (${letter})`)
                                }
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/80 text-stone-600 transition hover:text-[var(--brand-primary)] dark:bg-[var(--bg-elevated)] dark:text-zinc-300"
                              >
                                {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                            {p1Checked && p1Dictation[idx].trim() !== "" && (
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  (accuracy ?? 0) >= 80
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                }`}
                              >
                                {accuracy}%
                              </span>
                            )}
                          </div>
                          {(showDictationPractice && !p1Checked) && (
                            <textarea
                              rows={2}
                              value={p1Dictation[idx]}
                              disabled={p1Checked}
                              onChange={(e) => {
                                const next: [string, string, string, string] = [
                                  ...p1Dictation,
                                ];
                                next[idx] = e.target.value;
                                setP1Dictation(next);
                              }}
                              placeholder={t(
                                `Type statement (${letter}) you heard...`,
                                `Gõ lại câu (${letter}) bạn nghe được...`,
                              )}
                              className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-white/90 dark:bg-slate-900/60 px-3 py-2 text-[13.5px] leading-snug outline-none focus:border-[var(--brand-primary)] disabled:opacity-80"
                            />
                          )}

                          {!p1Checked && isRevealed && (
                            <div className="mt-2 pl-1 text-xs font-medium text-stone-600 dark:text-zinc-300">
                              <span className="text-stone-400 dark:text-zinc-500">
                                {t("Transcript", "Lời thoại")}:{" "}
                              </span>
                              {stmt}
                            </div>
                          )}

                          {p1Checked && (
                            <div className="mt-2.5 space-y-1 pl-1 text-xs">
                              <div className="flex items-center justify-between">
                                <span
                                  className={`font-semibold ${
                                    idx === currentItem.correctIndex
                                      ? "text-emerald-700 dark:text-emerald-400"
                                      : "text-stone-600 dark:text-zinc-300"
                                  }`}
                                >
                                  {idx === currentItem.correctIndex
                                    ? `✓ ${t("Correct answer", "Đáp án đúng")}: `
                                    : `${t("Transcript", "Lời thoại")}: `}
                                  {stmt}
                                </span>
                                {p1Dictation[idx].trim() !== "" && (
                                  <span
                                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 font-semibold ${
                                      (accuracy ?? 0) >= 80
                                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                    }`}
                                  >
                                    {accuracy}%
                                  </span>
                                )}
                              </div>
                              {p1Dictation[idx].trim() !== "" && (
                                <div className="mt-1.5 flex flex-wrap gap-1 text-[11.5px] leading-relaxed">
                                  {computeDictationDiff(stmt, p1Dictation[idx]).map((tok, tIdx) => (
                                    <span
                                      key={`${tIdx}-${tok.word}`}
                                      className={
                                        tok.matched
                                          ? "rounded px-1 font-medium text-emerald-700 dark:text-emerald-300"
                                          : "rounded bg-rose-500/15 px-1 font-semibold text-rose-600 underline decoration-rose-400/70 dark:text-rose-300"
                                      }
                                    >
                                      {tok.word}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {!p1Checked ? (
                    <div className="mt-4 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setShowDictationPractice((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-xl glass-pill px-3 py-1.5 text-xs font-bold hover:opacity-85"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>
                          {showDictationPractice
                            ? t("Hide dictation boxes", "Ẩn ô chép chính tả")
                            : t("Optional dictation practice", "Luyện chép chính tả (tùy chọn)")}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => checkPart1(currentItem)}
                        className="w-full rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Check Answer & Transcript", "Kiểm tra đáp án & Lời thoại")}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 p-4 text-sm text-stone-800 dark:text-zinc-200">
                      <div className="flex items-center gap-2 font-bold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                        {p1Choice === currentItem.correctIndex ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-500" />
                        )}
                        {t("Answer", "Đáp án")}: ({OPTION_LETTERS[currentItem.correctIndex]})
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                        {formatExplanation(
                          currentItem.explanationVi,
                          currentItem.explanationEn,
                          OPTION_LETTERS[currentItem.correctIndex]!,
                          currentItem.statements[currentItem.correctIndex],
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          openVocabPicker(
                            currentItem.statements.join(" "),
                            currentItem.statements[currentItem.correctIndex] ?? "",
                          )
                        }
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-85"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        <span>{t("+ Save vocab", "+ Lưu từ vựng")}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PART 2: QUESTION - RESPONSE */}
          {currentItem.part === 2 && (
            <div className="luma-card p-3.5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200 whitespace-nowrap">
                    {formatVoiceLabel(currentItem.questionVoice)} Q ·{" "}
                    {formatVoiceLabel(currentItem.responseVoice)} A
                  </span>
                  {p2Checked && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                      {currentItem.questionType}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handlePlayPart2Full(currentItem)}
                    className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--brand-primary-action)] px-3.5 text-[13px] font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-4 w-4 shrink-0" />
                        <span>{t("Stop", "Dừng")}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 shrink-0" />
                        <span>{t("Play Q + A/B/C", "Nghe Q + A/B/C")}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={resetCurrentAttempt}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl glass-pill px-3 text-[12.5px] font-bold hover:opacity-85"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>{t("Reset", "Làm lại")}</span>
                  </button>
                </div>
              </div>

              {/* Optional Question Dictation */}
              <div className="mt-4 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3 sm:p-4 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-700 dark:text-zinc-300 leading-snug">
                    {t(
                      "Question (dictation optional)",
                      "Câu hỏi (chép chính tả tùy chọn)",
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handlePlaySingle(
                        currentItem.questionText,
                        currentItem.questionVoice,
                      )
                    }
                    className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-white px-2.5 text-xs font-semibold text-[var(--brand-primary-action)] ring-1 ring-stone-200 dark:bg-[var(--bg-elevated)] dark:text-[var(--brand-primary-text)] dark:ring-zinc-700"
                  >
                    <Volume2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{t("Replay Q", "Nghe câu hỏi")}</span>
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {showDictationPractice && !p2Checked && (
                    <textarea
                      rows={2}
                      value={p2DictationQ}
                      disabled={p2Checked}
                      onChange={(e) => setP2DictationQ(e.target.value)}
                      placeholder={t(
                        "Type the question you heard...",
                        "Gõ lại câu hỏi bạn nghe được...",
                      )}
                      className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-white/90 dark:bg-slate-900/60 px-3 py-2 text-[13.5px] leading-snug outline-none focus:border-[var(--brand-primary)]"
                    />
                  )}
                </div>
                {!p2Checked && p2RevealedQ && (
                  <p className="mt-2 text-xs font-medium text-stone-600 dark:text-zinc-300">
                    Q: {currentItem.questionText}
                  </p>
                )}
                {p2Checked && (
                  <div className="mt-2 space-y-1">
                    <p className="text-xs font-semibold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                      Q: {currentItem.questionText}
                    </p>
                    {p2DictationQ.trim() !== "" && (
                      <div className="flex flex-wrap gap-1 text-[11.5px] leading-relaxed">
                        {computeDictationDiff(currentItem.questionText, p2DictationQ).map((tok, tIdx) => (
                          <span
                            key={`${tIdx}-${tok.word}`}
                            className={
                              tok.matched
                                ? "rounded px-1 font-medium text-emerald-700 dark:text-emerald-300"
                                : "rounded bg-rose-500/15 px-1 font-semibold text-rose-600 underline decoration-rose-400/70 dark:text-rose-300"
                            }
                          >
                            {tok.word}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 3 Response Choices */}
              <div className="mt-4 space-y-2.5">
                <div className="text-xs font-bold text-stone-700 dark:text-zinc-300">
                  {t(
                    "Choose the best response (A–C)",
                    "Chọn câu đáp lại phù hợp nhất (A–C)",
                  )}
                </div>
                {currentItem.responses.map((resp, idx) => {
                  const letter = OPTION_LETTERS[idx];
                  const selected = p2Choice === idx;
                  const isCorrect = currentItem.correctIndex === idx;
                  let borderClass =
                    "glass-pill";
                  if (p2Checked) {
                    if (isCorrect) {
                      borderClass =
                        "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30";
                    } else if (selected) {
                      borderClass =
                        "border-rose-500 bg-rose-50/70 dark:bg-rose-950/30";
                    }
                  } else if (selected) {
                    borderClass =
                      "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/10 ring-2 ring-[var(--brand-primary)]/25";
                  }

                  return (
                    <div
                      key={letter}
                      className={`rounded-2xl border p-3.5 transition ${borderClass}`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => !p2Checked && setP2Choice(idx)}
                              className={`inline-flex h-8 shrink-0 px-3 items-center justify-center rounded-xl text-xs font-bold transition ${
                                selected
                                  ? "bg-[var(--brand-primary-action)] text-white"
                                  : "bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
                              }`}
                            >
                              ({letter})
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handlePlaySingle(resp, currentItem.responseVoice)
                              }
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl glass-pill px-2.5 text-xs font-bold hover:opacity-85"
                              title={t(`Replay (${letter})`, `Nghe lại (${letter})`)}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span>{t("Listen", "Nghe")}</span>
                            </button>
                          </div>

                        </div>

                        {showDictationPractice && !p2Checked && (
                          <textarea
                            rows={2}
                            value={p2DictationR[idx]}
                            disabled={p2Checked}
                            onChange={(e) => {
                              const next: [string, string, string] = [
                                ...p2DictationR,
                              ];
                              next[idx] = e.target.value;
                              setP2DictationR(next);
                            }}
                            placeholder={t(
                              `Type statement (${letter}) you heard...`,
                              `Gõ lại câu (${letter}) bạn nghe được...`,
                            )}
                            className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-white/90 dark:bg-slate-900/60 px-3 py-2 text-[13.5px] leading-snug outline-none focus:border-[var(--brand-primary)]"
                          />
                        )}
                      </div>

                      {!p2Checked && p2RevealedR[idx] && (
                        <div className="mt-2 pl-1 text-xs font-medium text-stone-600 dark:text-zinc-300">
                          ({letter}) {resp}
                        </div>
                      )}

                      {p2Checked && (
                        <div className="mt-2 pl-1 space-y-1">
                          <div className="text-xs font-medium text-stone-700 dark:text-zinc-300">
                            ({letter}) {resp}
                          </div>
                          {p2DictationR[idx].trim() !== "" && (
                            <div className="flex flex-wrap gap-1 text-[11.5px] leading-relaxed">
                              {computeDictationDiff(resp, p2DictationR[idx]).map((tok, tIdx) => (
                                <span
                                  key={`${tIdx}-${tok.word}`}
                                  className={
                                    tok.matched
                                      ? "rounded px-1 font-medium text-emerald-700 dark:text-emerald-300"
                                      : "rounded bg-rose-500/15 px-1 font-semibold text-rose-600 underline decoration-rose-400/70 dark:text-rose-300"
                                  }
                                >
                                  {tok.word}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!p2Checked ? (
                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setShowDictationPractice((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl glass-pill px-3 py-1.5 text-xs font-bold hover:opacity-85"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>
                      {showDictationPractice
                        ? t("Hide dictation boxes", "Ẩn ô chép chính tả")
                        : t("Optional dictation practice", "Luyện chép chính tả (tùy chọn)")}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => checkPart2(currentItem)}
                    className="w-full rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                  >
                    {t("Check Answer", "Kiểm tra đáp án")}
                  </button>
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 p-4 text-sm">
                  <div className="flex items-center gap-2 font-bold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                    {p2Choice === currentItem.correctIndex ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                    {t("Correct Response", "Đáp án đúng")}: ({OPTION_LETTERS[currentItem.correctIndex]})
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                    {formatExplanation(
                      currentItem.explanationVi,
                      currentItem.explanationEn,
                      OPTION_LETTERS[currentItem.correctIndex]!,
                      currentItem.responses[currentItem.correctIndex],
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      openVocabPicker(
                        `${currentItem.questionText} ${currentItem.responses.join(" ")}`,
                        currentItem.questionText,
                      )
                    }
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-85"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>{t("+ Save vocab", "+ Lưu từ vựng")}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PART 3 & PART 4: CONVERSATIONS & TALKS */}
          {(currentItem.part === 3 || currentItem.part === 4) && (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-1">
                <div className="luma-card p-5">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <FileText className="h-3.5 w-3.5" />
                    {currentItem.part === 3
                      ? currentItem.contextLabel
                      : `${currentItem.talkType} (${formatVoiceLabel(currentItem.voice)})`}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-zinc-400">
                    {currentItem.part === 3 ? (
                      <>
                        {t(
                          "Listen to the conversation between multiple speakers, then answer the 3 questions ",
                          "Nghe đoạn hội thoại nhiều người nói (giọng US/UK/AU/CA), sau đó trả lời 3 câu hỏi ",
                        )}
                        <span className="hidden lg:inline">{t("on the right.", "bên phải.")}</span>
                        <span className="lg:hidden">{t("below.", "bên dưới.")}</span>
                      </>
                    ) : (
                      <>
                        {t(
                          "Listen to the short talk or announcement, then answer the 3 questions ",
                          "Nghe bài nói đơn (thông báo, quảng cáo, hướng dẫn), sau đó trả lời 3 câu hỏi ",
                        )}
                        <span className="hidden lg:inline">{t("on the right.", "bên phải.")}</span>
                        <span className="lg:hidden">{t("below.", "bên dưới.")}</span>
                      </>
                    )}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        currentItem.part === 3
                          ? handlePlayPart3Full(currentItem)
                          : handlePlayPart4Full(currentItem)
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--brand-primary-action)] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" />
                          {t("Stop Audio", "Dừng phát")}
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          {t("Play Audio", "Nghe toàn bài")}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowTranscript((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-2xl glass-pill px-3.5 py-3 text-xs font-bold hover:opacity-85"
                    >
                      {showTranscript ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                      {t("Transcript", "Lời thoại")}
                    </button>
                  </div>

                  {showTranscript && (
                    <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-white/60 dark:bg-slate-900/40 p-3.5 text-xs">
                      {currentItem.part === 3 ? (
                        currentItem.lines.map((line, idx) => (
                          <div
                            key={`${line.speaker}-${idx}`}
                            className={`flex items-start justify-between gap-2 rounded-xl p-2 transition ${
                              activeStep === idx
                                ? "bg-[var(--brand-primary)]/20 font-medium"
                                : "hover:bg-black/5 dark:hover:bg-white/5"
                            }`}
                          >
                            <div>
                              <span className="font-bold text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                                {line.speaker} ({formatVoiceLabel(line.voice)}):{" "}
                              </span>
                              <span className="text-stone-700 dark:text-zinc-300">
                                {line.text}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                handleStopAudio();
                                setIsPlaying(true);
                                setActiveStep(idx);
                                speakText(line.text, rate, line.voice as NeuralVoice, () => {
                                  setIsPlaying(false);
                                  setActiveStep(null);
                                });
                              }}
                              title={t("Replay this line", "Nghe lại câu này")}
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg glass-pill text-[var(--brand-primary-action)] hover:opacity-80"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="space-y-1.5">
                          {splitTranscriptSentences(currentItem.transcript).map((sentence, idx) => (
                            <div
                              key={`${idx}-${sentence.slice(0, 16)}`}
                              className={`flex items-start justify-between gap-2 rounded-xl p-2 transition ${
                                activeStep === idx
                                  ? "bg-[var(--brand-primary)]/20 font-medium"
                                  : "hover:bg-black/5 dark:hover:bg-white/5"
                              }`}
                            >
                              <p className="leading-relaxed text-stone-700 dark:text-zinc-300">
                                {sentence}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  handleStopAudio();
                                  setIsPlaying(true);
                                  setActiveStep(idx);
                                  speakText(sentence, rate, currentItem.voice as NeuralVoice, () => {
                                    setIsPlaying(false);
                                    setActiveStep(null);
                                  });
                                }}
                                title={t("Replay this sentence", "Nghe lại câu này")}
                                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg glass-pill text-[var(--brand-primary-action)] hover:opacity-80"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 3 Comprehension Questions */}
              <div className="space-y-4 lg:col-span-7">
                <div className="luma-card p-5">
                  <div className="space-y-5">
                    {currentItem.questions.map((q, qIdx) => (
                      <div
                        key={q.question}
                        className="border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-[var(--border-subtle)]"
                      >
                        <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                          {qIdx + 1}. {q.question}
                        </div>
                        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt, oIdx) => {
                            const selected = multiChoices[qIdx] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let optStyle =
                              "glass-pill hover:border-[var(--brand-primary)] text-slate-700 dark:text-slate-100";
                            if (multiChecked) {
                              if (isCorrect) {
                                optStyle =
                                  "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                              } else if (selected) {
                                optStyle =
                                  "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                              }
                            } else if (selected) {
                              optStyle =
                                "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-1 ring-[var(--brand-primary)] dark:text-[var(--brand-primary-text)]";
                            }

                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  !multiChecked &&
                                  setMultiChoices((prev) => ({
                                    ...prev,
                                    [qIdx]: oIdx,
                                  }))
                                }
                                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${optStyle}`}
                              >
                                <span className="mr-1.5 font-bold">
                                  ({OPTION_LETTERS[oIdx]})
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {multiChecked && (
                          <div className="mt-2 space-y-1.5">
                            <p className="text-xs text-stone-500 dark:text-zinc-400">
                              {formatExplanation(
                                q.explanationVi,
                                q.explanationEn,
                                OPTION_LETTERS[q.correctIndex]!,
                                q.options[q.correctIndex],
                              )}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                openVocabPicker(
                                  `${q.question} ${q.options.join(" ")}`,
                                  q.question,
                                  q.options[q.correctIndex],
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition hover:opacity-85"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              <BookmarkPlus className="h-3 w-3" />
                              <span>{t("+ Save vocab", "+ Lưu từ vựng")}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex gap-3">
                    {!multiChecked ? (
                      <button
                        type="button"
                        onClick={() => checkPart3Or4(currentItem.questions)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Check 3 Answers", "Kiểm tra cả 3 câu")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Next Exercise →", "Bài tiếp theo →")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl glass-pill px-4 py-3 text-xs font-bold hover:opacity-85"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PART 5: INCOMPLETE SENTENCES */}
          {currentItem.part === 5 && (
            <div className="luma-card p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  Part 5 · {t("Incomplete Sentences", "Hoàn thành câu")}
                </span>
                {p5Checked && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    {currentItem.grammarPoint}
                  </span>
                )}
              </div>

              <p className="mt-5 text-lg font-semibold leading-relaxed text-stone-900 dark:text-zinc-100">
                {currentItem.sentence}
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {currentItem.options.map((opt, idx) => {
                  const selected = p5Choice === idx;
                  const isCorrect = currentItem.correctIndex === idx;
                  let optStyle =
                    "glass-pill hover:border-[var(--brand-primary)] text-slate-800 dark:text-slate-100";
                  if (p5Checked) {
                    if (isCorrect) {
                      optStyle =
                        "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                    } else if (selected) {
                      optStyle =
                        "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                    }
                  } else if (selected) {
                    optStyle =
                      "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-2 ring-[var(--brand-primary)]/25 dark:text-[var(--brand-primary-text)]";
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => !p5Checked && setP5Choice(idx)}
                      className={`rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${optStyle}`}
                    >
                      <span className="mr-2 font-bold">
                        ({OPTION_LETTERS[idx]})
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {!p5Checked ? (
                <button
                  type="button"
                  onClick={() => checkPart5(currentItem)}
                  className="mt-5 w-full rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                >
                  {t("Check Answer", "Kiểm tra đáp án")}
                </button>
              ) : (
                <div className="mt-5 space-y-3">
                  <div className="rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 p-4 text-sm">
                    <div className="flex items-center gap-2 font-bold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                      {p5Choice === currentItem.correctIndex ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      )}
                      {t("Answer", "Đáp án đúng")}: ({OPTION_LETTERS[currentItem.correctIndex]}) {currentItem.options[currentItem.correctIndex]}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                      {formatExplanation(
                        currentItem.explanationVi,
                        currentItem.explanationEn,
                        OPTION_LETTERS[currentItem.correctIndex]!,
                        currentItem.options[currentItem.correctIndex],
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openVocabPicker(
                          `${currentItem.sentence} ${currentItem.options[currentItem.correctIndex]} ${currentItem.options.join(" ")}`,
                          currentItem.sentence.replace("_____", currentItem.options[currentItem.correctIndex]),
                          currentItem.options[currentItem.correctIndex],
                        )
                      }
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-85"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span>{t("+ Save vocabulary", "+ Lưu từ vựng")}</span>
                    </button>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                    >
                      {t("Next Question →", "Câu tiếp theo →")}
                    </button>
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl glass-pill px-4 py-3 text-xs font-bold hover:opacity-85"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PART 6: TEXT COMPLETION */}
          {currentItem.part === 6 && (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-6 max-h-[38vh] overflow-y-auto lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:pr-1">
                <div className="luma-card p-5">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <AlignLeft className="h-3.5 w-3.5" />
                    {currentItem.title}
                  </div>
                  <div className="mt-4 whitespace-pre-line rounded-2xl border border-[var(--border-subtle)] bg-white/60 dark:bg-slate-900/40 p-4 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                    {currentItem.passage}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="luma-card p-5">
                  <div className="space-y-5">
                    {currentItem.questions.map((q, qIdx) => (
                      <div
                        key={q.blankNumber}
                        className="border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-[var(--border-subtle)]"
                      >
                        <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                          {t("Blank", "Chỗ trống")} [{q.blankNumber}]
                        </div>
                        <div className="mt-2.5 grid gap-2">
                          {q.options.map((opt, oIdx) => {
                            const selected = multiChoices[qIdx] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let optStyle =
                              "glass-pill hover:border-[var(--brand-primary)] text-slate-700 dark:text-slate-100";
                            if (multiChecked) {
                              if (isCorrect) {
                                optStyle =
                                  "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                              } else if (selected) {
                                optStyle =
                                  "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                              }
                            } else if (selected) {
                              optStyle =
                                "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-1 ring-[var(--brand-primary)] dark:text-[var(--brand-primary-text)]";
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  !multiChecked &&
                                  setMultiChoices((prev) => ({
                                    ...prev,
                                    [qIdx]: oIdx,
                                  }))
                                }
                                className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${optStyle}`}
                              >
                                <span className="mr-1.5 font-bold">
                                  ({OPTION_LETTERS[oIdx]})
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {multiChecked && (
                          <div className="mt-2 space-y-1.5">
                            <p className="text-xs text-stone-500 dark:text-zinc-400">
                              {formatExplanation(
                                q.explanationVi,
                                q.explanationEn,
                                OPTION_LETTERS[q.correctIndex]!,
                                q.options[q.correctIndex],
                              )}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                openVocabPicker(
                                  `${q.options[q.correctIndex] ?? ""} ${q.options.join(" ")} ${currentItem.passage}`,
                                  currentItem.passage.slice(0, 240),
                                  q.options[q.correctIndex],
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition hover:opacity-85"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              <BookmarkPlus className="h-3 w-3" />
                              <span>{t("+ Save vocab", "+ Lưu từ vựng")}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex gap-3">
                    {!multiChecked ? (
                      <button
                        type="button"
                        onClick={() => checkPart3Or4(currentItem.questions)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Check 4 Blanks", "Kiểm tra cả 4 chỗ trống")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Next Passage →", "Đoạn tiếp theo →")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl glass-pill px-4 py-3 text-xs font-bold hover:opacity-85"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PART 7: READING COMPREHENSION */}
          {currentItem.part === 7 && (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="space-y-4 lg:col-span-6 max-h-[38vh] overflow-y-auto lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:pr-1">
                <div className="luma-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      <BookOpen className="h-3.5 w-3.5" />
                      {currentItem.title}
                    </span>
                    <span className="rounded-full bg-[var(--brand-primary)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                      {currentItem.passageType} Passage
                    </span>
                  </div>

                  <div className="mt-4 max-h-[540px] space-y-4 overflow-y-auto pr-1">
                    {currentItem.passages.map((p) => (
                      <div
                        key={p.label}
                        className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]"
                      >
                        <div className="text-xs font-bold uppercase tracking-wide text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                          {p.label}
                        </div>
                        <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-800 dark:text-zinc-200">
                          {p.content}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="luma-card p-5">
                  <div className="space-y-5">
                    {currentItem.questions.map((q, qIdx) => (
                      <div
                        key={q.question}
                        className="border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-[var(--border-subtle)]"
                      >
                        <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                          {qIdx + 1}. {q.question}
                        </div>
                        <div className="mt-2.5 grid gap-2">
                          {q.options.map((opt, oIdx) => {
                            const selected = multiChoices[qIdx] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let optStyle =
                              "glass-pill hover:border-[var(--brand-primary)] text-slate-700 dark:text-slate-100";
                            if (multiChecked) {
                              if (isCorrect) {
                                optStyle =
                                  "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                              } else if (selected) {
                                optStyle =
                                  "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                              }
                            } else if (selected) {
                              optStyle =
                                "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-1 ring-[var(--brand-primary)] dark:text-[var(--brand-primary-text)]";
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  !multiChecked &&
                                  setMultiChoices((prev) => ({
                                    ...prev,
                                    [qIdx]: oIdx,
                                  }))
                                }
                                className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${optStyle}`}
                              >
                                <span className="mr-1.5 font-bold">
                                  ({OPTION_LETTERS[oIdx]})
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {multiChecked && (
                          <div className="mt-2 space-y-1.5">
                            <p className="text-xs text-stone-500 dark:text-zinc-400">
                              {formatExplanation(
                                q.explanationVi,
                                q.explanationEn,
                                OPTION_LETTERS[q.correctIndex]!,
                                q.options[q.correctIndex],
                              )}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                openVocabPicker(
                                  `${q.question} ${q.options.join(" ")} ${currentItem.passages.map((p) => p.content).join(" ")}`,
                                  q.question,
                                  q.options[q.correctIndex],
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition hover:opacity-85"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              <BookmarkPlus className="h-3 w-3" />
                              <span>{t("+ Save vocab", "+ Lưu từ vựng")}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex gap-3">
                    {!multiChecked ? (
                      <button
                        type="button"
                        onClick={() => checkPart3Or4(currentItem.questions)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Check Answers", "Kiểm tra đáp án")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Next Passage →", "Bài đọc tiếp theo →")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl glass-pill px-4 py-3 text-xs font-bold hover:opacity-85"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      {vocabModal.open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setVocabModal((prev) => ({ ...prev, open: false }))}
        >
          <div
            className="w-full max-w-md rounded-3xl border bg-white p-5 shadow-2xl dark:bg-slate-900"
            style={{ borderColor: "var(--border-subtle)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
                <BookmarkPlus className="h-4 w-4 text-[var(--brand-primary)]" />
                <span>{t("Quick Vocabulary Lookup", "Tra & Lưu từ vựng nhanh")}</span>
              </div>
              <button
                type="button"
                aria-label={t("Close", "Đóng")}
                onClick={() => setVocabModal((prev) => ({ ...prev, open: false }))}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {vocabModal.suggestions.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {vocabModal.suggestions.map((word) => {
                  const active = vocabModal.term.toLowerCase() === word.toLowerCase();
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() => void lookupVocabTerm(word, vocabModal.contextSentence)}
                      className="rounded-full px-2.5 py-1 text-[11.5px] font-bold transition"
                      style={
                        active
                          ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                          : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                      }
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            )}

            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void lookupVocabTerm(vocabModal.term, vocabModal.contextSentence);
              }}
            >
              <input
                type="text"
                value={vocabModal.term}
                onChange={(e) => setVocabModal((prev) => ({ ...prev, term: e.target.value }))}
                placeholder={t("Enter English word...", "Nhập từ tiếng Anh...")}
                className="h-9 flex-1 rounded-xl border px-3 text-xs font-medium outline-none focus:border-[var(--brand-primary)]"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                type="submit"
                disabled={vocabModal.loading || !vocabModal.term.trim()}
                className="rounded-xl px-3.5 text-xs font-bold text-white disabled:opacity-60"
                style={{ backgroundColor: "var(--brand-primary-action)" }}
              >
                {t("Lookup", "Tra từ")}
              </button>
            </form>

            <div className="mt-4 min-h-[110px]">
              {vocabModal.loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
                  <span>{t("Looking up word...", "Đang tra nghĩa & phiên âm...")}</span>
                </div>
              ) : vocabModal.error ? (
                <div className="rounded-2xl bg-rose-500/10 p-3 text-xs font-medium text-rose-600 dark:text-rose-300">
                  {vocabModal.error}
                </div>
              ) : vocabModal.data ? (
                <div className="space-y-3 rounded-2xl border p-3.5" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="text-base font-extrabold" style={{ color: "var(--text-primary)" }}>
                        {vocabModal.data.term}
                      </span>
                      {vocabModal.data.ipa && (
                        <span className="ml-2 text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                          {vocabModal.data.ipa}
                        </span>
                      )}
                      {vocabModal.data.partOfSpeech && (
                        <span className="ml-2 rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}>
                          {vocabModal.data.partOfSpeech}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(vocabModal.data!.term, 0.95)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full glass-pill text-[var(--brand-primary-action)]"
                      title={t("Listen", "Nghe phát âm")}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {vocabModal.data.viMeaning}
                  </div>

                  {vocabModal.data.enDefinition && (
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {vocabModal.data.enDefinition}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={vocabModal.saving || vocabModal.saved}
                    onClick={() => void saveVocabFromModal()}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                      vocabModal.saved
                        ? "bg-emerald-600 text-white"
                        : "text-white hover:opacity-90"
                    }`}
                    style={vocabModal.saved ? undefined : { backgroundColor: "var(--brand-primary-action)" }}
                  >
                    {vocabModal.saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : vocabModal.saved ? (
                      <BookmarkCheck className="h-3.5 w-3.5" />
                    ) : (
                      <BookmarkPlus className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {vocabModal.saved
                        ? t("Saved to Vocabulary", "Đã lưu vào Sổ tay")
                        : t("+ Save to Vocabulary", "+ Lưu vào Sổ tay")}
                    </span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
