"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BarChart3,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gamepad2,
  Layers,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Volume2,
} from "lucide-react";
import type { UserVocabularyItemDto } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { useAuthStore } from "@/stores/auth-store";
import { useGamificationStore } from "@/stores/gamification-store";
import { useUiStore } from "@/stores/ui-store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ThemeMascotImage } from "@/components/luma-mascot";
import { TopicIllustration } from "@/components/vocab-illustrations";
import { VocabGameArcade, type GameVocabWord } from "@/components/vocab-game-arcade";
import {
  VOCAB_TRACKS,
  type CuratedVocabWord,
  type VocabTopic,
  type VocabTrack,
} from "@/data/vocab-tracks";

interface VocabularyScreenProps {
  t: (en: string, vi: string) => string;
  onStartReview: () => void;
  onToast: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
  resetSignal?: number;
}

type FlashcardCheckVerdict = "exact" | "close" | "wrong";

function normalizeGuessText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[-–—_,.;:!?()[\]"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripViAccents(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j]!;
  }
  return prev[b.length]!;
}

function evaluateFlashcardGuess(
  guess: string,
  term: string,
  meaningVi: string,
  direction: "en-vi" | "vi-en",
): { verdict: FlashcardCheckVerdict; noteVi: string; noteEn: string } {
  const normGuess = normalizeGuessText(guess);
  if (!normGuess) {
    return { verdict: "wrong", noteVi: "Chưa nhập đáp án", noteEn: "No answer entered" };
  }

  if (direction === "vi-en") {
    const candidates = term
      .split("/")
      .map((s) => normalizeGuessText(s))
      .filter(Boolean);

    for (const cand of candidates) {
      if (normGuess === cand) {
        return { verdict: "exact", noteVi: "Chính xác tuyệt đối!", noteEn: "Exact match!" };
      }
    }

    let bestDist = Infinity;
    let bestLen = 1;
    for (const cand of candidates) {
      const d = levenshteinDistance(normGuess, cand);
      if (d < bestDist) {
        bestDist = d;
        bestLen = cand.length;
      }
    }

    const closeThreshold = bestLen >= 9 ? 2 : bestLen >= 4 ? 1 : 0;
    if (bestDist <= closeThreshold) {
      return {
        verdict: "close",
        noteVi: "Gần đúng — lệch nhẹ lỗi chính tả!",
        noteEn: "Almost right — tiny typo!",
      };
    }

    return {
      verdict: "wrong",
      noteVi: "Chưa đúng — đối chiếu từ chuẩn bên dưới nhé",
      noteEn: "Not quite — check the correct term below",
    };
  }

  // Direction: en-vi (Vietnamese meaning check — supports multi-sense & accent-tolerant matching)
  const cleanMeaning = meaningVi.replace(/\([^)]*\)/g, " ");
  const senses = cleanMeaning
    .split(/[,/;]+/)
    .map((s) => normalizeGuessText(s))
    .filter((s) => s.length >= 2);
  const fullNorm = normalizeGuessText(cleanMeaning);
  const allTargets = [...new Set([fullNorm, ...senses])].filter(Boolean);

  const guessNoAcc = stripViAccents(normGuess);
  const guessTokens = guessNoAcc.split(" ").filter(Boolean);

  // 1) Exact match (with accents) against any sense
  for (const target of allTargets) {
    if (normGuess === target) {
      return { verdict: "exact", noteVi: "Chính xác!", noteEn: "Correct!" };
    }
  }

  // 2) Accent-insensitive exact match OR strong keyword overlap with any sense
  let bestScore = 0;
  for (const target of allTargets) {
    const targetNoAcc = stripViAccents(target);
    if (guessNoAcc === targetNoAcc) {
      return {
        verdict: "exact",
        noteVi: "Chính xác! (khớp nghĩa không phân biệt dấu)",
        noteEn: "Correct!",
      };
    }
    const targetTokens = targetNoAcc.split(" ").filter(Boolean);
    const matched = guessTokens.filter((tok) => targetTokens.includes(tok)).length;
    if (matched > 0) {
      const precision = matched / Math.max(1, guessTokens.length);
      const recall = matched / Math.max(1, targetTokens.length);
      const f1 = (2 * precision * recall) / Math.max(0.001, precision + recall);
      if (f1 > bestScore) bestScore = f1;
    }
  }

  if (bestScore >= 0.72) {
    return { verdict: "exact", noteVi: "Chính xác!", noteEn: "Correct!" };
  }
  if (bestScore >= 0.45) {
    return {
      verdict: "close",
      noteVi: "Gần đúng ý — xem nghĩa đầy đủ bên dưới nhé",
      noteEn: "Close meaning — check the full definition below",
    };
  }
  return {
    verdict: "wrong",
    noteVi: "Chưa khớp nghĩa — xem lại đáp án nhé",
    noteEn: "Not quite — review the meaning below",
  };
}

function buildLetterHint(term: string): string {
  return term
    .split(" ")
    .map((w) => {
      if (w.length <= 2) return w;
      return `${w[0]}${"_".repeat(Math.min(6, w.length - 2))}${w[w.length - 1]}`;
    })
    .join("   ");
}

export function VocabularyScreen({ t, onStartReview, onToast, onFocusModeChange, resetSignal }: VocabularyScreenProps) {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setPreference = useAuthStore((s) => s.setPreference);
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);
  const darkMode = useUiStore((s) => s.darkMode);

  // Two completely separated spaces: "library" (4 Tracks -> Topics -> Study) vs "notebook" (My Notebook + Notebook Review)
  const [space, setSpace] = useState<"library" | "notebook">("library");

  // Library navigation state
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  useEffect(() => {
    if (!resetSignal) return;
    setSpace("library");
    setSelectedTrackId(null);
    setSelectedTopicId(null);
  }, [resetSignal]);
  const [topicPage, setTopicPage] = useState(1);
  const [topicSearch, setTopicSearch] = useState("");
  const [topicCefrFilter, setTopicCefrFilter] = useState<string>("ALL");
  const TOPIC_PAGE_SIZE = 12;
  const [libraryDueReviewOpen, setLibraryDueReviewOpen] = useState(false);
  const [libraryDueSource, setLibraryDueSource] = useState<{
    en: string;
    vi: string;
    backTrackId?: string;
  } | null>(null);
  const [libraryDueSummaryCount, setLibraryDueSummaryCount] = useState<number | null>(null);
  const [libraryDueGameOpen, setLibraryDueGameOpen] = useState(false);
  const [libraryDueQueue, setLibraryDueQueue] = useState<
    (typeof VOCAB_TRACKS)[number]["topics"][number]["words"][number][]
  >([]);
  const [topicViewMode, setTopicViewMode] = useState<"cards" | "flashcard" | "game">("flashcard");
  const [topicWordFilter, setTopicWordFilter] = useState<"all" | "unlearned" | "learned" | "saved">("all");
  const [topicFlashcardScope, setTopicFlashcardScope] = useState<"unlearned" | "due" | "all">("unlearned");
  const [studyDirection, setStudyDirection] = useState<"en-vi" | "vi-en">("vi-en");
  const [topicCardIdx, setTopicCardIdx] = useState(0);
  const [topicCardFlipped, setTopicCardFlipped] = useState(false);
  const [meaningGuess, setMeaningGuess] = useState("");
  const [topicWrongAttempts, setTopicWrongAttempts] = useState(0);
  const [topicFeedback, setTopicFeedback] = useState<{
    kind: "empty" | "wrong" | "exact" | "close" | "gaveup";
    message: string;
    recommended: "1" | "2" | "3" | "4" | null;
  } | null>(null);
  const [showLetterHint, setShowLetterHint] = useState(false);
  const [wordRatings, setWordRatings] = useState<
    Record<string, "1" | "2" | "3" | "4" | { rating: "1" | "2" | "3" | "4"; nextReviewAt: string; reps: number }>
  >({});

  const getWordSchedule = (term: string) => {
    const raw = wordRatings[term];
    if (!raw) return { rating: null as "1" | "2" | "3" | "4" | null, nextReviewAt: null as string | null, reps: 0 };
    if (typeof raw === "string") {
      return { rating: raw, nextReviewAt: null, reps: raw === "3" || raw === "4" ? 1 : 0 };
    }
    return raw;
  };

  const isWordMastered = (term: string) => {
    if (savedTermsSet.has(term.toLowerCase())) return true;
    const s = getWordSchedule(term);
    return s.rating === "3" || s.rating === "4";
  };

  const computeNextInterval = (rating: "1" | "2" | "3" | "4", prevReps: number) => {
    const now = Date.now();
    if (rating === "1") {
      return {
        rating,
        reps: 0,
        labelVi: "1 phút",
        labelEn: "1 min",
        nextReviewAt: new Date(now + 60_000).toISOString(),
      };
    }
    if (rating === "2") {
      const hrs = prevReps >= 2 ? 24 : 12;
      return {
        rating,
        reps: Math.max(1, prevReps),
        labelVi: hrs === 24 ? "1 ngày" : "12 giờ",
        labelEn: hrs === 24 ? "1d" : "12h",
        nextReviewAt: new Date(now + hrs * 3600_000).toISOString(),
      };
    }
    if (rating === "3") {
      const days = prevReps === 0 ? 1 : prevReps === 1 ? 3 : prevReps === 2 ? 7 : 14;
      return {
        rating,
        reps: prevReps + 1,
        labelVi: `${days} ngày`,
        labelEn: `${days}d`,
        nextReviewAt: new Date(now + days * 86400_000).toISOString(),
      };
    }
    const days = prevReps === 0 ? 4 : prevReps === 1 ? 10 : prevReps === 2 ? 21 : 30;
    return {
      rating,
      reps: prevReps + 1,
      labelVi: `${days} ngày`,
      labelEn: `${days}d`,
      nextReviewAt: new Date(now + days * 86400_000).toISOString(),
    };
  };

  const allLibraryWords = useMemo(
    () => VOCAB_TRACKS.flatMap((tr) => tr.topics.flatMap((tp) => tp.words)),
    [],
  );

  const isWordDue = (term: string): boolean => {
    const raw = wordRatings[term];
    if (!raw) return false;
    if (typeof raw === "string") return raw === "1" || raw === "2";
    return new Date(raw.nextReviewAt).getTime() <= Date.now();
  };

  const dueLibraryWords = useMemo(() => {
    const nowMs = Date.now();
    return allLibraryWords.filter((w) => {
      const raw = wordRatings[w.term];
      if (!raw) return false;
      if (typeof raw === "string") return raw === "1" || raw === "2";
      return new Date(raw.nextReviewAt).getTime() <= nowMs;
    });
  }, [allLibraryWords, wordRatings]);

  // Notebook state
  const [notebookMode, setNotebookMode] = useState<"list" | "review" | "game">("list");
  const [selectedCustomDeck, setSelectedCustomDeck] = useState<string | null>(null);
  const [reviewSourceFolder, setReviewSourceFolder] = useState<string | null>(null);
  const [customDeckViewMode, setCustomDeckViewMode] = useState<"list" | "flashcard" | "game">("list");
  const [pickFromNotebookOpen, setPickFromNotebookOpen] = useState(false);
  const [pickedNotebookIds, setPickedNotebookIds] = useState<string[]>([]);
  const [pickSearch, setPickSearch] = useState("");
  const [savedDecks, setSavedDecks] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem("luma_custom_vocab_decks");
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const [creatingDeck, setCreatingDeck] = useState(false);
  const DEFAULT_DECK_COVER = "/illustrations/decks/deck-travel.jpg";
  const PRESET_DECK_COVERS = [
    "/illustrations/decks/deck-travel.jpg",
    "/illustrations/decks/deck-tech.jpg",
    "/illustrations/decks/deck-food.jpg",
    "/illustrations/decks/deck-nature.jpg",
    "/illustrations/vocab-hero-books.jpg",
    "/illustrations/vocab-basic.jpg",
    "/illustrations/vocab-toeic.jpg",
    "/illustrations/vocab-ielts.jpg",
    "/illustrations/vocab-common.jpg",
    "/illustrations/vocab-comm.jpg",
  ];
  const [newDeckCover, setNewDeckCover] = useState(DEFAULT_DECK_COVER);
  const [newDeckIsPublic, setNewDeckIsPublic] = useState(false);
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckDesc, setNewDeckDesc] = useState("");
  const [editingDeckOpen, setEditingDeckOpen] = useState(false);
  const [editDeckTitle, setEditDeckTitle] = useState("");
  const [editDeckDesc, setEditDeckDesc] = useState("");
  const [editDeckCover, setEditDeckCover] = useState(DEFAULT_DECK_COVER);
  const [addToolsOpen, setAddToolsOpen] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [bulkImportText, setBulkImportText] = useState("");
  const [aiGenOpen, setAiGenOpen] = useState(false);
  const [aiGenTopic, setAiGenTopic] = useState("");
  const [aiGenLevel, setAiGenLevel] = useState<"A1" | "A2" | "B1" | "B2" | "C1" | "C2">("B1");
  const [aiGenCount, setAiGenCount] = useState<20 | 50 | 100>(50);

  useEffect(() => {
    const isFocused =
      libraryDueReviewOpen ||
      libraryDueGameOpen ||
      Boolean(selectedTopicId) ||
      Boolean(selectedCustomDeck) ||
      (space === "notebook" && (notebookMode === "review" || notebookMode === "game"));
    onFocusModeChange?.(isFocused);
    return () => onFocusModeChange?.(false);
  }, [libraryDueReviewOpen, libraryDueGameOpen, selectedTopicId, selectedCustomDeck, space, notebookMode, onFocusModeChange]);

  // Reset scroll to top on mobile/desktop when navigating between library tracks, topics, decks, or study modes
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, [
    selectedTrackId,
    selectedTopicId,
    selectedCustomDeck,
    space,
    libraryDueReviewOpen,
    libraryDueGameOpen,
    notebookMode,
  ]);
  const [notebookStatusFilter, setNotebookStatusFilter] = useState<"all" | "learning" | "mastered">("all");
  const [search, setSearch] = useState("");
  const [quickTerm, setQuickTerm] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; term: string } | null>(null);
  const [pendingDeleteDeck, setPendingDeleteDeck] = useState<{ id: string; title: string; cardCount: number } | null>(null);
  const [submittingMastered, setSubmittingMastered] = useState(false);

  // Notebook Review session state
  const [reviewQueue, setReviewQueue] = useState<UserVocabularyItemDto[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewFlipped, setReviewFlipped] = useState(false);
  const [reviewGuess, setReviewGuess] = useState("");
  const [reviewWrongAttempts, setReviewWrongAttempts] = useState(0);
  const [reviewFeedback, setReviewFeedback] = useState<{
    kind: "empty" | "wrong" | "exact" | "close" | "gaveup";
    message: string;
    recommended: "1" | "2" | "3" | "4" | null;
  } | null>(null);
  const [removedCount, setRemovedCount] = useState(0);
  const [keptCount, setKeptCount] = useState(0);

  const vocabQuery = useQuery({
    queryKey: ["vocabulary", "all"],
    queryFn: () => apiClient.listVocabulary(),
  });

  const allNotebookItems = useMemo(() => vocabQuery.data?.items ?? [], [vocabQuery.data?.items]);

  const savedTermsSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of allNotebookItems) {
      set.add(item.term.toLowerCase());
    }
    return set;
  }, [allNotebookItems]);

  const notebookDueCount = useMemo(
    () =>
      allNotebookItems.filter(
        (item) => !item.nextDueAt || new Date(item.nextDueAt).getTime() <= Date.now(),
      ).length,
    [allNotebookItems],
  );
  const learningCount = useMemo(
    () => allNotebookItems.filter((item) => item.status !== "MASTERED").length,
    [allNotebookItems],
  );
  const masteredCount = useMemo(
    () => allNotebookItems.filter((item) => item.status === "MASTERED").length,
    [allNotebookItems],
  );

  const decksQuery = useQuery({
    queryKey: ["vocab-custom-decks"],
    queryFn: () => apiClient.listCustomDecks(),
  });

  const myCustomDecks = useMemo(() => decksQuery.data?.mine ?? [], [decksQuery.data?.mine]);
  const communityDecks = useMemo(() => decksQuery.data?.community ?? [], [decksQuery.data?.community]);
  const allKnownDecks = useMemo(
    () => [...myCustomDecks, ...communityDecks],
    [myCustomDecks, communityDecks],
  );
  const activeCustomDeck = useMemo(
    () => allKnownDecks.find((d) => d.id === selectedCustomDeck) ?? null,
    [allKnownDecks, selectedCustomDeck],
  );

  const createDeckMutation = useMutation({
    mutationFn: (payload: { title: string; description: string; coverImage: string; isPublic: boolean }) =>
      apiClient.createCustomDeck(payload),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["vocab-custom-decks"] });
      setSelectedCustomDeck(created.id);
      setCustomDeckViewMode("list");
      setNewDeckName("");
      setNewDeckDesc("");
      setNewDeckCover(DEFAULT_DECK_COVER);
      setNewDeckIsPublic(false);
      setCreatingDeck(false);
      onToast(t(`Created folder "${created.title}"`, `Đã tạo bộ từ "${created.title}"`));
    },
    onError: (err) => {
      onToast(err instanceof Error ? err.message : t("Failed to create folder", "Không tạo được bộ từ"));
    },
  });

  const updateCustomDeckMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      title?: string;
      description?: string;
      coverImage?: string;
      isPublic?: boolean;
      words?: Array<{
        term: string;
        ipa: string | null;
        pos: string | null;
        cefr: string | null;
        meaningVi: string;
        exampleEn: string;
        exampleVi: string;
      }>;
    }) =>
      apiClient.updateCustomDeck(payload.id, {
        title: payload.title,
        description: payload.description,
        coverImage: payload.coverImage,
        isPublic: payload.isPublic,
        words: payload.words,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["vocab-custom-decks"] });
    },
  });

  const deleteCustomDeckMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteCustomDeck(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["vocab-custom-decks"] });
      setSelectedCustomDeck(null);
      onToast(t("Deleted folder", "Đã xóa bộ từ"));
    },
  });

  const cloneCustomDeckMutation = useMutation({
    mutationFn: (id: string) => apiClient.cloneCustomDeck(id),
    onSuccess: (cloned) => {
      void queryClient.invalidateQueries({ queryKey: ["vocab-custom-decks"] });
      setSelectedCustomDeck(cloned.id);
      setCustomDeckViewMode("list");
      onToast(
        t(
          `Saved "${cloned.title}" to your own folders!`,
          `Đã lưu bộ "${cloned.title}" về danh sách riêng của bạn!`,
        ),
      );
    },
    onError: (err) => {
      onToast(err instanceof Error ? err.message : t("Could not clone folder", "Không lưu được bộ từ"));
    },
  });

  const bulkAddDeckWordsMutation = useMutation({
    mutationFn: (payload: { id: string; rawText: string }) => {
      const beforeCount = allKnownDecks.find((d) => d.id === payload.id)?.words.length ?? 0;
      const requestedCount = payload.rawText
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean).length;
      return apiClient
        .bulkAddCustomDeckWords(payload.id, { rawText: payload.rawText })
        .then((updated) => ({ updated, beforeCount, requestedCount }));
    },
    onSuccess: ({ updated, beforeCount, requestedCount }) => {
      void queryClient.invalidateQueries({ queryKey: ["vocab-custom-decks"] });
      setQuickTerm("");
      setBulkImportText("");
      setBulkImportOpen(false);
      const addedCount = Math.max(0, updated.words.length - beforeCount);
      const skippedCount = Math.max(0, requestedCount - addedCount);
      if (skippedCount > 0 && addedCount > 0) {
        onToast(
          t(
            `Added ${addedCount} valid English word(s) (skipped ${skippedCount} invalid or duplicate).`,
            `Đã thêm ${addedCount} từ tiếng Anh hợp lệ (tự động bỏ qua ${skippedCount} mục không hợp lệ hoặc trùng lặp).`,
          ),
        );
      } else {
        onToast(
          t(
            `Added ${addedCount} word(s) to "${updated.title}" (${updated.words.length} total)!`,
            `Đã thêm ${addedCount} từ vào "${updated.title}" (tổng ${updated.words.length} từ)!`,
          ),
        );
      }
    },
    onError: (err) => {
      onToast(err instanceof Error ? err.message : t("Bulk import failed", "Không thể nhập hàng loạt lúc này"));
    },
  });

  const aiGenerateDeckWordsMutation = useMutation({
    mutationFn: (payload: { id: string; topic: string; cefrLevel: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"; count: number }) =>
      apiClient.aiGenerateCustomDeckWords(payload.id, {
        topic: payload.topic,
        cefrLevel: payload.cefrLevel,
        count: payload.count,
      }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["vocab-custom-decks"] });
      setAiGenOpen(false);
      setAiGenTopic("");
      onToast(
        t(
          `AI generated words for "${updated.title}" (${updated.words.length} words total)!`,
          `AI đã thêm xong từ mới vào "${updated.title}" (tổng ${updated.words.length} từ)!`,
        ),
      );
    },
    onError: (err) => {
      onToast(err instanceof Error ? err.message : t("AI generation failed", "AI tạm thời bận, thử lại nhé!"));
    },
  });

  const handleUploadDeckCover = (file: File, onDone?: (dataUrl: string) => void) => {
    if (!file.type.startsWith("image/")) {
      onToast(t("Please select an image file", "Vui lòng chọn file ảnh hợp lệ"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        if (onDone) {
          onDone(dataUrl);
        } else {
          setNewDeckCover(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateDeck = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newDeckName.trim().slice(0, 60);
    if (!cleaned || createDeckMutation.isPending) return;
    createDeckMutation.mutate({
      title: cleaned,
      description: newDeckDesc.trim().slice(0, 240),
      coverImage: newDeckCover || DEFAULT_DECK_COVER,
      isPublic: newDeckIsPublic,
    });
  };

  const filteredNotebookItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allNotebookItems.filter((item) => {
      if (notebookStatusFilter === "learning" && item.status === "MASTERED") return false;
      if (notebookStatusFilter === "mastered" && item.status !== "MASTERED") return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.viMeaning.toLowerCase().includes(q) ||
        (item.note ?? "").toLowerCase().includes(q)
      );
    });
  }, [allNotebookItems, search, notebookStatusFilter]);

  const formatNextDueBadge = (nextDueAt?: string | null) => {
    if (!nextDueAt) return null;
    const diffMs = new Date(nextDueAt).getTime() - Date.now();
    if (!Number.isFinite(diffMs)) return null;
    if (diffMs <= 0) {
      return {
        label: t("Due today", "Đến hạn hôm nay"),
        due: true,
      };
    }
    const days = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
    return {
      label:
        days === 1
          ? t("Review tomorrow", "Ôn ngày mai")
          : t(`Review in ${days}d`, `Ôn sau ${days} ngày`),
      due: false,
    };
  };

  const catalogTracksQuery = useQuery({
    queryKey: ["vocabulary", "catalog", "tracks"],
    queryFn: () => apiClient.getVocabCatalogTracks(),
    staleTime: 5 * 60_000,
  });

  // Build tracks from PostgreSQL catalog (with static fallback only before first DB response)
  const catalogTracks: VocabTrack[] = useMemo(() => {
    const dbTracks = catalogTracksQuery.data?.tracks;
    if (!dbTracks || dbTracks.length === 0) return VOCAB_TRACKS;
    const staticTopicMap = new Map(
      VOCAB_TRACKS.flatMap((tr) => tr.topics.map((tp) => [tp.id, tp] as const)),
    );
    return dbTracks.map((tr) => ({
      id: tr.id as VocabTrack["id"],
      badge: tr.badge,
      titleVi: tr.titleVi,
      titleEn: tr.titleEn,
      descriptionVi: tr.descriptionVi,
      descriptionEn: tr.descriptionEn,
      accentColor: tr.accentColor,
      softBg: tr.softBg,
      topics: tr.topics.map((tp) => {
        const fallbackTopic = staticTopicMap.get(tp.id);
        const placeholderWords: CuratedVocabWord[] = tp.terms.map((term) => ({
          term,
          ipa: "",
          pos: "",
          cefr: "B1",
          meaningVi: "",
          exampleEn: "",
          exampleVi: "",
        }));
        return {
          id: tp.id,
          titleVi: tp.titleVi,
          titleEn: tp.titleEn,
          subtitleVi: tp.subtitleVi,
          subtitleEn: tp.subtitleEn,
          illustration: tp.illustration as VocabTopic["illustration"],
          words:
            fallbackTopic && fallbackTopic.words.length === tp.wordCount
              ? fallbackTopic.words
              : placeholderWords,
        };
      }),
    }));
  }, [catalogTracksQuery.data]);

  const topicAllWordsQuery = useQuery({
    queryKey: ["vocabulary", "catalog", "topic-all", selectedTopicId],
    queryFn: () =>
      apiClient.getVocabCatalogTopicWords(selectedTopicId!, {
        page: 1,
        limit: 200,
      }),
    enabled: Boolean(selectedTopicId),
    staleTime: 5 * 60_000,
  });

  const topicPageWordsQuery = useQuery({
    queryKey: [
      "vocabulary",
      "catalog",
      "topic-page",
      selectedTopicId,
      topicPage,
      topicSearch.trim(),
      topicCefrFilter,
    ],
    queryFn: () =>
      apiClient.getVocabCatalogTopicWords(selectedTopicId!, {
        page: topicPage,
        limit: TOPIC_PAGE_SIZE,
        search: topicSearch.trim() || undefined,
        cefr: topicCefrFilter !== "ALL" ? topicCefrFilter : undefined,
      }),
    enabled: Boolean(selectedTopicId) && topicViewMode === "cards" && topicWordFilter === "all",
    placeholderData: (prev) => prev,
  });

  useEffect(() => {
    setTopicPage(1);
    setTopicSearch("");
    setTopicCefrFilter("ALL");
  }, [selectedTopicId]);

  useEffect(() => {
    setShowLetterHint(false);
    setTopicWrongAttempts(0);
    setTopicFeedback(null);
  }, [topicCardIdx, studyDirection, selectedTopicId, libraryDueReviewOpen]);

  useEffect(() => {
    setReviewWrongAttempts(0);
    setReviewFeedback(null);
  }, [reviewIdx, studyDirection, notebookMode]);

  const selectedTrack: VocabTrack | null = useMemo(
    () => catalogTracks.find((tr) => tr.id === selectedTrackId) ?? null,
    [catalogTracks, selectedTrackId],
  );

  const selectedTopic: VocabTopic | null = useMemo(() => {
    const baseTopic = selectedTrack?.topics.find((tp) => tp.id === selectedTopicId) ?? null;
    if (!baseTopic) return null;
    const dbWords = topicAllWordsQuery.data?.items;
    if (dbWords && dbWords.length > 0 && topicAllWordsQuery.data?.topic.id === baseTopic.id) {
      return { ...baseTopic, words: dbWords };
    }
    return baseTopic;
  }, [selectedTrack, selectedTopicId, topicAllWordsQuery.data]);

  const invalidateVocab = () => {
    void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    void queryClient.invalidateQueries({ queryKey: ["review-due"] });
    void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
  };

  const saveWordMutation = useMutation({
    mutationFn: (word: CuratedVocabWord) =>
      apiClient.quickAddVocabulary({ term: word.term }),
    onSuccess: (_res, word) => {
      invalidateVocab();
      onToast(
        t(
          `Saved "${word.term}" to your Notebook`,
          `Đã lưu "${word.term}" vào Sổ tay của bạn`,
        ),
      );
    },
    onError: (err) => {
      onToast(
        err instanceof Error
          ? err.message
          : t("Could not save word", "Không lưu được từ vào sổ tay"),
      );
    },
  });

  const quickAddMutation = useMutation({
    mutationFn: (payload: { term: string; deckName: string }) =>
      apiClient.quickAddVocabulary({
        term: payload.term,
        tags: payload.deckName ? [`deck:${payload.deckName}`] : undefined,
      }),
    onSuccess: (res, vars) => {
      setQuickTerm("");
      invalidateVocab();
      if (res.alreadyExisted) {
        onToast(
          vars.deckName
            ? t(
                `Updated "${res.item.term}" into "${vars.deckName}".`,
                `Đã gắn "${res.item.term}" vào bộ "${vars.deckName}".`,
              )
            : t(
                `"${res.item.term}" is already in your Notebook.`,
                `Từ "${res.item.term}" đã có trong Sổ tay rồi.`,
              ),
        );
      } else {
        onToast(
          t(
            `Added "${res.item.term}" to your Notebook!`,
            `Đã thêm "${res.item.term}" vào Sổ tay!`,
          ),
        );
      }
    },
    onError: (err) => {
      onToast(err instanceof Error ? err.message : t("Failed to add word", "Không thêm được từ"));
    },
  });

  const updateDeckMutation = useMutation({
    mutationFn: (payload: { id: string; tags: string[] }) =>
      apiClient.updateVocabulary(payload.id, { tags: payload.tags }),
    onSuccess: () => {
      invalidateVocab();
      onToast(t("Updated deck", "Đã chuyển bộ từ"));
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: (payload: { id: string; note: string }) =>
      apiClient.updateVocabulary(payload.id, { note: payload.note }),
    onSuccess: () => {
      setEditingNoteId(null);
      invalidateVocab();
      onToast(t("Note saved", "Đã lưu ghi chú"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteVocabulary(id),
    onSuccess: () => {
      invalidateVocab();
    },
  });

  const handleQuickAdd = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = quickTerm.trim();
    if (!cleaned) return;
    if (space === "library" && activeCustomDeck && activeCustomDeck.isOwner) {
      if (bulkAddDeckWordsMutation.isPending) return;
      bulkAddDeckWordsMutation.mutate({ id: activeCustomDeck.id, rawText: cleaned });
      return;
    }
    if (quickAddMutation.isPending) return;
    quickAddMutation.mutate({
      term: cleaned,
      deckName: "",
    });
  };

  const startNotebookReview = () => {
    if (allNotebookItems.length === 0) {
      onToast(t("Your Notebook is empty!", "Sổ tay của bạn đang trống, hãy lưu vài từ trước nhé!"));
      return;
    }
    setReviewQueue([...allNotebookItems]);
    setReviewIdx(0);
    setReviewFlipped(false);
    setReviewGuess("");
    setRemovedCount(0);
    setKeptCount(0);
    setNotebookMode("review");
  };

  const handleReviewMastered = async (
    item: UserVocabularyItemDto,
    rating: "HARD" | "GOOD" | "EASY" = "GOOD",
  ) => {
    if (submittingMastered) return;
    setSubmittingMastered(true);
    try {
      const res = await apiClient.submitReview({
        userVocabularyId: item.id,
        rating,
      });
      invalidateVocab();
      setRemovedCount((c) => c + 1);
      recordCorrect({ baseXp: rating === "EASY" ? 15 : rating === "GOOD" ? 12 : 8 });
      onToast(
        t(
          `Scheduled "${item.term}" · Next review in ${res.scheduledDays} day(s)`,
          `Đã cập nhật "${item.term}" · Hẹn ôn lại sau ${res.scheduledDays} ngày`,
        ),
      );
      setReviewFlipped(false);
      setReviewGuess("");
      setReviewWrongAttempts(0);
      setReviewFeedback(null);
      setReviewIdx((i) => i + 1);
    } catch {
      onToast(t("Could not update word schedule", "Không lưu được tiến độ, thử lại nhé"));
    } finally {
      setSubmittingMastered(false);
    }
  };

  const handleReviewKeep = () => {
    const current = reviewQueue[reviewIdx];
    if (current) {
      void apiClient
        .submitReview({ userVocabularyId: current.id, rating: "AGAIN" })
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ["review-due"] });
          void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
        })
        .catch(() => {
          // Ignore network blip during quick keep
        });
    }
    setKeptCount((c) => c + 1);
    recordWrong();
    setReviewFlipped(false);
    setReviewGuess("");
    setReviewIdx((i) => i + 1);
  };

  useEffect(() => {
    if (user?.preference?.vocabTopicRatings) {
      setWordRatings(user.preference.vocabTopicRatings);
    }
  }, [user?.preference?.vocabTopicRatings]);

  const openTopic = (topicId: string) => {
    const targetTopic = selectedTrack?.topics.find((tp) => tp.id === topicId);
    const hasStudied = Boolean(
      targetTopic?.words.some((w) => Boolean(wordRatings[w.term])),
    );
    setSelectedTopicId(topicId);
    setTopicViewMode(hasStudied ? "flashcard" : "cards");
    setTopicWordFilter("all");
    setTopicCardIdx(0);
    setTopicCardFlipped(false);
    setMeaningGuess("");
  };

  const goTopicCard = (nextIdx: number) => {
    setTopicCardIdx(nextIdx);
    setTopicCardFlipped(false);
    setMeaningGuess("");
  };

  const rateTopicWord = (term: string, rating: "1" | "2" | "3" | "4", total: number) => {
    const prev = getWordSchedule(term);
    const scheduled = computeNextInterval(rating, prev.reps);
    const nextRatings = {
      ...wordRatings,
      [term]: {
        rating: scheduled.rating,
        nextReviewAt: scheduled.nextReviewAt,
        reps: scheduled.reps,
      },
    };
    setWordRatings(nextRatings);

    // Persist spaced-repetition schedule directly to PostgreSQL UserPreference
    void apiClient
      .updateMyPreferences({ vocabTopicRatings: nextRatings })
      .then((pref) => setPreference(pref))
      .catch(() => {
        // ignore transient error
      });

    if (rating === "3" || rating === "4") {
      recordCorrect({ baseXp: rating === "4" ? 12 : 10 });
    } else if (rating === "1") {
      recordWrong();
    }

    // Sync rating to real FSRS backend if this word exists in user's vocabulary
    const existing = allNotebookItems.find(
      (item) => item.term.toLowerCase() === term.toLowerCase(),
    );
    if (existing) {
      const fsrsMap: Record<"1" | "2" | "3" | "4", "AGAIN" | "HARD" | "GOOD" | "EASY"> = {
        "1": "AGAIN",
        "2": "HARD",
        "3": "GOOD",
        "4": "EASY",
      };
      void apiClient
        .submitReview({ userVocabularyId: existing.id, rating: fsrsMap[rating] })
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ["review-due"] });
          void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
        })
        .catch(() => {
          // ignore transient error
        });
    }

    setMeaningGuess("");
    setTopicCardFlipped(false);
    if (libraryDueReviewOpen && rating === "1") {
      const currentDueWord = libraryDueQueue[topicCardIdx];
      if (currentDueWord) {
        setLibraryDueQueue((prev) => {
          const alreadyQueuedAhead = prev
            .slice(topicCardIdx + 1)
            .some((w) => w.term.toLowerCase() === currentDueWord.term.toLowerCase());
          return alreadyQueuedAhead ? prev : [...prev, currentDueWord];
        });
        setTopicCardIdx((i) => i + 1);
        return;
      }
    }

    if (topicCardIdx < total - 1) {
      setTopicCardIdx((i) => i + 1);
    } else if (libraryDueReviewOpen) {
      setLibraryDueReviewOpen(false);
      const uniqueReviewedCount = new Set(
        libraryDueQueue.map((w) => w.term.toLowerCase()),
      ).size;
      setLibraryDueSummaryCount(uniqueReviewedCount || total);
    } else {
      onToast(
        t(
          `Topic completed! Scheduled next review (${scheduled.labelEn}).`,
          `Hoàn thành chủ đề rồi! Lịch ôn tiếp theo đã được lưu vào DB.`,
        ),
      );
    }
  };

  // Keyboard shortcuts Space (play audio hint) and 1 / 2 / 3 / 4 (rate) in both Topic Flashcards & Due Words Review
  useEffect(() => {
    const isDueMode = space === "library" && libraryDueReviewOpen && libraryDueQueue.length > 0;
    const isTopicMode = space === "library" && Boolean(selectedTopic) && topicViewMode === "flashcard";
    if (!isDueMode && !isTopicMode) return;

    const topicScopeList = selectedTopic
      ? topicFlashcardScope === "unlearned"
        ? selectedTopic.words.filter((w) => !isWordMastered(w.term))
        : topicFlashcardScope === "due"
          ? selectedTopic.words.filter((w) => isWordDue(w.term))
          : selectedTopic.words
      : [];

    const activeList = isDueMode ? libraryDueQueue : topicScopeList;
    if (activeList.length === 0) return;

    const currentWord = activeList[Math.min(topicCardIdx, activeList.length - 1)];
    if (!currentWord) return;
    const total = activeList.length;

    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.code === "Space") {
        e.preventDefault();
        speakText(currentWord.term);
        return;
      }
      if (topicCardFlipped && (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4")) {
        e.preventDefault();
        e.stopPropagation();
        (document.activeElement as HTMLElement | null)?.blur?.();
        const ratingKey = e.key;
        window.setTimeout(() => {
          rateTopicWord(currentWord.term, ratingKey, total);
        }, 80);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [space, libraryDueReviewOpen, libraryDueQueue, selectedTopic, topicViewMode, topicFlashcardScope, topicCardFlipped, topicCardIdx, wordRatings]);

  // Keyboard shortcuts Space (flip) & 1-4 (rate) in Notebook Review
  useEffect(() => {
    if (space !== "notebook" || notebookMode !== "review" || reviewIdx >= reviewQueue.length) {
      return;
    }
    const current = reviewQueue[reviewIdx];
    if (!current) return;

    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.code === "Space" && !reviewFlipped) {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur?.();
        setReviewFlipped(true);
        return;
      }
      if (reviewFlipped && (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4")) {
        e.preventDefault();
        e.stopPropagation();
        (document.activeElement as HTMLElement | null)?.blur?.();
        const key = e.key;
        window.setTimeout(() => {
          if (key === "1") {
            handleReviewKeep();
          } else if (key === "2") {
            void handleReviewMastered(current, "HARD");
          } else if (key === "3") {
            void handleReviewMastered(current, "GOOD");
          } else {
            void handleReviewMastered(current, "EASY");
          }
        }, 80);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [space, notebookMode, reviewFlipped, reviewIdx, reviewQueue]);

  const isFocusStudying =
    (space === "library" &&
      (Boolean(selectedTrack) ||
        Boolean(selectedCustomDeck) ||
        libraryDueReviewOpen ||
        libraryDueGameOpen)) ||
    (space === "notebook" && (notebookMode === "review" || notebookMode === "game"));

  const TRACK_IMAGE_MAP: Record<string, string> = {
    basic: "/illustrations/vocab-basic.jpg",
    toeic: "/illustrations/vocab-toeic.jpg",
    ielts: "/illustrations/vocab-ielts.jpg",
    common: "/illustrations/vocab-common.jpg",
    communication: "/illustrations/vocab-comm.jpg",
  };

  const totalLibraryMastered = allLibraryWords.filter((w) => isWordMastered(w.term)).length;
  const libraryMasteredPct =
    allLibraryWords.length > 0
      ? Math.round((totalLibraryMastered / allLibraryWords.length) * 100)
      : 0;

  return (
    <div
      className={`space-y-3.5 sm:space-y-5 pb-10 page-enter ${
        isFocusStudying ? "px-3 pt-2.5 lg:px-0 lg:pt-0" : ""
      }`}
    >
      {/* Unified Row 1: Hero Banner (8 cols) + Vocabulary Progress Card (4 cols) */}
      {!isFocusStudying && (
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
                <BookOpen className="h-3.5 w-3.5" />
                <span>{t("Vocabulary Studio", "Từ vựng & FSRS")}</span>
              </span>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <h1 className="text-[20px] sm:text-[27px] font-extrabold tracking-tight leading-tight">
                    {space === "library"
                      ? t("Master English Vocabulary", "Học & ghi nhớ từ vựng thông minh")
                      : t("My Vocabulary Notebook", "Sổ tay từ vựng cá nhân")}
                  </h1>

                  <p className="text-[12.5px] sm:text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {space === "library"
                      ? t(
                          "Pick a goal track, practice 2-way Flashcards & mini-games, and save key words to your personal notebook.",
                          "Chọn lộ trình mục tiêu, luyện Flashcard 2 chiều, chơi game ôn từ và lưu từ quan trọng vào sổ tay FSRS.",
                        )
                      : t(
                          "Review your saved words with Flashcards, interactive games, and smart FSRS spaced repetition.",
                          "Ôn tập các từ bạn đã lưu bằng Flashcard, trò chơi tương tác và lịch nhắc tự động FSRS.",
                        )}
                  </p>
                </div>
                <ThemeMascotImage
                  pandaVariant="vocab"
                  alt="Luma AI Vocabulary Coach"
                  className="sm:hidden h-24 w-24 shrink-0 object-contain drop-shadow-sm select-none pointer-events-none"
                />
              </div>

              {/* Integrated 2-Space Switcher */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSpace("library");
                    setSelectedTrackId(null);
                    setSelectedTopicId(null);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition ${
                    space === "library" ? "btn-primary shadow-sm" : "glass-pill hover:opacity-90"
                  }`}
                  style={
                    space === "library"
                      ? undefined
                      : { backgroundColor: "var(--bg-surface-strong)", color: "var(--text-primary)" }
                  }
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{t("Vocabulary Library", "Kho từ vựng")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSpace("notebook");
                    setNotebookMode("list");
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition ${
                    space === "notebook" ? "btn-primary shadow-sm" : "glass-pill hover:opacity-90"
                  }`}
                  style={
                    space === "notebook"
                      ? undefined
                      : { backgroundColor: "var(--bg-surface-strong)", color: "var(--text-primary)" }
                  }
                >
                  <BookMarked className="h-4 w-4" />
                  <span>{t("My Notebook", "Sổ tay cá nhân")}</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10.5px] font-extrabold"
                    style={
                      space === "notebook"
                        ? { backgroundColor: "rgba(255,255,255,0.22)", color: "#ffffff" }
                        : {
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }
                    }
                  >
                    {allNotebookItems.length}
                  </span>
                  {notebookDueCount > 0 && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-extrabold"
                      style={{
                        backgroundColor: "var(--accent-warm-soft)",
                        color: "var(--accent-warm-text)",
                      }}
                    >
                      {notebookDueCount} {t("due", "đến hạn")}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Right Vocabulary Panda Mascot + Speech Bubble (Desktop) */}
            <div className="hidden sm:flex relative shrink-0 items-end justify-end self-end pt-7 -mb-3 -mr-1 select-none pointer-events-none">
              <div
                className="absolute top-0 right-1 z-20 rounded-2xl rounded-bl-sm px-3 py-1.5 text-[11.5px] font-bold shadow-sm whitespace-nowrap"
                style={{
                  backgroundColor: "var(--bg-surface-strong)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                A–Z every day! 📚
              </div>
              <ThemeMascotImage
                pandaVariant="vocab"
                alt="Luma AI Vocabulary Coach"
                className="h-44 w-44 lg:h-48 lg:w-48 object-contain drop-shadow-md"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          </section>

          {/* Vocabulary Progress Card */}
          <section className="luma-card lg:col-span-4 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
                  <BarChart3 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                  <span>{t("Vocabulary Progress", "Tiến độ từ vựng")}</span>
                </div>
                {(space === "notebook" ? notebookDueCount : dueLibraryWords.length) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (space === "notebook") {
                        setReviewIdx(0);
                        setReviewFlipped(false);
                        setNotebookMode("review");
                      } else {
                        setSpace("library");
                        setLibraryDueQueue([...dueLibraryWords]);
                        setTopicCardIdx(0);
                        setTopicCardFlipped(false);
                        setMeaningGuess("");
                        setLibraryDueSource(null);
                        setLibraryDueReviewOpen(true);
                      }
                    }}
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold transition hover:opacity-85"
                    style={{
                      backgroundColor: "var(--accent-warm-soft)",
                      color: "var(--accent-warm-text)",
                    }}
                  >
                    {space === "notebook"
                      ? `${notebookDueCount} ${t("due", "đến hạn")}`
                      : `${dueLibraryWords.length} ${t("library due", "từ kho cần ôn")}`}
                  </button>
                )}
              </div>

              {(() => {
                const milestones = [25, 50, 100, 200, 300, 500, 800, allLibraryWords.length];
                const nextMilestone =
                  milestones.find((m) => totalLibraryMastered < m) ?? allLibraryWords.length;
                const milestonePct = Math.min(
                  100,
                  Math.round((totalLibraryMastered / Math.max(1, nextMilestone)) * 100),
                );
                const remaining = Math.max(0, nextMilestone - totalLibraryMastered);
                return (
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-[13.5px]">
                        <span className="text-[16px] font-extrabold" style={{ color: "var(--text-primary)" }}>
                          {totalLibraryMastered}/{nextMilestone}
                        </span>{" "}
                        <span style={{ color: "var(--text-secondary)" }}>
                          {t("words (next milestone)", "từ (mốc kế tiếp)")}
                        </span>
                      </div>
                      <span className="text-[13px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                        {milestonePct}%
                      </span>
                    </div>

                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--bg-elevated)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${milestonePct}%`,
                          backgroundColor: "var(--brand-primary)",
                        }}
                      />
                    </div>
                    <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                      {remaining > 0
                        ? t(
                            `${remaining} more words to reach the ${nextMilestone}-word milestone`,
                            `Còn ${remaining} từ nữa để đạt mốc ${nextMilestone} từ!`,
                          )
                        : t("All milestones completed!", "Xuất sắc! Bạn đã chinh phục hết các mốc!")}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="rounded-xl p-2.5 text-center border bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/25">
                <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-indigo-700 dark:text-indigo-300">
                  <BookMarked className="h-4 w-4 shrink-0" />
                  <span>{allNotebookItems.length}</span>
                </div>
                <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                  {t("Notebook", "Sổ tay")}
                </div>
              </div>

              <div className="rounded-xl p-2.5 text-center border bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25">
                <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-emerald-700 dark:text-emerald-300">
                  <Trophy className="h-4 w-4 shrink-0" />
                  <span>{masteredCount}</span>
                </div>
                <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                  {t("Mastered", "Đã thuộc")}
                </div>
              </div>

              <div className="rounded-xl p-2.5 text-center border bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/25">
                <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-amber-700 dark:text-amber-300">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>{space === "notebook" ? notebookDueCount : dueLibraryWords.length + notebookDueCount}</span>
                </div>
                <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                  {t("Due", "Đến hạn")}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* SPACE 1: VOCABULARY LIBRARY (4 Tracks -> Topics -> Visual Words)  */}
      {/* ================================================================= */}
      {space === "library" && (
        <>
          {/* LEVEL 1: Due Review Banner (Spaced Repetition for Library) + 5 Illustrated Track Cards + Custom Folders */}
          {!selectedTrack && !selectedCustomDeck && !libraryDueReviewOpen && !libraryDueGameOpen && (
            <div className="space-y-4 page-enter">
              {dueLibraryWords.length > 0 && (
                <div
                  className={
                    "relative overflow-hidden rounded-[22px] p-4 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[1.5px] border-dashed"
                  }
                  style={
                    {
                          background: darkMode
                            ? "linear-gradient(135deg, rgba(110, 66, 30, 0.34) 0%, rgba(28, 26, 46, 0.94) 100%)"
                            : "linear-gradient(135deg, #fff6ea 0%, #fff0dc 100%)",
                          borderColor: darkMode ? "rgba(245, 168, 92, 0.42)" : "#f3cfa6",
                        }
                  }
                >
                  <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                    <div className="relative shrink-0">
                      <span
                        className="pointer-events-none absolute inset-1 rounded-full blur-xl opacity-45 dark:opacity-55"
                        style={{
                          background:
                            "radial-gradient(circle, rgba(96,165,250,0.65) 0%, rgba(251,191,36,0.4) 65%, transparent 100%)",
                        }}
                      />
                      <ThemeMascotImage
                        robotSrc="/illustrations/luma-review-reminder.png"
                        pandaVariant="review"
                        alt="Luma Review"
                        className="relative h-20 w-20 sm:h-24 sm:w-24 object-contain drop-shadow-[0_8px_18px_rgba(99,102,241,0.32)]"
                      />
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider bg-violet-500/12 dark:bg-violet-400/15 text-violet-700 dark:text-violet-200 border border-violet-400/35">
                        <span className="text-amber-500 dark:text-amber-300">⚡</span>
                        <span>{t("Time to Review", "Đến giờ ôn tập")}</span>
                      </div>
                      <div className="text-[16px] sm:text-[18px] font-extrabold leading-snug">
                        <span className="text-amber-600 dark:text-amber-300">
                          {dueLibraryWords.length} {t("library words", "từ kho")}
                        </span>{" "}
                        {t("need quick review across your tracks!", "đang cần ôn nhanh từ các lộ trình!")}
                      </div>
                      <div className="hidden sm:block text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                        {t(
                          "Quickly review forgotten or scheduled words combined across all tracks (not the full catalog).",
                          "Chỉ ôn nhanh các từ bạn bấm Quên/Khó hoặc đã đến hạn tổng hợp từ các lộ trình (không phải ôn lại toàn bộ kho).",
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryDueQueue([...dueLibraryWords]);
                        setTopicCardIdx(0);
                        setTopicCardFlipped(false);
                        setMeaningGuess("");
                        setLibraryDueSource(null);
                        setLibraryDueReviewOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[13px] font-extrabold text-white shadow-md transition hover:brightness-110 active:scale-[0.98]"
                      style={{
                        background: "linear-gradient(135deg, #fb7185 0%, #f59e0b 100%)",
                        boxShadow: "0 6px 20px rgba(245, 158, 11, 0.3)",
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{t("Review Due", "Ôn tổng hợp")} ({dueLibraryWords.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryDueQueue([...dueLibraryWords]);
                        setLibraryDueGameOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-bold border transition hover:opacity-90 bg-white/80 dark:bg-white/10 border-slate-300/70 dark:border-white/15"
                      style={{
                        color: "var(--text-primary)",
                      }}
                    >
                      <img src="/illustrations/icons/icon-game.png" alt="" className="h-4 w-4 object-contain shrink-0" />
                      <span>{t("Play Game", "Ôn bằng game")}</span>
                    </button>
                  </div>
                </div>
              )}

              <h2 className="text-[17px] font-extrabold tracking-tight pt-1 px-0.5">
                  {t("Vocabulary Tracks by Goal 🎯", "Lộ trình từ vựng theo mục tiêu 🎯")}
                </h2>

              <div className="grid grid-cols-1 gap-3 sm:gap-5 md:grid-cols-2">
              {catalogTracks.map((track, trackIdx) => {
                const totalWords = track.topics.reduce((acc, tp) => acc + tp.words.length, 0);
                const savedInTrack = track.topics.reduce(
                  (acc, tp) =>
                    acc + tp.words.filter((w) => isWordMastered(w.term)).length,
                  0,
                );
                const pct = Math.round((savedInTrack / Math.max(1, totalWords)) * 100);

                const pandaTrackPalettes = [
                  {
                    lightBg: "linear-gradient(135deg, #fffaf0 0%, #fffdf7 100%)",
                    lightBorder: "#f1dea9",
                    darkBg: "linear-gradient(135deg, rgba(120, 82, 20, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)",
                    darkBorder: "rgba(245, 190, 75, 0.3)",
                    badgeBg: "rgba(222, 159, 53, 0.16)",
                    badgeColor: "#b87a14",
                    badgeColorDark: "#fcd34d",
                  },
                  {
                    lightBg: "linear-gradient(135deg, #effcf7 0%, #f8fefc 100%)",
                    lightBorder: "#bae8d7",
                    darkBg: "linear-gradient(135deg, rgba(18, 96, 74, 0.3) 0%, rgba(24, 28, 44, 0.94) 100%)",
                    darkBorder: "rgba(59, 174, 130, 0.32)",
                    badgeBg: "rgba(59, 174, 130, 0.16)",
                    badgeColor: "#15805d",
                    badgeColorDark: "#6ee7b7",
                  },
                  {
                    lightBg: "linear-gradient(135deg, #fff2ef 0%, #fff9f7 100%)",
                    lightBorder: "#f5cdc5",
                    darkBg: "linear-gradient(135deg, rgba(132, 54, 48, 0.3) 0%, rgba(24, 28, 44, 0.94) 100%)",
                    darkBorder: "rgba(242, 127, 94, 0.32)",
                    badgeBg: "rgba(232, 114, 92, 0.16)",
                    badgeColor: "#c24933",
                    badgeColorDark: "#fca5a5",
                  },
                  {
                    lightBg: "linear-gradient(135deg, #f0f3ff 0%, #f8f9ff 100%)",
                    lightBorder: "#ccd5fb",
                    darkBg: "linear-gradient(135deg, rgba(54, 68, 148, 0.34) 0%, rgba(24, 28, 44, 0.94) 100%)",
                    darkBorder: "rgba(104, 121, 240, 0.34)",
                    badgeBg: "rgba(91, 110, 225, 0.16)",
                    badgeColor: "#4657c9",
                    badgeColorDark: "#a5b4fc",
                  },
                ];
                const pTrack = pandaTrackPalettes[trackIdx % pandaTrackPalettes.length];

                return (
                  <div
                    key={track.id}
                    onClick={() => {
                      setSelectedTrackId(track.id);
                      setSelectedTopicId(null);
                    }}
                    className={
                      "rounded-[22px] border-[1.5px] group cursor-pointer p-4 sm:p-5 flex flex-col gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    }
                    style={
                      {
                            background: darkMode ? pTrack.darkBg : pTrack.lightBg,
                            borderColor: darkMode ? pTrack.darkBorder : pTrack.lightBorder,
                          }
                    }
                  >
                    {/* Top Row: Thumbnail + Title side-by-side even on mobile (no wasted right void!) */}
                    <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
                      <div
                        className="flex h-16 w-16 sm:h-24 sm:w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl transition-transform duration-300 group-hover:scale-105"
                        style={{ backgroundColor: track.softBg }}
                      >
                        <img
                          src={TRACK_IMAGE_MAP[track.id]}
                          alt={t(track.titleEn, track.titleVi)}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <span
                          className="inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide"
                          style={{
                            backgroundColor: track.softBg,
                            color: track.accentColor,
                          }}
                        >
                          {track.badge}
                        </span>
                        <h2 className="text-[16px] sm:text-[18px] font-extrabold tracking-tight leading-snug">
                          {t(track.titleEn, track.titleVi)}
                        </h2>
                        <p
                          className="line-clamp-2 text-[12px] leading-relaxed"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {t(track.descriptionEn, track.descriptionVi)}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Row: Stats + Full-Width Progress Bar + Right-Aligned CTA */}
                    <div className="space-y-2 pt-1 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {totalWords} {t("words", "từ")}
                        </span>
                        <span className="inline-flex items-center gap-1" style={{ color: "var(--brand-primary-text)" }}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t("Learned", "Đã học")} {savedInTrack} {t("words", "từ")} ({pct}%)
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.max(pct, savedInTrack > 0 ? 12 : 0)}%`,
                              backgroundColor: "var(--brand-primary)",
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTrackId(track.id);
                            setSelectedTopicId(null);
                          }}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-1.5 text-[12px] font-bold transition ${
                            savedInTrack > 0 ? "btn-accent" : "glass-pill hover:opacity-85"
                          }`}
                        >
                          <span>{savedInTrack > 0 ? t("Continue", "Tiếp tục") : t("Start", "Bắt đầu")}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>

              {/* MY CUSTOM VOCABULARY FOLDERS + COMMUNITY SHARED FOLDERS */}
              <div className="space-y-4 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[16px] sm:text-[18px] font-extrabold tracking-tight">
                      📁 {t("My Custom Folders", "Bộ từ của tôi")}
                    </h2>
                    <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                      {t(
                        "Create topic folders, bulk-add 100+ words or AI-generate, and share publicly with learners.",
                        "Tự tạo bộ từ theo chủ đề, thêm nhanh 100+ từ bằng AI/Paste và chia sẻ công khai cho mọi người cùng học.",
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatingDeck((v) => !v)}
                    className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold shadow-sm transition hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t("Create Folder", "Tạo bộ mới")}</span>
                  </button>
                </div>

                {creatingDeck && (
                  <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                    onClick={() => setCreatingDeck(false)}
                  >
                    <form
                      onSubmit={handleCreateDeck}
                      onClick={(e) => e.stopPropagation()}
                      className="luma-card w-full max-w-lg p-5 sm:p-6 space-y-4 shadow-2xl border luma-pop-in"
                      style={{
                        backgroundColor: "var(--bg-surface-strong)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-[16px] font-extrabold leading-tight">
                            📁 {t("Create New Vocabulary Folder", "Tạo bộ từ mới")}
                          </h3>
                          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                            {t("Pick a cover, name your folder, and choose privacy.", "Chọn ảnh bìa, đặt tên bộ từ và quyền riêng tư.")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCreatingDeck(false)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition hover:opacity-80"
                          style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                          aria-label={t("Close", "Đóng")}
                        >
                          ✕
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <img
                          src={newDeckCover}
                          alt="Cover preview"
                          className="h-16 w-16 rounded-2xl object-cover border shrink-0 shadow-xs"
                          style={{ borderColor: "var(--border-subtle)" }}
                        />
                        <div className="flex flex-wrap items-center gap-1.5 flex-1">
                          {PRESET_DECK_COVERS.map((imgUrl) => (
                            <button
                              key={imgUrl}
                              type="button"
                              onClick={() => setNewDeckCover(imgUrl)}
                              className="h-11 w-11 rounded-xl overflow-hidden transition hover:scale-105"
                              style={{
                                border:
                                  newDeckCover === imgUrl
                                    ? "2px solid var(--brand-primary)"
                                    : "1px solid var(--border-subtle)",
                              }}
                              title={t("Choose preset cover", "Chọn ảnh bìa có sẵn")}
                            >
                              <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                            </button>
                          ))}
                          <label
                            className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold cursor-pointer transition hover:opacity-90"
                            style={{ color: "var(--brand-primary-text)" }}
                          >
                            <span>📷 {t("Upload image", "Tải ảnh lên")}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleUploadDeckCover(file);
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <input
                          type="text"
                          autoFocus
                          value={newDeckName}
                          onChange={(e) => setNewDeckName(e.target.value)}
                          placeholder={t("Folder name (e.g. IT Interview, IELTS)...", "Tên bộ từ (VD: Phỏng vấn IT, IELTS)...")}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none focus:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />

                        <input
                          type="text"
                          value={newDeckDesc}
                          onChange={(e) => setNewDeckDesc(e.target.value)}
                          placeholder={t("Short description (optional, e.g. Core terms for Backend interviews)...", "Mô tả ngắn (không bắt buộc, VD: Từ vựng cốt lõi phỏng vấn Backend)...")}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-[13px] outline-none focus:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                        <button
                          type="button"
                          onClick={() => setNewDeckIsPublic((v) => !v)}
                          className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold transition"
                          style={{
                            color: newDeckIsPublic ? "var(--brand-primary-text)" : "var(--text-secondary)",
                            borderColor: newDeckIsPublic ? "var(--brand-primary)" : undefined,
                          }}
                        >
                          <span>{newDeckIsPublic ? "🌐" : "🔒"}</span>
                          <span>{newDeckIsPublic ? t("Public", "Công khai") : t("Private", "Riêng tư")}</span>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setCreatingDeck(false)}
                            className="rounded-xl px-4 py-2 text-[13px] font-semibold transition hover:opacity-80"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {t("Cancel", "Hủy")}
                          </button>
                          <button
                            type="submit"
                            disabled={!newDeckName.trim() || createDeckMutation.isPending}
                            className={`${"btn-primary"} rounded-xl px-5 py-2 text-[13px] font-bold disabled:opacity-50`}
                          >
                            {createDeckMutation.isPending ? t("Creating...", "Đang tạo...") : t("Create Folder", "Tạo bộ")}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                )}

                {myCustomDecks.length > 0 && (
                  <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2">
                    {myCustomDecks.map((deck) => (
                      <div
                        key={deck.id}
                        className="luma-card luma-card-interactive group p-3.5 sm:p-5 flex flex-col gap-3"
                      >
                        <div className="flex items-center gap-3.5 sm:gap-4">
                          <div
                            className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl transition-transform duration-300 group-hover:scale-105"
                            style={{ backgroundColor: "var(--brand-primary-soft)" }}
                          >
                            <img src={deck.coverImage} alt={deck.title} className="h-full w-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                updateCustomDeckMutation.mutate({
                                  id: deck.id,
                                  isPublic: !deck.isPublic,
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide transition hover:opacity-85"
                              style={{
                                backgroundColor: deck.isPublic ? "var(--status-success-soft)" : "var(--brand-primary-soft)",
                                color: deck.isPublic ? "var(--status-success-text)" : "var(--brand-primary-text)",
                              }}
                              title={t("Click to switch Public / Private", "Bấm để chuyển Công khai / Riêng tư")}
                            >
                              {deck.isPublic ? `🌐 ${t("Public", "Công khai")}` : `🔒 ${t("Private", "Riêng tư")}`}
                            </button>
                            <h3 className="text-[16px] sm:text-[18px] font-extrabold tracking-tight truncate">
                              {deck.title}
                            </h3>
                            {deck.description && (
                              <p className="line-clamp-2 text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                                {deck.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                          <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                            {deck.words.length} {t("words", "từ")}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomDeck(deck.id);
                              setCustomDeckViewMode("list");
                            }}
                            className="btn-accent inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-1.5 text-[12px] font-bold"
                          >
                            <span>{t("Open", "Mở bộ")}</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* COMMUNITY SHARED FOLDERS */}
                {communityDecks.length > 0 && (
                  <div className="space-y-3 pt-3">
                    <div>
                      <h2 className="text-[16px] sm:text-[18px] font-extrabold tracking-tight">
                        🌐 {t("Community Shared Folders", "Bộ từ cộng đồng chia sẻ")}
                      </h2>
                      <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                        {t("Practice vocabulary sets shared publicly by other learners.", "Học và luyện tập các bộ từ được cộng đồng chia sẻ công khai.")}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2">
                      {communityDecks.map((deck) => (
                        <div
                          key={deck.id}
                          className="luma-card luma-card-interactive group p-3.5 sm:p-5 flex flex-col gap-3"
                        >
                          <div className="flex items-center gap-3.5 sm:gap-4">
                            <div
                              className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl transition-transform duration-300 group-hover:scale-105"
                              style={{ backgroundColor: "var(--brand-primary-soft)" }}
                            >
                              <img src={deck.coverImage} alt={deck.title} className="h-full w-full object-cover" />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
                                style={{ backgroundColor: "var(--status-success-soft)", color: "var(--status-success-text)" }}
                              >
                                🌐 {deck.authorName}
                              </span>
                              <h3 className="text-[16px] sm:text-[18px] font-extrabold tracking-tight truncate">
                                {deck.title}
                              </h3>
                              {deck.description && (
                                <p className="line-clamp-2 text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                                  {deck.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                            <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                              {deck.words.length} {t("words", "từ")}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={cloneCustomDeckMutation.isPending}
                                onClick={() => {
                                  cloneCustomDeckMutation.mutate(deck.id);
                                }}
                                className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-90"
                                style={{ color: "var(--brand-primary-text)" }}
                                title={t("Save a copy to your own folders", "Lưu bản sao về bộ từ của bạn")}
                              >
                                <span>📥 {t("Save Copy", "Lưu về")}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCustomDeck(deck.id);
                                  setCustomDeckViewMode("list");
                                }}
                                className="btn-accent inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-[12px] font-bold"
                              >
                                <span>{t("Study", "Học ngay")}</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CUSTOM FOLDER WORKSPACE (Owner + Community Shared Study!) */}
          {activeCustomDeck && !selectedTrack && (
            <div className="space-y-4 page-enter">
              <div className="luma-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomDeck(null);
                      setPickFromNotebookOpen(false);
                      setBulkImportOpen(false);
                      setAiGenOpen(false);
                    }}
                    className="glass-pill inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[12px] font-bold shrink-0"
                  >
                    <span>← {t("Library", "Kho từ vựng")}</span>
                  </button>
                  <img
                    src={activeCustomDeck.coverImage}
                    alt={activeCustomDeck.title}
                    className="h-8 w-8 rounded-lg object-cover shrink-0"
                  />
                  <h2 className="text-[15px] sm:text-[17px] font-extrabold truncate">
                    {activeCustomDeck.title}
                  </h2>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    {activeCustomDeck.words.length} {t("words", "từ")}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!activeCustomDeck.isOwner && (
                    <button
                      type="button"
                      disabled={cloneCustomDeckMutation.isPending}
                      onClick={() => cloneCustomDeckMutation.mutate(activeCustomDeck.id)}
                      className="glass-pill inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition hover:opacity-90"
                      style={{ color: "var(--brand-primary-text)" }}
                    >
                      <span>📥 {t("Save to My Folders", "Lưu thành bộ của tôi")}</span>
                    </button>
                  )}
                  {activeCustomDeck.isOwner && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditDeckTitle(activeCustomDeck.title);
                          setEditDeckDesc(activeCustomDeck.description ?? "");
                          setEditDeckCover(activeCustomDeck.coverImage);
                          setEditingDeckOpen((v) => !v);
                        }}
                        className="glass-pill inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition hover:opacity-90"
                        style={{ color: "var(--brand-primary-text)" }}
                        title={t("Edit folder name, description & cover", "Sửa tên, mô tả & ảnh bìa")}
                      >
                        <span>✏️ {t("Edit", "Sửa")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCustomDeckMutation.mutate({
                            id: activeCustomDeck.id,
                            isPublic: !activeCustomDeck.isPublic,
                          })
                        }
                        className="glass-pill inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition"
                        style={{
                          color: activeCustomDeck.isPublic
                            ? "var(--status-success-text)"
                            : "var(--text-secondary)",
                          borderColor: activeCustomDeck.isPublic
                            ? "var(--status-success-text)"
                            : undefined,
                        }}
                        title={t("Toggle Public / Private sharing", "Chuyển chế độ Công khai / Riêng tư")}
                      >
                        <span>{activeCustomDeck.isPublic ? "🌐" : "🔒"}</span>
                        <span>
                          {activeCustomDeck.isPublic
                            ? t("Public", "Đang công khai")
                            : t("Private", "Riêng tư")}
                        </span>
                      </button>
                    </>
                  )}

                  <div
                    className="inline-flex rounded-xl border p-1"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {(
                      [
                        { id: "list", label: t("List", "Danh sách") },
                        { id: "flashcard", label: "Flashcard" },
                        { id: "game", label: t("Games", "Chơi game") },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          if (m.id === "flashcard") {
                            if (activeCustomDeck.words.length === 0) {
                              onToast(t("Add at least 1 word first!", "Hãy thêm ít nhất 1 từ vào bộ trước nhé!"));
                              return;
                            }
                            const nowIso = new Date().toISOString();
                            const mappedQueue = activeCustomDeck.words.map((w, idx) => ({
                              id: `deck-${activeCustomDeck.id}-${idx}`,
                              vocabularyItemId: `deck-item-${activeCustomDeck.id}-${idx}`,
                              term: w.term,
                              lemma: w.term,
                              ipa: w.ipa ?? null,
                              partOfSpeech: w.pos ?? "word",
                              viMeaning: w.meaningVi,
                              enDefinition: w.exampleEn ? `${w.exampleEn}${w.exampleVi ? ` (${w.exampleVi})` : ""}` : "",
                              collocations: [],
                              synonyms: [],
                              cefrLevel: (w.cefr as "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | null) ?? "B1",
                              status: "LEARNING" as const,
                              reps: 0,
                              createdAt: nowIso,
                              difficulty: 0,
                              lapses: 0,
                              stability: 0,
                              note: null,
                              tags: [],
                              nextDueAt: nowIso,
                              lastReviewedAt: null,
                              contexts: w.exampleEn
                                ? [
                                    {
                                      id: `ctx-${idx}`,
                                      lessonId: null,
                                      sentenceId: null,
                                      contextExplanation: null,
                                      originalSentence: w.exampleEn,
                                      viSentence: w.exampleVi ?? null,
                                      examples: [
                                        `${w.exampleEn}${w.exampleVi ? ` (${w.exampleVi})` : ""}`,
                                      ],
                                    },
                                  ]
                                : [],
                            }));
                            setReviewQueue(mappedQueue);
                            setReviewIdx(0);
                            setReviewFlipped(false);
                            setReviewGuess("");
                            setRemovedCount(0);
                            setKeptCount(0);
                            setReviewSourceFolder(activeCustomDeck.id);
                            setSelectedCustomDeck(null);
                            setSpace("notebook");
                            setNotebookMode("review");
                            return;
                          }
                          setCustomDeckViewMode(m.id);
                        }}
                        className="rounded-lg px-3 py-1 text-[12px] font-bold transition"
                        style={
                          customDeckViewMode === m.id
                            ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                            : { color: "var(--text-secondary)" }
                        }
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {editingDeckOpen && activeCustomDeck.isOwner && (
                <div
                  className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                  onClick={() => setEditingDeckOpen(false)}
                >
                  <form
                    onClick={(e) => e.stopPropagation()}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!editDeckTitle.trim()) return;
                      updateCustomDeckMutation.mutate(
                        {
                          id: activeCustomDeck.id,
                          title: editDeckTitle.trim().slice(0, 60),
                          description: editDeckDesc.trim().slice(0, 240),
                          coverImage: editDeckCover,
                        },
                        {
                          onSuccess: () => {
                            setEditingDeckOpen(false);
                            onToast(t("Folder updated!", "Đã cập nhật bộ từ!"));
                          },
                        },
                      );
                    }}
                    className="luma-card w-full max-w-lg p-5 sm:p-6 space-y-4 shadow-2xl border luma-pop-in"
                    style={{
                      backgroundColor: "var(--bg-surface-strong)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[16px] font-extrabold">
                        ✏️ {t("Edit Folder Details", "Chỉnh sửa thông tin bộ từ")}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingDeckOpen(false)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition hover:opacity-80"
                        style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                        aria-label={t("Close", "Đóng")}
                      >
                        ✕
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <img
                        src={editDeckCover}
                        alt="Cover preview"
                        className="h-16 w-16 rounded-2xl object-cover border shrink-0 shadow-xs"
                        style={{ borderColor: "var(--border-subtle)" }}
                      />
                      <div className="flex flex-wrap items-center gap-1.5 flex-1">
                        {PRESET_DECK_COVERS.map((imgUrl) => (
                          <button
                            key={imgUrl}
                            type="button"
                            onClick={() => setEditDeckCover(imgUrl)}
                            className="h-11 w-11 rounded-xl overflow-hidden transition hover:scale-105"
                            style={{
                              border:
                                editDeckCover === imgUrl
                                  ? "2px solid var(--brand-primary)"
                                  : "1px solid var(--border-subtle)",
                            }}
                          >
                            <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                          </button>
                        ))}
                        <label
                          className="glass-pill inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[12px] font-bold cursor-pointer"
                          style={{ color: "var(--brand-primary-text)" }}
                        >
                          <span>📷 {t("Upload", "Tải ảnh")}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadDeckCover(file, setEditDeckCover);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        autoFocus
                        value={editDeckTitle}
                        onChange={(e) => setEditDeckTitle(e.target.value)}
                        placeholder={t("Folder name", "Tên bộ từ")}
                        className="w-full rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none focus:border-[var(--brand-primary)]"
                        style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
                      />
                      <input
                        type="text"
                        value={editDeckDesc}
                        onChange={(e) => setEditDeckDesc(e.target.value)}
                        placeholder={t("Short description...", "Mô tả ngắn...")}
                        className="w-full rounded-xl border px-3.5 py-2.5 text-[13px] outline-none focus:border-[var(--brand-primary)]"
                        style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                      <button
                        type="button"
                        onClick={() => setEditingDeckOpen(false)}
                        className="rounded-xl px-4 py-2 text-[13px] font-semibold transition hover:opacity-80"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {t("Cancel", "Hủy")}
                      </button>
                      <button
                        type="submit"
                        disabled={!editDeckTitle.trim() || updateCustomDeckMutation.isPending}
                        className={`${"btn-primary"} rounded-xl px-5 py-2 text-[13px] font-bold disabled:opacity-50`}
                      >
                        {t("Save Changes", "Lưu thay đổi")}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {customDeckViewMode === "list" && (
                <div className="space-y-4">
                  {/* Collapsible Owner Add-Words Bar (collapsed by default on mobile so learning comes first!) */}
                  {activeCustomDeck.isOwner && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setAddToolsOpen((v) => !v)}
                          className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition hover:opacity-90"
                          style={{
                            color: "var(--brand-primary-text)",
                            borderColor: addToolsOpen ? "var(--brand-primary)" : undefined,
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t("Add Words / Bulk AI (100+)", "Thêm từ / AI tạo 100 từ")}</span>
                          <span className="text-[10px] opacity-75">{addToolsOpen ? "▲" : "▾"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDeleteDeck({
                              id: activeCustomDeck.id,
                              title: activeCustomDeck.title,
                              cardCount: activeCustomDeck.words.length,
                            })
                          }
                          disabled={deleteCustomDeckMutation.isPending}
                          className="rounded-xl px-3 py-1.5 text-[11.5px] font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-50"
                        >
                          {t("Delete Folder", "Xóa bộ này")}
                        </button>
                      </div>

                      {addToolsOpen && (
                        <div className="luma-card p-3.5 sm:p-4 space-y-3">
                          <form onSubmit={handleQuickAdd} className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={quickTerm}
                              onChange={(e) => setQuickTerm(e.target.value)}
                              placeholder={t("Add 1 word (or paste comma-separated words)...", "Thêm 1 từ (hoặc gõ nhiều từ cách nhau dấu phẩy)...")}
                              className="flex-1 min-w-0 rounded-xl border px-3.5 py-2 text-[13px] outline-none focus:border-[var(--brand-primary)]"
                              style={{
                                backgroundColor: "var(--bg-canvas)",
                                borderColor: "var(--border-subtle)",
                              }}
                            />
                            <button
                              type="submit"
                              disabled={bulkAddDeckWordsMutation.isPending || !quickTerm.trim()}
                              className="btn-accent inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold shrink-0 disabled:opacity-60"
                            >
                              {bulkAddDeckWordsMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              )}
                              <span>{t("Add Word", "Thêm từ")}</span>
                            </button>
                          </form>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setAiGenOpen((v) => !v);
                                setBulkImportOpen(false);
                                setPickFromNotebookOpen(false);
                              }}
                              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-bold"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>{t("AI Generate 20–100 Words", "✨ AI tạo nhanh 20–100 từ")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setBulkImportOpen((v) => !v);
                                setAiGenOpen(false);
                                setPickFromNotebookOpen(false);
                              }}
                              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-bold"
                              style={{ color: "var(--brand-primary-text)" }}
                            >
                              <span>📋 {t("Bulk Paste (100+)", "Dán hàng loạt (100+ từ)")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPickedNotebookIds([]);
                                setPickSearch("");
                                setPickFromNotebookOpen((v) => !v);
                                setAiGenOpen(false);
                                setBulkImportOpen(false);
                              }}
                              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-bold"
                              style={{ color: "var(--brand-primary-text)" }}
                            >
                              <BookMarked className="h-3.5 w-3.5" />
                              <span>{t("+ Pick from Notebook", "+ Lấy từ Sổ tay")}</span>
                            </button>
                          </div>

                      {/* AI Bulk Generator Drawer (20 / 50 / 100 words) */}
                      {aiGenOpen && (
                        <div
                          className="rounded-2xl border p-3.5 space-y-2.5"
                          style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--brand-primary)" }}
                        >
                          <div className="text-[12.5px] font-extrabold">
                            ✨ {t("AI Bulk Vocabulary Generator (up to 100 words)", "AI tự sinh bộ từ vựng theo chủ đề (tới 100 từ)")}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={aiGenTopic}
                              onChange={(e) => setAiGenTopic(e.target.value)}
                              placeholder={t("Topic (e.g. Backend Engineering, IELTS Environment, Business Travel)...", "Chủ đề (VD: Phỏng vấn Backend, IELTS Môi trường, Du lịch)...")}
                              className="flex-1 min-w-[200px] rounded-xl border px-3 py-2 text-[12.5px] outline-none"
                              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                            />
                            <select
                              value={aiGenLevel}
                              onChange={(e) => setAiGenLevel(e.target.value as "A1" | "A2" | "B1" | "B2" | "C1" | "C2")}
                              className="rounded-xl border px-2.5 py-2 text-[12px] font-bold"
                              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                            >
                              {(["A1", "A2", "B1", "B2", "C1", "C2"] as const).map((lvl) => (
                                <option key={lvl} value={lvl}>{lvl}</option>
                              ))}
                            </select>
                            <select
                              value={aiGenCount}
                              onChange={(e) => setAiGenCount(Number(e.target.value) as 20 | 50 | 100)}
                              className="rounded-xl border px-2.5 py-2 text-[12px] font-bold"
                              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                            >
                              <option value={20}>{t("20 words", "20 từ")}</option>
                              <option value={50}>{t("50 words", "50 từ")}</option>
                              <option value={100}>{t("100 words", "100 từ")}</option>
                            </select>
                            <button
                              type="button"
                              disabled={!aiGenTopic.trim() || aiGenerateDeckWordsMutation.isPending}
                              onClick={() =>
                                aiGenerateDeckWordsMutation.mutate({
                                  id: activeCustomDeck.id,
                                  topic: aiGenTopic.trim(),
                                  cefrLevel: aiGenLevel,
                                  count: aiGenCount,
                                })
                              }
                              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold disabled:opacity-50"
                            >
                              {aiGenerateDeckWordsMutation.isPending ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>{t("Generating...", "Đang tạo...")}</span>
                                </>
                              ) : (
                                <span>{t("Generate Now", "Tạo ngay")}</span>
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Bulk Paste 100+ Words Drawer */}
                      {bulkImportOpen && (
                        <div
                          className="rounded-2xl border p-3.5 space-y-2.5"
                          style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--brand-primary)" }}
                        >
                          <div className="text-[12.5px] font-extrabold">
                            📋 {t("Paste up to 150 words (one per line or comma-separated; optional 'word - meaning')", "Dán tối đa 150 từ (mỗi dòng 1 từ hoặc cách nhau dấu phẩy; có thể kèm 'từ - nghĩa')")}
                          </div>
                          <textarea
                            rows={5}
                            value={bulkImportText}
                            onChange={(e) => setBulkImportText(e.target.value)}
                            placeholder={"resilient\npragmatic - thực tế\nmitigate, streamline, deploy"}
                            className="w-full rounded-xl border p-3 text-[12.5px] outline-none"
                            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setBulkImportOpen(false)}
                              className="rounded-xl px-3 py-1.5 text-[12px] font-semibold"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {t("Cancel", "Hủy")}
                            </button>
                            <button
                              type="button"
                              disabled={!bulkImportText.trim() || bulkAddDeckWordsMutation.isPending}
                              onClick={() =>
                                bulkAddDeckWordsMutation.mutate({
                                  id: activeCustomDeck.id,
                                  rawText: bulkImportText,
                                })
                              }
                              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-[12.5px] font-bold disabled:opacity-50"
                            >
                              {bulkAddDeckWordsMutation.isPending ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>{t("Importing...", "Đang nhập...")}</span>
                                </>
                              ) : (
                                <span>{t("Import All Words", "Nhập toàn bộ")}</span>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pick from Notebook Drawer */}
                  {pickFromNotebookOpen && activeCustomDeck.isOwner && (
                    <div className="luma-card p-4 space-y-3 border-2" style={{ borderColor: "var(--brand-primary)" }}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[13.5px] font-extrabold">
                          {t("Select words from My Notebook", "Chọn từ có sẵn trong Sổ tay")}
                        </div>
                        <button
                          type="button"
                          onClick={() => setPickFromNotebookOpen(false)}
                          className="text-xs font-bold opacity-70 hover:opacity-100"
                        >
                          ✕ {t("Close", "Đóng")}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={pickSearch}
                        onChange={(e) => setPickSearch(e.target.value)}
                        placeholder={t("Search Notebook words...", "Tìm từ trong Sổ tay...")}
                        className="w-full rounded-xl border px-3 py-2 text-[12.5px] outline-none"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-subtle)",
                        }}
                      />
                      <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {allNotebookItems
                          .filter(
                            (item) =>
                              !activeCustomDeck.words.some(
                                (w) => w.term.toLowerCase() === item.term.toLowerCase(),
                              ),
                          )
                          .filter((item) =>
                            !pickSearch.trim()
                              ? true
                              : item.term.toLowerCase().includes(pickSearch.toLowerCase()) ||
                                item.viMeaning.toLowerCase().includes(pickSearch.toLowerCase()),
                          )
                          .map((item) => {
                            const checked = pickedNotebookIds.includes(item.id);
                            return (
                              <label
                                key={item.id}
                                className="flex items-center gap-2.5 rounded-xl border px-3 py-2 cursor-pointer text-[12.5px]"
                                style={{
                                  backgroundColor: checked ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                                  borderColor: checked ? "var(--brand-primary)" : "var(--border-subtle)",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setPickedNotebookIds((prev) =>
                                      prev.includes(item.id)
                                        ? prev.filter((id) => id !== item.id)
                                        : [...prev, item.id],
                                    )
                                  }
                                />
                                <span className="font-bold">{item.term}</span>
                                <span className="truncate opacity-75">— {item.viMeaning}</span>
                              </label>
                            );
                          })}
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={pickedNotebookIds.length === 0}
                          onClick={() => {
                            const pickedWords = allNotebookItems
                              .filter((x) => pickedNotebookIds.includes(x.id))
                              .map((x) => ({
                                term: x.term,
                                ipa: x.ipa ?? "",
                                pos: x.partOfSpeech ?? "word",
                                cefr: x.cefrLevel ?? "B1",
                                meaningVi: x.viMeaning,
                                exampleEn: x.contexts?.[0]?.originalSentence ?? "",
                                exampleVi: x.contexts?.[0]?.viSentence ?? "",
                              }));
                            updateCustomDeckMutation.mutate(
                              {
                                id: activeCustomDeck.id,
                                words: [...activeCustomDeck.words, ...pickedWords],
                              },
                              {
                                onSuccess: () => {
                                  setPickFromNotebookOpen(false);
                                  onToast(
                                    t(
                                      `Added ${pickedWords.length} word(s) to folder!`,
                                      `Đã thêm ${pickedWords.length} từ vào bộ!`,
                                    ),
                                  );
                                },
                              },
                            );
                          }}
                          className="btn-accent rounded-xl px-4 py-2 text-[12.5px] font-bold disabled:opacity-50"
                        >
                          {t(`Add Selected (${pickedNotebookIds.length})`, `Thêm vào bộ (${pickedNotebookIds.length})`)}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Word Cards inside Folder */}
                  {activeCustomDeck.words.length === 0 ? (
                    <div className="luma-card p-8 text-center space-y-2">
                      <div className="text-[14px] font-bold">
                        {t("This folder has no words yet", "Bộ từ này chưa có từ nào")}
                      </div>
                      <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                        {t(
                          "Use AI Generate (up to 100 words), Bulk Paste, or Pick from Notebook above!",
                          "Dùng nút AI tạo nhanh (tới 100 từ), Dán hàng loạt hoặc Lấy từ Sổ tay ở phía trên nhé!",
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeCustomDeck.words.map((item, idx) => (
                        <div key={`${item.term}-${idx}`} className="luma-card p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[16px] font-extrabold">{item.term}</span>
                                {item.cefr && (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                    style={{
                                      backgroundColor: "var(--brand-primary-soft)",
                                      color: "var(--brand-primary-text)",
                                    }}
                                  >
                                    {item.cefr}
                                  </span>
                                )}
                              </div>
                              {item.ipa && (
                                <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                                  {item.ipa}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => speakText(item.term)}
                                aria-label={t("Listen", "Nghe phát âm")}
                                className="flex h-8 w-8 items-center justify-center rounded-xl"
                                style={{
                                  backgroundColor: "var(--brand-primary-soft)",
                                  color: "var(--brand-primary-text)",
                                }}
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                              {activeCustomDeck.isOwner && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextWords = activeCustomDeck.words.filter((_, i) => i !== idx);
                                    updateCustomDeckMutation.mutate({
                                      id: activeCustomDeck.id,
                                      words: nextWords,
                                    });
                                  }}
                                  title={t("Remove from folder", "Xóa khỏi bộ này")}
                                  className="flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold opacity-60 hover:opacity-100"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="text-[13.5px] font-bold">{item.meaningVi}</div>
                          {item.exampleEn && (
                            <div
                              className="rounded-xl px-3 py-1.5 text-[12px]"
                              style={{
                                backgroundColor: "var(--bg-elevated)",
                                color: "var(--text-secondary)",
                              }}
                            >
                              💬 {item.exampleEn}
                              {item.exampleVi ? ` (${item.exampleVi})` : ""}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {customDeckViewMode === "game" && (
                <VocabGameArcade
                  t={t}
                  strictWords={true}
                  title={`${activeCustomDeck.title} · ${t("Game Arena", "Đấu trường")}`}
                  words={activeCustomDeck.words.map((item) => ({
                    term: item.term,
                    meaningVi: item.meaningVi,
                    ipa: item.ipa,
                    pos: item.pos,
                    cefr: item.cefr,
                  }))}
                  distractorPool={allLibraryWords}
                  savedTermsSet={savedTermsSet}
                  onExit={() => setCustomDeckViewMode("list")}
                />
              )}
            </div>
          )}
          {/* LIBRARY DUE REVIEW SESSION (Spaced Repetition Queue for Library Tracks) */}
          {libraryDueSummaryCount !== null && !libraryDueReviewOpen && (
            <div className="luma-card p-6 sm:p-8 text-center space-y-4">
              <div className="text-4xl">🎉</div>
              <h3 className="text-xl sm:text-2xl font-extrabold">
                {t("Due Words Review Complete!", "Hoàn thành phiên ôn từ đến hạn!")}
              </h3>
              <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  `You reviewed ${libraryDueSummaryCount} due words. Your next FSRS review dates are scheduled!`,
                  `Bạn đã ôn xong ${libraryDueSummaryCount} từ đến hạn. Lịch ôn FSRS tiếp theo đã được cập nhật!`,
                )}
              </p>
              <button
                type="button"
                onClick={() => setLibraryDueSummaryCount(null)}
                className="btn-accent rounded-xl px-6 py-2.5 text-[13.5px] font-bold"
              >
                {t("Back to Vocabulary Library", "Quay lại Kho từ vựng")}
              </button>
            </div>
          )}

          {libraryDueReviewOpen && libraryDueQueue.length > 0 && (() => {
            const total = libraryDueQueue.length;
            const word = libraryDueQueue[Math.min(topicCardIdx, total - 1)]!;
            const progressPct = Math.round(((topicCardIdx + 1) / Math.max(1, total)) * 100);
            const prevReps = getWordSchedule(word.term).reps;
            const intervals = {
              "1": computeNextInterval("1", prevReps),
              "2": computeNextInterval("2", prevReps),
              "3": computeNextInterval("3", prevReps),
              "4": computeNextInterval("4", prevReps),
            };
            const duePosLabelMap: Record<string, string> = {
              n: "n · Danh từ",
              v: "v · Động từ",
              adj: "adj · Tính từ",
              adv: "adv · Trạng từ",
              prep: "prep · Giới từ",
              phr: "phr · Cụm từ",
            };
            const dueDisplayPos =
              duePosLabelMap[word.pos.toLowerCase().replace(".", "")] ?? word.pos;

            return (
              <div className={`${"mx-auto max-w-[1060px]"} space-y-5 page-enter`}>
                {/* Top Header Row (Full Width — matches Topic Study layout) */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryDueReviewOpen(false);
                        if (libraryDueSource?.backTrackId) {
                          setSelectedTrackId(libraryDueSource.backTrackId);
                        }
                        setLibraryDueSource(null);
                      }}
                      className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-85"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>
                        {libraryDueSource
                          ? t(libraryDueSource.en, libraryDueSource.vi)
                          : t("Vocabulary Library", "Kho từ vựng")}
                      </span>
                    </button>
                    {libraryDueSource?.backTrackId && TRACK_IMAGE_MAP[libraryDueSource.backTrackId] && (
                      <img
                        src={TRACK_IMAGE_MAP[libraryDueSource.backTrackId]}
                        alt={t(libraryDueSource.en, libraryDueSource.vi)}
                        className="h-8 w-8 shrink-0 rounded-xl object-cover shadow-xs"
                      />
                    )}
                    <h1 className="truncate text-[18px] sm:text-[21px] font-extrabold tracking-tight">
                      {libraryDueSource
                        ? `${t("Track Review", "Ôn lộ trình")}: ${t(libraryDueSource.en, libraryDueSource.vi)}`
                        : t("Combined Due Review", "Ôn tổng hợp")}
                    </h1>
                  </div>

                  <div
                      className="inline-flex rounded-2xl border p-1 shrink-0 shadow-xs"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12.5px] font-bold text-white shadow-xs"
                        style={{ backgroundColor: "var(--brand-primary)" }}
                      >
                        <span>Flashcard</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLibraryDueReviewOpen(false);
                          setLibraryDueGameOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-85"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        <img src="/illustrations/icons/icon-game.png" alt="" className="h-4 w-4 object-contain" />
                        <span>{t("Game", "Chơi game")}</span>
                      </button>
                    </div>
                </div>

                {/* Full-Width Progress Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[13px] font-bold" style={{ color: "var(--text-primary)" }}>
                    <span>
                      {t("Progress:", "Tiến độ:")} {topicCardIdx + 1} / {total} {t("words", "từ")} 🏁
                    </span>
                    <span className="tabular-nums text-[12px]" style={{ color: "var(--brand-primary-text)" }}>
                      {progressPct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(4, progressPct)}%`, backgroundColor: "var(--brand-primary)" }}
                    />
                  </div>
                </div>

                {/* Centered Flashcard Stage (max-w-760px) */}
                <div className={"mx-auto max-w-[760px] pt-2"}>
                  <div className="flex items-end justify-end gap-1.5 sm:gap-2 pr-2 sm:pr-4 -mb-2.5 sm:-mb-3.5 relative z-10 pointer-events-none select-none">
                      <div
                        className="rounded-2xl rounded-br-sm border px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-[12px] font-bold shadow-xs whitespace-nowrap mb-3.5 sm:mb-7"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {t("You got this! ✏️✨", "Cố lên, từ này rất dễ! ✏️✨")}
                      </div>
                      <img
                        src="/illustrations/panda/panda-peek-bare.png"
                        alt="Luma Panda"
                        className="h-14 sm:h-24 w-auto object-contain drop-shadow-sm"
                      />
                    </div>

                <div
                  className={`luma-card p-5 sm:p-8 text-center relative z-0 ${
                    "sm:min-h-[360px] flex flex-col justify-between gap-6"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-[11.5px] font-bold"
                      style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                    >
                      {`${dueDisplayPos} · ${word.cefr}`}
                    </span>
                    <div
                      className="inline-flex rounded-xl border p-0.5"
                      style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setStudyDirection("en-vi");
                          setTopicCardFlipped(false);
                          setMeaningGuess("");
                        }}
                        className="rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap"
                        style={
                          studyDirection === "en-vi"
                            ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                            : { color: "var(--text-secondary)" }
                        }
                      >
                        {t("EN → VI", "Anh → Việt")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStudyDirection("vi-en");
                          setTopicCardFlipped(false);
                          setMeaningGuess("");
                        }}
                        className="rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap"
                        style={
                          studyDirection === "vi-en"
                            ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                            : { color: "var(--text-secondary)" }
                        }
                      >
                        {t("VI → EN", "Việt → Anh")}
                      </button>
                    </div>
                  </div>

                  {studyDirection === "en-vi" ? (
                    <div className="space-y-2 py-2">
                      <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">{word.term}</div>
                      <div className="flex items-center justify-center gap-2.5">
                        <span className="text-[14.5px]" style={{ color: "var(--text-muted)" }}>{word.ipa}</span>
                        <button
                          type="button"
                          onClick={() => speakText(word.term)}
                          className="flex h-9 w-9 items-center justify-center rounded-full"
                          style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 py-2">
                      <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">{word.meaningVi}</div>
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => speakText(word.term)}
                          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition hover:opacity-90"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                          title={t("Audio hint", "Nghe gợi ý phát âm")}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{t("Audio hint", "Nghe gợi ý")}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {!topicCardFlipped ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = meaningGuess.trim();
                        if (!trimmed) {
                          setTopicFeedback({
                            kind: "empty",
                            message: t(
                              "Type your answer first, or tap 'Don't know, show answer'.",
                              "Nhập đáp án trước, hoặc bấm 'Không biết, xem đáp án' nhé.",
                            ),
                            recommended: null,
                          });
                          return;
                        }
                        const res = evaluateFlashcardGuess(
                          trimmed,
                          word.term,
                          word.meaningVi,
                          studyDirection,
                        );
                        if (res.verdict === "wrong") {
                          playErrorSound();
                          const nextWrong = topicWrongAttempts + 1;
                          setTopicWrongAttempts(nextWrong);
                          if (studyDirection === "vi-en") setShowLetterHint(true);
                          setTopicFeedback({
                            kind: "wrong",
                            message: t(
                              `Not quite (attempt ${nextWrong}) — try again or tap "Don't know, show answer".`,
                              `Chưa đúng (lần ${nextWrong}) — hãy thử gõ lại, hoặc bấm "Không biết, xem đáp án".`,
                            ),
                            recommended: null,
                          });
                          return;
                        }
                        playSuccessSound("normal");
                        if (studyDirection === "vi-en") speakText(word.term);
                        const isFirstTryExact = topicWrongAttempts === 0 && res.verdict === "exact";
                        setTopicFeedback({
                          kind: res.verdict,
                          message: isFirstTryExact
                            ? t("Correct on your first try! 🎉", "Chính xác ngay lần đầu! 🎉")
                            : res.verdict === "close"
                              ? t("Almost exact (minor typo)!", "Gần chính xác (lệch nhẹ chính tả/dấu)!")
                              : t(
                                  `Correct! (after ${topicWrongAttempts + 1} attempts)`,
                                  `Đúng rồi! (sau ${topicWrongAttempts + 1} lần thử)`,
                                ),
                          recommended: isFirstTryExact ? "3" : "2",
                        });
                        setTopicCardFlipped(true);
                        setShowLetterHint(false);
                      }}
                      className="mx-auto max-w-md space-y-3 pt-1"
                    >
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={meaningGuess}
                          onChange={(e) => {
                            setMeaningGuess(e.target.value);
                            if (topicFeedback?.kind === "empty" || topicFeedback?.kind === "wrong") {
                              setTopicFeedback(null);
                            }
                          }}
                          placeholder={
                            studyDirection === "en-vi"
                              ? t("Type Vietnamese meaning...", "Nhập nghĩa tiếng Việt...")
                              : t("Type the English word...", "Nhập từ tiếng Anh tương ứng...")
                          }
                          className="w-full sm:flex-1 rounded-xl border bg-white/95 dark:bg-slate-900/60 px-4 py-3 text-[14px] shadow-xs outline-none transition focus:border-[var(--brand-primary)]"
                          style={{
                            borderColor:
                              topicFeedback?.kind === "wrong"
                                ? "var(--status-error-text)"
                                : "var(--border-subtle)",
                          }}
                        />
                        <button
                          type="submit"
                          className={`${
                            "btn-primary"
                          } w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-3 text-[13.5px] font-bold shadow-sm`}
                        >
                          <span>{t("Check", "Kiểm tra")}</span>
                          <span>→</span>
                        </button>
                      </div>
                      <div className="hidden sm:block text-right text-[10.5px] pr-2 -mt-1.5" style={{ color: "var(--text-muted)" }}>
                          Enter ↵
                        </div>
                      {topicFeedback && (topicFeedback.kind === "wrong" || topicFeedback.kind === "empty") && (
                        <div
                          className="rounded-xl border px-3 py-2 text-[12.5px] font-semibold"
                          style={
                            topicFeedback.kind === "wrong"
                              ? {
                                  backgroundColor: "var(--status-error-soft)",
                                  borderColor: "var(--status-error-text)",
                                  color: "var(--status-error-text)",
                                }
                              : {
                                  backgroundColor: "var(--accent-warm-soft)",
                                  borderColor: "var(--accent-warm)",
                                  color: "var(--accent-warm-text)",
                                }
                          }
                        >
                          {topicFeedback.kind === "wrong" ? "✗ " : "💡 "}
                          {topicFeedback.message}
                        </div>
                      )}
                      {studyDirection === "vi-en" && showLetterHint && (
                        <div
                          className="inline-flex items-center gap-2 rounded-xl border px-3 py-1 font-mono text-[12.5px] font-bold tracking-wider"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--brand-primary-text)",
                          }}
                        >
                          <span>{buildLetterHint(word.term)}</span>
                          <span className="text-[11px] font-sans opacity-70">({word.term.length})</span>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        {studyDirection === "vi-en" && !showLetterHint && (
                          <button
                            type="button"
                            onClick={() => setShowLetterHint(true)}
                            className="text-[12.5px] font-semibold transition hover:underline"
                            style={{ color: "var(--brand-primary-text)" }}
                          >
                            💡 {t("Letter hint", "Gợi ý chữ cái")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            playErrorSound();
                            setTopicFeedback({
                              kind: "gaveup",
                              message: t(
                                "Review the answer below — recommended: 1 (Again).",
                                "Chưa nhớ từ này — xem kỹ đáp án và chọn 1 (Quên) để gặp lại sớm nhé!",
                              ),
                              recommended: "1",
                            });
                            setTopicCardFlipped(true);
                            setShowLetterHint(false);
                          }}
                          className="text-[12.5px] font-semibold hover:underline"
                          style={{ color: "var(--text-muted)" }}
                        >
                          👀 {t("Don't know, show answer", "Xem đáp án · Không biết")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="mx-auto max-w-lg space-y-4 pt-1">
                      {topicFeedback && (
                        <div
                          className="rounded-xl border px-3.5 py-2.5 text-[12.5px] font-bold"
                          style={
                            topicFeedback.kind === "exact"
                              ? {
                                  backgroundColor: "var(--status-success-soft)",
                                  borderColor: "var(--status-success-text)",
                                  color: "var(--status-success-text)",
                                }
                              : topicFeedback.kind === "close"
                                ? {
                                    backgroundColor: "var(--accent-warm-soft)",
                                    borderColor: "var(--accent-warm)",
                                    color: "var(--accent-warm-text)",
                                  }
                                : {
                                    backgroundColor: "var(--status-error-soft)",
                                    borderColor: "var(--status-error-text)",
                                    color: "var(--status-error-text)",
                                  }
                          }
                        >
                          {topicFeedback.kind === "exact"
                            ? "✓ "
                            : topicFeedback.kind === "close"
                              ? "~ "
                              : "✗ "}
                          {topicFeedback.message}
                        </div>
                      )}
                      <div
                        className="mx-auto max-w-sm rounded-2xl px-6 py-3 text-[18px] font-extrabold cursor-pointer transition hover:opacity-90"
                        onClick={() => speakText(word.term)}
                        style={{
                          backgroundColor: (darkMode ? "#283056" : "#EAEFFE"),
                          color: "var(--text-primary)",
                        }}
                      >
                        {studyDirection === "en-vi" ? (
                          word.meaningVi
                        ) : (
                          <span>
                            {word.term}{" "}
                            <span className="font-semibold text-[15px] opacity-70">{word.ipa}</span>
                          </span>
                        )}
                      </div>
                      <div
                        className={`mx-auto max-w-md rounded-2xl px-5 py-3 text-[13px] leading-relaxed ${
                          "text-center border"
                        }`}
                        style={
                          {
                                backgroundColor: darkMode ? "#22273A" : "#FFF9EB",
                                borderColor: darkMode ? "rgba(255,255,255,0.08)" : "#F3E6C8",
                              }
                        }
                      >
                        <div className="font-semibold">&ldquo;{word.exampleEn}&rdquo;</div>
                        <div className="mt-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>{word.exampleVi}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pt-1">
                        {(
                          [
                            {
                              k: "1" as const,
                              label: t("Again", "Quên"),
                              dot: "#EF4444",
                              bg: (darkMode ? "rgba(239,68,68,0.18)" : "#FDECEC"),
                              border: (darkMode ? "rgba(248,113,113,0.35)" : "#F4B8B8"),
                              fg: (darkMode ? "#FCA5A5" : "#C93535"),
                            },
                            {
                              k: "2" as const,
                              label: t("Hard", "Khó"),
                              dot: "#F59E0B",
                              bg: (darkMode ? "rgba(245,158,11,0.18)" : "#FFF4E0"),
                              border: (darkMode ? "rgba(251,191,36,0.35)" : "#F5D093"),
                              fg: (darkMode ? "#FCD34D" : "#B86B14"),
                            },
                            {
                              k: "3" as const,
                              label: t("Good", "Tốt"),
                              dot: "#22C55E",
                              bg: (darkMode ? "rgba(34,197,94,0.18)" : "#E8F9EE"),
                              border: (darkMode ? "rgba(74,222,128,0.35)" : "#AEE2C2"),
                              fg: (darkMode ? "#86EFAC" : "#157A4B"),
                            },
                            {
                              k: "4" as const,
                              label: t("Easy", "Dễ"),
                              dot: "#4F63D8",
                              bg: (darkMode ? "rgba(99,116,232,0.22)" : "#EAEFFE"),
                              border: (darkMode ? "rgba(129,140,248,0.38)" : "#BFCBF9"),
                              fg: (darkMode ? "#A5B4FC" : "#3E50C4"),
                            },
                          ] as const
                        ).map((btn) => {
                          const isRec = topicFeedback?.recommended === btn.k;
                          return (
                            <button
                              key={btn.k}
                              type="button"
                              onClick={() => rateTopicWord(word.term, btn.k, total)}
                              className={`relative flex flex-col items-center justify-center rounded-2xl border py-2.5 px-3 text-[13px] font-bold transition hover:scale-[1.02] ${
                                isRec ? "ring-2 ring-[var(--brand-primary)] ring-offset-2 ring-offset-[var(--bg-surface)] scale-[1.02]" : ""
                              }`}
                              style={{ backgroundColor: btn.bg, borderColor: btn.border, color: btn.fg }}
                            >
                              {isRec && (
                                <span className="absolute -top-2 right-1.5 rounded-full bg-[var(--brand-primary-action)] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">
                                  {t("Best", "Gợi ý")}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: btn.dot }} />
                                <span>{btn.label}</span>
                              </span>
                              <span className="text-[11px] font-semibold opacity-75 mt-0.5">
                                {t(intervals[btn.k].labelEn, intervals[btn.k].labelVi)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-center pt-4">
                    <span
                      className="text-[11.5px] font-medium text-center"
                      style={{ color: "var(--text-muted)" }}
                    >
                      💡{" "}
                      {topicCardFlipped
                        ? t(
                            "Shortcuts: 1 Again · 2 Hard · 3 Good · 4 Easy · Space for audio",
                            "Phím tắt: 1 Quên · 2 Khó · 3 Tốt · 4 Dễ · Space để nghe gợi ý",
                          )
                        : t(
                            "Shortcuts: Enter to check · Space for audio hint",
                            "Phím tắt: Enter để kiểm tra · Space để nghe gợi ý",
                          )}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* LEVEL 1B: Due Review Game Mode */}
          {!selectedTrack && libraryDueGameOpen && (
            <VocabGameArcade
              t={t}
              strictWords={true}
              title={t("Due Vocabulary Arcade", "Ôn từ đến hạn bằng Trò chơi")}
              words={libraryDueQueue}
              distractorPool={allLibraryWords}
              savedTermsSet={savedTermsSet}
              onWordResult={(term, ok) => {
                const prev = getWordSchedule(term);
                const scheduled = computeNextInterval(ok ? "3" : "1", prev.reps);
                const nextRatings = {
                  ...wordRatings,
                  [term]: {
                    rating: scheduled.rating,
                    nextReviewAt: scheduled.nextReviewAt,
                    reps: scheduled.reps,
                  },
                };
                setWordRatings(nextRatings);
                void apiClient
                  .updateMyPreferences({ vocabTopicRatings: nextRatings })
                  .then((pref) => setPreference(pref))
                  .catch(() => {});
              }}
              onSaveWord={(w: GameVocabWord) =>
                saveWordMutation.mutate({
                  term: w.term,
                  meaningVi: w.meaningVi,
                  ipa: w.ipa ?? "",
                  pos: w.pos ?? "word",
                  cefr: (w.cefr as CuratedVocabWord["cefr"]) ?? "B1",
                  exampleEn: w.exampleEn ?? "",
                  exampleVi: "",
                })
              }
              onExit={() => setLibraryDueGameOpen(false)}
            />
          )}

          {/* LEVEL 2: Track Detail + Left Sidebar + Horizontal Topic Rows (Exact Match) */}
          {selectedTrack && !selectedTopic && (() => {
            const totalWords = selectedTrack.topics.reduce((acc, tp) => acc + tp.words.length, 0);
            const savedInTrack = selectedTrack.topics.reduce(
              (acc, tp) =>
                acc + tp.words.filter((w) => isWordMastered(w.term)).length,
              0,
            );
            const trackPct = Math.round((savedInTrack / Math.max(1, totalWords)) * 100);
            const trackDueWords = selectedTrack.topics
              .flatMap((tp) => tp.words)
              .filter((w) => isWordDue(w.term));

            return (
              <div className="space-y-5 page-enter">
                <div className="space-y-4">
                  {/* Open Page Header (no card frame — clearly distinct from clickable topic cards below) */}
                  <div
                    className="space-y-3.5 pb-4 border-b"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedTrackId(null)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition hover:opacity-80"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>{t("Library", "Kho từ vựng")}</span>
                      </button>

                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        <span>{t("Track", "Lộ trình")}</span>
                        <span>·</span>
                        <span>{selectedTrack.topics.length} {t("topics", "chủ đề")}</span>
                        <span>·</span>
                        <span>{totalWords} {t("words", "từ")}</span>
                      </span>
                    </div>

                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <div
                        className="flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-sm ring-1 ring-black/5 dark:ring-white/10"
                        style={{ backgroundColor: selectedTrack.softBg }}
                      >
                        <img
                          src={TRACK_IMAGE_MAP[selectedTrack.id]}
                          alt={t(selectedTrack.titleEn, selectedTrack.titleVi)}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h1
                          className="text-[21px] sm:text-[25px] font-extrabold tracking-tight leading-tight"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {t(selectedTrack.titleEn, selectedTrack.titleVi)}
                        </h1>
                        <p className="max-w-2xl text-[12.5px] sm:text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                          {t(selectedTrack.descriptionEn, selectedTrack.descriptionVi)}
                        </p>
                      </div>
                    </div>

                    {/* Inline Slim Progress Bar (no boxy card) */}
                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center justify-between text-[11.5px] font-bold">
                        <span style={{ color: "var(--text-secondary)" }}>
                          {t("Track progress", "Tiến độ lộ trình")}
                        </span>
                        <span style={{ color: "var(--brand-primary-text)" }}>
                          {savedInTrack}/{totalWords} {t("mastered", "đã thuộc")} ({trackPct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(trackPct, savedInTrack > 0 ? 6 : 0)}%`,
                            backgroundColor: "var(--brand-primary)",
                          }}
                        />
                      </div>
                    </div>

                    {trackDueWords.length > 0 && (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5"
                        style={{
                          backgroundColor: "var(--accent-warm-soft)",
                          borderColor: "var(--accent-warm)",
                        }}
                      >
                        <div className="flex items-center gap-2 text-[12.5px] font-extrabold" style={{ color: "var(--accent-warm-text)" }}>
                          <img src="/illustrations/icons/icon-clock.png" alt="" className="h-5 w-5 object-contain shrink-0" />
                          <span>
                            {trackDueWords.length} {t("words due in this track", "từ đến hạn ôn trong lộ trình này")}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setLibraryDueSource({
                              en: selectedTrack.titleEn,
                              vi: selectedTrack.titleVi,
                              backTrackId: selectedTrack.id,
                            });
                            setSelectedTrackId(null);
                            setLibraryDueQueue([...trackDueWords]);
                            setTopicCardIdx(0);
                            setTopicCardFlipped(false);
                            setMeaningGuess("");
                            setLibraryDueReviewOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold text-white shadow-sm transition hover:opacity-95"
                          style={{ backgroundColor: "var(--accent-warm)" }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{t("Review Track", "Ôn riêng lộ trình")} ({trackDueWords.length})</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Horizontal Topic Rows */}
                  <div className="space-y-2.5 sm:space-y-3">
                    <h3 className="text-[15px] sm:text-[15.5px] font-extrabold">
                      {t("Topic List", "Danh sách chủ đề")} ({selectedTrack.topics.length})
                    </h3>

                    <div className="space-y-2.5 sm:space-y-3">
                      {selectedTrack.topics.map((topic) => {
                        const savedCount = topic.words.filter((w) =>
                          isWordMastered(w.term),
                        ).length;
                        const topicDueCount = topic.words.filter((w) => isWordDue(w.term)).length;
                        const topicPct = Math.round((savedCount / Math.max(1, topic.words.length)) * 100);

                        return (
                          <div
                            key={topic.id}
                            onClick={() => openTopic(topic.id)}
                            className="luma-card luma-card-interactive group cursor-pointer p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                          >
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                              <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                                <TopicIllustration id={topic.illustration} className="h-11 w-11 sm:h-14 sm:w-14" />
                              </div>
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h4 className="truncate text-[14.5px] sm:text-[15.5px] font-extrabold">
                                    {t(topic.titleEn, topic.titleVi)}
                                  </h4>
                                  {topicDueCount > 0 && (
                                    <span
                                      className="rounded-full px-2 py-0.5 text-[10.5px] font-extrabold shrink-0"
                                      style={{
                                        backgroundColor: "var(--accent-warm-soft)",
                                        color: "var(--accent-warm-text)",
                                      }}
                                    >
                                      {t("Due", "Cần ôn")} ({topicDueCount})
                                    </span>
                                  )}
                                  {topicPct >= 80 && (
                                    <span
                                      className="rounded-full px-2 py-0.5 text-[10.5px] font-extrabold shrink-0"
                                      style={{
                                        backgroundColor: "var(--status-success-soft)",
                                        color: "var(--status-success-text)",
                                      }}
                                    >
                                      ✓ {t("Done", "Hoàn thành")}
                                    </span>
                                  )}
                                </div>
                                <p className="line-clamp-1 text-[12px] sm:text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                                  {t(topic.subtitleEn, topic.subtitleVi)}
                                </p>
                              </div>
                            </div>

                            <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3 sm:gap-5 shrink-0">
                              <div className="flex-1 sm:flex-none sm:w-36 space-y-1">
                                <div className="flex justify-between text-[11px] sm:text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                                  <span>{savedCount} / {topic.words.length} {t("words", "từ")}</span>
                                  <span>{topicPct}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                                  <div
                                    className="h-full rounded-full"
                                    style={{ width: `${topicPct}%`, backgroundColor: "var(--brand-primary)" }}
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openTopic(topic.id);
                                }}
                                className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-1.5 sm:px-4 sm:py-2 text-[12px] sm:text-[12.5px] font-bold transition ${
                                  savedCount > 0 ? "btn-accent" : "glass-pill hover:opacity-85"
                                }`}
                              >
                                <span>{savedCount > 0 ? t("Continue", "Tiếp tục") : t("Start", "Bắt đầu")}</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* LEVEL 3: Ultra-Clean Focus Study (Type Meaning -> Rate 1 / 2 / 3 / 4) */}
          {selectedTrack && selectedTopic && (() => {
            const total = selectedTopic.words.length;
            const ratedCount = selectedTopic.words.filter((w) => Boolean(wordRatings[w.term])).length;
            const scopeUnlearnedCount = selectedTopic.words.filter((w) => !isWordMastered(w.term)).length;
            const scopeDueCount = selectedTopic.words.filter((w) => isWordDue(w.term)).length;
            const activeScopeCount =
              topicFlashcardScope === "unlearned"
                ? scopeUnlearnedCount
                : topicFlashcardScope === "due"
                  ? scopeDueCount
                  : total;
            const activePos = activeScopeCount > 0 ? Math.min(topicCardIdx + 1, activeScopeCount) : 0;
            const flashcardProgressPct =
              activeScopeCount > 0 ? Math.round((activePos / activeScopeCount) * 100) : 100;
            const progressPct =
              topicViewMode === "flashcard"
                ? flashcardProgressPct
                : Math.round((ratedCount / Math.max(1, total)) * 100);

            return (
            <div className={`${"mx-auto max-w-[1060px] space-y-5"} page-enter`}>
              {/* Upgraded Focus Study Top Bar */}
              <div
                className={
                  "flex flex-wrap items-center justify-between gap-3"
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedTopicId(null)}
                    className={`glass-pill inline-flex shrink-0 items-center gap-1.5 ${
                      "rounded-full px-3.5"
                    } py-1.5 text-[12.5px] font-bold transition hover:opacity-80`}
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{t(selectedTrack.titleEn, selectedTrack.titleVi)}</span>
                  </button>
                  <span className={`truncate font-extrabold ${"text-[18px] sm:text-[21px] tracking-tight"}`}>
                    {t(selectedTopic.titleEn, selectedTopic.titleVi)}
                  </span>
                  <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl">
                      <TopicIllustration id={selectedTopic.illustration} className="h-8 w-8" />
                    </div>
                </div>

                {/* 3-Mode Study Switcher: Flashcard | Danh sách | 🎮 Chơi game */}
                <div
                  className={`inline-flex border shrink-0 ${
                    "rounded-2xl p-1 shadow-xs"
                  }`}
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {(
                    [
                      { id: "flashcard" as const, label: "Flashcard", icon: false },
                      { id: "cards" as const, label: t("List", "Danh sách"), icon: false },
                      { id: "game" as const, label: t("Game", "Chơi game"), icon: true },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setTopicViewMode(mode.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors whitespace-nowrap"
                      style={
                        topicViewMode === mode.id
                          ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                          : { color: "var(--text-secondary)" }
                      }
                    >
                      {mode.icon && (
                        <img src="/illustrations/icons/icon-game.png" alt="" className="h-4 w-4 object-contain" />
                      )}
                      <span>{mode.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode C: Interactive 4-Game Vocabulary Arcade */}
              {topicViewMode === "game" && (
                <VocabGameArcade
                  t={t}
                  title={t(selectedTopic.titleEn, selectedTopic.titleVi)}
                  words={selectedTopic.words}
                  distractorPool={selectedTrack.topics.flatMap((tp) => tp.words)}
                  savedTermsSet={savedTermsSet}
                  onWordResult={(term, ok) => {
                    const prev = getWordSchedule(term);
                    const scheduled = computeNextInterval(ok ? "3" : "1", prev.reps);
                    const nextRatings = {
                      ...wordRatings,
                      [term]: {
                        rating: scheduled.rating,
                        nextReviewAt: scheduled.nextReviewAt,
                        reps: scheduled.reps,
                      },
                    };
                    setWordRatings(nextRatings);
                    void apiClient
                      .updateMyPreferences({ vocabTopicRatings: nextRatings })
                      .then((pref) => setPreference(pref))
                      .catch(() => {});
                  }}
                  onSaveWord={(w: GameVocabWord) =>
                    saveWordMutation.mutate({
                      term: w.term,
                      meaningVi: w.meaningVi,
                      ipa: w.ipa ?? "",
                      pos: w.pos ?? "word",
                      cefr: (w.cefr as CuratedVocabWord["cefr"]) ?? "B1",
                      exampleEn: w.exampleEn ?? "",
                      exampleVi: "",
                    })
                  }
                  onExit={() => setTopicViewMode("flashcard")}
                />
              )}

              {/* Ultra-Slim 1-Line Progress Bar */}
              {topicViewMode !== "game" && (
                (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[13px] font-bold" style={{ color: "var(--text-primary)" }}>
                      <span>
                        {topicViewMode === "cards"
                          ? `${t("Progress:", "Tiến độ:")} ${ratedCount} / ${total} ${t("studied", "đã học")} 🏁`
                          : `${t("Progress:", "Tiến độ:")} ${activePos} / ${activeScopeCount} ${t("words", "từ")} 🏁`}
                      </span>
                      <span className="tabular-nums text-[12px]" style={{ color: "var(--brand-primary-text)" }}>
                        {progressPct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(activeScopeCount > 0 ? 4 : 0, progressPct)}%`, backgroundColor: "var(--brand-primary)" }}
                      />
                    </div>
                  </div>
                )
              )}

              {/* Mode A: Compact Word List + Clear Study CTAs */}
              {topicViewMode === "cards" && (
                <div className="space-y-4">
                  {/* Guided Step Banner so first-time learners immediately know how to start */}
                  <div
                    className="luma-card p-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{
                      background:
                        "linear-gradient(135deg, var(--bg-surface-strong) 0%, var(--brand-primary-soft) 100%)",
                    }}
                  >
                    <div className="space-y-0.5">
                      <div className="text-[13.5px] font-extrabold">
                        {t("Step 1: Preview & listen to the new words", "Bước 1: Xem qua từ mới & nghe phát âm")}
                      </div>
                      <div className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                        {t(
                          "Once familiar, jump into Flashcard or Game to test recall & save your FSRS progress.",
                          "Xem lướt qua rồi bấm Luyện Flashcard hoặc Chơi game để kiểm tra trí nhớ & lưu tiến độ ôn tập.",
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTopicCardIdx(0);
                          setTopicCardFlipped(false);
                          setMeaningGuess("");
                          setTopicViewMode("flashcard");
                        }}
                        className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-extrabold shadow-sm transition hover:opacity-95"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{t("Start Flashcards", "Bắt đầu luyện Flashcard")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTopicViewMode("game")}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold text-white shadow-sm transition hover:opacity-95"
                        style={{ backgroundColor: "var(--accent-lavender-action)" }}
                      >
                        <img src="/illustrations/icons/icon-game.png" alt="" className="h-4 w-4 object-contain shrink-0" />
                        <span>{t("Play Game", "Chơi game")}</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter Pills + Search + CEFR + Server-Side DB Pagination */}
                  {(() => {
                    const learnedWordsCount = selectedTopic.words.filter((w) => isWordMastered(w.term)).length;
                    const unlearnedWordsCount = selectedTopic.words.length - learnedWordsCount;
                    const savedWordsCount = selectedTopic.words.filter((w) =>
                      savedTermsSet.has(w.term.toLowerCase()),
                    ).length;

                    const useServerPagination =
                      topicWordFilter === "all" &&
                      Boolean(topicPageWordsQuery.data) &&
                      topicPageWordsQuery.data?.topic.id === selectedTopic.id;

                    const qLower = topicSearch.trim().toLowerCase();
                    const localFiltered = selectedTopic.words.filter((w) => {
                      const mastered = isWordMastered(w.term);
                      const saved = savedTermsSet.has(w.term.toLowerCase());
                      if (topicWordFilter === "unlearned" && mastered) return false;
                      if (topicWordFilter === "learned" && !mastered) return false;
                      if (topicWordFilter === "saved" && !saved) return false;
                      if (topicCefrFilter !== "ALL" && w.cefr !== topicCefrFilter) return false;
                      if (
                        qLower &&
                        !w.term.toLowerCase().includes(qLower) &&
                        !w.meaningVi.toLowerCase().includes(qLower)
                      ) {
                        return false;
                      }
                      return true;
                    });

                    const totalFiltered = useServerPagination
                      ? (topicPageWordsQuery.data?.total ?? 0)
                      : localFiltered.length;
                    const totalPages = useServerPagination
                      ? (topicPageWordsQuery.data?.totalPages ?? 1)
                      : Math.max(1, Math.ceil(localFiltered.length / TOPIC_PAGE_SIZE));
                    const safePage = Math.min(topicPage, totalPages);
                    const displayedWords: CuratedVocabWord[] = useServerPagination
                      ? (topicPageWordsQuery.data?.items ?? [])
                      : localFiltered.slice(
                          (safePage - 1) * TOPIC_PAGE_SIZE,
                          safePage * TOPIC_PAGE_SIZE,
                        );
                    const startIdx = totalFiltered === 0 ? 0 : (safePage - 1) * TOPIC_PAGE_SIZE + 1;
                    const endIdx = Math.min(totalFiltered, safePage * TOPIC_PAGE_SIZE);

                    return (
                      <>
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              [
                                { id: "all", label: `${t("All", "Tất cả")} (${selectedTopic.words.length})` },
                                { id: "unlearned", label: `${t("Not Learned", "Chưa học")} (${unlearnedWordsCount})` },
                                { id: "learned", label: `${t("Learned", "Đã học")} (${learnedWordsCount})` },
                                { id: "saved", label: `${t("Saved", "Đã lưu")} (${savedWordsCount})` },
                              ] as const
                            ).map((tab) => {
                              const active = topicWordFilter === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => {
                                    setTopicWordFilter(tab.id);
                                    setTopicPage(1);
                                  }}
                                  className="rounded-full px-3 py-1.5 text-[12px] font-bold transition"
                                  style={
                                    active
                                      ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                      : {
                                          backgroundColor: "var(--bg-surface)",
                                          color: "var(--text-secondary)",
                                          border: "1px solid var(--border-subtle)",
                                        }
                                  }
                                >
                                  {tab.label}
                                </button>
                              );
                            })}
                          </div>

                          {/* Search + CEFR filter */}
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1 sm:w-48">
                              <Search
                                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                                style={{ color: "var(--text-muted)" }}
                              />
                              <input
                                type="text"
                                value={topicSearch}
                                onChange={(e) => {
                                  setTopicSearch(e.target.value);
                                  setTopicPage(1);
                                }}
                                placeholder={t("Search word...", "Tìm từ hoặc nghĩa...")}
                                className="w-full rounded-full border py-1.5 pl-8 pr-3 text-[12px] outline-none transition focus:border-[var(--brand-primary)]"
                                style={{
                                  backgroundColor: "var(--bg-surface)",
                                  borderColor: "var(--border-subtle)",
                                }}
                              />
                            </div>
                            <select
                              value={topicCefrFilter}
                              onChange={(e) => {
                                setTopicCefrFilter(e.target.value);
                                setTopicPage(1);
                              }}
                              aria-label="CEFR filter"
                              className="rounded-full border px-3 py-1.5 text-[12px] font-bold outline-none transition focus:border-[var(--brand-primary)]"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                              }}
                            >
                              <option value="ALL">{t("All CEFR", "Mọi bậc")}</option>
                              <option value="A1">A1</option>
                              <option value="A2">A2</option>
                              <option value="B1">B1</option>
                              <option value="B2">B2</option>
                              <option value="C1">C1</option>
                            </select>
                          </div>
                        </div>

                        {displayedWords.length === 0 ? (
                          <div className="luma-card p-6 text-center space-y-2">
                            <div className="text-[13.5px] font-bold">
                              {t("No words in this filter", "Không có từ nào phù hợp bộ lọc")}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setTopicWordFilter("all");
                                setTopicSearch("");
                                setTopicCefrFilter("ALL");
                                setTopicPage(1);
                              }}
                              className="glass-pill rounded-full px-3.5 py-1.5 text-[12px] font-bold"
                              style={{ color: "var(--brand-primary-text)" }}
                            >
                              {t("Show all words", "Hiện tất cả từ")}
                            </button>
                          </div>
                        ) : (
                        <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {displayedWords.map((word) => {
                    const isSaved = savedTermsSet.has(word.term.toLowerCase());
                    const isMastered = isWordMastered(word.term);
                    const isSavingThis =
                      saveWordMutation.isPending &&
                      saveWordMutation.variables?.term === word.term;

                    return (
                      <div
                        key={word.term}
                        className="luma-card flex flex-col justify-between gap-2.5 p-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[15.5px] font-extrabold leading-tight">{word.term}</span>
                                <span
                                  className="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase"
                                  style={{
                                    backgroundColor: "var(--brand-primary-soft)",
                                    color: "var(--brand-primary-text)",
                                  }}
                                >
                                  {word.pos} · {word.cefr}
                                </span>
                                {isMastered && (
                                  <span
                                    className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                                    style={{
                                      backgroundColor: "var(--status-success-soft)",
                                      color: "var(--status-success-text)",
                                    }}
                                  >
                                    <Check className="h-2.5 w-2.5" />
                                    {t("Learned", "Đã học")}
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                                {word.ipa}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => speakText(word.term)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg transition hover:opacity-80"
                                style={{
                                  backgroundColor: "var(--brand-primary-soft)",
                                  color: "var(--brand-primary-text)",
                                }}
                                title={t("Listen", "Nghe phát âm")}
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                              {isSaved ? (
                                <span
                                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                                  style={{
                                    backgroundColor: "var(--status-success-soft)",
                                    color: "var(--status-success-text)",
                                  }}
                                  title={t("Saved in Notebook", "Đã lưu vào Sổ tay")}
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isSavingThis}
                                  onClick={() => saveWordMutation.mutate(word)}
                                  className="glass-pill flex h-7 w-7 items-center justify-center rounded-lg transition hover:opacity-85 disabled:opacity-60"
                                  title={t("Save to Notebook", "Lưu vào Sổ tay")}
                                >
                                  {isSavingThis ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <BookMarked className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-[13.5px] font-bold leading-snug">{word.meaningVi}</div>

                          <div
                            className="rounded-xl p-2.5 text-[11.5px] leading-relaxed"
                            style={{ backgroundColor: "var(--bg-elevated)" }}
                          >
                            <div className="font-medium line-clamp-2">&ldquo;{word.exampleEn}&rdquo;</div>
                            <div className="mt-0.5 line-clamp-2" style={{ color: "var(--text-muted)" }}>
                              {word.exampleVi}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                  {totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <span className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                        {t(
                          `Showing ${startIdx}–${endIdx} of ${totalFiltered} words`,
                          `Hiển thị ${startIdx}–${endIdx} / ${totalFiltered} từ`,
                        )}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => {
                            setTopicPage((p) => Math.max(1, p - 1));
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="glass-pill rounded-full px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85 disabled:opacity-40"
                        >
                          ← {t("Prev", "Trước")}
                        </button>
                        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => {
                              setTopicPage(pageNum);
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="h-8 min-w-[32px] rounded-full px-2 text-[12px] font-extrabold transition"
                            style={
                              pageNum === safePage
                                ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                : {
                                    backgroundColor: "var(--bg-surface)",
                                    color: "var(--text-secondary)",
                                    border: "1px solid var(--border-subtle)",
                                  }
                            }
                          >
                            {pageNum}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => {
                            setTopicPage((p) => Math.min(totalPages, p + 1));
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="glass-pill rounded-full px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85 disabled:opacity-40"
                        >
                          {t("Next", "Sau")} →
                        </button>
                      </div>
                    </div>
                  )}
                        </>
                        )}
                      </>
                    );
                  })()}

                  {/* Bottom CTA after finishing reading the list */}
                  <div className="luma-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-[13.5px] font-extrabold">
                      {t(
                        `Ready to practice all ${total} words?`,
                        `Đã xem xong ${total} từ — sẵn sàng luyện nhớ ngay chưa?`,
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTopicCardIdx(0);
                          setTopicCardFlipped(false);
                          setMeaningGuess("");
                          setTopicViewMode("flashcard");
                        }}
                        className="btn-accent inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13px] font-extrabold shadow-sm transition hover:opacity-95"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{t("Practice Flashcards", "Luyện Flashcard ngay")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTopicViewMode("game")}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-bold text-white shadow-sm transition hover:opacity-95"
                        style={{ backgroundColor: "var(--accent-lavender-action)" }}
                      >
                        <img src="/illustrations/icons/icon-game.png" alt="" className="h-4 w-4 object-contain shrink-0" />
                        <span>{t("Challenge in Game", "Thử thách Game")}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Mode B: Focused Meaning-Input Study Card + 3-Scope Switcher (New / Due / All) + 1-4 Self-Rating */}
              {topicViewMode === "flashcard" && (() => {
                const unlearnedList = selectedTopic.words.filter((w) => !isWordMastered(w.term));
                const dueList = selectedTopic.words.filter((w) => isWordDue(w.term));
                const activeScopeWords =
                  topicFlashcardScope === "unlearned"
                    ? unlearnedList
                    : topicFlashcardScope === "due"
                      ? dueList
                      : selectedTopic.words;

                const scopeBar = (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "unlearned", label: `${t("New Words", "Từ mới chưa học")} (${unlearnedList.length})` },
                          { id: "due", label: `${t("Due Review", "Cần ôn lại")} (${dueList.length})` },
                          { id: "all", label: `${t("All", "Tất cả")} (${selectedTopic.words.length})` },
                        ] as const
                      ).map((tab) => {
                        const active = topicFlashcardScope === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setTopicFlashcardScope(tab.id);
                              setTopicCardIdx(0);
                              setTopicCardFlipped(false);
                              setMeaningGuess("");
                            }}
                            className="rounded-full px-3 py-1.5 text-[12px] font-bold transition"
                            style={
                              active
                                ? {
                                    backgroundColor:
                                      tab.id === "due"
                                        ? "var(--accent-warm)"
                                        : "var(--brand-primary-action)",
                                    color: "#ffffff",
                                  }
                                : {
                                    backgroundColor: "var(--bg-surface)",
                                    color: "var(--text-secondary)",
                                    border: "1px solid var(--border-subtle)",
                                  }
                            }
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                    {activeScopeWords.length > 0 && (
                      <span className="text-[12px] font-bold tabular-nums" style={{ color: "var(--text-muted)" }}>
                        {Math.min(topicCardIdx + 1, activeScopeWords.length)} / {activeScopeWords.length}
                      </span>
                    )}
                  </div>
                );

                if (activeScopeWords.length === 0) {
                  return (
                    <div className="space-y-4">
                      {scopeBar}
                      <div className="luma-card p-6 sm:p-8 text-center space-y-3">
                        <div className="text-3xl">🎉</div>
                        <h3 className="text-[16px] font-extrabold">
                          {topicFlashcardScope === "unlearned"
                            ? t("You have learned all words in this topic!", "Bạn đã học hết từ mới của chủ đề này!")
                            : t("No words due for review in this topic!", "Chủ đề này chưa có từ nào đến hạn ôn!")}
                        </h3>
                        <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Switch to All Words to review everything or test your speed in the Arcade!",
                            "Chuyển sang Tất cả để ôn lại trọn bộ hoặc vào Chơi game để kiểm tra phản xạ nhé!",
                          )}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setTopicFlashcardScope("all");
                              setTopicCardIdx(0);
                              setTopicCardFlipped(false);
                              setMeaningGuess("");
                            }}
                            className="btn-accent rounded-full px-4 py-2 text-[12.5px] font-extrabold"
                          >
                            {t("Review All Words", "Ôn lại tất cả")} ({selectedTopic.words.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setTopicViewMode("game")}
                            className="glass-pill rounded-full px-4 py-2 text-[12.5px] font-bold"
                          >
                            {t("Play Game", "Chơi game")}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                const safeIdx = Math.min(topicCardIdx, activeScopeWords.length - 1);
                const word = activeScopeWords[safeIdx]!;
                const scopeTotal = activeScopeWords.length;
                const isSaved = savedTermsSet.has(word.term.toLowerCase());
                const guessResult = meaningGuess.trim()
                  ? evaluateFlashcardGuess(meaningGuess, word.term, word.meaningVi, studyDirection)
                  : null;

                const handleCheckMeaning = (e: FormEvent) => {
                  e.preventDefault();
                  const trimmed = meaningGuess.trim();
                  if (!trimmed) {
                    setTopicFeedback({
                      kind: "empty",
                      message: t(
                        "Type your answer first, or tap 'Don't know, show answer'.",
                        "Nhập đáp án trước, hoặc bấm 'Không biết, xem đáp án' nhé.",
                      ),
                      recommended: null,
                    });
                    return;
                  }
                  const res = evaluateFlashcardGuess(
                    trimmed,
                    word.term,
                    word.meaningVi,
                    studyDirection,
                  );
                  if (res.verdict === "wrong") {
                    playErrorSound();
                    const nextWrong = topicWrongAttempts + 1;
                    setTopicWrongAttempts(nextWrong);
                    if (studyDirection === "vi-en") setShowLetterHint(true);
                    setTopicFeedback({
                      kind: "wrong",
                      message: t(
                        `Not quite (attempt ${nextWrong}) — try typing again, or tap "Don't know, show answer".`,
                        `Chưa đúng (lần ${nextWrong}) — thử gõ lại nhé, hoặc bấm "Không biết, xem đáp án".`,
                      ),
                      recommended: null,
                    });
                    return;
                  }
                  playSuccessSound("normal");
                  if (studyDirection === "vi-en") speakText(word.term);
                  const isFirstTryExact = topicWrongAttempts === 0 && res.verdict === "exact";
                  setTopicFeedback({
                    kind: res.verdict,
                    message: isFirstTryExact
                      ? t("Correct on your first try! 🎉", "Chính xác ngay lần đầu! 🎉")
                      : res.verdict === "close"
                        ? t("Almost exact (minor typo)!", "Gần chính xác (lệch nhẹ chính tả/dấu)!")
                        : t(
                            `Correct! (after ${topicWrongAttempts + 1} attempts)`,
                            `Đúng rồi! (sau ${topicWrongAttempts + 1} lần thử)`,
                          ),
                    recommended: isFirstTryExact ? "3" : "2",
                  });
                  setTopicCardFlipped(true);
                  setShowLetterHint(false);
                };

                const posLabelMap: Record<string, string> = {
                  n: "n · Danh từ",
                  v: "v · Động từ",
                  adj: "adj · Tính từ",
                  adv: "adv · Trạng từ",
                  prep: "prep · Giới từ",
                  phr: "phr · Cụm từ",
                };
                const displayPos =
                  posLabelMap[word.pos.toLowerCase().replace(".", "")] ?? word.pos;

                return (
                  <div className="space-y-4">
                    <div className={"mx-auto max-w-[760px]"}>
                      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-0">
                        <div className="sm:pb-3">{scopeBar}</div>
                        <div className="flex items-end justify-end gap-1.5 sm:gap-2 -mb-2.5 sm:-mb-3.5 relative z-10 select-none pointer-events-none pr-2 sm:pr-4">
                            <div
                              className="rounded-2xl rounded-br-sm border px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-[12px] font-bold shadow-xs whitespace-nowrap mb-3.5 sm:mb-7"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                                color: "var(--text-primary)",
                              }}
                            >
                              {t("You got this! ✏️✨", "Cố lên, từ này rất dễ! ✏️✨")}
                            </div>
                            <img
                              src="/illustrations/panda/panda-peek-bare.png"
                              alt="Luma Panda"
                              className="h-14 sm:h-24 w-auto object-contain drop-shadow-sm"
                            />
                          </div>
                      </div>
                      <div
                        className={`luma-card p-5 sm:p-8 text-center relative z-0 ${
                          "sm:min-h-[360px] flex flex-col justify-between gap-6"
                        }`}
                      >
                      {/* Card Header: POS/CEFR left + Direction Switcher right */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-full px-3 py-1 text-[11.5px] font-bold"
                          style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                        >
                          {`${displayPos} · ${word.cefr}`}
                        </span>

                        <div
                          className="inline-flex rounded-xl border p-0.5"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setStudyDirection("en-vi");
                              setTopicCardFlipped(false);
                              setMeaningGuess("");
                            }}
                            className="rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap"
                            style={
                              studyDirection === "en-vi"
                                ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                : { color: "var(--text-secondary)" }
                            }
                          >
                            {t("EN → VI", "Anh → Việt")}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStudyDirection("vi-en");
                              setTopicCardFlipped(false);
                              setMeaningGuess("");
                            }}
                            className="rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap"
                            style={
                              studyDirection === "vi-en"
                                ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                                : { color: "var(--text-secondary)" }
                            }
                          >
                            {t("VI → EN", "Việt → Anh")}
                          </button>
                        </div>
                      </div>

                      {/* Prompt Section: Anh -> Việt OR Việt -> Anh */}
                      {studyDirection === "en-vi" ? (
                        <div className="space-y-2 py-2">
                          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                            {word.term}
                          </div>
                          <div className="flex items-center justify-center gap-2.5">
                            <span className="text-[14.5px]" style={{ color: "var(--text-muted)" }}>
                              {word.ipa}
                            </span>
                            <button
                              type="button"
                              onClick={() => speakText(word.term)}
                              className="flex h-9 w-9 items-center justify-center rounded-full transition hover:scale-105"
                              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                              title={t("Listen", "Nghe phát âm")}
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5 py-2">
                          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                            {word.meaningVi}
                          </div>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => speakText(word.term)}
                              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition hover:opacity-90"
                              style={
                                {
                                      backgroundColor: "var(--brand-primary-soft)",
                                      color: "var(--brand-primary-text)",
                                    }
                              }
                              title={t("Audio hint", "Nghe gợi ý phát âm")}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span>{t("Audio hint", "Nghe gợi ý")}</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* STEP 1: Input Meaning (VI or EN) */}
                      {!topicCardFlipped ? (
                        <form onSubmit={handleCheckMeaning} className="mx-auto max-w-md space-y-3 pt-1">
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              autoFocus
                              value={meaningGuess}
                              onChange={(e) => {
                                setMeaningGuess(e.target.value);
                                if (topicFeedback?.kind === "empty" || topicFeedback?.kind === "wrong") {
                                  setTopicFeedback(null);
                                }
                              }}
                              placeholder={
                                studyDirection === "en-vi"
                                  ? t("Type Vietnamese meaning...", "Nhập nghĩa tiếng Việt của từ này...")
                                  : t("Type the English word...", "Nhập từ tiếng Anh tương ứng...")
                              }
                              className="w-full sm:flex-1 rounded-xl border bg-white/95 dark:bg-slate-900/60 px-4 py-3 text-[14px] shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                              style={{
                                borderColor:
                                  topicFeedback?.kind === "wrong"
                                    ? "var(--status-error-text)"
                                    : "var(--border-subtle)",
                              }}
                            />
                            <button
                              type="submit"
                              className={`${
                                "btn-primary"
                              } w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-3 text-[13.5px] font-bold shadow-sm`}
                            >
                              <span>{t("Check", "Kiểm tra")}</span>
                              <span>→</span>
                            </button>
                          </div>
                          <div className="hidden sm:block text-right text-[10.5px] pr-2 -mt-1.5" style={{ color: "var(--text-muted)" }}>
                              Enter ↵
                            </div>
                          {topicFeedback && (topicFeedback.kind === "wrong" || topicFeedback.kind === "empty") && (
                            <div
                              className="rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold"
                              style={
                                topicFeedback.kind === "wrong"
                                  ? {
                                      backgroundColor: "var(--status-error-soft)",
                                      borderColor: "var(--status-error-text)",
                                      color: "var(--status-error-text)",
                                    }
                                  : {
                                      backgroundColor: "var(--accent-warm-soft)",
                                      borderColor: "var(--accent-warm)",
                                      color: "var(--accent-warm-text)",
                                    }
                              }
                            >
                              {topicFeedback.kind === "wrong" ? "✗ " : "💡 "}
                              {topicFeedback.message}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center justify-center gap-3">
                            {studyDirection === "vi-en" && !showLetterHint && (
                              <button
                                type="button"
                                onClick={() => setShowLetterHint(true)}
                                className="text-[12.5px] font-semibold transition hover:underline"
                                style={{ color: "var(--brand-primary-text)" }}
                              >
                                {t("Letter hint", "Gợi ý chữ cái")}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                playErrorSound();
                                setTopicFeedback({
                                  kind: "gaveup",
                                  message: t(
                                    "Not remembered yet — review the answer and pick 1 (Again) to see it soon.",
                                    "Chưa nhớ từ này — xem kỹ đáp án & chọn 1 (Quên) để 1 phút sau gặp lại nhé!",
                                  ),
                                  recommended: "1",
                                });
                                setTopicCardFlipped(true);
                                setShowLetterHint(false);
                              }}
                              className="text-[12.5px] font-semibold transition hover:underline"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {t("Don't know, show answer", "Không biết, xem đáp án")}
                            </button>
                          </div>
                          {studyDirection === "vi-en" && showLetterHint && (
                            <div
                              className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 font-mono text-[13px] font-bold tracking-wider"
                              style={{
                                backgroundColor: "var(--bg-elevated)",
                                borderColor: "var(--border-subtle)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              <span>{buildLetterHint(word.term)}</span>
                              <span className="text-[11px] font-sans font-semibold opacity-70">
                                ({word.term.length} {t("chars", "ký tự")})
                              </span>
                            </div>
                          )}
                        </form>
                      ) : (
                        /* STEP 2: Revealed Answer + 1 / 2 / 3 / 4 Rating */
                        <div className="mx-auto max-w-lg space-y-4 pt-1">
                          {(topicFeedback || guessResult) && (
                            <div
                              className="rounded-xl border px-3.5 py-2.5 text-[12.5px] font-semibold"
                              style={
                                (topicFeedback?.kind ?? guessResult?.verdict) === "exact"
                                  ? {
                                      backgroundColor: "var(--status-success-soft)",
                                      borderColor: "var(--status-success-text)",
                                      color: "var(--status-success-text)",
                                    }
                                  : (topicFeedback?.kind ?? guessResult?.verdict) === "close"
                                    ? {
                                        backgroundColor: "var(--accent-warm-soft)",
                                        borderColor: "var(--accent-warm)",
                                        color: "var(--accent-warm-text)",
                                      }
                                    : {
                                        backgroundColor: "var(--status-error-soft)",
                                        borderColor: "var(--status-error-text)",
                                        color: "var(--status-error-text)",
                                      }
                              }
                            >
                              <span className="font-extrabold">
                                {(topicFeedback?.kind ?? guessResult?.verdict) === "exact"
                                  ? "✓ "
                                  : (topicFeedback?.kind ?? guessResult?.verdict) === "close"
                                    ? "~ "
                                    : "✗ "}
                              </span>
                              {topicFeedback ? (
                                <span>{topicFeedback.message}</span>
                              ) : (
                                <>
                                  {t("Your answer:", "Bạn nhập:")}{" "}
                                  <span className="font-extrabold">{meaningGuess.trim()}</span>
                                  {" — "}
                                  <span className="font-bold">
                                    {t(guessResult!.noteEn, guessResult!.noteVi)}
                                  </span>
                                </>
                              )}
                            </div>
                          )}

                          <div
                            className="mx-auto max-w-sm rounded-2xl px-6 py-3 text-[18px] font-extrabold cursor-pointer transition hover:opacity-90"
                            onClick={() => speakText(word.term)}
                            style={{
                              backgroundColor: (darkMode ? "#283056" : "#EAEFFE"),
                              color: "var(--text-primary)",
                            }}
                          >
                            {studyDirection === "en-vi" ? (
                              word.meaningVi
                            ) : (
                              <span>
                                {word.term}{" "}
                                <span className="font-semibold text-[15px] opacity-70">{word.ipa}</span>
                              </span>
                            )}
                          </div>

                          <div
                            className={`mx-auto max-w-md rounded-2xl px-5 py-3 text-[13px] leading-relaxed ${
                              "text-center border"
                            }`}
                            style={
                              {
                                    backgroundColor: darkMode ? "#22273A" : "#FFF9EB",
                                    borderColor: darkMode ? "rgba(255,255,255,0.08)" : "#F3E6C8",
                                  }
                            }
                          >
                            <div className="font-semibold">&ldquo;{word.exampleEn}&rdquo;</div>
                            <div className="mt-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                              {word.exampleVi}
                            </div>
                          </div>

                          {/* 1 - 2 - 3 - 4 Rating Buttons with Dynamic Next-Review Intervals */}
                          {(() => {
                            const prevReps = getWordSchedule(word.term).reps;
                            const iv1 = computeNextInterval("1", prevReps);
                            const iv2 = computeNextInterval("2", prevReps);
                            const iv3 = computeNextInterval("3", prevReps);
                            const iv4 = computeNextInterval("4", prevReps);
                            return (
                              <div className="space-y-2 pt-1">
                                
                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                  {(
                                    [
                                      {
                                        k: "1" as const,
                                        iv: iv1,
                                        label: t("Again", "Quên"),
                                        dot: "#EF4444",
                                        cls: "",
                                        style: {
                                              backgroundColor: darkMode ? "rgba(239,68,68,0.18)" : "#FDECEC",
                                              borderColor: darkMode ? "rgba(248,113,113,0.35)" : "#F4B8B8",
                                              color: darkMode ? "#FCA5A5" : "#C93535",
                                            },
                                      },
                                      {
                                        k: "2" as const,
                                        iv: iv2,
                                        label: t("Hard", "Khó"),
                                        dot: "#F59E0B",
                                        cls: "",
                                        style: {
                                              backgroundColor: darkMode ? "rgba(245,158,11,0.18)" : "#FFF4E0",
                                              borderColor: darkMode ? "rgba(251,191,36,0.35)" : "#F5D093",
                                              color: darkMode ? "#FCD34D" : "#B86B14",
                                            },
                                      },
                                      {
                                        k: "3" as const,
                                        iv: iv3,
                                        label: t("Good", "Tốt"),
                                        dot: "#22C55E",
                                        cls: "",
                                        style: {
                                              backgroundColor: darkMode ? "rgba(34,197,94,0.18)" : "#E8F9EE",
                                              borderColor: darkMode ? "rgba(74,222,128,0.35)" : "#AEE2C2",
                                              color: darkMode ? "#86EFAC" : "#157A4B",
                                            },
                                      },
                                      {
                                        k: "4" as const,
                                        iv: iv4,
                                        label: t("Easy", "Dễ"),
                                        dot: "#4F63D8",
                                        cls: "",
                                        style: {
                                              backgroundColor: darkMode ? "rgba(99,116,232,0.22)" : "#EAEFFE",
                                              borderColor: darkMode ? "rgba(129,140,248,0.38)" : "#BFCBF9",
                                              color: darkMode ? "#A5B4FC" : "#3E50C4",
                                            },
                                      },
                                    ] as const
                                  ).map((btn) => {
                                    const isRec = topicFeedback?.recommended === btn.k;
                                    return (
                                      <button
                                        key={btn.k}
                                        type="button"
                                        onClick={() => rateTopicWord(word.term, btn.k, scopeTotal)}
                                        className={`relative flex flex-col items-center justify-center rounded-2xl border py-2.5 px-3 text-[13px] font-bold transition hover:scale-[1.02] ${btn.cls} ${
                                          isRec
                                            ? "ring-2 ring-[var(--brand-primary)] ring-offset-2 ring-offset-[var(--bg-surface)] scale-[1.02]"
                                            : ""
                                        }`}
                                        style={btn.style}
                                      >
                                        {isRec && (
                                          <span className="absolute -top-2 right-1.5 rounded-full bg-[var(--brand-primary-action)] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">
                                            {t("Best", "Gợi ý")}
                                          </span>
                                        )}
                                        <span className="inline-flex items-center gap-1.5">
                                          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: btn.dot }} />
                                          <span>{btn.label}</span>
                                        </span>
                                        <span className="text-[11px] font-semibold opacity-75 mt-0.5">
                                          {t(btn.iv.labelEn, btn.iv.labelVi)}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    {/* Minimal Prev / Next Navigation */}
                    <div className="flex items-center justify-between gap-3 pt-4">
                      <button
                        type="button"
                        disabled={topicCardIdx === 0}
                        onClick={() => goTopicCard(Math.max(0, topicCardIdx - 1))}
                        className="glass-pill rounded-xl px-4 py-2 text-[12.5px] font-bold disabled:opacity-35"
                      >
                        ← {t("Previous", "Từ trước")}
                      </button>
                      <span
                          className="hidden sm:inline text-[11.5px] font-medium text-center"
                          style={{ color: "var(--text-muted)" }}
                        >
                          💡{" "}
                          {topicCardFlipped
                            ? t(
                                "Shortcuts: 1 Again · 2 Hard · 3 Good · 4 Easy · Space for audio",
                                "Phím tắt: 1 Quên · 2 Khó · 3 Tốt · 4 Dễ · Space để nghe gợi ý",
                              )
                            : t(
                                "Shortcuts: Enter to check · Space for audio hint",
                                "Phím tắt: Enter để kiểm tra · Space để nghe gợi ý",
                              )}
                        </span>
                      <button
                        type="button"
                        disabled={topicCardIdx >= total - 1}
                        onClick={() => goTopicCard(Math.min(total - 1, topicCardIdx + 1))}
                        className={`${
                          "luma-panda-soft-btn"
                        } rounded-xl px-4 py-2 text-[12.5px] font-bold disabled:opacity-35`}
                      >
                        {t("Next", "Từ tiếp")} →
                      </button>
                    </div>
                    </div>
                  </div>
                );
              })()}
            </div>
            );
          })()}
        </>
      )}

      {/* ================================================================= */}
      {/* SPACE 2: MY NOTEBOOK (Completely Separated + Notebook Review)     */}
      {/* ================================================================= */}
      {space === "notebook" && notebookMode === "list" && (
        <div className="space-y-4">
          {/* Compact Notebook Toolbar: Quick Add + Search + Actions */}
          <div className="luma-card p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: `${t("All", "Tất cả")} (${allNotebookItems.length})` },
                    { id: "learning", label: `${t("Learning", "Đang học")} (${learningCount})` },
                    { id: "mastered", label: `${t("Mastered", "Đã thuộc")} (${masteredCount})` },
                  ] as const
                ).map((tab) => {
                  const active = notebookStatusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setNotebookStatusFilter(tab.id)}
                      className="rounded-full px-3.5 py-1.5 text-[12px] font-bold transition"
                      style={
                        active
                          ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                          : {
                              backgroundColor: "var(--bg-elevated)",
                              color: "var(--text-secondary)",
                            }
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={startNotebookReview}
                  disabled={allNotebookItems.length === 0}
                  className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-extrabold shadow-sm transition hover:opacity-95 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t("Flashcard Review", "Ôn Flashcard")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNotebookMode("game")}
                  disabled={allNotebookItems.length < 1}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: "var(--accent-lavender-action)" }}
                  title={
                    allNotebookItems.length < 1
                      ? t("Save at least 1 word to play games", "Lưu ít nhất 1 từ vào sổ tay để chơi game")
                      : undefined
                  }
                >
                  <img src="/illustrations/icons/icon-game.png" alt="" className="h-4 w-4 object-contain shrink-0" />
                  <span>{t("Play Games", "Ôn bằng Game")}</span>
                </button>
              </div>
            </div>

            {/* Quick Add + Search Row */}
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              <form onSubmit={handleQuickAdd} className="flex gap-2">
                <input
                  type="text"
                  value={quickTerm}
                  onChange={(e) => setQuickTerm(e.target.value)}
                  placeholder={t("Quick add a new English word...", "Thêm nhanh từ tiếng Anh mới...")}
                  className="flex-1 min-w-0 rounded-xl border px-3.5 py-2 text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                  style={{
                    backgroundColor: "var(--bg-surface-strong)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
                <button
                  type="submit"
                  disabled={quickAddMutation.isPending || !quickTerm.trim()}
                  className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold disabled:opacity-60"
                >
                  {quickAddMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>{t("Add", "Thêm")}</span>
                </button>
              </form>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("Search in your notebook...", "Tìm từ trong sổ tay...")}
                  className="w-full rounded-xl border py-2 pl-10 pr-4 text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                  style={{
                    backgroundColor: "var(--bg-surface-strong)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Notebook Word List */}
          {vocabQuery.isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin" style={{ color: "var(--brand-primary)" }} />
            </div>
          ) : filteredNotebookItems.length === 0 ? (
            <div
              className="rounded-3xl border p-10 text-center space-y-3"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="mx-auto flex justify-center">
                <img
                  src="/illustrations/vocab-common.jpg"
                  alt="Sổ tay từ vựng"
                  className="h-24 w-24 rounded-2xl object-cover"
                />
              </div>
              <h3 className="text-lg font-bold">
                {search.trim() || notebookStatusFilter !== "all"
                  ? t("No matching words found", "Không có từ nào khớp bộ lọc")
                  : t("Your notebook is clean & empty", "Sổ tay của bạn đang trống")}
              </h3>
              <p className="mx-auto max-w-md text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {search.trim() || notebookStatusFilter !== "all"
                  ? t(
                      "Try clearing your search or switching back to All words.",
                      "Thử xóa từ khóa tìm kiếm hoặc chuyển về xem Tất cả từ đã lưu.",
                    )
                  : t(
                      "Browse the Vocabulary Library to save words from TOEIC, Communication, Common, or Travel tracks.",
                      "Ghé qua Kho từ vựng để lưu những từ hay từ TOEIC, Giao tiếp, Thông dụng hoặc Du lịch vào đây nhé.",
                    )}
              </p>
              {search.trim() || notebookStatusFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setNotebookStatusFilter("all");
                  }}
                  className="mt-2 glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-bold"
                  style={{ color: "var(--brand-primary-text)" }}
                >
                  <span>{t("Reset filter", "Xóa bộ lọc")}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSpace("library")}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold text-white"
                  style={{ backgroundColor: "var(--brand-primary-action)" }}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{t("Open Vocabulary Library", "Mở Kho từ vựng")}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredNotebookItems.map((item) => (
                <div
                  key={item.id}
                  className="luma-card luma-card-interactive flex flex-col justify-between p-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[17px] font-extrabold tracking-tight">{item.term}</span>
                          {item.partOfSpeech && (
                            <span
                              className="rounded-md px-2 py-0.5 text-[10.5px] font-bold"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              {item.partOfSpeech}
                            </span>
                          )}
                        </div>
                        {item.ipa && (
                          <div className="mt-0.5 text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                            {item.ipa}
                          </div>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                            style={
                              item.status === "MASTERED"
                                ? {
                                    backgroundColor: "var(--status-success-soft)",
                                    color: "var(--status-success-text)",
                                  }
                                : {
                                    backgroundColor: "var(--bg-elevated)",
                                    color: "var(--text-secondary)",
                                  }
                            }
                          >
                            {item.status === "MASTERED"
                              ? t("Mastered", "Đã thuộc")
                              : item.status === "LEARNING"
                                ? t("Learning", "Đang học")
                                : t("New", "Mới")}
                          </span>
                          {(() => {
                            const badge = formatNextDueBadge(item.nextDueAt);
                            if (!badge) return null;
                            return (
                              <span
                                className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                                style={
                                  badge.due
                                    ? {
                                        backgroundColor: "var(--accent-warm-soft)",
                                        color: "var(--accent-warm-text)",
                                      }
                                    : {
                                        backgroundColor: "var(--bg-elevated)",
                                        color: "var(--text-muted)",
                                      }
                                }
                              >
                                {badge.label}
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakText(item.term)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl transition hover:opacity-80"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                          title={t("Listen", "Nghe phát âm")}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete({ id: item.id, term: item.term })}
                          className="flex h-8 w-8 items-center justify-center rounded-xl transition hover:bg-rose-500/10 hover:text-rose-500"
                          style={{ color: "var(--text-muted)" }}
                          title={t("Remove from Notebook", "Xóa khỏi Sổ tay")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-[14.5px] font-bold">{item.viMeaning}</div>

                    {item.enDefinition && (
                      <p
                        className="rounded-xl border px-3.5 py-2.5 text-[12.5px] italic leading-relaxed"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {item.enDefinition}
                      </p>
                    )}

                    {item.contexts?.[0]?.examples?.[0] && (
                      <div
                        className="rounded-xl px-3 py-2 text-[12px] leading-relaxed"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        💬 {item.contexts[0].examples[0]}
                      </div>
                    )}

                    {/* Inline personal note */}
                    {editingNoteId === item.id ? (
                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          type="text"
                          autoFocus
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              updateNoteMutation.mutate({ id: item.id, note: noteDraft });
                            } else if (e.key === "Escape") {
                              setEditingNoteId(null);
                            }
                          }}
                          placeholder={t("Add personal note...", "Ghi chú riêng cho từ này...")}
                          className="flex-1 rounded-lg border px-2.5 py-1.5 text-[12.5px] outline-none focus:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateNoteMutation.mutate({ id: item.id, note: noteDraft })
                          }
                          className="rounded-lg px-3 py-1.5 text-[12px] font-bold text-white"
                          style={{ backgroundColor: "var(--brand-primary-action)" }}
                        >
                          {t("Save", "Lưu")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="glass-pill rounded-lg px-2.5 py-1.5 text-[12px] font-semibold"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {t("Cancel", "Hủy")}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(item.id);
                          setNoteDraft(item.note ?? "");
                        }}
                        className="text-left text-[12px] hover:underline"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {item.note
                          ? `📝 ${item.note}`
                          : t("+ Add note", "+ Thêm ghi chú")}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SPACE 2B: DEDICATED NOTEBOOK REVIEW (Type Meaning -> Keep / Delete) */}
      {/* ================================================================= */}
      {space === "notebook" && notebookMode === "review" && (
        <div className="mx-auto max-w-5xl space-y-4 page-enter">
          {/* Compact Top Bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setNotebookMode("list");
                  if (reviewSourceFolder) {
                    setSpace("library");
                    setSelectedCustomDeck(reviewSourceFolder);
                    setCustomDeckViewMode("list");
                    setReviewSourceFolder(null);
                  }
                }}
                className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-1.5 text-[12px] font-bold shrink-0 transition hover:opacity-80"
                style={{ color: "var(--text-secondary)" }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t("Back", "Quay lại")}</span>
              </button>
              <span className="text-[14px] font-extrabold hidden sm:inline truncate">
                {reviewSourceFolder ?? t("Notebook Review", "Ôn tập Sổ tay")}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="inline-flex rounded-xl border p-1"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setStudyDirection("en-vi");
                    setReviewFlipped(false);
                    setReviewGuess("");
                  }}
                  className="rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition-colors"
                  style={
                    studyDirection === "en-vi"
                      ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                      : { color: "var(--text-secondary)" }
                  }
                >
                  {t("EN → VI", "Anh → Việt")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudyDirection("vi-en");
                    setReviewFlipped(false);
                    setReviewGuess("");
                  }}
                  className="rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition-colors"
                  style={
                    studyDirection === "vi-en"
                      ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                      : { color: "var(--text-secondary)" }
                  }
                >
                  {t("VI → EN", "Việt → Anh")}
                </button>
              </div>
              <span className="text-[12.5px] font-bold" style={{ color: "var(--text-muted)" }}>
                {Math.min(reviewIdx + 1, reviewQueue.length)} / {reviewQueue.length}
              </span>
            </div>
          </div>

          {reviewIdx < reviewQueue.length ? (
            (() => {
              const current = reviewQueue[reviewIdx];
              const handleCheckReview = (e: FormEvent) => {
                e.preventDefault();
                const trimmed = reviewGuess.trim();
                if (!trimmed) {
                  setReviewFeedback({
                    kind: "empty",
                    message: t(
                      "Type your answer first, or tap 'Don't know, show answer'.",
                      "Nhập đáp án trước, hoặc bấm 'Không biết, xem đáp án' nhé.",
                    ),
                    recommended: null,
                  });
                  return;
                }
                const res = evaluateFlashcardGuess(
                  trimmed,
                  current.term,
                  current.viMeaning,
                  studyDirection,
                );
                if (res.verdict === "wrong") {
                  playErrorSound();
                  const nextWrong = reviewWrongAttempts + 1;
                  setReviewWrongAttempts(nextWrong);
                  setReviewFeedback({
                    kind: "wrong",
                    message: t(
                      `Not quite (attempt ${nextWrong}) — try again or tap "Don't know, show answer".`,
                      `Chưa đúng (lần ${nextWrong}) — hãy thử gõ lại nhé, hoặc bấm "Không biết, xem đáp án".`,
                    ),
                    recommended: null,
                  });
                  return;
                }
                playSuccessSound("normal");
                if (studyDirection === "vi-en") speakText(current.term);
                const isFirstTryExact = reviewWrongAttempts === 0 && res.verdict === "exact";
                setReviewFeedback({
                  kind: res.verdict,
                  message: isFirstTryExact
                    ? t("Correct on your first try! 🎉", "Chính xác ngay lần đầu! 🎉")
                    : res.verdict === "close"
                      ? t("Almost exact (minor typo)!", "Gần chính xác (lệch nhẹ chính tả/dấu)!")
                      : t(
                          `Correct! (after ${reviewWrongAttempts + 1} attempts)`,
                          `Đúng rồi! (sau ${reviewWrongAttempts + 1} lần thử)`,
                        ),
                  recommended: isFirstTryExact ? "3" : "2",
                });
                setReviewFlipped(true);
              };

              return (
                <div className="space-y-4">
                  {/* Slim Progress Bar */}
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--bg-elevated)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${((reviewIdx + 1) / reviewQueue.length) * 100}%`,
                        backgroundColor: "var(--brand-primary)",
                      }}
                    />
                  </div>

                  {/* Focused Review Card */}
                  <div className="luma-card p-6 sm:p-8 text-center space-y-5">
                    {current.partOfSpeech && (
                      <div className="flex justify-center">
                        <span
                          className="rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase"
                          style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                        >
                          {current.partOfSpeech}
                        </span>
                      </div>
                    )}

                    {/* Prompt: Anh -> Việt OR Việt -> Anh */}
                    {studyDirection === "en-vi" ? (
                      <div className="space-y-2 py-1">
                        <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                          {current.term}
                        </div>
                        <div className="flex items-center justify-center gap-2.5">
                          {current.ipa && (
                            <span className="text-[14.5px]" style={{ color: "var(--text-muted)" }}>
                              {current.ipa}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => speakText(current.term)}
                            className="flex h-9 w-9 items-center justify-center rounded-full transition hover:scale-105"
                            style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                            title={t("Listen", "Nghe phát âm")}
                          >
                            <Volume2 className="h-4.5 w-4.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5 py-1">
                        <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                          {current.viMeaning}
                        </div>
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => speakText(current.term)}
                            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition hover:opacity-85"
                            style={{ color: "var(--brand-primary-text)" }}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>{t("Audio hint", "Nghe gợi ý")}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* STEP 1: Input Meaning */}
                    {!reviewFlipped ? (
                      <form onSubmit={handleCheckReview} className="mx-auto max-w-md space-y-3 pt-1">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            autoFocus
                            value={reviewGuess}
                            onChange={(e) => {
                              setReviewGuess(e.target.value);
                              if (reviewFeedback?.kind === "empty" || reviewFeedback?.kind === "wrong") {
                                setReviewFeedback(null);
                              }
                            }}
                            placeholder={
                              studyDirection === "en-vi"
                                ? t("Type Vietnamese meaning...", "Nhập nghĩa tiếng Việt của từ này...")
                                : t("Type the English word...", "Nhập từ tiếng Anh tương ứng...")
                            }
                            className="w-full sm:flex-1 rounded-xl border bg-white/95 dark:bg-slate-900/60 px-4 py-3 text-[14px] shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                            style={{
                              borderColor:
                                reviewFeedback?.kind === "wrong"
                                  ? "var(--status-error-text)"
                                  : "var(--border-subtle)",
                            }}
                          />
                          <button
                            type="submit"
                            className="btn-accent w-full sm:w-auto shrink-0 rounded-xl px-5 py-3 text-[13.5px] font-bold shadow-sm"
                          >
                            {t("Check", "Kiểm tra")}
                          </button>
                        </div>
                        {reviewFeedback && (reviewFeedback.kind === "wrong" || reviewFeedback.kind === "empty") && (
                          <div
                            className="rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold"
                            style={
                              reviewFeedback.kind === "wrong"
                                ? {
                                    backgroundColor: "var(--status-error-soft)",
                                    borderColor: "var(--status-error-text)",
                                    color: "var(--status-error-text)",
                                  }
                                : {
                                    backgroundColor: "var(--accent-warm-soft)",
                                    borderColor: "var(--accent-warm)",
                                    color: "var(--accent-warm-text)",
                                  }
                            }
                          >
                            {reviewFeedback.kind === "wrong" ? "✗ " : "💡 "}
                            {reviewFeedback.message}
                          </div>
                        )}
                        {studyDirection === "vi-en" && reviewWrongAttempts > 0 && (
                          <div
                            className="inline-flex items-center gap-2 rounded-xl border px-3 py-1 font-mono text-[12.5px] font-bold tracking-wider"
                            style={{
                              backgroundColor: "var(--bg-elevated)",
                              borderColor: "var(--border-subtle)",
                              color: "var(--brand-primary-text)",
                            }}
                          >
                            <span>{buildLetterHint(current.term)}</span>
                            <span className="text-[11px] font-sans opacity-70">({current.term.length})</span>
                          </div>
                        )}
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              playErrorSound();
                              setReviewFeedback({
                                kind: "gaveup",
                                message: t(
                                  "Not remembered yet — review the answer and pick 1 (Again) to see it soon.",
                                  "Chưa nhớ từ này — xem kỹ đáp án & chọn 1 (Quên) để gặp lại sớm nhé!",
                                ),
                                recommended: "1",
                              });
                              setReviewFlipped(true);
                            }}
                            className="text-[12.5px] font-semibold transition hover:underline"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {t("Don't know, show answer", "Không biết, xem đáp án")}
                          </button>
                        </div>
                      </form>
                    ) : (
                      /* STEP 2: Revealed Answer + FSRS Rating */
                      <div className="mx-auto max-w-lg space-y-4 pt-1">
                        {reviewFeedback && (
                          <div
                            className="rounded-xl border px-3.5 py-2.5 text-[12.5px] font-semibold"
                            style={
                              reviewFeedback.kind === "exact"
                                ? {
                                    backgroundColor: "var(--status-success-soft)",
                                    borderColor: "var(--status-success-text)",
                                    color: "var(--status-success-text)",
                                  }
                                : reviewFeedback.kind === "close"
                                  ? {
                                      backgroundColor: "var(--accent-warm-soft)",
                                      borderColor: "var(--accent-warm)",
                                      color: "var(--accent-warm-text)",
                                    }
                                  : {
                                      backgroundColor: "var(--status-error-soft)",
                                      borderColor: "var(--status-error-text)",
                                      color: "var(--status-error-text)",
                                    }
                            }
                          >
                            {reviewFeedback.kind === "exact"
                              ? "✓ "
                              : reviewFeedback.kind === "close"
                                ? "~ "
                                : "✗ "}
                            {reviewFeedback.message}
                          </div>
                        )}

                        {studyDirection === "en-vi" ? (
                          <div
                            className="rounded-2xl px-4 py-3.5 text-[17px] font-extrabold"
                            style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                          >
                            {current.viMeaning}
                          </div>
                        ) : (
                          <div
                            className="rounded-2xl px-4 py-3.5 space-y-1"
                            style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                          >
                            <div className="flex items-center justify-center gap-2 text-2xl font-extrabold">
                              <span>{current.term}</span>
                              <button
                                type="button"
                                onClick={() => speakText(current.term)}
                                className="rounded-full p-1 transition hover:opacity-80"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                            </div>
                            {current.ipa && <div className="text-[13px] opacity-80">{current.ipa}</div>}
                          </div>
                        )}

                        {current.enDefinition && (
                          <p
                            className="rounded-2xl p-3 text-[13px] italic leading-relaxed"
                            style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                          >
                            {current.enDefinition}
                          </p>
                        )}

                        {current.contexts?.[0]?.examples?.[0] && (
                          <div
                            className="rounded-2xl p-3 text-[13px] leading-relaxed"
                            style={{
                              backgroundColor: "var(--brand-primary-soft)",
                              color: "var(--brand-primary-text)",
                            }}
                          >
                            💬 {current.contexts[0].examples[0]}
                          </div>
                        )}

                        {current.note && (
                          <div
                            className="inline-block rounded-xl px-3 py-1.5 text-[12.5px]"
                            style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                          >
                            📝 {current.note}
                          </div>
                        )}

                        {/* Unified 4 FSRS Rating Buttons (Again / Hard / Good / Easy) */}
                        <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4">
                          {(
                            [
                              {
                                k: "1" as const,
                                label: t("Again", "Quên"),
                                sub: "1m",
                                onClick: handleReviewKeep,
                                disabled: false,
                                style: {
                                  backgroundColor: "var(--status-error-soft)",
                                  borderColor: "var(--status-error-text)",
                                  color: "var(--status-error-text)",
                                },
                              },
                              {
                                k: "2" as const,
                                label: t("Hard", "Khó"),
                                sub: "1d",
                                onClick: () => void handleReviewMastered(current, "HARD"),
                                disabled: submittingMastered,
                                style: {
                                  backgroundColor: "var(--accent-warm-soft)",
                                  borderColor: "var(--accent-warm-text)",
                                  color: "var(--accent-warm-text)",
                                },
                              },
                              {
                                k: "3" as const,
                                label: t("Good", "Nhớ tốt"),
                                sub: "3d",
                                onClick: () => void handleReviewMastered(current, "GOOD"),
                                disabled: submittingMastered,
                                style: {
                                  backgroundColor: "var(--brand-primary-soft)",
                                  borderColor: "var(--brand-primary)",
                                  color: "var(--brand-primary-text)",
                                },
                              },
                              {
                                k: "4" as const,
                                label: t("Easy", "Rất dễ"),
                                sub: "7d",
                                onClick: () => void handleReviewMastered(current, "EASY"),
                                disabled: submittingMastered,
                                style: {
                                  backgroundColor: "var(--status-success-soft)",
                                  borderColor: "var(--status-success-text)",
                                  color: "var(--status-success-text)",
                                },
                              },
                            ] as const
                          ).map((btn) => {
                            const isRec = reviewFeedback?.recommended === btn.k;
                            return (
                              <button
                                key={btn.k}
                                type="button"
                                disabled={btn.disabled}
                                onClick={btn.onClick}
                                className={`relative flex flex-col items-center justify-center rounded-2xl border px-3 py-3 text-[13px] font-bold transition hover:scale-[1.01] disabled:opacity-60 ${
                                  isRec
                                    ? "ring-2 ring-[var(--brand-primary)] ring-offset-2 ring-offset-[var(--bg-surface)] scale-[1.02]"
                                    : ""
                                }`}
                                style={btn.style}
                              >
                                {isRec && (
                                  <span className="absolute -top-2 right-1.5 rounded-full bg-[var(--brand-primary-action)] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">
                                    {t("Best", "Gợi ý")}
                                  </span>
                                )}
                                <span>{btn.label}</span>
                                <span className="text-[10.5px] opacity-80">{btn.sub}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            /* Session Complete Summary */
            <div className="luma-card p-8 text-center space-y-4">
              <div className="mx-auto flex justify-center">
                <img
                  src="/illustrations/vocab-hero-books.jpg"
                  alt="Hoàn thành ôn tập"
                  className="h-24 w-36 rounded-2xl object-cover mix-blend-multiply dark:mix-blend-normal"
                />
              </div>
              <h3 className="text-2xl font-extrabold">
                {t("Notebook Review Complete!", "Hoàn thành phiên ôn Sổ tay!")}
              </h3>
              <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  `You mastered ${removedCount} word(s) (scheduled via FSRS) and marked ${keptCount} word(s) for earlier review.`,
                  `Bạn đã thuộc ${removedCount} từ (tự động giãn lịch FSRS) và đánh dấu ${keptCount} từ để ôn lại sớm.`,
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setNotebookMode("list");
                  if (reviewSourceFolder) {
                    setSpace("library");
                    setSelectedCustomDeck(reviewSourceFolder);
                    setCustomDeckViewMode("list");
                    setReviewSourceFolder(null);
                  }
                }}
                className="btn-accent inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold"
              >
                <BookMarked className="h-4 w-4" />
                <span>
                  {reviewSourceFolder
                    ? t(`Back to ${reviewSourceFolder}`, `Về lại bộ ${reviewSourceFolder}`)
                    : t("Back to Notebook", "Về lại Sổ tay")}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {space === "notebook" && notebookMode === "game" && (
        <VocabGameArcade
          t={t}
          strictWords={true}
          title={t("My Notebook Game Arena", "Đấu trường Sổ tay của tôi")}
          words={allNotebookItems.map((item) => ({
            term: item.term,
            meaningVi: item.viMeaning,
            ipa: item.ipa,
            pos: item.partOfSpeech,
            cefr: item.cefrLevel,
          }))}
          distractorPool={allLibraryWords}
          savedTermsSet={savedTermsSet}
          onWordResult={(term, ok) => {
            const match = allNotebookItems.find(
              (item) => item.term.toLowerCase() === term.toLowerCase(),
            );
            if (match) {
              void apiClient
                .submitReview({
                  userVocabularyId: match.id,
                  rating: ok ? "GOOD" : "AGAIN",
                })
                .then(() => {
                  void queryClient.invalidateQueries({ queryKey: ["review-due"] });
                  void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
                })
                .catch(() => {});
            }
          }}
          onExit={() => setNotebookMode("list")}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t("Remove from Notebook?", "Xóa khỏi Sổ tay?")}
        description={
          pendingDelete
            ? t(
                `Remove "${pendingDelete.term}" from your vocabulary notebook?`,
                `Bạn muốn xóa từ "${pendingDelete.term}" khỏi sổ tay từ vựng?`,
              )
            : ""
        }
        confirmLabel={t("Remove", "Xóa")}
        cancelLabel={t("Cancel", "Hủy")}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteMutation.mutate(pendingDelete.id, {
              onSuccess: () => {
                onToast(
                  t(
                    `Removed "${pendingDelete.term}" from Notebook`,
                    `Đã xóa "${pendingDelete.term}" khỏi Sổ tay`,
                  ),
                );
              },
            });
          }
          setPendingDelete(null);
        }}
      />

      {/* Delete Custom Folder Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDeleteDeck)}
        title={t("Delete this folder?", "Xóa bộ từ này?")}
        description={
          pendingDeleteDeck
            ? t(
                `Are you sure you want to delete "${pendingDeleteDeck.title}" (${pendingDeleteDeck.cardCount} words)? This action cannot be undone.`,
                `Bạn có chắc muốn xóa bộ "${pendingDeleteDeck.title}" (${pendingDeleteDeck.cardCount} từ) không? Hành động này không thể hoàn tác.`,
              )
            : ""
        }
        confirmLabel={t("Delete Folder", "Xóa bộ này")}
        cancelLabel={t("Cancel", "Hủy")}
        onCancel={() => setPendingDeleteDeck(null)}
        onConfirm={() => {
          if (pendingDeleteDeck) {
            deleteCustomDeckMutation.mutate(pendingDeleteDeck.id);
          }
          setPendingDeleteDeck(null);
        }}
      />
    </div>
  );
}
