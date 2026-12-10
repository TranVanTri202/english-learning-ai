"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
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
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  TopicIllustration,
  TrackIllustration,
} from "@/components/vocab-illustrations";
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

  // Two completely separated spaces: "library" (4 Tracks -> Topics -> Study) vs "notebook" (My Notebook + Notebook Review)
  const [space, setSpace] = useState<"library" | "notebook">("library");

  // Library navigation state
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [topicViewMode, setTopicViewMode] = useState<"cards" | "flashcard">("flashcard");
  const [topicCardIdx, setTopicCardIdx] = useState(0);
  const [topicCardFlipped, setTopicCardFlipped] = useState(true);
  const [wordRatings, setWordRatings] = useState<Record<string, "forgot" | "learning" | "known">>({});

  // Notebook state
  const [notebookMode, setNotebookMode] = useState<"list" | "review">("list");
  const [search, setSearch] = useState("");
  const [quickTerm, setQuickTerm] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; term: string } | null>(null);

  // Notebook Review session state
  const [reviewQueue, setReviewQueue] = useState<UserVocabularyItemDto[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewFlipped, setReviewFlipped] = useState(false);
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

  const filteredNotebookItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allNotebookItems;
    return allNotebookItems.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.viMeaning.toLowerCase().includes(q) ||
        (item.note ?? "").toLowerCase().includes(q),
    );
  }, [allNotebookItems, search]);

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
    setRemovedCount(0);
    setKeptCount(0);
    setNotebookMode("review");
  };

  const handleReviewMasteredAndDelete = async (item: UserVocabularyItemDto) => {
    try {
      await deleteMutation.mutateAsync(item.id);
      setRemovedCount((c) => c + 1);
      onToast(
        t(
          `Mastered & removed "${item.term}" from Notebook`,
          `Đã thuộc & xóa "${item.term}" khỏi Sổ tay`,
        ),
      );
      setReviewFlipped(false);
      setReviewIdx((i) => i + 1);
    } catch {
      onToast(t("Could not remove word", "Không xóa được từ, thử lại nhé"));
    }
  };

  const handleReviewKeep = () => {
    setKeptCount((c) => c + 1);
    setReviewFlipped(false);
    setReviewIdx((i) => i + 1);
  };

  const openTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setTopicViewMode("flashcard");
    setTopicCardIdx(0);
    setTopicCardFlipped(true);
  };

  const rateTopicWord = (term: string, rating: "forgot" | "learning" | "known", total: number) => {
    setWordRatings((prev) => ({ ...prev, [term]: rating }));
    if (topicCardIdx < total - 1) {
      setTopicCardIdx((i) => i + 1);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Editorial Header + Clean 2-Space Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-[30px]">
            {space === "library"
              ? t("Vocabulary Library", "Kho từ vựng theo lộ trình")
              : t("My Vocabulary Notebook", "Sổ tay từ vựng của tôi")}
          </h1>
          <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
            {space === "library"
              ? t(
                  "Choose a track, explore visual topics, and save words you want to remember.",
                  "Chọn kho học phù hợp, khám phá từng chủ đề có minh họa và lưu từ cần nhớ vào sổ tay.",
                )
              : t(
                  "Review words you saved. Mastered a word? Remove it cleanly from your notebook.",
                  "Ôn riêng những từ bạn đã lưu. Thuộc rồi thì xóa gọn khỏi sổ tay, chưa thuộc thì giữ lại ôn tiếp.",
                )}
          </p>
        </div>

        {/* Distinct Segmented Switcher: Kho từ vựng vs Sổ tay */}
        <div
          className="inline-flex shrink-0 self-start rounded-2xl border p-1.5 sm:self-auto"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => setSpace("library")}
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-bold transition-all"
            style={
              space === "library"
                ? {
                    backgroundColor: "var(--brand-primary-action)",
                    color: "#ffffff",
                  }
                : { color: "var(--text-secondary)" }
            }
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
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-bold transition-all"
            style={
              space === "notebook"
                ? {
                    backgroundColor: "var(--brand-primary-action)",
                    color: "#ffffff",
                  }
                : { color: "var(--text-secondary)" }
            }
          >
            <BookMarked className="h-4 w-4" />
            <span>{t("My Notebook", "Sổ tay")}</span>
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
              style={
                space === "notebook"
                  ? { backgroundColor: "rgba(255,255,255,0.22)", color: "#ffffff" }
                  : {
                      backgroundColor: "var(--bg-canvas)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              {allNotebookItems.length}
            </span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SPACE 1: VOCABULARY LIBRARY (4 Tracks -> Topics -> Visual Words)  */}
      {/* ================================================================= */}
      {space === "library" && (
        <>
          {/* LEVEL 1: 4 Illustrated Track Cards */}
          {!selectedTrack && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {VOCAB_TRACKS.map((track) => {
                const totalWords = track.topics.reduce((acc, tp) => acc + tp.words.length, 0);
                const savedInTrack = track.topics.reduce(
                  (acc, tp) =>
                    acc + tp.words.filter((w) => savedTermsSet.has(w.term.toLowerCase())).length,
                  0,
                );

                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setSelectedTrackId(track.id);
                      setSelectedTopicId(null);
                    }}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2.5">
                        <span
                          className="inline-block rounded-full px-3 py-1 text-[11px] font-bold tracking-wide"
                          style={{
                            backgroundColor: track.softBg,
                            color: track.accentColor,
                          }}
                        >
                          {track.badge}
                        </span>
                        <h2 className="text-xl font-extrabold tracking-tight">
                          {t(track.titleEn, track.titleVi)}
                        </h2>
                        <p
                          className="text-[13px] leading-relaxed"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {t(track.descriptionEn, track.descriptionVi)}
                        </p>
                      </div>

                      <div className="shrink-0 transition-transform duration-300 group-hover:scale-105">
                        <TrackIllustration id={track.id} className="h-24 w-24 sm:h-28 sm:w-28" />
                      </div>
                    </div>

                    <div
                      className="mt-5 flex items-center justify-between border-t pt-4 text-[12.5px]"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div className="flex items-center gap-3" style={{ color: "var(--text-muted)" }}>
                        <span className="font-semibold">
                          {track.topics.length} {t("topics", "chủ đề")}
                        </span>
                        <span>·</span>
                        <span>
                          {totalWords} {t("words", "từ vựng")}
                        </span>
                        {savedInTrack > 0 && (
                          <>
                            <span>·</span>
                            <span style={{ color: track.accentColor }} className="font-semibold">
                              {savedInTrack} {t("in notebook", "đã lưu")}
                            </span>
                          </>
                        )}
                      </div>

                      <span
                        className="inline-flex items-center gap-1 font-bold transition-transform group-hover:translate-x-0.5"
                        style={{ color: track.accentColor }}
                      >
                        {t("Explore", "Vào học")}
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* LEVEL 2: Topics inside Selected Track */}
          {selectedTrack && !selectedTopic && (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => setSelectedTrackId(null)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-colors hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-secondary)",
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t("All Tracks", "Quay lại chọn kho")}</span>
              </button>

              {/* Track Hero Banner */}
              <div
                className="flex flex-col items-start justify-between gap-4 rounded-3xl border p-6 sm:flex-row sm:items-center"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="space-y-1.5">
                  <span
                    className="inline-block rounded-full px-3 py-1 text-[11px] font-bold"
                    style={{
                      backgroundColor: selectedTrack.softBg,
                      color: selectedTrack.accentColor,
                    }}
                  >
                    {selectedTrack.badge}
                  </span>
                  <h2 className="text-2xl font-extrabold tracking-tight">
                    {t(selectedTrack.titleEn, selectedTrack.titleVi)}
                  </h2>
                  <p className="max-w-xl text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                    {t(selectedTrack.descriptionEn, selectedTrack.descriptionVi)}
                  </p>
                </div>
                <TrackIllustration id={selectedTrack.id} className="h-24 w-24 shrink-0" />
              </div>

              {/* Topics Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {selectedTrack.topics.map((topic) => {
                  const savedCount = topic.words.filter((w) =>
                    savedTermsSet.has(w.term.toLowerCase()),
                  ).length;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => openTopic(topic.id)}
                      className="group flex items-center gap-4 rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                        <TopicIllustration id={topic.illustration} className="h-16 w-16" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-[16px] font-bold">
                            {t(topic.titleEn, topic.titleVi)}
                          </h3>
                          <ChevronRight
                            className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                            style={{ color: "var(--text-muted)" }}
                          />
                        </div>
                        <p
                          className="line-clamp-2 text-[12.5px]"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {t(topic.subtitleEn, topic.subtitleVi)}
                        </p>
                        <div className="flex items-center gap-2 pt-1 text-[11.5px] font-semibold">
                          <span style={{ color: "var(--text-muted)" }}>
                            {topic.words.length} {t("words", "từ")}
                          </span>
                          {savedCount > 0 && (
                            <span style={{ color: selectedTrack.accentColor }}>
                              · {savedCount}/{topic.words.length} {t("saved", "đã lưu sổ tay")}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* LEVEL 3: Studying Words Inside Selected Topic */}
          {selectedTrack && selectedTopic && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTopicId(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-colors hover:opacity-80"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t(selectedTrack.titleEn, selectedTrack.titleVi)}</span>
                </button>

                {/* View Mode Toggle: Illustrated Cards vs Flip Flashcards */}
                <div
                  className="inline-flex rounded-xl border p-1"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setTopicViewMode("cards")}
                    className="rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors"
                    style={
                      topicViewMode === "cards"
                        ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                        : { color: "var(--text-secondary)" }
                    }
                  >
                    {t("Word Cards", "Danh sách thẻ")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTopicViewMode("flashcard");
                      setTopicCardIdx(0);
                      setTopicCardFlipped(false);
                    }}
                    className="rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors"
                    style={
                      topicViewMode === "flashcard"
                        ? { backgroundColor: "var(--brand-primary-action)", color: "#ffffff" }
                        : { color: "var(--text-secondary)" }
                    }
                  >
                    {t("Flashcard Mode", "Lật thẻ học nhanh")}
                  </button>
                </div>
              </div>

              {/* Topic Banner */}
              <div
                className="flex items-center gap-4 rounded-2xl border p-5"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <TopicIllustration id={selectedTopic.illustration} className="h-14 w-14 shrink-0" />
                <div>
                  <h2 className="text-lg font-extrabold">
                    {t(selectedTopic.titleEn, selectedTopic.titleVi)}
                  </h2>
                  <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    {t(selectedTopic.subtitleEn, selectedTopic.subtitleVi)} ·{" "}
                    {selectedTopic.words.length} {t("words", "từ vựng")}
                  </p>
                </div>
              </div>

              {/* Mode A: Illustrated Word Cards Grid */}
              {topicViewMode === "cards" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {selectedTopic.words.map((word) => {
                    const isSaved = savedTermsSet.has(word.term.toLowerCase());
                    const isSavingThis =
                      saveWordMutation.isPending &&
                      saveWordMutation.variables?.term === word.term;

                    return (
                      <div
                        key={word.term}
                        className="flex flex-col justify-between rounded-2xl border p-5 transition-shadow hover:shadow-md"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <TopicIllustration
                                id={selectedTopic.illustration}
                                className="h-11 w-11 shrink-0"
                              />
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[17px] font-extrabold">{word.term}</span>
                                  <span
                                    className="rounded-md px-1.5 py-0.5 text-[10.5px] font-bold uppercase"
                                    style={{
                                      backgroundColor: selectedTrack.softBg,
                                      color: selectedTrack.accentColor,
                                    }}
                                  >
                                    {word.pos} · {word.cefr}
                                  </span>
                                </div>
                                <div className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                                  {word.ipa}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => speakText(word.term)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors hover:opacity-80"
                              style={{
                                backgroundColor: "var(--bg-canvas)",
                                borderColor: "var(--border-subtle)",
                                color: "var(--brand-primary)",
                              }}
                              title={t("Listen", "Nghe phát âm")}
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="text-[14.5px] font-bold">{word.meaningVi}</div>

                          <div
                            className="rounded-xl p-3 text-[12.5px] leading-relaxed"
                            style={{ backgroundColor: "var(--bg-canvas)" }}
                          >
                            <div className="font-medium">&ldquo;{word.exampleEn}&rdquo;</div>
                            <div className="mt-0.5" style={{ color: "var(--text-muted)" }}>
                              {word.exampleVi}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex justify-end">
                          {isSaved ? (
                            <span
                              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold"
                              style={{
                                backgroundColor: "rgba(107, 157, 137, 0.14)",
                                color: "var(--brand-primary)",
                              }}
                            >
                              <Check className="h-4 w-4" />
                              {t("Saved in Notebook", "Đã lưu trong Sổ tay")}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isSavingThis}
                              onClick={() => saveWordMutation.mutate(word)}
                              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[12.5px] font-bold transition-colors hover:opacity-90 disabled:opacity-60"
                              style={{
                                backgroundColor: "var(--bg-canvas)",
                                borderColor: "var(--border-subtle)",
                                color: "var(--text-primary)",
                              }}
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

              {/* Mode B: 3-Column Interactive Flashcard Studio (Matches Reference Screenshot) */}
              {topicViewMode === "flashcard" && selectedTopic.words[topicCardIdx] && (() => {
                const word = selectedTopic.words[topicCardIdx];
                const isSaved = savedTermsSet.has(word.term.toLowerCase());
                const total = selectedTopic.words.length;
                const knownCount = selectedTopic.words.filter((w) => wordRatings[w.term] === "known").length;
                const learningCount = selectedTopic.words.filter((w) => wordRatings[w.term] === "learning").length;
                const forgotCount = total - knownCount - learningCount;
                const pct = Math.round(((knownCount + learningCount * 0.5) / Math.max(1, total)) * 100);
                const donutR = 24;
                const donutC = 2 * Math.PI * donutR;
                const donutOffset = donutC * (1 - pct / 100);

                return (
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                    {/* Left Mini Nav (2 cols) */}
                    <aside className="luma-card p-4 lg:col-span-2 space-y-2 hidden lg:block">
                      <div className="px-2 pb-2 text-[14px] font-extrabold flex items-center gap-2">
                        <BookOpen className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                        <span>{t("Vocabulary", "Từ vựng")}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTopicViewMode("flashcard")}
                        className="w-full rounded-xl px-3 py-2 text-left text-[12.5px] font-bold"
                        style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                      >
                        {t("Flashcards", "Học Flashcard")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTopicViewMode("cards")}
                        className="w-full rounded-xl px-3 py-2 text-left text-[12.5px] font-semibold transition hover:opacity-80"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {t("Word List", "Danh sách từ")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSpace("notebook");
                          setNotebookMode("list");
                        }}
                        className="w-full rounded-xl px-3 py-2 text-left text-[12.5px] font-semibold transition hover:opacity-80"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {t("Notebook", "Sổ tay từ vựng")}
                      </button>
                      <button
                        type="button"
                        onClick={onStartReview}
                        className="w-full rounded-xl px-3 py-2 text-left text-[12.5px] font-semibold transition hover:opacity-80"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {t("Spaced Review", "Ôn tập FSRS")}
                      </button>
                    </aside>

                    {/* Center Flashcard Stage (7 cols) */}
                    <div className="lg:col-span-7 space-y-4">
                      {/* Progress strip */}
                      <div className="luma-card px-5 py-3.5 flex items-center gap-4">
                        <span className="text-[12.5px] font-bold shrink-0">
                          {t("Progress", "Tiến độ học")}
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(8, pct)}%`, backgroundColor: "var(--brand-primary)" }}
                          />
                        </div>
                        <span className="text-[12px] font-bold shrink-0" style={{ color: "var(--text-muted)" }}>
                          {knownCount}/{total} ({pct}%)
                        </span>
                      </div>

                      {/* Card + Prev/Next Arrows */}
                      <div className="relative flex items-center gap-3">
                        <button
                          type="button"
                          disabled={topicCardIdx === 0}
                          onClick={() => setTopicCardIdx((i) => Math.max(0, i - 1))}
                          className="glass-pill hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold disabled:opacity-35"
                        >
                          ‹
                        </button>

                        <div
                          onClick={() => setTopicCardFlipped((v) => !v)}
                          className="luma-card flex-1 cursor-pointer p-7 sm:p-9 text-center space-y-5"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="rounded-lg px-2.5 py-1 text-[11.5px] font-bold"
                              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                            >
                              {word.pos} · {word.cefr}
                            </span>

                            {isSaved ? (
                              <span
                                className="inline-flex items-center gap-1 rounded-xl px-3 py-1 text-[12px] font-bold"
                                style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                              >
                                <Check className="h-3.5 w-3.5" />
                                {t("Saved", "Đã lưu Sổ tay")}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  saveWordMutation.mutate(word);
                                }}
                                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold transition hover:opacity-85"
                              >
                                <BookMarked className="h-3.5 w-3.5" />
                                <span>{t("Save to Notebook", "Lưu vào Sổ tay")}</span>
                              </button>
                            )}
                          </div>

                          <div className="space-y-1.5 pt-2">
                            <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                              {word.term}
                            </div>
                            <div className="text-[14.5px]" style={{ color: "var(--text-muted)" }}>
                              {word.ipa}
                            </div>
                          </div>

                          <div className="flex justify-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakText(word.term);
                              }}
                              className="flex h-11 w-11 items-center justify-center rounded-full transition hover:scale-105"
                              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                              title={t("Listen", "Nghe phát âm")}
                            >
                              <Volume2 className="h-5 w-5" />
                            </button>
                          </div>

                          {topicCardFlipped && (
                            <div className="space-y-3 pt-2">
                              <div
                                className="rounded-2xl px-4 py-3 text-[16px] font-extrabold"
                                style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                              >
                                {word.meaningVi}
                              </div>
                              <div
                                className="rounded-2xl p-3.5 text-[13px] leading-relaxed"
                                style={{ backgroundColor: "var(--bg-elevated)" }}
                              >
                                <div className="font-semibold">&ldquo;{word.exampleEn}&rdquo;</div>
                                <div className="mt-1 text-[12px]" style={{ color: "var(--text-muted)" }}>
                                  {word.exampleVi}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={topicCardIdx >= total - 1}
                          onClick={() => setTopicCardIdx((i) => Math.min(total - 1, i + 1))}
                          className="glass-pill hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold disabled:opacity-35"
                        >
                          ›
                        </button>
                      </div>

                      {/* 3 Self-Rating Pills: Chưa nhớ / Đang nhớ / Đã nhớ */}
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <span className="glass-pill rounded-xl px-3 py-2 text-[12px] font-bold">
                          {topicCardIdx + 1}/{total}
                        </span>
                        <button
                          type="button"
                          onClick={() => rateTopicWord(word.term, "forgot", total)}
                          className="rounded-xl px-4 py-2 text-[13px] font-bold transition hover:opacity-90"
                          style={{ backgroundColor: "var(--status-error-soft)", color: "var(--status-error-text)" }}
                        >
                          ✕ {t("Forgot", "Chưa nhớ")}
                        </button>
                        <button
                          type="button"
                          onClick={() => rateTopicWord(word.term, "learning", total)}
                          className="rounded-xl px-4 py-2 text-[13px] font-bold transition hover:opacity-90"
                          style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}
                        >
                          ~ {t("Learning", "Đang nhớ")}
                        </button>
                        <button
                          type="button"
                          onClick={() => rateTopicWord(word.term, "known", total)}
                          className="rounded-xl px-4 py-2 text-[13px] font-bold transition hover:opacity-90"
                          style={{ backgroundColor: "var(--status-success-soft)", color: "var(--status-success-text)" }}
                        >
                          ✓ {t("Known", "Đã nhớ")}
                        </button>
                      </div>
                    </div>

                    {/* Right Stats & AI Tip (3 cols) */}
                    <aside className="space-y-4 lg:col-span-3">
                      <div className="luma-card p-5 space-y-4">
                        <div className="text-[14px] font-extrabold">{t("Topic Progress", "Tiến độ chủ đề")}</div>
                        <div className="flex items-center gap-4">
                          <div className="relative h-16 w-16 shrink-0">
                            <svg viewBox="0 0 60 60" className="h-16 w-16 -rotate-90">
                              <circle cx="30" cy="30" r={donutR} fill="none" stroke="var(--border-subtle)" strokeWidth="5" />
                              <circle
                                cx="30"
                                cy="30"
                                r={donutR}
                                fill="none"
                                stroke="var(--brand-primary)"
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeDasharray={donutC}
                                strokeDashoffset={donutOffset}
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center text-[13px] font-extrabold">
                              {pct}%
                            </div>
                          </div>
                          <div className="space-y-1 text-[12px]">
                            <div style={{ color: "var(--status-success-text)" }} className="font-semibold">
                              ✓ {t("Known", "Đã nhớ")}: {knownCount}
                            </div>
                            <div style={{ color: "var(--accent-warm-text)" }} className="font-semibold">
                              ~ {t("Learning", "Đang nhớ")}: {learningCount}
                            </div>
                            <div style={{ color: "var(--status-error-text)" }} className="font-semibold">
                              ✕ {t("Remaining", "Chưa nhớ")}: {forgotCount}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="luma-card p-5 space-y-2.5">
                        <div className="flex items-center gap-1.5 text-[13.5px] font-extrabold">
                          <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                          <span>{t("AI Study Tip", "Gợi ý từ AI")}</span>
                        </div>
                        <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            `Practice saying "${word.term}" out loud in the example sentence to lock in pronunciation & context.`,
                            `Hãy đọc to từ "${word.term}" trong câu ví dụ để nhớ luôn cả phát âm lẫn ngữ cảnh sử dụng thực tế.`,
                          )}
                        </p>
                      </div>
                    </aside>
                  </div>
                );
              })()}
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* SPACE 2: MY NOTEBOOK (Completely Separated + Notebook Review)     */}
      {/* ================================================================= */}
      {space === "notebook" && notebookMode === "list" && (
        <div className="space-y-5">
          {/* Notebook Action Banner */}
          <div
            className="flex flex-col items-start justify-between gap-4 rounded-3xl border p-6 sm:flex-row sm:items-center"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="space-y-1">
              <div className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--brand-primary)" }}>
                {t("Personal Notebook", "Sổ tay cá nhân")}
              </div>
              <h2 className="text-xl font-extrabold">
                {allNotebookItems.length} {t("words waiting to be mastered", "từ đang chờ bạn chinh phục")}
              </h2>
              <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Practice your notebook cards — delete words once you've mastered them.",
                  "Ôn riêng các từ trong sổ tay — từ nào thuộc rồi bấm xóa khỏi sổ tay cho gọn.",
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={startNotebookReview}
                disabled={allNotebookItems.length === 0}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                style={{ backgroundColor: "var(--brand-primary-action)" }}
              >
                <Sparkles className="h-4 w-4" />
                <span>{t("Review Notebook", "Ôn tập Sổ tay")}</span>
              </button>

              <button
                type="button"
                onClick={onStartReview}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-[13px] font-semibold transition hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <Layers className="h-4 w-4" />
                <span>{t("FSRS Review", "Ôn FSRS")}</span>
              </button>
            </div>
          </div>

          {/* Quick Add + Search Row */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <form onSubmit={handleQuickAdd} className="flex gap-2">
              <input
                type="text"
                value={quickTerm}
                onChange={(e) => setQuickTerm(e.target.value)}
                placeholder={t("Quick add a new English word...", "Thêm nhanh từ tiếng Anh mới...")}
                className="flex-1 rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none focus:border-[var(--brand-primary)]"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              />
              <button
                type="submit"
                disabled={quickAddMutation.isPending || !quickTerm.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold text-white disabled:opacity-50"
                style={{ backgroundColor: "var(--brand-primary-action)" }}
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
                className="w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-[13.5px] outline-none focus:border-[var(--brand-primary)]"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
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
                <TrackIllustration id="common" className="h-20 w-20" />
              </div>
              <h3 className="text-lg font-bold">
                {search.trim()
                  ? t("No matching words found", "Không tìm thấy từ phù hợp")
                  : t("Your notebook is clean & empty", "Sổ tay của bạn đang trống")}
              </h3>
              <p className="mx-auto max-w-md text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Browse the Vocabulary Library to save words from TOEIC, IELTS, Common, or Communication tracks.",
                  "Ghé qua Kho từ vựng để lưu những từ hay từ TOEIC, IELTS, Thông dụng hoặc Giao tiếp vào đây nhé.",
                )}
              </p>
              {!search.trim() && (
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
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {filteredNotebookItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border p-4.5 transition-shadow hover:shadow-sm"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[16.5px] font-extrabold">{item.term}</span>
                          {item.partOfSpeech && (
                            <span
                              className="rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold"
                              style={{
                                backgroundColor: "var(--bg-canvas)",
                                color: "var(--text-muted)",
                              }}
                            >
                              {item.partOfSpeech}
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
                          className="rounded-lg p-2 transition hover:opacity-80"
                          style={{ color: "var(--brand-primary)" }}
                          title={t("Listen", "Nghe phát âm")}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete({ id: item.id, term: item.term })}
                          className="rounded-lg p-2 transition hover:bg-rose-500/10 hover:text-rose-500"
                          style={{ color: "var(--text-muted)" }}
                          title={t("Remove from Notebook", "Xóa khỏi Sổ tay")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-[14px] font-semibold">{item.viMeaning}</div>

                    {item.enDefinition && (
                      <p
                        className="rounded-xl p-2.5 text-[12.5px] italic"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {item.enDefinition}
                      </p>
                    )}

                    {/* Inline personal note */}
                    {editingNoteId === item.id ? (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder={t("Add personal note...", "Ghi chú riêng cho từ này...")}
                          className="flex-1 rounded-lg border px-2.5 py-1.5 text-[12.5px] outline-none"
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
      {/* SPACE 2B: DEDICATED NOTEBOOK REVIEW (Mastered -> Delete / Keep)   */}
      {/* ================================================================= */}
      {space === "notebook" && notebookMode === "review" && (
        <div className="mx-auto max-w-xl space-y-5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setNotebookMode("list")}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold"
              style={{
                backgroundColor: "var(--bg-surface)",
                color: "var(--text-secondary)",
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t("Back to Notebook", "Quay lại Sổ tay")}</span>
            </button>

            <span className="text-[13px] font-bold" style={{ color: "var(--text-muted)" }}>
              {Math.min(reviewIdx + 1, reviewQueue.length)} / {reviewQueue.length}
            </span>
          </div>

          {reviewIdx < reviewQueue.length ? (
            (() => {
              const current = reviewQueue[reviewIdx];
              return (
                <div className="space-y-4">
                  {/* Progress Bar */}
                  <div
                    className="h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--bg-surface)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${((reviewIdx + 1) / reviewQueue.length) * 100}%`,
                        backgroundColor: "var(--brand-primary)",
                      }}
                    />
                  </div>

                  {/* Review Card */}
                  <div
                    onClick={() => setReviewFlipped(true)}
                    className="cursor-pointer rounded-3xl border p-8 text-center transition-all hover:shadow-lg"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="text-3xl font-extrabold tracking-tight">{current.term}</div>
                    {current.ipa && (
                      <div className="mt-1 text-[14px]" style={{ color: "var(--text-muted)" }}>
                        {current.ipa}
                        {current.partOfSpeech ? ` · ${current.partOfSpeech}` : ""}
                      </div>
                    )}

                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakText(current.term);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12.5px] font-semibold"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <Volume2 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                        <span>{t("Listen", "Nghe phát âm")}</span>
                      </button>
                    </div>

                    {reviewFlipped ? (
                      <div
                        className="mt-6 space-y-2.5 border-t pt-5"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <div className="text-xl font-extrabold" style={{ color: "var(--brand-primary)" }}>
                          {current.viMeaning}
                        </div>
                        {current.enDefinition && (
                          <p className="text-[13.5px] italic" style={{ color: "var(--text-secondary)" }}>
                            {current.enDefinition}
                          </p>
                        )}
                        {current.note && (
                          <div
                            className="inline-block rounded-xl px-3 py-1.5 text-[12.5px]"
                            style={{
                              backgroundColor: "var(--bg-canvas)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            📝 {current.note}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-7">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-[13px] font-bold"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          {t("Tap to reveal meaning", "Chạm để lật xem nghĩa")}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Two Clear Actions: Keep vs Mastered & Remove */}
                  {reviewFlipped && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handleReviewKeep}
                        className="flex items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-[13.5px] font-bold transition hover:opacity-85"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>{t("Still learning — Keep", "Chưa thuộc — Giữ lại")}</span>
                      </button>

                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => void handleReviewMasteredAndDelete(current)}
                        className="flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-[13.5px] font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                        style={{ backgroundColor: "var(--brand-primary-action)" }}
                      >
                        {deleteMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        <span>
                          {t("Mastered — Remove", "Đã thuộc — Xóa khỏi sổ tay")}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            /* Session Complete Summary */
            <div
              className="rounded-3xl border p-8 text-center space-y-4"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="mx-auto flex justify-center">
                <TrackIllustration id="toeic" className="h-24 w-24" />
              </div>
              <h3 className="text-2xl font-extrabold">
                {t("Notebook Review Complete!", "Hoàn thành phiên ôn Sổ tay!")}
              </h3>
              <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  `You mastered & removed ${removedCount} word(s) and kept ${keptCount} word(s) for next time.`,
                  `Bạn đã thuộc và xóa gọn ${removedCount} từ khỏi sổ tay, giữ lại ${keptCount} từ để ôn tiếp lần sau.`,
                )}
              </p>
              <button
                type="button"
                onClick={() => setNotebookMode("list")}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold text-white"
                style={{ backgroundColor: "var(--brand-primary-action)" }}
              >
                <BookMarked className="h-4 w-4" />
                <span>{t("Back to Notebook", "Về lại Sổ tay")}</span>
              </button>
            </div>
          )}
        </div>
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
