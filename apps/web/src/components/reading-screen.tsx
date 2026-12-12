"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type {
  CefrLevel,
  ReadingStoryDto,
  VocabularyLookupResponseDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { speakText, stopSpeech, type NeuralVoice } from "@/lib/speech";
import { VOICE_OPTIONS, useVoiceStore } from "@/stores/voice-store";

interface ReadingScreenProps {
  t: (en: string, vi: string) => string;
  defaultLevel?: CefrLevel;
  onToast?: (msg: string) => void;
}

const LEVELS: Array<CefrLevel | "ALL"> = ["ALL", "A1", "A2", "B1", "B2", "C1", "C2"];

export function ReadingScreen({ t, defaultLevel = "A2", onToast }: ReadingScreenProps) {
  const queryClient = useQueryClient();
  const [levelFilter, setLevelFilter] = useState<CefrLevel | "ALL">("ALL");
  const [selectedStory, setSelectedStory] = useState<ReadingStoryDto | null>(null);
  const [showAllVi, setShowAllVi] = useState(false);
  const [revealedParaVi, setRevealedParaVi] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [completedStoryIds, setCompletedStoryIds] = useState<Record<string, boolean>>({});
  const voice = useVoiceStore((s) => s.voice);
  const speechRate = useVoiceStore((s) => s.rate);
  const setVoice = useVoiceStore((s) => s.setVoice);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("luma_completed_stories");
      if (raw) {
        setCompletedStoryIds(JSON.parse(raw) as Record<string, boolean>);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const markStoryCompleted = (storyId: string) => {
    setCompletedStoryIds((prev) => {
      if (prev[storyId]) return prev;
      const next = { ...prev, [storyId]: true };
      try {
        window.localStorage.setItem("luma_completed_stories", JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const [isReadingAloud, setIsReadingAloud] = useState(false);

  // AI Story generator state
  const [genLevel, setGenLevel] = useState<CefrLevel>(defaultLevel);
  const [genTopic, setGenTopic] = useState("");

  // Word lookup & save modal state
  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [vocabTerm, setVocabTerm] = useState("");
  const [vocabLookup, setVocabLookup] = useState<VocabularyLookupResponseDto | null>(null);

  const storiesQuery = useQuery({
    queryKey: ["reading-stories"],
    queryFn: () => apiClient.listReadingStories(),
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      apiClient.generateReadingStory({
        cefrLevel: genLevel,
        topic: genTopic.trim() || undefined,
      }),
    onSuccess: (story) => {
      setGenTopic("");
      void queryClient.invalidateQueries({ queryKey: ["reading-stories"] });
      openStory(story);
      onToast?.(t("Created a new illustrated story!", "Đã tạo truyện mới kèm minh họa!"));
    },
    onError: (err) => {
      onToast?.(err instanceof Error ? err.message : t("Failed to create story", "Không tạo được truyện"));
    },
  });

  const lookupVocabMutation = useMutation({
    mutationFn: ({ term, originalSentence }: { term: string; originalSentence?: string }) =>
      apiClient.lookupVocabulary({ term, originalSentence }),
    onSuccess: (res) => {
      setVocabLookup(res);
    },
  });

  const saveVocabMutation = useMutation({
    mutationFn: () => {
      if (!vocabLookup) throw new Error("No word selected");
      return apiClient.saveVocabulary({ vocabularyItemId: vocabLookup.vocabularyItemId });
    },
    onSuccess: () => {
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

  const openStory = (story: ReadingStoryDto) => {
    stopSpeech();
    setIsReadingAloud(false);
    setSelectedStory(story);
    setShowAllVi(false);
    setRevealedParaVi({});
    setQuizAnswers({});
  };

  const openWordLookup = (rawWord: string, paragraphText: string) => {
    const cleaned = rawWord.replace(/^[^\w']+|[^\w']+$/g, "").trim();
    if (!cleaned) return;
    setVocabTerm(cleaned);
    setVocabLookup(null);
    setVocabModalOpen(true);
    lookupVocabMutation.mutate({ term: cleaned, originalSentence: paragraphText });
  };

  const handleGenerateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (generateMutation.isPending) return;
    generateMutation.mutate();
  };

  const stories = storiesQuery.data ?? [];
  const filteredStories =
    levelFilter === "ALL" ? stories : stories.filter((s) => s.cefrLevel === levelFilter);

  // STORY READER VIEW
  if (selectedStory) {
    const answeredCount = Object.keys(quizAnswers).length;
    const correctCount = selectedStory.questions.filter(
      (q, i) => quizAnswers[i] === q.correctIndex,
    ).length;

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setIsReadingAloud(false);
              setSelectedStory(null);
            }}
            className="px-3.5 py-2 rounded-xl border text-[13px] font-semibold inline-flex items-center gap-1.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t("All Stories", "Danh sách truyện")}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value as NeuralVoice)}
              className="px-2.5 py-2 rounded-xl border text-[12.5px] font-medium"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              aria-label="Voice"
            >
              {VOICE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.name} ({opt.accent} · {opt.gender === "female" ? t("F", "Nữ") : t("M", "Nam")})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                if (isReadingAloud) {
                  stopSpeech();
                  setIsReadingAloud(false);
                } else {
                  setIsReadingAloud(true);
                  speakText(
                    selectedStory.paragraphs.map((p) => p.en).join(" "),
                    speechRate,
                    voice,
                    () => setIsReadingAloud(false),
                  );
                }
              }}
              className="px-3.5 py-2 rounded-xl border text-[13px] font-semibold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: isReadingAloud
                  ? "var(--accent-warm-soft)"
                  : "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: isReadingAloud ? "var(--accent-warm-text)" : "var(--brand-primary-text)",
              }}
            >
              <Volume2 className="w-4 h-4" />
              <span>
                {isReadingAloud
                  ? t("Stop", "Dừng đọc")
                  : t("Read Aloud", "Nghe đọc cả truyện")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowAllVi((v) => !v)}
              className="px-3.5 py-2 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: showAllVi
                  ? "var(--accent-lavender-soft)"
                  : "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                color: showAllVi ? "var(--accent-lavender-text)" : "var(--text-secondary)",
              }}
            >
              {showAllVi ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{showAllVi ? t("Hide Vietnamese", "Ẩn bản dịch") : t("Show Vietnamese", "Hiện bản dịch")}</span>
            </button>
          </div>
        </div>

        {/* Illustrated Story Hero */}
        <article className="luma-card overflow-hidden">
          <div className="relative aspect-[16/9] max-h-[340px] w-full bg-black overflow-hidden">
            <img
              src={selectedStory.imageUrl}
              alt={selectedStory.title}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 flex flex-col justify-end p-5 md:p-7"
              style={{
                background:
                  "linear-gradient(to top, rgba(20, 30, 26, 0.85) 0%, rgba(20, 30, 26, 0.2) 60%, transparent 100%)",
              }}
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11.5px] font-bold"
                  style={{
                    backgroundColor: "var(--brand-primary-action)",
                    color: "#FFFFFF",
                  }}
                >
                  {selectedStory.cefrLevel}
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium"
                  style={{ backgroundColor: "rgba(255,255,255,0.2)", color: "#FFFFFF" }}
                >
                  {selectedStory.topic} · {selectedStory.readingMinutes} {t("min read", "phút đọc")}
                </span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-white leading-snug">
                {selectedStory.title}
              </h1>
              <p className="text-[13.5px] text-white/85">{selectedStory.titleVi}</p>
            </div>
          </div>

          {/* Interactive Story Body */}
          <div className="p-5 md:p-8 space-y-6">
            <div
              className="text-[12.5px] px-3.5 py-2 rounded-xl inline-flex items-center gap-2"
              style={{
                backgroundColor: "var(--brand-primary-soft)",
                color: "var(--brand-primary-text)",
              }}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>
                {t(
                  "Tip: Click any English word to look up its meaning and save it to your flashcards.",
                  "Mẹo: Bấm vào bất kỳ từ tiếng Anh nào để tra nghĩa tức thì và lưu vào sổ tay ôn tập.",
                )}
              </span>
            </div>

            <div className="space-y-5">
              {selectedStory.paragraphs.map((para, pIdx) => {
                const showParaVi = showAllVi || Boolean(revealedParaVi[pIdx]);
                return (
                  <div
                    key={pIdx}
                    className="p-4 rounded-2xl border space-y-2.5"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[16.5px] leading-relaxed flex flex-wrap gap-x-1 gap-y-0.5">
                        {para.en.split(/\s+/).map((word, wIdx) => (
                          <span
                            key={`${pIdx}-${wIdx}`}
                            onClick={() => openWordLookup(word, para.en)}
                            className="cursor-pointer rounded px-0.5 hover:underline transition-colors"
                            title={t("Click to look up & save", "Bấm để tra nghĩa & lưu từ")}
                          >
                            {word}
                          </span>
                        ))}
                      </p>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setIsReadingAloud(false);
                            speakText(para.en, speechRate, voice);
                          }}
                          className="p-1.5 rounded-lg hover:opacity-80"
                          style={{ color: "var(--brand-primary-text)" }}
                          title={t("Listen to paragraph", "Nghe đoạn này")}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedParaVi((prev) => ({ ...prev, [pIdx]: !prev[pIdx] }))
                          }
                          className="p-1.5 rounded-lg hover:opacity-80"
                          style={{ color: "var(--text-muted)" }}
                          title={t("Toggle translation", "Xem/ẩn nghĩa đoạn này")}
                        >
                          {showParaVi ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {showParaVi && (
                      <p
                        className="text-[13.5px] leading-relaxed pt-2 border-t"
                        style={{
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {para.vi}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </article>

        {/* Quick Comprehension Quiz */}
        {selectedStory.questions.length > 0 && (
          <section className="luma-card p-5 md:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16.5px] font-bold">
                {t("Quick Comprehension Check", "Kiểm tra đọc hiểu nhanh")}
              </h2>
              <span className="text-[13px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
                {correctCount}/{selectedStory.questions.length} {t("correct", "câu đúng")}
              </span>
            </div>

            <div className="space-y-4">
              {selectedStory.questions.map((q, qIdx) => {
                const chosen = quizAnswers[qIdx];
                const isAnswered = chosen !== undefined;
                const isCorrect = chosen === q.correctIndex;
                return (
                  <div
                    key={qIdx}
                    className="p-4 rounded-2xl border space-y-2.5"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="font-semibold text-[14.5px]">
                      {qIdx + 1}. {q.question}
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isThisChosen = chosen === optIdx;
                        const isThisCorrect = optIdx === q.correctIndex;
                        let bg = "var(--bg-surface)";
                        let border = "var(--border-subtle)";
                        let fg = "var(--text-primary)";

                        if (isAnswered) {
                          if (isThisCorrect) {
                            bg = "var(--status-success-soft)";
                            border = "var(--status-success)";
                            fg = "var(--status-success-text)";
                          } else if (isThisChosen) {
                            bg = "var(--status-error-soft)";
                            border = "var(--status-error)";
                            fg = "var(--status-error-text)";
                          }
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              if (optIdx === q.correctIndex) {
                                playSuccessSound();
                              } else {
                                playErrorSound();
                              }
                              setQuizAnswers((prev) => {
                                const next = { ...prev, [qIdx]: optIdx };
                                if (
                                  selectedStory &&
                                  Object.keys(next).length >= selectedStory.questions.length
                                ) {
                                  markStoryCompleted(selectedStory.id);
                                }
                                return next;
                              });
                            }}
                            className="px-3.5 py-2.5 rounded-xl border text-left text-[13.5px] font-medium transition-colors"
                            style={{ backgroundColor: bg, borderColor: border, color: fg }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isAnswered && (
                      <div
                        className="text-[12.5px] pt-1 flex items-start gap-1.5"
                        style={{
                          color: isCorrect
                            ? "var(--status-success-text)"
                            : "var(--text-secondary)",
                        }}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{q.explanationVi}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {answeredCount === selectedStory.questions.length &&
              correctCount === selectedStory.questions.length && (
                <div
                  className="p-4 rounded-2xl text-center font-semibold text-[14px]"
                  style={{
                    backgroundColor: "var(--status-success-soft)",
                    color: "var(--status-success-text)",
                  }}
                >
                  {t(
                    "Awesome! You understood the entire story!",
                    "Tuyệt vời! Bạn đã hiểu trọn vẹn câu chuyện này!",
                  )}
                </div>
              )}
          </section>
        )}

        {/* Word Lookup & Save Modal */}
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
                      className="p-1.5 rounded-lg"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--brand-primary-text)",
                      }}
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
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {lookupVocabMutation.isPending ? (
                <div className="py-6 flex items-center justify-center gap-2 text-[13.5px]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("Looking up...", "Đang tra nghĩa...")}</span>
                </div>
              ) : vocabLookup ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl space-y-1" style={{ backgroundColor: "var(--bg-elevated)" }}>
                    <div className="text-[15px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
                      {vocabLookup.viMeaning}
                    </div>
                    <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                      {vocabLookup.enDefinition}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={saveVocabMutation.isPending || vocabLookup.alreadySaved}
                    onClick={() => saveVocabMutation.mutate()}
                    className="w-full py-2.5 px-4 rounded-xl font-semibold text-[13.5px] inline-flex items-center justify-center gap-2 disabled:opacity-60"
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
                      {vocabLookup.alreadySaved
                        ? t("Already in your vocabulary", "Đã có trong sổ tay")
                        : t("Add to Vocabulary List", "Thêm vào sổ tay từ vựng")}
                    </span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    );
  }

  // STORY LIBRARY VIEW
  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Level Filter + AI Story Generator */}
      <div className="luma-card p-4 md:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">
              {t("Illustrated English Stories", "Truyện đọc hiểu có minh họa")}
            </h2>
            <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
              {t(
                "Read stories by level, listen aloud, tap any word to save it, and test your understanding.",
                "Đọc truyện theo cấp độ A1–C2, nghe phát âm, chạm từ mới để lưu và làm trắc nghiệm nhanh.",
              )}
            </p>
          </div>

          <div className="flex flex-nowrap overflow-x-auto gap-1.5 shrink-0">
            {LEVELS.map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className="px-2.5 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-colors shrink-0"
                  style={{
                    backgroundColor: active ? "var(--brand-primary-action)" : "var(--bg-canvas)",
                    borderColor: active ? "var(--brand-primary-action)" : "var(--border-subtle)",
                    color: active ? "#FFFFFF" : "var(--text-secondary)",
                  }}
                >
                  {lvl === "ALL" ? t("All", "Tất cả") : lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Create Custom AI Story Bar */}
        <form
          onSubmit={handleGenerateSubmit}
          className="pt-3 border-t flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <select
            value={genLevel}
            onChange={(e) => setGenLevel(e.target.value as CefrLevel)}
            className="px-3 py-2 rounded-xl border text-[13px] font-semibold"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {(["A1", "A2", "B1", "B2", "C1", "C2"] as const).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={genTopic}
            onChange={(e) => setGenTopic(e.target.value)}
            placeholder={t(
              "Optional topic (e.g. A rainy day in Hanoi, Job interview...)",
              "Chủ đề tùy chọn (vd: Ngày mưa ở Hà Nội, Du lịch Nhật Bản...)",
            )}
            className="flex-1 px-3.5 py-2 rounded-xl border text-[13px] outline-none"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-subtle)",
            }}
          />
          <button
            type="submit"
            disabled={generateMutation.isPending}
            className="px-4 py-2 rounded-xl font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
            style={{
              backgroundColor: "var(--accent-lavender-action)",
              color: "#FFFFFF",
            }}
          >
            {generateMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{t("Create AI Story", "Tạo truyện AI")}</span>
          </button>
        </form>
      </div>

      {/* Story Cards Grid */}
      {storiesQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="luma-card h-64 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => openStory(story)}
              className="luma-card overflow-hidden text-left group transition-transform hover:-translate-y-1 flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-black overflow-hidden">
                <img
                  src={story.imageUrl}
                  alt={story.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span
                  className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: "rgba(20, 30, 26, 0.78)",
                    color: "#FFFFFF",
                  }}
                >
                  {story.cefrLevel}
                </span>
                {story.isGenerated && (
                  <span
                    className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1"
                    style={{
                      backgroundColor: "var(--accent-lavender-action)",
                      color: "#FFFFFF",
                    }}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>AI</span>
                  </span>
                )}
                {completedStoryIds[story.id] && (
                  <span
                    className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1"
                    style={{
                      backgroundColor: "var(--status-success)",
                      color: "#FFFFFF",
                    }}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{t("Completed", "Đã đọc")}</span>
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                    <span>{story.topic}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {story.readingMinutes}m
                    </span>
                  </div>
                  <h3 className="font-bold text-[15.5px] leading-snug line-clamp-1">
                    {story.title}
                  </h3>
                  <p className="text-[13px] line-clamp-1" style={{ color: "var(--text-secondary)" }}>
                    {story.titleVi}
                  </p>
                </div>

                <div
                  className="text-[12.5px] font-semibold pt-1 inline-flex items-center gap-1"
                  style={{ color: "var(--brand-primary-text)" }}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t("Read story", "Đọc truyện ngay")} →</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
