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
import { TopicIllustration } from "@/components/vocab-illustrations";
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

  const TRACK_IMAGE_MAP: Record<string, string> = {
    toeic: "/illustrations/vocab-toeic.jpg",
    ielts: "/illustrations/vocab-ielts.jpg",
    common: "/illustrations/vocab-common.jpg",
    communication: "/illustrations/vocab-comm.jpg",
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Editorial Header + Aa Books 3D Hero + Clean 2-Space Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}
            >
              <BookOpen className="h-4.5 w-4.5" />
            </span>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-[30px]">
              {space === "library"
                ? t("Vocabulary Library", "Kho từ vựng")
                : t("My Vocabulary Notebook", "Sổ tay từ vựng của tôi")}
            </h1>
          </div>
          <p className="max-w-xl text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {space === "library"
              ? t(
                  "Learn vocabulary with structured roadmaps, flashcards, audio, and AI smart review.",
                  "Học từ vựng theo lộ trình bài bản, phù hợp với mục tiêu của bạn. Luyện tập đa dạng với flashcard, nghe – viết và ôn tập thông minh cùng AI.",
                )
              : t(
                  "Review words you saved. Mastered a word? Remove it cleanly from your notebook.",
                  "Ôn riêng những từ bạn đã lưu. Thuộc rồi thì xóa gọn khỏi sổ tay, chưa thuộc thì giữ lại ôn tiếp.",
                )}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {space === "library" && !selectedTrack && (
            <img
              src="/illustrations/vocab-hero-books.jpg"
              alt="Kho từ vựng Luma AI"
              className="hidden xl:block h-28 w-52 object-cover mix-blend-multiply dark:mix-blend-normal [mask-image:radial-gradient(ellipse_78%_78%_at_50%_50%,black_58%,transparent_100%)] shrink-0"
            />
          )}

          {/* Distinct Segmented Switcher: Kho từ vựng vs Sổ tay */}
          <div
            className="inline-flex shrink-0 self-start rounded-2xl border p-1.5 lg:self-auto"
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
      </div>

      {/* ================================================================= */}
      {/* SPACE 1: VOCABULARY LIBRARY (4 Tracks -> Topics -> Visual Words)  */}
      {/* ================================================================= */}
      {space === "library" && (
        <>
          {/* LEVEL 1: 4 Illustrated Track Cards (Exact Match: Left Art Box + Progress Bar + Tiếp tục Button) */}
          {!selectedTrack && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 page-enter">
              {VOCAB_TRACKS.map((track) => {
                const totalWords = track.topics.reduce((acc, tp) => acc + tp.words.length, 0);
                const savedInTrack = track.topics.reduce(
                  (acc, tp) =>
                    acc + tp.words.filter((w) => savedTermsSet.has(w.term.toLowerCase())).length,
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
                          {t("Saved", "Đã lưu")} {savedInTrack} {t("words", "từ")} ({pct}%)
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
          )}

          {/* LEVEL 2: Track Detail + Left Sidebar + Horizontal Topic Rows (Exact Match) */}
          {selectedTrack && !selectedTopic && (() => {
            const totalWords = selectedTrack.topics.reduce((acc, tp) => acc + tp.words.length, 0);
            const savedInTrack = selectedTrack.topics.reduce(
              (acc, tp) =>
                acc + tp.words.filter((w) => savedTermsSet.has(w.term.toLowerCase())).length,
              0,
            );
            const trackPct = Math.round((savedInTrack / Math.max(1, totalWords)) * 100);

            return (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start page-enter">
                {/* Left Mini Sidebar */}
                <aside className="luma-card p-4 lg:col-span-2 space-y-2 hidden lg:block">
                  <div className="px-2 pb-2 text-[14px] font-extrabold flex items-center gap-2">
                    <BookOpen className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                    <span>{t("Vocabulary", "Từ vựng")}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTrackId(null)}
                    className="w-full rounded-xl px-3 py-2 text-left text-[12.5px] font-semibold transition hover:opacity-80"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {t("All Tracks", "Kho từ vựng")}
                  </button>
                  <button
                    type="button"
                    className="w-full rounded-xl px-3 py-2 text-left text-[12.5px] font-bold"
                    style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                  >
                    {t("Topics", "Lộ trình học")}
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
                  <div className="pt-4">
                    <img
                      src="/illustrations/vocab-hero-books.jpg"
                      alt="Luma Vocabulary"
                      className="mx-auto h-24 w-full rounded-xl object-cover mix-blend-multiply dark:mix-blend-normal [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,black_62%,transparent_100%)]"
                    />
                  </div>
                </aside>

                {/* Main Content (10 cols) */}
                <div className="lg:col-span-10 space-y-5">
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
                          savedTermsSet.has(w.term.toLowerCase()),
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
                      <div className="pt-4">
                        <img
                          src="/illustrations/vocab-hero-books.jpg"
                          alt="Luma Vocabulary"
                          className="mx-auto h-24 w-full rounded-xl object-cover mix-blend-multiply dark:mix-blend-normal [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,black_62%,transparent_100%)]"
                        />
                      </div>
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

                      {/* Bottom Rating Bar: ← Trước | Chưa nhớ | Đang nhớ | Đã nhớ | Sau → */}
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          disabled={topicCardIdx === 0}
                          onClick={() => setTopicCardIdx((i) => Math.max(0, i - 1))}
                          className="glass-pill rounded-xl px-3.5 py-2 text-[12.5px] font-bold disabled:opacity-40"
                        >
                          ← {t("Prev", "Trước")}
                        </button>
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
                        <button
                          type="button"
                          disabled={topicCardIdx >= total - 1}
                          onClick={() => setTopicCardIdx((i) => Math.min(total - 1, i + 1))}
                          className="glass-pill rounded-xl px-3.5 py-2 text-[12.5px] font-bold disabled:opacity-40"
                        >
                          {t("Next", "Sau")} →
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
                <img
                  src="/illustrations/vocab-common.jpg"
                  alt="Sổ tay từ vựng"
                  className="h-24 w-24 rounded-2xl object-cover"
                />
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
