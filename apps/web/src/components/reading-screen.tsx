"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Minus,
  Play,
  Plus,
  Sparkles,
  Square,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import type {
  CefrLevel,
  ReadingStoryDto,
  VocabularyLookupResponseDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { speakText, stopSpeech, type NeuralVoice } from "@/lib/speech";
import { useGamificationStore } from "@/stores/gamification-store";
import { useUiStore } from "@/stores/ui-store";
import { VOICE_OPTIONS, useVoiceStore } from "@/stores/voice-store";

interface ReadingScreenProps {
  t: (en: string, vi: string) => string;
  defaultLevel?: CefrLevel;
  onToast?: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
}

const LEVELS: Array<CefrLevel | "ALL"> = ["ALL", "A1", "A2", "B1", "B2", "C1", "C2"];

const LEVEL_STYLES: Record<
  CefrLevel,
  { lightBg: string; darkBg: string; color: string; darkColor: string }
> = {
  A1: { lightBg: "#DCFCE7", darkBg: "rgba(34,197,94,0.22)", color: "#15803D", darkColor: "#4ADE80" },
  A2: { lightBg: "#D1FAE5", darkBg: "rgba(16,185,129,0.22)", color: "#047857", darkColor: "#34D399" },
  B1: { lightBg: "#E0E7FF", darkBg: "rgba(99,102,241,0.24)", color: "#4338CA", darkColor: "#A5B4FC" },
  B2: { lightBg: "#EDE9FE", darkBg: "rgba(139,92,246,0.24)", color: "#6D28D9", darkColor: "#C4B5FD" },
  C1: { lightBg: "#FEF3C7", darkBg: "rgba(245,158,11,0.22)", color: "#B45309", darkColor: "#FCD34D" },
  C2: { lightBg: "#FFE4E6", darkBg: "rgba(244,63,94,0.22)", color: "#BE123C", darkColor: "#FDA4AF" },
};

const QUICK_TOPICS = [
  { labelVi: "Đời sống hằng ngày", labelEn: "Daily life", value: "Daily life in a modern city" },
  { labelVi: "Công nghệ & AI", labelEn: "Tech & AI", value: "How AI is changing everyday work" },
  { labelVi: "Du lịch & Văn hóa", labelEn: "Travel & Culture", value: "A memorable trip to a coastal town" },
  { labelVi: "Công việc & Văn phòng", labelEn: "Work & Career", value: "Working remotely with an international team" },
  { labelVi: "Truyện ngắn truyền cảm hứng", labelEn: "Short Story", value: "A heartwarming short story about friendship" },
];

export function ReadingScreen({
  t,
  defaultLevel = "B1",
  onToast,
  onFocusModeChange,
}: ReadingScreenProps) {
  const queryClient = useQueryClient();
  const darkMode = useUiStore((s) => s.darkMode);
  const { recordCorrect, recordWrong } = useGamificationStore();

  const [levelFilter, setLevelFilter] = useState<CefrLevel | "ALL">("ALL");
  const [selectedStory, setSelectedStory] = useState<ReadingStoryDto | null>(null);
  const [mobileRoomTab, setMobileRoomTab] = useState<"story" | "quiz">("story");
  const [fontSize, setFontSize] = useState<number>(16);
  const [showAllVi, setShowAllVi] = useState(false);
  const [revealedParaVi, setRevealedParaVi] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [completedStoryIds, setCompletedStoryIds] = useState<Record<string, boolean>>({});
  const [savedWordsCount, setSavedWordsCount] = useState<number>(0);
  const [isReadingAloud, setIsReadingAloud] = useState(false);

  const voice = useVoiceStore((s) => s.voice);
  const speechRate = useVoiceStore((s) => s.rate);
  const setVoice = useVoiceStore((s) => s.setVoice);

  // AI Story Generator Modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [genLevel, setGenLevel] = useState<CefrLevel>(defaultLevel);
  const [genTopic, setGenTopic] = useState("");

  // Word lookup & save modal
  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [vocabTerm, setVocabTerm] = useState("");
  const [vocabLookup, setVocabLookup] = useState<VocabularyLookupResponseDto | null>(null);

  useEffect(() => {
    onFocusModeChange?.(Boolean(selectedStory));
    return () => onFocusModeChange?.(false);
  }, [selectedStory, onFocusModeChange]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [selectedStory?.id]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("luma_completed_stories");
      if (raw) setCompletedStoryIds(JSON.parse(raw) as Record<string, boolean>);
      const rawSaved = window.localStorage.getItem("luma_reading_saved_words");
      if (rawSaved) setSavedWordsCount(Number(rawSaved) || 0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const markStoryCompleted = (storyId: string) => {
    setCompletedStoryIds((prev) => {
      if (prev[storyId]) return prev;
      const next = { ...prev, [storyId]: true };
      try {
        window.localStorage.setItem("luma_completed_stories", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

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
      setAiModalOpen(false);
      setGenTopic("");
      void queryClient.invalidateQueries({ queryKey: ["reading-stories"] });
      openStory(story);
      onToast?.(t("Created a new illustrated story!", "Đã tạo bài đọc mới kèm ảnh minh họa!"));
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Failed to create story right now", "AI tạm thời bận, bạn thử lại sau nhé!"),
      );
    },
  });

  const lookupVocabMutation = useMutation({
    mutationFn: ({ term, originalSentence }: { term: string; originalSentence?: string }) =>
      apiClient.lookupVocabulary({ term, originalSentence }),
    onSuccess: (res) => {
      setVocabLookup(res);
    },
    onError: () => {
      onToast?.(t("Could not look up this word", "Không tra được từ này lúc này"));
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
      setSavedWordsCount((prev) => {
        const next = prev + 1;
        try {
          window.localStorage.setItem("luma_reading_saved_words", String(next));
        } catch {
          // ignore
        }
        return next;
      });
      setVocabModalOpen(false);
      onToast?.(t("Saved word to your Vocabulary deck!", "Đã lưu từ vào Sổ tay từ vựng (FSRS)!"));
    },
    onError: () => {
      onToast?.(t("Could not save word", "Không lưu được từ vựng"));
    },
  });

  const openStory = (story: ReadingStoryDto) => {
    stopSpeech();
    setIsReadingAloud(false);
    setSelectedStory(story);
    setMobileRoomTab("story");
    setShowAllVi(false);
    setRevealedParaVi({});
    setQuizAnswers({});
  };

  const handleCloseStory = () => {
    stopSpeech();
    setIsReadingAloud(false);
    setSelectedStory(null);
  };

  const handleWordClick = (rawWord: string, sentence: string) => {
    const clean = rawWord.replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, "");
    if (!clean || clean.length < 2) return;
    setVocabTerm(clean);
    setVocabLookup(null);
    setVocabModalOpen(true);
    lookupVocabMutation.mutate({ term: clean, originalSentence: sentence });
  };

  const handleReadFullStory = () => {
    if (!selectedStory) return;
    if (isReadingAloud) {
      stopSpeech();
      setIsReadingAloud(false);
      return;
    }
    const fullText = selectedStory.paragraphs.map((p) => p.en).join(" ");
    setIsReadingAloud(true);
    speakText(fullText, speechRate, voice);
  };

  const handleAnswerQuiz = (qIdx: number, optIdx: number) => {
    if (!selectedStory || quizAnswers[qIdx] !== undefined) return;
    const question = selectedStory.questions[qIdx];
    if (!question) return;
    const isCorrect = optIdx === question.correctIndex;
    const nextAnswers = { ...quizAnswers, [qIdx]: optIdx };
    setQuizAnswers(nextAnswers);

    if (isCorrect) {
      playSuccessSound();
      recordCorrect({ baseXp: 12 });
    } else {
      playErrorSound();
      recordWrong();
    }

    if (Object.keys(nextAnswers).length === selectedStory.questions.length) {
      markStoryCompleted(selectedStory.id);
      playSuccessSound("big");
    }
  };

  const handleGenerateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (generateMutation.isPending) return;
    generateMutation.mutate();
  };

  const stories = storiesQuery.data ?? [];
  const filteredStories =
    levelFilter === "ALL" ? stories : stories.filter((s) => s.cefrLevel === levelFilter);
  const completedCount = stories.filter((s) => completedStoryIds[s.id]).length;
  const overallPct = stories.length > 0 ? Math.round((completedCount / stories.length) * 100) : 0;
  const resumeStory =
    stories.find((s) => !completedStoryIds[s.id]) ?? stories[0] ?? null;

  // =========================================================================
  // VIEW 2: INTERACTIVE READING ROOM
  // =========================================================================
  if (selectedStory) {
    const answeredCount = Object.keys(quizAnswers).length;
    const correctCount = selectedStory.questions.filter(
      (q, idx) => quizAnswers[idx] === q.correctIndex,
    ).length;
    const lvlStyle = LEVEL_STYLES[selectedStory.cefrLevel];

    return (
      <div className="mx-auto max-w-[1120px] space-y-5 px-4 pt-4 pb-12 sm:px-0 sm:pt-1 page-enter">
        {/* Top Bar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCloseStory}
              className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-85"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("Reading Library", "Thư viện đọc")}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {/* Font size controls */}
              <div
                className="inline-flex items-center rounded-xl border p-0.5"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.max(14, f - 1))}
                  className="rounded-lg p-1.5 hover:opacity-80"
                  title={t("Smaller text", "Giảm cỡ chữ")}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 text-[11.5px] font-bold" style={{ color: "var(--text-muted)" }}>
                  {fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.min(22, f + 1))}
                  className="rounded-lg p-1.5 hover:opacity-80"
                  title={t("Larger text", "Tăng cỡ chữ")}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Toggle all Vietnamese */}
              <button
                type="button"
                onClick={() => setShowAllVi((v) => !v)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold"
              >
                {showAllVi ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showAllVi ? t("Hide VI", "Ẩn dịch") : t("Show VI", "Hiện dịch")}</span>
              </button>

              {/* Read Aloud */}
              <button
                type="button"
                onClick={handleReadFullStory}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12px] font-bold"
              >
                {isReadingAloud ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    <span>{t("Stop", "Dừng đọc")}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{t("Listen", "Nghe cả bài")}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Tab Switcher (Story | Quiz) */}
          <div
            className="grid grid-cols-2 lg:hidden rounded-2xl border p-1"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <button
              type="button"
              onClick={() => setMobileRoomTab("story")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-bold transition ${
                mobileRoomTab === "story" ? "btn-primary shadow-xs" : ""
              }`}
              style={mobileRoomTab === "story" ? undefined : { color: "var(--text-secondary)" }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{t("Story", "Bài đọc")}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileRoomTab("quiz")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-bold transition ${
                mobileRoomTab === "quiz" ? "btn-primary shadow-xs" : ""
              }`}
              style={mobileRoomTab === "quiz" ? undefined : { color: "var(--text-secondary)" }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {t("Quiz", "Câu hỏi")} ({answeredCount}/{selectedStory.questions.length})
              </span>
            </button>
          </div>
        </div>

        {/* 2-Column Reading Layout */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* LEFT: ILLUSTRATED STORY */}
          <article
            className={`lg:col-span-7 luma-card overflow-hidden ${
              mobileRoomTab === "quiz" ? "hidden lg:block" : "block"
            }`}
          >
            {/* Cover Illustration */}
            <div className="relative h-52 sm:h-64 w-full overflow-hidden">
              <img
                src={selectedStory.imageUrl}
                alt={selectedStory.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                <span
                  className="rounded-lg px-2.5 py-1 text-[11px] font-extrabold shadow-xs"
                  style={{
                    backgroundColor: darkMode ? lvlStyle.darkBg : lvlStyle.lightBg,
                    color: darkMode ? lvlStyle.darkColor : lvlStyle.color,
                  }}
                >
                  {selectedStory.cefrLevel}
                </span>
                <span className="rounded-lg bg-black/45 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-white">
                  {selectedStory.topic}
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 text-white space-y-0.5">
                <h1 className="text-[20px] sm:text-[24px] font-extrabold leading-tight drop-shadow-xs">
                  {selectedStory.title}
                </h1>
                <p className="text-[13px] font-medium text-white/85">{selectedStory.titleVi}</p>
              </div>
            </div>

            {/* Tap-to-lookup tip + Voice picker */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-4 sm:px-6 py-2.5 text-[12px]"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <span>
                💡 {t("Tap any English word to look up & save to Vocabulary.", "Chạm vào bất kỳ từ tiếng Anh nào để tra nghĩa & lưu vào Từ vựng.")}
              </span>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value as NeuralVoice)}
                className="rounded-lg border px-2 py-1 text-[11.5px] font-semibold outline-none"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.accent})
                  </option>
                ))}
              </select>
            </div>

            {/* Paragraphs */}
            <div className="p-4 sm:p-6 space-y-5">
              {selectedStory.paragraphs.map((para, pIdx) => {
                const isViVisible = showAllVi || Boolean(revealedParaVi[pIdx]);
                const tokens = para.en.split(/(\s+)/);
                return (
                  <div
                    key={pIdx}
                    className="rounded-2xl border p-4 space-y-2.5 transition"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <p
                      className="leading-[1.85] font-medium"
                      style={{ fontSize: `${fontSize}px`, color: "var(--text-primary)" }}
                    >
                      {tokens.map((tok, tIdx) =>
                        /^\s+$/.test(tok) ? (
                          <span key={tIdx}>{tok}</span>
                        ) : (
                          <button
                            key={tIdx}
                            type="button"
                            onClick={() => handleWordClick(tok, para.en)}
                            className="inline rounded px-0.5 transition hover:bg-indigo-100 dark:hover:bg-indigo-500/30 hover:text-indigo-700 dark:hover:text-indigo-200 cursor-pointer"
                          >
                            {tok}
                          </button>
                        ),
                      )}
                    </p>

                    {isViVisible && (
                      <p
                        className="rounded-xl px-3 py-2 text-[13.5px] leading-relaxed"
                        style={{
                          backgroundColor: darkMode ? "rgba(92,92,230,0.12)" : "#F4F4FC",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {para.vi}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => void speakText(para.en, speechRate, voice)}
                        className="inline-flex items-center gap-1 text-[11.5px] font-bold hover:opacity-80"
                        style={{ color: "var(--brand-primary)" }}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>{t("Listen paragraph", "Nghe đoạn này")}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setRevealedParaVi((prev) => ({ ...prev, [pIdx]: !prev[pIdx] }))
                        }
                        className="inline-flex items-center gap-1 text-[11.5px] font-bold hover:opacity-80"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {isViVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{isViVisible ? t("Hide translation", "Ẩn dịch") : t("Translate", "Xem dịch")}</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Mobile CTA to jump to Quiz */}
              <div className="lg:hidden pt-1">
                <button
                  type="button"
                  onClick={() => setMobileRoomTab("quiz")}
                  className="btn-primary w-full rounded-xl py-2.5 text-[13.5px] font-bold"
                >
                  {t(
                    `Answer ${selectedStory.questions.length} Comprehension Questions →`,
                    `Làm ${selectedStory.questions.length} câu hỏi đọc hiểu →`,
                  )}
                </button>
              </div>
            </div>
          </article>

          {/* RIGHT: COMPREHENSION QUIZ */}
          <aside
            className={`lg:col-span-5 space-y-4 lg:sticky lg:top-20 ${
              mobileRoomTab === "story" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="luma-card p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[15px] font-extrabold">
                  <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                  <span>{t("Comprehension Check", "Kiểm tra đọc hiểu")}</span>
                </div>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  {correctCount}/{selectedStory.questions.length} {t("correct", "đúng")}
                </span>
              </div>

              <div className="space-y-4">
                {selectedStory.questions.map((q, qIdx) => {
                  const chosen = quizAnswers[qIdx];
                  const answered = chosen !== undefined;
                  return (
                    <div
                      key={qIdx}
                      className="rounded-2xl border p-3.5 space-y-2.5"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="text-[13.5px] font-extrabold leading-snug">
                        <span style={{ color: "var(--brand-primary)" }}>{qIdx + 1}. </span>
                        {q.question}
                      </div>

                      <div className="space-y-1.5">
                        {q.options.map((opt, oIdx) => {
                          const isCorrectOpt = oIdx === q.correctIndex;
                          const isChosen = chosen === oIdx;
                          let style: React.CSSProperties = {
                            backgroundColor: "var(--bg-elevated)",
                            borderColor: "var(--border-subtle)",
                          };
                          if (answered) {
                            if (isCorrectOpt) {
                              style = {
                                backgroundColor: darkMode ? "rgba(16,185,129,0.2)" : "#ECFDF5",
                                borderColor: "#10B981",
                              };
                            } else if (isChosen && !isCorrectOpt) {
                              style = {
                                backgroundColor: darkMode ? "rgba(239,68,68,0.2)" : "#FEF2F2",
                                borderColor: "#EF4444",
                              };
                            }
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={answered}
                              onClick={() => handleAnswerQuiz(qIdx, oIdx)}
                              className="w-full flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition hover:border-[var(--brand-primary)] disabled:cursor-default"
                              style={style}
                            >
                              <span
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold"
                                style={{
                                  backgroundColor: "var(--brand-primary-soft)",
                                  color: "var(--brand-primary-text)",
                                }}
                              >
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span className="flex-1 min-w-0">{opt}</span>
                              {answered && isCorrectOpt && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                              )}
                              {answered && isChosen && !isCorrectOpt && (
                                <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {answered && (
                        <div
                          className="rounded-xl px-3 py-2 text-[12px] leading-relaxed"
                          style={{
                            backgroundColor: darkMode ? "rgba(92,92,230,0.14)" : "#F4F4FC",
                            color: "var(--text-secondary)",
                          }}
                        >
                          💡 {q.explanationVi}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {answeredCount === selectedStory.questions.length && (
                <div
                  className="rounded-2xl border p-4 text-center space-y-2.5"
                  style={{
                    backgroundColor: darkMode ? "rgba(16,185,129,0.12)" : "#ECFDF5",
                    borderColor: darkMode ? "rgba(52,211,153,0.3)" : "#A7F3D0",
                  }}
                >
                  <div className="text-[14.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    {t("Story Completed! 🎉", "Hoàn thành bài đọc! 🎉")} ({correctCount}/{selectedStory.questions.length})
                  </div>
                  <button
                    type="button"
                    onClick={handleCloseStory}
                    className="btn-primary rounded-xl px-4 py-2 text-[12.5px] font-bold"
                  >
                    {t("Choose Next Story →", "Chọn bài đọc tiếp theo →")}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* WORD LOOKUP & SAVE MODAL */}
        {vocabModalOpen && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setVocabModalOpen(false)}
          >
            <div
              className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-3xl border p-5 shadow-2xl space-y-4"
              style={{
                backgroundColor: "var(--bg-surface-strong)",
                borderColor: "var(--border-subtle)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[20px] font-extrabold">{vocabTerm}</h3>
                    <button
                      type="button"
                      onClick={() => void speakText(vocabTerm, speechRate, voice)}
                      className="rounded-lg p-1.5 hover:opacity-80"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  {vocabLookup?.ipa && (
                    <p className="text-[12.5px] font-mono" style={{ color: "var(--text-muted)" }}>
                      {vocabLookup.ipa} {vocabLookup.partOfSpeech ? `· ${vocabLookup.partOfSpeech}` : ""}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setVocabModalOpen(false)}
                  className="rounded-xl p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {lookupVocabMutation.isPending ? (
                <div className="py-6 flex items-center justify-center gap-2 text-[13px]" style={{ color: "var(--text-secondary)" }}>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t("Looking up in context...", "Đang tra nghĩa theo ngữ cảnh...")}</span>
                </div>
              ) : vocabLookup ? (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl border p-3.5 space-y-1"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                      {t("Vietnamese Meaning", "Nghĩa tiếng Việt")}
                    </div>
                    <div className="text-[15px] font-extrabold">{vocabLookup.viMeaning}</div>
                    {vocabLookup.enDefinition && (
                      <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                        {vocabLookup.enDefinition}
                      </p>
                    )}
                  </div>

                  {vocabLookup.collocations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 px-0.5">
                      {vocabLookup.collocations.slice(0, 4).map((col) => (
                        <span
                          key={col}
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                        >
                          {col}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                    <button
                      type="button"
                      onClick={() => setVocabModalOpen(false)}
                      className="rounded-xl border px-4 py-2 text-[13px] font-bold"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {t("Close", "Đóng")}
                    </button>
                    <button
                      type="button"
                      disabled={saveVocabMutation.isPending}
                      onClick={() => saveVocabMutation.mutate()}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-bold disabled:opacity-60"
                    >
                      {saveVocabMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                      <span>{t("Save to Vocabulary", "Lưu vào Từ vựng")}</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: SMART READING HUB (PANDA STUDIO)
  // =========================================================================
  return (
    <div className="space-y-4 sm:space-y-5 pb-10 page-enter">
      {/* ROW 1: HERO BANNER (8 cols) + PROGRESS CARD (4 cols) */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12">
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
              <BookOpen className="h-3.5 w-3.5" />
              <span>{t("SMART READING STUDIO", "LUYỆN ĐỌC THÔNG MINH")}</span>
            </span>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <h1 className="text-[20px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
                  {t(
                    "Read Illustrated Stories & Learn in Context",
                    "Đọc hiểu song ngữ kèm minh họa & tra từ tức thì",
                  )}
                </h1>
                <p
                  className="text-[12.5px] sm:text-[13.5px] leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t(
                    "Read stories and articles by level, tap any word to look up, and save for review.",
                    "Đọc truyện & bài báo theo trình độ, bấm tra từ và lưu ôn tập ngay trong bài.",
                  )}
                </p>
              </div>
              <img
                src="/illustrations/panda/panda-study.png"
                alt="Luma Panda Reading"
                className="sm:hidden h-24 w-24 shrink-0 object-contain drop-shadow-sm select-none pointer-events-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              {resumeStory && (
                <button
                  type="button"
                  onClick={() => openStory(resumeStory)}
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 text-[13px] font-bold shadow-sm transition hover:opacity-95"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t("Continue Reading", "Đọc tiếp ngay")}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className="glass-pill inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--bg-surface-strong)",
                  color: "var(--text-primary)",
                }}
              >
                <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                <span>{t("AI Write New Story", "AI tạo bài đọc mới")}</span>
              </button>
            </div>
          </div>

          <div className="hidden sm:flex relative shrink-0 items-end justify-end self-end -mb-3 -mr-1 select-none pointer-events-none">
            <img
              src="/illustrations/panda/panda-study.png"
              alt="Luma Panda Reading"
              className="h-40 w-40 lg:h-44 lg:w-44 object-contain drop-shadow-md"
            />
          </div>
        </section>

        {/* Reading Progress Card */}
        <section className="luma-card lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
              <BarChart3 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
              <span>{t("Reading Progress", "Tiến độ luyện đọc")}</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                  {t("Overall completion", "Hoàn thành tổng thể")}
                </span>
                <span className="text-[13.5px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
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

          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="rounded-xl p-2.5 text-center border bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-emerald-700 dark:text-emerald-300">
                <Check className="h-4 w-4 shrink-0" />
                <span>{completedCount}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Done", "Đã đọc")}
              </div>
            </div>

            <div className="rounded-xl p-2.5 text-center border bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-indigo-700 dark:text-indigo-300">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>{stories.length}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Stories", "Bài đọc")}
              </div>
            </div>

            <div className="rounded-xl p-2.5 text-center border bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-amber-700 dark:text-amber-300">
                <Award className="h-4 w-4 shrink-0" />
                <span>{savedWordsCount}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Saved", "Từ đã lưu")}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* LEVEL FILTER: Dropdown on Mobile (< 640px), Pills on sm+ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="sm:hidden w-full">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as "ALL" | CefrLevel)}
            aria-label={t("Filter by CEFR level", "Lọc theo trình độ")}
            className="w-full rounded-xl border px-3.5 py-2.5 text-[13px] font-bold outline-none"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl === "ALL" ? t("Filter: All Levels", "Bộ lọc: Tất cả trình độ") : `${t("Level", "Trình độ")}: ${lvl}`}
              </option>
            ))}
          </select>
        </div>
        <div className="hidden sm:flex flex-wrap items-center gap-1.5">
          {LEVELS.map((lvl) => {
            const active = levelFilter === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-bold border transition ${
                  active ? "btn-primary border-transparent" : ""
                }`}
                style={
                  active
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }
                }
              >
                {lvl === "ALL" ? t("All Levels", "Tất cả trình độ") : lvl}
              </button>
            );
          })}
        </div>
      </div>

      {/* ILLUSTRATED STORY GRID */}
      {storiesQuery.isLoading ? (
        <div className="luma-card p-10 flex items-center justify-center gap-2 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{t("Loading reading library...", "Đang tải thư viện bài đọc...")}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredStories.map((story) => {
            const isDone = Boolean(completedStoryIds[story.id]);
            return (
              <div
                key={story.id}
                onClick={() => openStory(story)}
                className="luma-card overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md group"
              >
                <div>
                  <div className="relative h-44 w-full overflow-hidden">
                    <img
                      src={story.imageUrl}
                      alt={story.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span
                        className="rounded-md px-2 py-0.5 text-[10.5px] font-extrabold bg-slate-900/80 text-white border border-white/25 backdrop-blur-sm shadow-sm"
                      >
                        {story.cefrLevel}
                      </span>
                      {story.isGenerated && (
                        <span className="rounded-md bg-indigo-600/90 px-2 py-0.5 text-[10.5px] font-bold text-white">
                          ✨ AI
                        </span>
                      )}
                    </div>
                    {isDone && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white shadow-xs">
                        <Check className="h-3 w-3" />
                        <span>{t("Done", "Đã đọc")}</span>
                      </span>
                    )}
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-bold text-white drop-shadow-sm">
                      <span className="truncate">{story.topic}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Clock className="h-3 w-3" />
                        ~{Math.max(2, story.paragraphs.length)} {t("min", "phút")}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h3 className="text-[15.5px] font-extrabold leading-snug line-clamp-2">
                      {story.title}
                    </h3>
                    <p className="text-[12.5px] line-clamp-1" style={{ color: "var(--text-muted)" }}>
                      {story.titleVi}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                    {story.paragraphs.length} {t("paragraphs", "đoạn")} · {story.questions.length} {t("questions", "câu hỏi")}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-[12.5px] font-extrabold"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    <span>{isDone ? t("Read again", "Đọc lại") : t("Read now", "Đọc ngay")}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI GENERATE STORY MODAL */}
      {aiModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setAiModalOpen(false)}
        >
          <form
            onSubmit={handleGenerateSubmit}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: "var(--bg-surface-strong)",
              borderColor: "var(--border-subtle)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[16px] font-extrabold leading-tight">
                    {t("AI Illustrated Story Generator", "AI viết bài đọc kèm minh họa")}
                  </h3>
                  <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {t(
                      "Choose a level & topic — AI writes a bilingual story + quiz.",
                      "Chọn trình độ & chủ đề — AI viết bài song ngữ + câu hỏi đọc hiểu.",
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded-xl p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                  {t("CEFR Level", "Trình độ CEFR")}
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {(["A1", "A2", "B1", "B2", "C1", "C2"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setGenLevel(lvl)}
                      className={`rounded-xl border py-2 text-[12px] font-extrabold transition ${
                        genLevel === lvl ? "btn-primary border-transparent" : ""
                      }`}
                      style={
                        genLevel === lvl
                          ? undefined
                          : {
                              backgroundColor: "var(--bg-elevated)",
                              borderColor: "var(--border-subtle)",
                              color: "var(--text-secondary)",
                            }
                      }
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                  {t("Topic (optional)", "Chủ đề mong muốn (tùy chọn)")}
                </label>
                <input
                  type="text"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder={t("e.g., A rainy morning in Tokyo...", "VD: Một buổi sáng mưa ở Đà Lạt...")}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-[13.5px] font-medium outline-none focus:border-[var(--brand-primary)]"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {QUICK_TOPICS.map((qt) => (
                    <button
                      key={qt.value}
                      type="button"
                      onClick={() => setGenTopic(qt.value)}
                      className="rounded-full border px-2.5 py-1 text-[11px] font-bold transition hover:border-[var(--brand-primary)]"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {t(qt.labelEn, qt.labelVi)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded-xl border px-4 py-2 text-[13px] font-bold"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {t("Cancel", "Hủy")}
              </button>
              <button
                type="submit"
                disabled={generateMutation.isPending}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-[13px] font-bold disabled:opacity-60"
              >
                {generateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {generateMutation.isPending
                    ? t("Writing story...", "AI đang viết bài...")
                    : t("Generate Story", "Tạo bài đọc ngay")}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
