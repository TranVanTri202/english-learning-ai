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
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Loader2,
  Minus,
  Newspaper,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Rss,
  Sparkles,
  Square,
  Trash2,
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

interface PersonalReadingFeed {
  id: string;
  label: string;
  url: string;
  cefrLevel: CefrLevel;
  dailyHour?: number;
  lastSyncedDate?: string;
}

const DAILY_HOUR_OPTIONS = [
  { hour: 6, label: "06:00" },
  { hour: 7, label: "07:00" },
  { hour: 8, label: "08:00" },
  { hour: 12, label: "12:00" },
  { hour: 20, label: "20:00" },
];

const FEEDS_STORAGE_KEY = "luma_personal_reading_feeds_v1";

const PRESET_FEEDS: Array<{ label: string; url: string; tag: string }> = [
  { label: "TechCrunch (Tech & AI)", url: "https://techcrunch.com/feed/", tag: "💻 Tech" },
  { label: "Dev.to (Lập trình)", url: "https://dev.to/feed", tag: "👨‍💻 Dev" },
  { label: "BBC World News", url: "https://feeds.bbci.co.uk/news/world/rss.xml", tag: "🌍 World" },
  { label: "BBC Business", url: "https://feeds.bbci.co.uk/news/business/rss.xml", tag: "💼 Business" },
  { label: "BBC Science", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", tag: "🔬 Science" },
];

function getTodayKey(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

function validateArticleUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "Vui lòng nhập đường dẫn URL.";
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "Đường dẫn không hợp lệ (cần bắt đầu bằng https:// hoặc http://).";
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return "Chỉ hỗ trợ đường dẫn https:// hoặc http://.";
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    !host.includes(".")
  ) {
    return "Tên miền không hợp lệ hoặc thuộc mạng nội bộ.";
  }
  return null;
}

export function ReadingScreen({
  t,
  defaultLevel = "B1",
  onToast,
  onFocusModeChange,
}: ReadingScreenProps) {
  const queryClient = useQueryClient();
  const darkMode = useUiStore((s) => s.darkMode);
  const { recordCorrect, recordWrong } = useGamificationStore();

  const [hubTab, setHubTab] = useState<"library" | "news">("library");
  const [levelFilter, setLevelFilter] = useState<CefrLevel | "ALL">("ALL");
  const [personalFeeds, setPersonalFeeds] = useState<PersonalReadingFeed[]>([]);
  const [feedsExpanded, setFeedsExpanded] = useState<boolean>(false);
  const [newsModalOpen, setNewsModalOpen] = useState<boolean>(false);
  const [newsModalMode, setNewsModalMode] = useState<"article" | "feed">("article");
  const [editingFeedId, setEditingFeedId] = useState<string | null>(null);
  const [importUrl, setImportUrl] = useState<string>("");
  const [importUrlError, setImportUrlError] = useState<string | null>(null);
  const [importLabel, setImportLabel] = useState<string>("");
  const [importLevel, setImportLevel] = useState<CefrLevel>("B1");
  const [importHour, setImportHour] = useState<number>(6);
  const [syncingFeedId, setSyncingFeedId] = useState<string | null>(null);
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
    if (!vocabModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setVocabModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [vocabModalOpen]);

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
      const rawFeeds = window.localStorage.getItem(FEEDS_STORAGE_KEY);
      if (rawFeeds) {
        const parsed = JSON.parse(rawFeeds) as PersonalReadingFeed[];
        if (Array.isArray(parsed)) setPersonalFeeds(parsed);
      }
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

  const saveFeeds = (next: PersonalReadingFeed[]) => {
    setPersonalFeeds(next);
    try {
      window.localStorage.setItem(FEEDS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const importUrlMutation = useMutation({
    mutationFn: (dto: { url: string; cefrLevel: CefrLevel; sourceLabel?: string }) =>
      apiClient.importReadingFromUrl(dto),
    onSuccess: (story) => {
      setNewsModalOpen(false);
      setImportUrl("");
      setImportLabel("");
      setHubTab("news");
      void queryClient.invalidateQueries({ queryKey: ["reading-stories"] });
      openStory(story);
      onToast?.(t("Imported bilingual article!", "Đã tạo bài đọc song ngữ từ link của bạn!"));
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not import this link", "Không lấy được nội dung từ link này"),
      );
    },
  });

  const deleteStoryMutation = useMutation({
    mutationFn: (storyId: string) => apiClient.deleteReadingStory(storyId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reading-stories"] });
      onToast?.(t("Deleted article", "Đã xóa bài đọc"));
    },
    onError: () => {
      onToast?.(t("Could not delete article", "Không xóa được bài đọc"));
    },
  });

  const handleSyncFeed = async (feed: PersonalReadingFeed) => {
    if (syncingFeedId) return;
    setSyncingFeedId(feed.id);
    try {
      await apiClient.importReadingFromUrl({
        url: feed.url,
        cefrLevel: feed.cefrLevel,
        sourceLabel: feed.label,
      });
      const today = getTodayKey();
      saveFeeds(
        personalFeeds.map((f) => (f.id === feed.id ? { ...f, lastSyncedDate: today } : f)),
      );
      void queryClient.invalidateQueries({ queryKey: ["reading-stories"] });
      onToast?.(t(`Fetched today's article from ${feed.label}!`, `Đã lấy tin hôm nay từ ${feed.label}!`));
    } catch (err) {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not sync this source", "Không lấy được tin từ nguồn này"),
      );
    } finally {
      setSyncingFeedId(null);
    }
  };

  // Auto-sync 1 personal daily feed per day after its scheduled hour when opening the tab
  useEffect(() => {
    if (hubTab !== "news" || syncingFeedId || personalFeeds.length === 0) return;
    const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const today = vnNow.toISOString().slice(0, 10);
    const currentHour = vnNow.getUTCHours();
    const pending = personalFeeds.find(
      (f) => f.lastSyncedDate !== today && currentHour >= (f.dailyHour ?? 6),
    );
    if (pending) {
      void handleSyncFeed(pending);
    }
  }, [hubTab, personalFeeds.length]);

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
  const dailyNewsStories = stories.filter((s) => s.isGenerated);
  const libraryStories = stories.filter((s) => !s.isGenerated);
  const filteredStories =
    levelFilter === "ALL"
      ? libraryStories
      : libraryStories.filter((s) => s.cefrLevel === levelFilter);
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
      <div className="mx-auto max-w-[1120px] space-y-5 px-4 pt-4 pb-12 lg:px-0 lg:pt-1 page-enter">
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
                onError={(e) => {
                  e.currentTarget.src = "/stories/story-b1.jpg";
                }}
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

      {/* HUB TAB SWITCHER: LIBRARY vs DAILY NEWS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-grid grid-cols-2 sm:inline-flex items-center rounded-2xl border p-1 w-full sm:w-auto"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => setHubTab("library")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-bold transition ${
              hubTab === "library" ? "btn-primary shadow-xs" : ""
            }`}
            style={hubTab === "library" ? undefined : { color: "var(--text-secondary)" }}
          >
            <BookOpen className="h-4 w-4" />
            <span>{t("Story Library", "Thư viện bài đọc")}</span>
          </button>
          <button
            type="button"
            onClick={() => setHubTab("news")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-bold transition ${
              hubTab === "news" ? "btn-primary shadow-xs" : ""
            }`}
            style={hubTab === "news" ? undefined : { color: "var(--text-secondary)" }}
          >
            <Newspaper className="h-4 w-4" />
            <span>{t("My News & Links", "Tin & Link của tôi")}</span>
            {dailyNewsStories.length > 0 && (
              <span
                className="rounded-full px-1.5 py-0.2 text-[10.5px] font-extrabold"
                style={{
                  backgroundColor: hubTab === "news" ? "rgba(255,255,255,0.22)" : "var(--brand-primary-soft)",
                  color: hubTab === "news" ? "#FFFFFF" : "var(--brand-primary-text)",
                }}
              >
                {dailyNewsStories.length}
              </span>
            )}
          </button>
        </div>

        {hubTab === "news" && (
          <button
            type="button"
            onClick={() => {
              setNewsModalMode("article");
              setNewsModalOpen(true);
            }}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold shadow-xs transition hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t("Paste Link / Add Source", "Dán link / Thêm nguồn")}</span>
          </button>
        )}
      </div>

      {hubTab === "news" ? (
        /* TAB 2: PERSONAL NEWS, LINKS & DAILY FEEDS */
        <div className="space-y-4">
          {/* Compact Collapsible Daily Auto-Sync Sources Dropdown */}
          <div className="luma-card overflow-hidden">
            <button
              type="button"
              onClick={() => setFeedsExpanded((v) => !v)}
              className="w-full px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 text-left transition hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <Rss className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-extrabold truncate">
                    {t("Daily Auto-Sync Sources", "Nguồn tin tự động hằng ngày")} ({personalFeeds.length})
                  </div>
                  <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                    {personalFeeds.length > 0
                      ? t("Tap to manage, edit or sync your sources", "Chạm để xem, sửa hoặc lấy tin ngay")
                      : t("Tap to follow RSS/blog sources for daily lessons", "Chạm để thêm nguồn tin tự động mỗi ngày")}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline text-[12px] font-bold" style={{ color: "var(--brand-primary)" }}>
                  {feedsExpanded ? t("Collapse", "Thu gọn") : t("Manage", "Quản lý")}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${feedsExpanded ? "rotate-180" : ""}`}
                  style={{ color: "var(--text-muted)" }}
                />
              </div>
            </button>

            {feedsExpanded && (
              <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-2 border-t space-y-3" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                    {t(
                      "Auto-fetches 1 fresh bilingual article/day when you open this tab · Free AI",
                      "Tự lấy 1 bài mới mỗi ngày khi mở tab này · AI miễn phí (0đ)",
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFeedId(null);
                      setImportUrl("");
                      setImportLabel("");
                      setImportLevel("B1");
                      setNewsModalMode("feed");
                      setNewsModalOpen(true);
                    }}
                    className="glass-pill shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[12px] font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" style={{ color: "var(--brand-primary)" }} />
                    <span>{t("Add", "Thêm")}</span>
                  </button>
                </div>

                {personalFeeds.length === 0 ? (
                  <div
                    className="rounded-2xl border border-dashed p-3.5 flex flex-wrap items-center justify-between gap-2.5"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <span className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
                      {t("Quick 1-tap presets:", "Gợi ý thêm nhanh 1 bấm:")}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_FEEDS.slice(0, 3).map((p) => (
                        <button
                          key={p.url}
                          type="button"
                          onClick={() => {
                            const newFeed: PersonalReadingFeed = {
                              id: `feed-${Date.now()}`,
                              label: p.label,
                              url: p.url,
                              cefrLevel: "B1",
                            };
                            saveFeeds([newFeed]);
                            void handleSyncFeed(newFeed);
                          }}
                          className="rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition hover:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          + {p.tag}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {personalFeeds.map((feed) => {
                      const isSyncing = syncingFeedId === feed.id;
                      const syncedToday = feed.lastSyncedDate === getTodayKey();
                      return (
                        <div
                          key={feed.id}
                          className="rounded-2xl border p-3 flex items-center justify-between gap-3"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--brand-primary)" }} />
                              <span className="text-[13px] font-extrabold truncate">{feed.label}</span>
                              <span
                                className="rounded px-1.5 py-0.5 text-[10px] font-extrabold"
                                style={{
                                  backgroundColor: "var(--brand-primary-soft)",
                                  color: "var(--brand-primary-text)",
                                }}
                              >
                                {feed.cefrLevel}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  syncedToday
                                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                }`}
                              >
                                {syncedToday
                                  ? t("Synced today", "✓ Đã lấy hôm nay")
                                  : t("Pending today", "Chờ lấy hôm nay")}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
                              <span>⏰ {String(feed.dailyHour ?? 6).padStart(2, "0")}:00 {t("daily", "hằng ngày")}</span>
                              <span>·</span>
                              <span className="truncate">{feed.url}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={Boolean(syncingFeedId)}
                              onClick={() => void handleSyncFeed(feed)}
                              className="rounded-lg border p-1.5 hover:opacity-80 disabled:opacity-50"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                              }}
                              title={t("Fetch latest article now", "Lấy bài mới ngay")}
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFeedId(feed.id);
                                setImportLabel(feed.label);
                                setImportUrl(feed.url);
                                setImportLevel(feed.cefrLevel);
                                setImportHour(feed.dailyHour ?? 6);
                                setNewsModalMode("feed");
                                setNewsModalOpen(true);
                              }}
                              className="rounded-lg border p-1.5 hover:opacity-80"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                              }}
                              title={t("Edit source", "Sửa nguồn")}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => saveFeeds(personalFeeds.filter((f) => f.id !== feed.id))}
                              className="rounded-lg border p-1.5 text-rose-500 hover:bg-rose-500/10"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                              }}
                              title={t("Remove source", "Xóa nguồn")}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {dailyNewsStories.length === 0 ? (
            <div className="luma-card p-8 text-center space-y-3">
              <Link2 className="mx-auto h-9 w-9 opacity-70" style={{ color: "var(--brand-primary)" }} />
              <div className="space-y-1">
                <div className="text-[15px] font-extrabold">
                  {t("Read exactly what you care about", "Đọc đúng thứ bạn quan tâm mỗi ngày")}
                </div>
                <p className="text-[12.5px] max-w-md mx-auto" style={{ color: "var(--text-secondary)" }}>
                  {t(
                    "Paste any English article/blog URL or follow your favorite RSS sources — free AI turns them into bilingual reading lessons for you.",
                    "Dán bất kỳ link bài báo/blog tiếng Anh nào hoặc lưu nguồn RSS yêu thích — AI miễn phí sẽ chuyển thành bài đọc song ngữ riêng cho bạn.",
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setNewsModalMode("article");
                    setNewsModalOpen(true);
                  }}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>{t("Paste Article Link", "Dán link bài báo")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewsModalMode("feed");
                    setNewsModalOpen(true);
                  }}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
                >
                  <Rss className="h-3.5 w-3.5" style={{ color: "var(--brand-primary)" }} />
                  <span>{t("Add Daily Source", "Theo dõi nguồn hằng ngày")}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dailyNewsStories.map((story) => {
                const isDone = Boolean(completedStoryIds[story.id]);
                const lvlStyle = LEVEL_STYLES[story.cefrLevel];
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
                          onError={(e) => {
                            e.currentTarget.src = "/stories/story-b1.jpg";
                          }}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        <span
                          className="absolute top-3 left-3 rounded-md px-2 py-0.5 text-[10.5px] font-extrabold shadow-xs"
                          style={{
                            backgroundColor: darkMode ? lvlStyle.darkBg : lvlStyle.lightBg,
                            color: darkMode ? lvlStyle.darkColor : lvlStyle.color,
                          }}
                        >
                          {story.cefrLevel}
                        </span>
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          {isDone && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white shadow-xs">
                              <Check className="h-3 w-3" />
                              <span>{t("Done", "Đã đọc")}</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteStoryMutation.mutate(story.id);
                            }}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-rose-500"
                            title={t("Delete article", "Xóa bài đọc")}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="absolute bottom-2.5 left-3 right-3 text-[11px] font-bold text-white/90 truncate">
                          {story.topic}
                        </div>
                      </div>
                      <div className="p-4 space-y-1.5">
                        <h3 className="text-[15px] font-extrabold leading-snug line-clamp-2">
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
                      <span className="text-[12.5px] font-extrabold" style={{ color: "var(--brand-primary)" }}>
                        {isDone ? t("Read again", "Đọc lại") : t("Read now", "Đọc ngay")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 1: CURATED STORY LIBRARY */
        <div className="space-y-4">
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
        </div>
      )}

      {/* PERSONAL LINK & DAILY FEED POPUP MODAL */}
      {newsModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => {
            setNewsModalOpen(false);
            setEditingFeedId(null);
          }}
        >
          <div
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
                  {newsModalMode === "article" ? <Link2 className="h-5 w-5" /> : <Rss className="h-5 w-5" />}
                </div>
                <div>
                  <h3 className="text-[16px] font-extrabold leading-tight">
                    {editingFeedId
                      ? t("Edit Daily News Source", "Chỉnh sửa nguồn tin hằng ngày")
                      : newsModalMode === "article"
                        ? t("Import Article from Link", "Tạo bài đọc từ Link")
                        : t("Follow Daily News Source", "Theo dõi nguồn tin hằng ngày")}
                  </h3>
                  <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {newsModalMode === "article"
                      ? t("Paste any English article or blog URL.", "Dán link bài báo/blog tiếng Anh bất kỳ.")
                      : t("Auto-fetches 1 fresh bilingual article every day.", "Mỗi ngày tự lấy 1 bài mới từ nguồn của bạn.")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewsModalOpen(false);
                  setEditingFeedId(null);
                }}
                className="rounded-xl p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode switcher inside modal (hidden when editing an existing feed) */}
            {!editingFeedId && (
            <div
              className="grid grid-cols-2 rounded-xl border p-1"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <button
                type="button"
                onClick={() => setNewsModalMode("article")}
                className={`rounded-lg py-1.5 text-[12px] font-bold transition ${
                  newsModalMode === "article" ? "btn-primary" : ""
                }`}
                style={newsModalMode === "article" ? undefined : { color: "var(--text-secondary)" }}
              >
                🔗 {t("Single Link", "Đọc 1 link ngay")}
              </button>
              <button
                type="button"
                onClick={() => setNewsModalMode("feed")}
                className={`rounded-lg py-1.5 text-[12px] font-bold transition ${
                  newsModalMode === "feed" ? "btn-primary" : ""
                }`}
                style={newsModalMode === "feed" ? undefined : { color: "var(--text-secondary)" }}
              >
                📡 {t("Daily Source", "Theo dõi mỗi ngày")}
              </button>
            </div>
            )}

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                  {newsModalMode === "article" ? t("Article URL", "Đường dẫn bài viết") : t("RSS / Blog URL", "Link RSS / Trang tin")}
                </label>
                <input
                  type="url"
                  value={importUrl}
                  onChange={(e) => {
                    setImportUrl(e.target.value);
                    if (importUrlError) setImportUrlError(null);
                  }}
                  placeholder="https://techcrunch.com/..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-[13px] font-medium outline-none focus:border-[var(--brand-primary)]"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: importUrlError ? "#EF4444" : "var(--border-subtle)",
                  }}
                />
                {importUrlError && (
                  <p className="text-[11.5px] font-semibold text-rose-500">{importUrlError}</p>
                )}
              </div>

              {newsModalMode === "feed" && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                      {t("Source Name", "Tên nguồn (tùy chọn)")}
                    </label>
                    <input
                      type="text"
                      value={importLabel}
                      onChange={(e) => setImportLabel(e.target.value)}
                      placeholder={t("e.g., TechCrunch AI", "VD: Tin Công nghệ TechCrunch")}
                      className="w-full rounded-xl border px-3.5 py-2 text-[13px] font-medium outline-none focus:border-[var(--brand-primary)]"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11.5px] font-bold" style={{ color: "var(--text-muted)" }}>
                      {t("Quick presets:", "Gợi ý nguồn chuẩn 1 bấm:")}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_FEEDS.map((p) => (
                        <button
                          key={p.url}
                          type="button"
                          onClick={() => {
                            setImportUrl(p.url);
                            setImportLabel(p.label);
                          }}
                          className="rounded-full border px-2.5 py-1 text-[11px] font-bold transition hover:border-[var(--brand-primary)]"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {p.tag}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {newsModalMode === "feed" && (
                <div className="space-y-1.5">
                  <div className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                    {t("Daily Update Time", "Giờ tự động lấy tin mỗi ngày")}
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {DAILY_HOUR_OPTIONS.map((opt) => (
                      <button
                        key={opt.hour}
                        type="button"
                        onClick={() => setImportHour(opt.hour)}
                        className={`rounded-xl border py-1.5 text-[12px] font-bold transition ${
                          importHour === opt.hour ? "btn-primary border-transparent" : ""
                        }`}
                        style={
                          importHour === opt.hour
                            ? undefined
                            : {
                                backgroundColor: "var(--bg-elevated)",
                                borderColor: "var(--border-subtle)",
                                color: "var(--text-secondary)",
                              }
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                  {t("Target Reading Level", "Trình độ muốn chuyển đổi")}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["A2", "B1", "B2", "C1"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setImportLevel(lvl)}
                      className={`rounded-xl border py-2 text-[12px] font-extrabold transition ${
                        importLevel === lvl ? "btn-primary border-transparent" : ""
                      }`}
                      style={
                        importLevel === lvl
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
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <button
                type="button"
                onClick={() => setNewsModalOpen(false)}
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
                type="button"
                disabled={!importUrl.trim() || importUrlMutation.isPending}
                onClick={() => {
                  const trimmedUrl = importUrl.trim();
                  const urlErr = validateArticleUrl(trimmedUrl);
                  if (urlErr) {
                    setImportUrlError(urlErr);
                    return;
                  }
                  setImportUrlError(null);
                  if (newsModalMode === "feed") {
                    let fallbackHost = "My Feed";
                    try {
                      fallbackHost = new URL(trimmedUrl).hostname.replace(/^www\./, "");
                    } catch {
                      // ignore
                    }
                    const updatedFeed: PersonalReadingFeed = {
                      id: editingFeedId ?? `feed-${Date.now()}`,
                      label: importLabel.trim() || fallbackHost,
                      url: trimmedUrl,
                      cefrLevel: importLevel,
                      dailyHour: importHour,
                      lastSyncedDate: editingFeedId
                        ? personalFeeds.find((f) => f.id === editingFeedId)?.lastSyncedDate
                        : undefined,
                    };
                    if (editingFeedId) {
                      saveFeeds(personalFeeds.map((f) => (f.id === editingFeedId ? updatedFeed : f)));
                      onToast?.(t("Updated daily source!", "Đã cập nhật nguồn tin!"));
                    } else {
                      saveFeeds([updatedFeed, ...personalFeeds.filter((f) => f.url !== trimmedUrl)]);
                      void handleSyncFeed(updatedFeed);
                    }
                    setEditingFeedId(null);
                    setNewsModalOpen(false);
                    setImportUrl("");
                    setImportLabel("");
                    setHubTab("news");
                  } else {
                    importUrlMutation.mutate({
                      url: trimmedUrl,
                      cefrLevel: importLevel,
                      sourceLabel: importLabel.trim() || undefined,
                    });
                  }
                }}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-[13px] font-bold disabled:opacity-60"
              >
                {importUrlMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {importUrlMutation.isPending
                    ? t("Importing...", "Đang tạo bài...")
                    : editingFeedId
                      ? t("Save Changes", "Lưu thay đổi")
                      : newsModalMode === "feed"
                        ? t("Save & Fetch Today", "Lưu & lấy tin ngay")
                        : t("Import & Read", "Tạo bài đọc ngay")}
                </span>
              </button>
            </div>
          </div>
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
