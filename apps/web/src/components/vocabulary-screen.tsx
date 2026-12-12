"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Gamepad2,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import type { UserVocabularyItemDto } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { speakText } from "@/lib/speech";
import { useAuthStore } from "@/stores/auth-store";
import { useGamificationStore } from "@/stores/gamification-store";
import { ConfirmDialog } from "@/components/confirm-dialog";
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
}

export function VocabularyScreen({ t, onStartReview, onToast }: VocabularyScreenProps) {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setPreference = useAuthStore((s) => s.setPreference);
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);

  // Two completely separated spaces: "library" (4 Tracks -> Topics -> Study) vs "notebook" (My Notebook + Notebook Review)
  const [space, setSpace] = useState<"library" | "notebook">("library");

  // Library navigation state
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [libraryDueReviewOpen, setLibraryDueReviewOpen] = useState(false);
  const [libraryDueGameOpen, setLibraryDueGameOpen] = useState(false);
  const [libraryDueQueue, setLibraryDueQueue] = useState<
    (typeof VOCAB_TRACKS)[number]["topics"][number]["words"][number][]
  >([]);
  const [topicViewMode, setTopicViewMode] = useState<"cards" | "flashcard" | "game">("flashcard");
  const [studyDirection, setStudyDirection] = useState<"en-vi" | "vi-en">("en-vi");
  const [topicCardIdx, setTopicCardIdx] = useState(0);
  const [topicCardFlipped, setTopicCardFlipped] = useState(false);
  const [meaningGuess, setMeaningGuess] = useState("");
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
  const [notebookStatusFilter, setNotebookStatusFilter] = useState<"all" | "learning" | "mastered">("all");
  const [search, setSearch] = useState("");
  const [quickTerm, setQuickTerm] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; term: string } | null>(null);
  const [submittingMastered, setSubmittingMastered] = useState(false);

  // Notebook Review session state
  const [reviewQueue, setReviewQueue] = useState<UserVocabularyItemDto[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewFlipped, setReviewFlipped] = useState(false);
  const [reviewGuess, setReviewGuess] = useState("");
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

  const learningCount = useMemo(
    () => allNotebookItems.filter((item) => item.status !== "MASTERED").length,
    [allNotebookItems],
  );
  const masteredCount = useMemo(
    () => allNotebookItems.filter((item) => item.status === "MASTERED").length,
    [allNotebookItems],
  );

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

  const selectedTrack: VocabTrack | null = useMemo(
    () => VOCAB_TRACKS.find((tr) => tr.id === selectedTrackId) ?? null,
    [selectedTrackId],
  );

  const selectedTopic: VocabTopic | null = useMemo(
    () => selectedTrack?.topics.find((tp) => tp.id === selectedTopicId) ?? null,
    [selectedTrack, selectedTopicId],
  );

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
    mutationFn: (term: string) => apiClient.quickAddVocabulary({ term }),
    onSuccess: (res) => {
      setQuickTerm("");
      invalidateVocab();
      if (res.alreadyExisted) {
        onToast(
          t(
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
    if (!cleaned || quickAddMutation.isPending) return;
    quickAddMutation.mutate(cleaned);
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

  const handleReviewMastered = async (item: UserVocabularyItemDto) => {
    if (submittingMastered) return;
    setSubmittingMastered(true);
    try {
      const res = await apiClient.submitReview({
        userVocabularyId: item.id,
        rating: "EASY",
      });
      invalidateVocab();
      setRemovedCount((c) => c + 1);
      recordCorrect({ baseXp: 15 });
      onToast(
        t(
          `Mastered "${item.term}" · Next review in ${res.scheduledDays} day(s)`,
          `Đã thuộc "${item.term}" · Hẹn ôn lại sau ${res.scheduledDays} ngày`,
        ),
      );
      setReviewFlipped(false);
      setReviewGuess("");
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
    if (topicCardIdx < total - 1) {
      setTopicCardIdx((i) => i + 1);
    } else if (libraryDueReviewOpen) {
      setLibraryDueReviewOpen(false);
      onToast(
        t(
          "Completed all due library words! Next reviews are scheduled.",
          "🎉 Đã ôn xong toàn bộ từ đến hạn trong Kho từ vựng! Hệ thống đã hẹn lịch ôn tiếp theo.",
        ),
      );
    } else {
      onToast(
        t(
          `Topic completed! Scheduled next review (${scheduled.labelEn}).`,
          `Hoàn thành chủ đề rồi! Lịch ôn tiếp theo đã được lưu vào DB.`,
        ),
      );
    }
  };

  // Keyboard shortcuts 1 / 2 / 3 / 4 when answer is revealed in Focus Study mode
  useEffect(() => {
    if (space !== "library" || !selectedTopic || topicViewMode !== "flashcard" || !topicCardFlipped) {
      return;
    }
    const currentWord = selectedTopic.words[topicCardIdx];
    if (!currentWord) return;
    const total = selectedTopic.words.length;

    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
        e.preventDefault();
        rateTopicWord(currentWord.term, e.key, total);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [space, selectedTopic, topicViewMode, topicCardFlipped, topicCardIdx]);

  const isFocusStudying =
    (space === "library" && Boolean(selectedTrack && selectedTopic)) ||
    (space === "notebook" && notebookMode === "review");

  const TRACK_IMAGE_MAP: Record<string, string> = {
    toeic: "/illustrations/vocab-toeic.jpg",
    ielts: "/illustrations/vocab-ielts.jpg",
    common: "/illustrations/vocab-common.jpg",
    communication: "/illustrations/vocab-comm.jpg",
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Editorial Header + Clean Floating 2-Space Switcher (hidden during Focus Study) */}
      {!isFocusStudying && (
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <span
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
            style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{space === "library" ? t("Vocabulary Studio", "Từ vựng & Lộ trình") : t("Personal Notebook", "Sổ tay cá nhân")}</span>
          </span>
          <h1 className="font-display text-[21px] font-extrabold tracking-tight sm:text-[28px] leading-tight">
            {space === "library"
              ? t("Vocabulary Library", "Kho từ vựng")
              : t("My Vocabulary Notebook", "Sổ tay từ vựng")}
          </h1>
          <p className="hidden sm:block max-w-xl text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
            {space === "library"
              ? t(
                  "Pick a goal track, practice 2-way Flashcards, and save key words to your notebook.",
                  "Chọn lộ trình mục tiêu, luyện Flashcard 2 chiều Anh–Việt và lưu từ cần nhớ.",
                )
              : t(
                  "Review your saved words with Flashcards, Games, and FSRS spaced repetition.",
                  "Ôn lại các từ bạn đã lưu bằng Flashcard, Trò chơi và lịch nhắc lại FSRS tự động.",
                )}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Sleek Floating Pill Switcher: Kho từ vựng vs Sổ tay */}
          <div
            className="inline-flex shrink-0 self-start rounded-full border bg-white/70 dark:bg-white/5 p-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:self-auto"
            style={{ borderColor: "var(--border-glass)" }}
          >
          <button
            type="button"
            onClick={() => setSpace("library")}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition-all ${
              space === "library" ? "btn-accent shadow-sm" : "hover:bg-white/60 dark:hover:bg-white/5"
            }`}
            style={space === "library" ? undefined : { color: "var(--text-secondary)" }}
          >
            <BookOpen className="h-4 w-4" />
            <span>{t("Library", "Kho từ vựng")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSpace("notebook");
              setNotebookMode("list");
            }}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition-all ${
              space === "notebook" ? "btn-accent shadow-sm" : "hover:bg-white/60 dark:hover:bg-white/5"
            }`}
            style={space === "notebook" ? undefined : { color: "var(--text-secondary)" }}
          >
            <BookMarked className="h-4 w-4" />
            <span>{t("My Notebook", "Sổ tay")}</span>
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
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
          </button>
        </div>
        </div>
      </div>
      )}

      {/* ================================================================= */}
      {/* SPACE 1: VOCABULARY LIBRARY (4 Tracks -> Topics -> Visual Words)  */}
      {/* ================================================================= */}
      {space === "library" && (
        <>
          {/* LEVEL 1: Due Review Banner (Spaced Repetition for Library) + 4 Illustrated Track Cards */}
          {!selectedTrack && !libraryDueReviewOpen && !libraryDueGameOpen && (
            <div className="space-y-4 page-enter">
              {dueLibraryWords.length > 0 && (
                <div className="luma-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wide" style={{ color: "var(--brand-primary-text)" }}>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t("Spaced Repetition Due", "Đến hạn ôn tập Kho từ vựng")}</span>
                    </div>
                    <div className="text-[15.5px] sm:text-[17px] font-extrabold">
                      {dueLibraryWords.length} {t("words ready to review now", "từ đã đến giờ ôn lại")}
                    </div>
                    <div className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                      {t("Review forgotten or scheduled words from your 4 tracks (separate from Notebook).", "Ôn nhanh các từ bạn bấm Quên/Khó hoặc đã đến hạn trong 4 lộ trình (tách riêng với Sổ tay).")}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryDueQueue([...dueLibraryWords]);
                        setTopicCardIdx(0);
                        setTopicCardFlipped(false);
                        setMeaningGuess("");
                        setLibraryDueReviewOpen(true);
                      }}
                      className="btn-accent inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{t("Review Now", "Ôn ngay")} ({dueLibraryWords.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryDueQueue([...dueLibraryWords]);
                        setLibraryDueGameOpen(true);
                      }}
                      className="glass-pill inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold transition hover:opacity-85"
                      style={{ color: "var(--brand-primary-text)" }}
                    >
                      <Gamepad2 className="h-4 w-4" />
                      <span>{t("Play Game", "Ôn bằng game")}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {VOCAB_TRACKS.map((track) => {
                const totalWords = track.topics.reduce((acc, tp) => acc + tp.words.length, 0);
                const savedInTrack = track.topics.reduce(
                  (acc, tp) =>
                    acc + tp.words.filter((w) => isWordMastered(w.term)).length,
                  0,
                );
                const pct = Math.round((savedInTrack / Math.max(1, totalWords)) * 100);

                return (
                  <div
                    key={track.id}
                    onClick={() => {
                      setSelectedTrackId(track.id);
                      setSelectedTopicId(null);
                    }}
                    className="luma-card luma-card-interactive group cursor-pointer p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5"
                  >
                    {/* Left Large 3D Clay Illustration Box */}
                    <div
                      className="flex h-28 w-28 sm:h-32 sm:w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl transition-transform duration-300 group-hover:scale-105"
                      style={{ backgroundColor: track.softBg }}
                    >
                      <img
                        src={TRACK_IMAGE_MAP[track.id]}
                        alt={t(track.titleEn, track.titleVi)}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Right Info + Progress + CTA */}
                    <div className="min-w-0 flex-1 space-y-2.5 w-full">
                      <span
                        className="inline-block rounded-full px-3 py-0.5 text-[11px] font-bold tracking-wide"
                        style={{
                          backgroundColor: track.softBg,
                          color: track.accentColor,
                        }}
                      >
                        {track.badge}
                      </span>

                      <div>
                        <h2 className="text-[18px] font-extrabold tracking-tight">
                          {t(track.titleEn, track.titleVi)}
                        </h2>
                        <p
                          className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {t(track.descriptionEn, track.descriptionVi)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {totalWords} {t("words", "từ")}
                        </span>
                        <span className="inline-flex items-center gap-1" style={{ color: "var(--brand-primary-text)" }}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t("Learned", "Đã học")} {savedInTrack} {t("words", "từ")} ({pct}%)
                        </span>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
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
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold transition ${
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
            </div>
          )}

          {/* LIBRARY DUE REVIEW SESSION (Spaced Repetition Queue for Library Tracks) */}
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
            return (
              <div className="mx-auto max-w-2xl space-y-4 page-enter">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setLibraryDueReviewOpen(false)}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{t("Vocabulary Library", "Kho từ vựng")}</span>
                  </button>
                  <span className="text-[13.5px] font-extrabold truncate" style={{ color: "var(--brand-primary-text)" }}>
                    {t("Due Words Review", "Ôn từ đến hạn")}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(4, progressPct)}%`, backgroundColor: "var(--brand-primary)" }}
                    />
                  </div>
                  <span className="text-[12px] font-bold shrink-0" style={{ color: "var(--text-muted)" }}>
                    {topicCardIdx + 1} / {total}
                  </span>
                </div>

                <div className="luma-card p-4 sm:p-8 text-center space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-lg px-2.5 py-1 text-[11.5px] font-bold"
                      style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                    >
                      {word.pos} · {word.cefr}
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
                        Anh → Việt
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
                        Việt → Anh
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
                    </div>
                  )}

                  {!topicCardFlipped ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setTopicCardFlipped(true);
                      }}
                      className="mx-auto max-w-md space-y-3 pt-1"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={meaningGuess}
                          onChange={(e) => setMeaningGuess(e.target.value)}
                          placeholder={
                            studyDirection === "en-vi"
                              ? t("Type Vietnamese meaning...", "Nhập nghĩa tiếng Việt...")
                              : t("Type English word...", "Nhập từ tiếng Anh...")
                          }
                          className="flex-1 rounded-xl border px-3.5 py-2.5 text-[14px] outline-none"
                          style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
                        />
                        <button type="submit" className="btn-accent rounded-xl px-4 py-2.5 text-[13px] font-bold">
                          {t("Check", "Kiểm tra")}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTopicCardFlipped(true)}
                        className="text-[12.5px] font-semibold hover:underline"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {t("Show answer", "Quên rồi, xem đáp án")}
                      </button>
                    </form>
                  ) : (
                    <div className="mx-auto max-w-lg space-y-4 pt-1">
                      <div
                        className="rounded-2xl px-4 py-3.5 text-[17px] font-extrabold"
                        style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                      >
                        {studyDirection === "en-vi" ? word.meaningVi : `${word.term} (${word.ipa})`}
                      </div>
                      <div className="rounded-2xl p-3.5 text-left text-[13px]" style={{ backgroundColor: "var(--bg-elevated)" }}>
                        <div className="font-semibold">&ldquo;{word.exampleEn}&rdquo;</div>
                        <div className="mt-1 text-[12px]" style={{ color: "var(--text-muted)" }}>{word.exampleVi}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {(
                          [
                            { k: "1" as const, label: t("Again", "Quên"), bg: "var(--status-error-soft)", fg: "var(--status-error-text)" },
                            { k: "2" as const, label: t("Hard", "Khó"), bg: "var(--accent-warm-soft)", fg: "var(--accent-warm-text)" },
                            { k: "3" as const, label: t("Good", "Tốt"), bg: "var(--brand-primary-soft)", fg: "var(--brand-primary-text)" },
                            { k: "4" as const, label: t("Easy", "Dễ"), bg: "var(--brand-primary-action)", fg: "#ffffff" },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.k}
                            type="button"
                            onClick={() => rateTopicWord(word.term, btn.k, total)}
                            className="flex flex-col items-center justify-center rounded-xl py-2.5 px-3 text-[13px] font-bold transition hover:scale-[1.02]"
                            style={{ backgroundColor: btn.bg, color: btn.fg }}
                          >
                            <span className="text-[10.5px] opacity-75">{t(intervals[btn.k].labelEn, intervals[btn.k].labelVi)}</span>
                            <span>{btn.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* LEVEL 1B: Due Review Game Mode */}
          {!selectedTrack && libraryDueGameOpen && (
            <VocabGameArcade
              t={t}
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

            return (
              <div className="space-y-5 page-enter">
                <div className="space-y-5">
                  <button
                    type="button"
                    onClick={() => setSelectedTrackId(null)}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-80"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{t("Back to Library", "Quay lại Kho từ vựng")}</span>
                  </button>

                  {/* Track Header + Progress Bar */}
                  <div className="luma-card p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div
                          className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl"
                          style={{ backgroundColor: selectedTrack.softBg }}
                        >
                          <img
                            src={TRACK_IMAGE_MAP[selectedTrack.id]}
                            alt={t(selectedTrack.titleEn, selectedTrack.titleVi)}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="space-y-1">
                          <h2 className="text-xl font-extrabold tracking-tight">
                            {t(selectedTrack.titleEn, selectedTrack.titleVi)}
                          </h2>
                          <p className="max-w-xl text-[13px]" style={{ color: "var(--text-secondary)" }}>
                            {t(selectedTrack.descriptionEn, selectedTrack.descriptionVi)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-4 rounded-2xl px-4 py-3"
                      style={{ backgroundColor: "var(--bg-elevated)" }}
                    >
                      <span className="text-[12.5px] font-bold shrink-0">
                        {t("Overall Progress", "Tiến độ tổng quan")}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${Math.max(trackPct, savedInTrack > 0 ? 8 : 0)}%`, backgroundColor: "var(--brand-primary)" }}
                        />
                      </div>
                      <span className="text-[12px] font-bold shrink-0" style={{ color: "var(--text-muted)" }}>
                        {savedInTrack} / {totalWords} {t("words", "từ")} ({trackPct}%)
                      </span>
                    </div>
                  </div>

                  {/* Horizontal Topic Rows */}
                  <div className="space-y-3">
                    <h3 className="text-[15.5px] font-extrabold">
                      {t("Topic List", "Danh sách chủ đề")} ({selectedTrack.topics.length})
                    </h3>

                    <div className="space-y-3">
                      {selectedTrack.topics.map((topic) => {
                        const savedCount = topic.words.filter((w) =>
                          isWordMastered(w.term),
                        ).length;
                        const topicPct = Math.round((savedCount / Math.max(1, topic.words.length)) * 100);

                        return (
                          <div
                            key={topic.id}
                            onClick={() => openTopic(topic.id)}
                            className="luma-card luma-card-interactive group cursor-pointer p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-4 min-w-0 flex-1">
                              <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                                <TopicIllustration id={topic.illustration} className="h-14 w-14" />
                              </div>
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <h4 className="truncate text-[15.5px] font-extrabold">
                                  {t(topic.titleEn, topic.titleVi)}
                                </h4>
                                <p className="line-clamp-1 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                                  {t(topic.subtitleEn, topic.subtitleVi)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-5 shrink-0">
                              <div className="w-36 space-y-1">
                                <div className="flex justify-between text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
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
                                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold transition ${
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
            const progressPct = Math.round((ratedCount / Math.max(1, total)) * 100);

            return (
            <div className="mx-auto max-w-3xl space-y-4 page-enter">
              {/* Single Slim Focus Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedTopicId(null)}
                    className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12.5px] font-bold transition hover:opacity-80"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{t(selectedTrack.titleEn, selectedTrack.titleVi)}</span>
                  </button>
                  <span className="truncate text-[14.5px] font-extrabold">
                    {t(selectedTopic.titleEn, selectedTopic.titleVi)}
                  </span>
                </div>

                {/* 3-Mode Study Switcher: Flashcard | Danh sách | 🎮 Chơi game */}
                <div
                  className="inline-flex rounded-xl border p-0.5 shrink-0"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {(
                    [
                      { id: "flashcard" as const, label: "Flashcard" },
                      { id: "cards" as const, label: t("List", "Danh sách") },
                      { id: "game" as const, label: t("🎮 Game", "🎮 Chơi game") },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setTopicViewMode(mode.id)}
                      className="rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors whitespace-nowrap"
                      style={
                        topicViewMode === mode.id
                          ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                          : { color: "var(--text-secondary)" }
                      }
                    >
                      {mode.label}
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
              <div className="flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(4, progressPct)}%`, backgroundColor: "var(--brand-primary)" }}
                  />
                </div>
                <span className="text-[12px] font-bold shrink-0" style={{ color: "var(--text-muted)" }}>
                  {topicCardIdx + 1} / {total}
                </span>
              </div>
              )}

              {/* Mode A: Compact Word List */}
              {topicViewMode === "cards" && (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {selectedTopic.words.map((word) => {
                    const isSaved = savedTermsSet.has(word.term.toLowerCase());
                    const isSavingThis =
                      saveWordMutation.isPending &&
                      saveWordMutation.variables?.term === word.term;

                    return (
                      <div
                        key={word.term}
                        className="luma-card flex flex-col justify-between p-4.5"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[16.5px] font-extrabold">{word.term}</span>
                                <span
                                  className="rounded-md px-1.5 py-0.5 text-[10.5px] font-bold uppercase"
                                  style={{
                                    backgroundColor: "var(--brand-primary-soft)",
                                    color: "var(--brand-primary-text)",
                                  }}
                                >
                                  {word.pos} · {word.cefr}
                                </span>
                              </div>
                              <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                                {word.ipa}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => speakText(word.term)}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition hover:opacity-80"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                              title={t("Listen", "Nghe phát âm")}
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="text-[14px] font-bold">{word.meaningVi}</div>

                          <div
                            className="rounded-xl p-2.5 text-[12px] leading-relaxed"
                            style={{ backgroundColor: "var(--bg-elevated)" }}
                          >
                            <div className="font-medium">&ldquo;{word.exampleEn}&rdquo;</div>
                            <div className="mt-0.5" style={{ color: "var(--text-muted)" }}>
                              {word.exampleVi}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex justify-end">
                          {isSaved ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[12px] font-bold"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              <Check className="h-3.5 w-3.5" />
                              {t("Saved", "Đã lưu Sổ tay")}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isSavingThis}
                              onClick={() => saveWordMutation.mutate(word)}
                              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85 disabled:opacity-60"
                            >
                              {isSavingThis ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <BookMarked className="h-3.5 w-3.5" />
                              )}
                              <span>{t("Save to Notebook", "Lưu vào Sổ tay")}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Mode B: Focused Meaning-Input Study Card + 1 / 2 / 3 / 4 Self-Rating */}
              {topicViewMode === "flashcard" && selectedTopic.words[topicCardIdx] && (() => {
                const word = selectedTopic.words[topicCardIdx];
                const isSaved = savedTermsSet.has(word.term.toLowerCase());

                const handleCheckMeaning = (e: FormEvent) => {
                  e.preventDefault();
                  setTopicCardFlipped(true);
                };

                return (
                  <div className="space-y-4">
                    <div className="luma-card p-4 sm:p-8 text-center space-y-5">
                      {/* Card Header: POS/CEFR left + Direction Switcher right */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-lg px-2.5 py-1 text-[11.5px] font-bold"
                          style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                        >
                          {word.pos} · {word.cefr}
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
                            Anh → Việt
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
                            Việt → Anh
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
                              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition hover:opacity-85"
                              style={{ color: "var(--brand-primary-text)" }}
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
                          <div className="flex gap-2">
                            <input
                              type="text"
                              autoFocus
                              value={meaningGuess}
                              onChange={(e) => setMeaningGuess(e.target.value)}
                              placeholder={
                                studyDirection === "en-vi"
                                  ? t("Type Vietnamese meaning...", "Nhập nghĩa tiếng Việt của từ này...")
                                  : t("Type the English word...", "Nhập từ tiếng Anh tương ứng...")
                              }
                              className="flex-1 rounded-xl border bg-white/95 dark:bg-slate-900/60 px-4 py-3 text-[14px] shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                              style={{ borderColor: "var(--border-subtle)" }}
                            />
                            <button
                              type="submit"
                              className="btn-accent shrink-0 rounded-xl px-5 py-3 text-[13.5px] font-bold shadow-sm"
                            >
                              {t("Check", "Kiểm tra")}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setTopicCardFlipped(true)}
                            className="text-[12.5px] font-semibold transition hover:underline"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {t("Show answer", "Quên rồi, xem đáp án")}
                          </button>
                        </form>
                      ) : (
                        /* STEP 2: Revealed Answer + 1 / 2 / 3 / 4 Rating */
                        <div className="mx-auto max-w-lg space-y-4 pt-1">
                          {meaningGuess.trim() && (() => {
                            const exactEnMatch =
                              studyDirection === "vi-en" &&
                              meaningGuess.trim().toLowerCase() === word.term.trim().toLowerCase();
                            return (
                              <div
                                className="rounded-xl px-3.5 py-2 text-[12.5px] font-medium"
                                style={
                                  exactEnMatch
                                    ? { backgroundColor: "var(--status-success-soft)", color: "var(--status-success-text)" }
                                    : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                                }
                              >
                                {exactEnMatch ? "✓ " : ""}
                                {t("Your answer:", "Bạn nhập:")}{" "}
                                <span className="font-bold" style={{ color: exactEnMatch ? "inherit" : "var(--text-primary)" }}>
                                  {meaningGuess.trim()}
                                </span>
                                {exactEnMatch ? ` — ${t("Exact match!", "Chính xác!")}` : ""}
                              </div>
                            );
                          })()}

                          {studyDirection === "en-vi" ? (
                            <div
                              className="rounded-2xl px-4 py-3.5 text-[17px] font-extrabold"
                              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                            >
                              {word.meaningVi}
                            </div>
                          ) : (
                            <div
                              className="rounded-2xl px-4 py-3.5 space-y-1"
                              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                            >
                              <div className="flex items-center justify-center gap-2 text-2xl font-extrabold">
                                <span>{word.term}</span>
                                <button
                                  type="button"
                                  onClick={() => speakText(word.term)}
                                  className="rounded-full p-1 transition hover:opacity-80"
                                >
                                  <Volume2 className="h-4 w-4" />
                                </button>
                              </div>
                              <div className="text-[13px] opacity-80">{word.ipa}</div>
                            </div>
                          )}

                          <div
                            className="rounded-2xl p-3.5 text-left text-[13px] leading-relaxed"
                            style={{ backgroundColor: "var(--bg-elevated)" }}
                          >
                            <div className="font-semibold">&ldquo;{word.exampleEn}&rdquo;</div>
                            <div className="mt-1 text-[12px]" style={{ color: "var(--text-muted)" }}>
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
                              <div className="space-y-2 pt-2">
                                <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                                  {t("Rate memory to schedule next review (keys 1–4)", "Đánh giá mức độ nhớ để hẹn giờ ôn lại (phím 1–4)")}
                                </div>
                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                  <button
                                    type="button"
                                    onClick={() => rateTopicWord(word.term, "1", total)}
                                    className="flex flex-col items-center justify-center rounded-xl py-2.5 px-3 text-[13px] font-bold transition hover:scale-[1.02]"
                                    style={{ backgroundColor: "var(--status-error-soft)", color: "var(--status-error-text)" }}
                                  >
                                    <span className="text-[10.5px] opacity-80">1 · {t(iv1.labelEn, iv1.labelVi)}</span>
                                    <span>{t("Again", "Quên")}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => rateTopicWord(word.term, "2", total)}
                                    className="flex flex-col items-center justify-center rounded-xl py-2.5 px-3 text-[13px] font-bold transition hover:scale-[1.02]"
                                    style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}
                                  >
                                    <span className="text-[10.5px] opacity-80">2 · {t(iv2.labelEn, iv2.labelVi)}</span>
                                    <span>{t("Hard", "Khó")}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => rateTopicWord(word.term, "3", total)}
                                    className="flex flex-col items-center justify-center rounded-xl py-2.5 px-3 text-[13px] font-bold transition hover:scale-[1.02]"
                                    style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                                  >
                                    <span className="text-[10.5px] opacity-80">3 · {t(iv3.labelEn, iv3.labelVi)}</span>
                                    <span>{t("Good", "Tốt")}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => rateTopicWord(word.term, "4", total)}
                                    className="btn-accent flex flex-col items-center justify-center rounded-xl py-2.5 px-3 text-[13px] font-bold transition hover:scale-[1.02]"
                                  >
                                    <span className="text-[10.5px] opacity-85">4 · {t(iv4.labelEn, iv4.labelVi)}</span>
                                    <span>{t("Easy", "Dễ")}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    {/* Minimal Prev / Next Navigation */}
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        disabled={topicCardIdx === 0}
                        onClick={() => goTopicCard(Math.max(0, topicCardIdx - 1))}
                        className="glass-pill rounded-xl px-4 py-2 text-[12.5px] font-bold disabled:opacity-35"
                      >
                        ← {t("Previous", "Từ trước")}
                      </button>
                      <button
                        type="button"
                        disabled={topicCardIdx >= total - 1}
                        onClick={() => goTopicCard(Math.min(total - 1, topicCardIdx + 1))}
                        className="glass-pill rounded-xl px-4 py-2 text-[12.5px] font-bold disabled:opacity-35"
                      >
                        {t("Next", "Từ tiếp")} →
                      </button>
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
        <div className="space-y-5">
          {/* Notebook Action Banner */}
          <div className="luma-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--brand-primary-text)" }}>
                {t("Personal Notebook", "Sổ tay cá nhân")}
              </div>
              <h2 className="text-xl font-extrabold tracking-tight">
                {allNotebookItems.length} {t("saved words", "từ đã lưu")}
                {allNotebookItems.length > 0 && (
                  <span className="ml-2 text-[13px] font-bold" style={{ color: "var(--text-muted)" }}>
                    ({learningCount} {t("learning", "đang học")} · {masteredCount} {t("mastered", "đã thuộc")})
                  </span>
                )}
              </h2>
              <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Practice with Flashcards or Games — mastered words stay saved and auto-schedule with FSRS.",
                  "Luyện bằng Flashcard hoặc Trò chơi — từ đã thuộc vẫn được giữ lại và tự động lên lịch nhắc FSRS.",
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={startNotebookReview}
                disabled={allNotebookItems.length === 0}
                className="btn-accent inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold shadow-sm transition disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t("Flashcard Review", "Ôn Flashcard")}</span>
              </button>

              <button
                type="button"
                onClick={() => setNotebookMode("game")}
                disabled={allNotebookItems.length < 1}
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold transition hover:opacity-85 disabled:opacity-45"
                style={{ color: "var(--brand-primary-text)" }}
                title={
                  allNotebookItems.length < 1
                    ? t("Save at least 1 word to play games", "Lưu ít nhất 1 từ vào sổ tay để chơi game")
                    : undefined
                }
              >
                <Gamepad2 className="h-4 w-4" />
                <span>{t("Play Games", "Ôn bằng Game")}</span>
              </button>
            </div>
          </div>

          {/* Status Filter Pills */}
          {allNotebookItems.length > 0 && (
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
                    className={`rounded-full px-3.5 py-1.5 text-[12px] font-bold transition ${
                      active ? "btn-accent shadow-sm" : "glass-pill hover:opacity-85"
                    }`}
                    style={active ? undefined : { color: "var(--text-secondary)" }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Add + Search Row */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <form onSubmit={handleQuickAdd} className="flex gap-2">
              <input
                type="text"
                value={quickTerm}
                onChange={(e) => setQuickTerm(e.target.value)}
                placeholder={t("Quick add a new English word...", "Thêm nhanh từ tiếng Anh mới...")}
                className="flex-1 rounded-xl border bg-white/90 dark:bg-slate-900/60 px-4 py-2.5 text-[13.5px] shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                style={{ borderColor: "var(--border-subtle)" }}
              />
              <button
                type="submit"
                disabled={quickAddMutation.isPending || !quickTerm.trim()}
                className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold disabled:opacity-60"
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
                className="w-full rounded-xl border bg-white/90 dark:bg-slate-900/60 py-2.5 pl-10 pr-4 text-[13.5px] shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                style={{ borderColor: "var(--border-subtle)" }}
              />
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
                      "Browse the Vocabulary Library to save words from TOEIC, IELTS, Common, or Communication tracks.",
                      "Ghé qua Kho từ vựng để lưu những từ hay từ TOEIC, IELTS, Thông dụng hoặc Giao tiếp vào đây nhé.",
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredNotebookItems.map((item) => (
                <div
                  key={item.id}
                  className="luma-card luma-card-interactive flex flex-col justify-between p-5"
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
        <div className="mx-auto max-w-2xl space-y-4 page-enter">
          {/* Compact Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setNotebookMode("list")}
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12.5px] font-bold transition hover:opacity-80"
                style={{ color: "var(--text-secondary)" }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t("Back to Notebook", "Quay lại Sổ tay")}</span>
              </button>
              <span className="text-[14px] font-extrabold hidden sm:inline">
                {t("Notebook Review", "Ôn tập Sổ tay")}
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
                  Anh → Việt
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
                  Việt → Anh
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
                        <div className="flex gap-2">
                          <input
                            type="text"
                            autoFocus
                            value={reviewGuess}
                            onChange={(e) => setReviewGuess(e.target.value)}
                            placeholder={
                              studyDirection === "en-vi"
                                ? t("Type Vietnamese meaning...", "Nhập nghĩa tiếng Việt của từ này...")
                                : t("Type the English word...", "Nhập từ tiếng Anh tương ứng...")
                            }
                            className="flex-1 rounded-xl border bg-white/95 dark:bg-slate-900/60 px-4 py-3 text-[14px] shadow-sm outline-none transition focus:border-[var(--brand-primary)]"
                            style={{ borderColor: "var(--border-subtle)" }}
                          />
                          <button
                            type="submit"
                            className="btn-accent shrink-0 rounded-xl px-5 py-3 text-[13.5px] font-bold shadow-sm"
                          >
                            {t("Check", "Kiểm tra")}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReviewFlipped(true)}
                          className="text-[12.5px] font-semibold transition hover:underline"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {t("Show answer", "Quên rồi, xem đáp án")}
                        </button>
                      </form>
                    ) : (
                      /* STEP 2: Revealed Answer + Keep vs Mastered & Delete */
                      <div className="mx-auto max-w-lg space-y-4 pt-1">
                        {reviewGuess.trim() && (() => {
                          const exactEnMatch =
                            studyDirection === "vi-en" &&
                            reviewGuess.trim().toLowerCase() === current.term.trim().toLowerCase();
                          return (
                            <div
                              className="rounded-xl px-3.5 py-2 text-[12.5px] font-medium"
                              style={
                                exactEnMatch
                                  ? { backgroundColor: "var(--status-success-soft)", color: "var(--status-success-text)" }
                                  : { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }
                              }
                            >
                              {exactEnMatch ? "✓ " : ""}
                              {t("Your answer:", "Bạn nhập:")}{" "}
                              <span className="font-bold" style={{ color: exactEnMatch ? "inherit" : "var(--text-primary)" }}>
                                {reviewGuess.trim()}
                              </span>
                              {exactEnMatch ? ` — ${t("Exact match!", "Chính xác!")}` : ""}
                            </div>
                          );
                        })()}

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

                        {current.note && (
                          <div
                            className="inline-block rounded-xl px-3 py-1.5 text-[12.5px]"
                            style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                          >
                            📝 {current.note}
                          </div>
                        )}

                        {/* Two Clear Actions: Still Learning vs Mastered (FSRS) */}
                        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={handleReviewKeep}
                            className="flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-[13.5px] font-bold transition hover:scale-[1.01]"
                            style={{
                              backgroundColor: "var(--accent-warm-soft)",
                              color: "var(--accent-warm-text)",
                            }}
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span>{t("Still learning — Repeat soon", "Chưa thuộc — Ôn lại sớm")}</span>
                          </button>

                          <button
                            type="button"
                            disabled={submittingMastered}
                            onClick={() => void handleReviewMastered(current)}
                            className="btn-accent flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-[13.5px] font-bold shadow-sm transition hover:scale-[1.01] disabled:opacity-60"
                          >
                            {submittingMastered ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            <span>{t("Mastered — Schedule FSRS", "Đã thuộc — Lên lịch FSRS")}</span>
                          </button>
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
                onClick={() => setNotebookMode("list")}
                className="btn-accent inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold"
              >
                <BookMarked className="h-4 w-4" />
                <span>{t("Back to Notebook", "Về lại Sổ tay")}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {space === "notebook" && notebookMode === "game" && (
        <VocabGameArcade
          t={t}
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
    </div>
  );
}
