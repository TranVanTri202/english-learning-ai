"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LumaMascot, LumaPrismLogo, LumaRobotAvatar, LumaRobotMascot, ThemeMascotImage } from "./luma-mascot";
import { LumaFeedbackOverlay } from "./luma-mascot-companion";
import { ClayIcon } from "./luma-clay-icons";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  Bookmark,
  Flame,
  Headphones,
  Home,
  Languages,
  Layers,
  Loader2,
  LogOut,
  Menu,
  Mic,
  Moon,
  PenTool,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Link2,
  Film,
  Globe,
  Lock,
  Music,
  Volume2,
  X,
} from "lucide-react";
import type { CefrLevel } from "@english-learning/contracts";
import { UiLanguage } from "@english-learning/shared";
import { AiCoachWidget, type ProactiveCoachAlert } from "@/components/ai-coach-widget";
import { AiGuidedBar } from "@/components/ai-guided-bar";
import { AuthCard } from "@/components/auth-card";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { GoalCelebration } from "@/components/goal-celebration";
import { GrammarScreen } from "@/components/grammar-screen";
import { ListeningWorkspace } from "@/components/listening-workspace";
import { ProgressScreen } from "@/components/progress-screen";
import { ReadingScreen } from "@/components/reading-screen";
import { ReviewScreen } from "@/components/review-screen";
import { SpeakingScreen } from "@/components/speaking-screen";
import { ToeicScreen } from "@/components/toeic-screen";
import { TranslationScreen } from "@/components/translation-screen";
import { VocabularyScreen } from "@/components/vocabulary-screen";
import { WritingScreen } from "@/components/writing-screen";
import { TodayHome } from "@/components/today-home";
import {
  CoachStudioScreen,
  type CoachStudioSection,
} from "@/components/coach-studio/coach-studio-screen";
import { apiClient } from "@/lib/api";
import { playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { ThemeAmbientBg } from "@/components/theme-ambient-bg";
import { useAuthStore } from "@/stores/auth-store";
import { useGamificationStore } from "@/stores/gamification-store";
import { useCoachStore } from "@/stores/coach-store";
import { type ThemeAccent, useUiStore } from "@/stores/ui-store";
import {
  SPEECH_RATES,
  VOICE_OPTIONS,
  useVoiceStore,
} from "@/stores/voice-store";

const COACH_V3_ENABLED = process.env.NEXT_PUBLIC_COACH_V3_ENABLED !== "false";

type NavTabId =
  | "overview"
  | "coach-today"
  | "coach-roadmap"
  | "coach-exam"
  | "coach-mistakes"
  | "create"
  | "listening"
  | "speaking"
  | "reading"
  | "writing"
  | "grammar"
  | "toeic"
  | "translation"
  | "vocabulary"
  | "review"
  | "progress"
  | "settings";

export function DashboardShell() {
  const queryClient = useQueryClient();
  const {
    lang,
    darkMode,
    sidebarCollapsed,
    setLang,
    setDarkMode,
    toggleLang,
    toggleDarkMode,
    toggleSidebar,
  } = useUiStore();
  const { user, initialized, setSession, setUser, setPreference, setInitialized, clearSession } =
    useAuthStore();

  const [activeTab, setActiveTab] = useState<NavTabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileHeaderHidden, setMobileHeaderHidden] = useState(false);
  const [lessonSearch, setLessonSearch] = useState("");
  const [lessonScope, setLessonScope] = useState<"mine" | "community">("mine");
  const [lessonTypeFilter, setLessonTypeFilter] = useState<
    "ALL" | "YOUTUBE" | "FACEBOOK" | "TIKTOK"
  >("ALL");
  const [toast, setToast] = useState<string | null>(null);

  // Create Lesson form state
  const [importMode, setImportMode] = useState<"youtube" | "facebook" | "tiktok">("youtube");
  const [inlinePlatform, setInlinePlatform] = useState<"youtube" | "tiktok" | "facebook">("youtube");
  const [mobileAiLessonOpen, setMobileAiLessonOpen] = useState(false);
  const [vocabResetSignal, setVocabResetSignal] = useState(0);
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newSubtitleText, setNewSubtitleText] = useState("");
  const [createUrlError, setCreateUrlError] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [deletingLessonIds, setDeletingLessonIds] = useState<string[]>([]);
  const [toeicFocused, setToeicFocused] = useState(false);
  const [speakingFocused, setSpeakingFocused] = useState(false);
  const [aiCoachHidden, setAiCoachHidden] = useState(false);
  const [aiCoachOpenSignal, setAiCoachOpenSignal] = useState(0);
  const [cefrPopoverOpen, setCefrPopoverOpen] = useState(false);
  const [voiceRegionFilter, setVoiceRegionFilter] = useState<"ALL" | "US" | "UK" | "OTHER">("ALL");

  const handleHideAiCoach = () => {
    setAiCoachHidden(true);
    if (user) {
      void apiClient
        .updateMyPreferences({ aiCoachHidden: true })
        .then((pref) => setPreference(pref))
        .catch(() => {});
    }
    showToast(
      t(
        "AI Coach hidden. Reopen anytime from your Avatar menu.",
        "Đã ẩn nút Trợ lý AI. Bấm Avatar góc phải để mở lại bất cứ lúc nào!",
      ),
    );
  };

  // Auto-hide top header on mobile when scrolling down, smoothly reveal on scroll up
  useEffect(() => {
    setMobileHeaderHidden(false);
  }, [activeTab]);

  useEffect(() => {
    if (mobileMenuOpen || userMenuOpen) {
      setMobileHeaderHidden(false);
      return;
    }
    let lastY = window.scrollY;
    const onScroll = () => {
      const curY = window.scrollY;
      if (curY <= 36) {
        setMobileHeaderHidden(false);
        lastY = curY;
        return;
      }
      const delta = curY - lastY;
      if (delta > 10 && curY > 72) {
        setMobileHeaderHidden(true);
        lastY = curY;
      } else if (delta < -8) {
        setMobileHeaderHidden(false);
        lastY = curY;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobileMenuOpen, userMenuOpen]);

  const handleOpenAiCoachFromMenu = () => {
    setUserMenuOpen(false);
    setAiCoachHidden(false);
    if (user) {
      void apiClient
        .updateMyPreferences({ aiCoachHidden: false })
        .then((pref) => setPreference(pref))
        .catch(() => {});
    }
    setAiCoachOpenSignal((n) => n + 1);
  };
  const [pendingDeleteLesson, setPendingDeleteLesson] = useState<{
    id: string;
    title: string;
  } | null>(null);

  // Settings form state
  const [settingsName, setSettingsName] = useState("");
  const [settingsGoal, setSettingsGoal] = useState(30);
  const [settingsCefr, setSettingsCefr] = useState<CefrLevel>("B1");
  const selectedVoice = useVoiceStore((s) => s.voice);
  const speechRate = useVoiceStore((s) => s.rate);
  const useCharacterVoices = useVoiceStore((s) => s.useCharacterVoices);
  const setSelectedVoice = useVoiceStore((s) => s.setVoice);
  const setSpeechRate = useVoiceStore((s) => s.setRate);
  const setUseCharacterVoices = useVoiceStore((s) => s.setUseCharacterVoices);
  const syncVoiceFromPreference = useVoiceStore((s) => s.syncFromPreference);
  const syncGameStatsFromPreference = useGamificationStore((s) => s.syncFromPreference);
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const [studiedSeconds, setStudiedSeconds] = useState(0);
  const [celebratedDate, setCelebratedDate] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [proactiveAlert, setProactiveAlert] = useState<ProactiveCoachAlert | null>(
    null,
  );
  const [listeningInitialMode, setListeningInitialMode] = useState<
    "LISTEN_AND_READ" | "DICTATION" | undefined
  >(undefined);
  const [toeicResumeExam, setToeicResumeExam] = useState(false);
  const [translationLessonTopic, setTranslationLessonTopic] = useState<string | null>(null);
  const [translationLessonLevel, setTranslationLessonLevel] = useState<CefrLevel | null>(null);

  useEffect(() => {
    if (activeTab !== "overview" && showCelebration) {
      setShowCelebration(false);
    }
  }, [activeTab, showCelebration]);

  // Track real daily study time & sync directly to PostgreSQL DB when actively studying
  useEffect(() => {
    if (!user) return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const dbSeconds = user.preference?.studySecondsByDate?.[todayKey] ?? 0;
    setStudiedSeconds((prev) => Math.max(prev, dbSeconds));

    const activeStudyTabs: NavTabId[] = [
      "coach-today",
      "coach-roadmap",
      "coach-exam",
      "coach-mistakes",
      "listening",
      "speaking",
      "reading",
      "writing",
      "grammar",
      "toeic",
      "translation",
      "vocabulary",
      "review",
    ];
    if (!activeStudyTabs.includes(activeTab)) return;

    let ticksSinceFlush = 0;
    let latestSeconds = Math.max(studiedSeconds, dbSeconds);

    const flushToDb = (secondsToSave: number) => {
      const existingMap = user.preference?.studySecondsByDate ?? {};
      const nextMap: Record<string, number> = {};
      // Keep recent 14 days cleanly in DB JSON
      const entries = Object.entries({ ...existingMap, [todayKey]: secondsToSave })
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 14);
      for (const [k, v] of entries) {
        nextMap[k] = v;
      }
      void apiClient
        .updateMyPreferences({ studySecondsByDate: nextMap })
        .then((updatedPref) => {
          const curUser = useAuthStore.getState().user;
          if (curUser) {
            setUser({ ...curUser, preference: updatedPref });
          }
        })
        .catch(() => {
          // Ignore transient network errors
        });
    };

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setStudiedSeconds((prev) => {
        const next = prev + 10;
        latestSeconds = next;
        ticksSinceFlush += 1;
        if (ticksSinceFlush >= 3) {
          ticksSinceFlush = 0;
          flushToDb(next);
        }
        return next;
      });
    }, 10_000);

    return () => {
      window.clearInterval(timer);
      if (ticksSinceFlush > 0 && latestSeconds > dbSeconds) {
        flushToDb(latestSeconds);
      }
    };
  }, [user?.id, activeTab]);

  // Trigger fireworks + proactive AI Coach message once per day when daily goal is reached
  useEffect(() => {
    if (!user) return;
    const goalMinutes = user.preference?.dailyGoalMinutes ?? 30;
    const studiedMinutes = Math.floor(studiedSeconds / 60);
    if (studiedMinutes < goalMinutes) return;

    const todayDate = new Date().toISOString().slice(0, 10);
    const storageKey = `luma-goal-celebrated-${user.id}`;
    const alreadyCelebratedToday =
      celebratedDate === todayDate ||
      (typeof window !== "undefined" && window.localStorage.getItem(storageKey) === todayDate);
    if (alreadyCelebratedToday) {
      if (celebratedDate !== todayDate) setCelebratedDate(todayDate);
      return;
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, todayDate);
    }
    setCelebratedDate(todayDate);
    setShowCelebration(true);
    playSuccessSound(false);
    setProactiveAlert({
      id: `goal-${todayDate}`,
      bubbleText:
        lang === UiLanguage.VI
          ? `🎉 Đạt mục tiêu ${goalMinutes} phút hôm nay rồi!`
          : `🎉 You hit today's ${goalMinutes}-min goal!`,
      message:
        lang === UiLanguage.VI
          ? `🎉 Tuyệt vời ${user.fullName}! Bạn vừa hoàn thành mục tiêu **${goalMinutes} phút** học hôm nay rồi! Giữ vững chuỗi ngày học nhé — bạn có muốn ôn nhanh vài thẻ từ vựng hoặc thử thêm 1 bài TOEIC không?`
          : `🎉 Awesome job ${user.fullName}! You just reached today's **${goalMinutes}-minute** study goal! Want to review a few flashcards or try a quick TOEIC drill?`,
      suggestedTab: "review",
      suggestedActionLabel:
        lang === UiLanguage.VI ? "Ôn nhanh từ vựng" : "Quick Vocab Review",
    });
  }, [user, studiedSeconds, lang]);

  const t = (en: string, vi: string) => (lang === UiLanguage.VI ? vi : en);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Restore session silently via HttpOnly refresh cookie on mount (single-flight safe)
  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        if (document.cookie.includes("luma_csrf_token=")) {
          const auth = await apiClient.refreshSessionOnce();
          if (auth && !cancelled) {
            setSession(auth);
            if (auth.user.preference) {
              setLang(auth.user.preference.uiLanguage === "en" ? UiLanguage.EN : UiLanguage.VI);
              setDarkMode(auth.user.preference.theme === "dark");
              document.documentElement.dataset.accent = "panda";
              setAiCoachHidden(Boolean(auth.user.preference.aiCoachHidden));
            }
            return;
          }
        }
      } catch {
        // Not logged in or refresh expired
      }
      if (!cancelled) {
        setInitialized(true);
      }
    }
    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, [setInitialized, setLang, setDarkMode, setSession]);

  // Proactively keep the 15-min access token fresh every 12 minutes & when returning to tab
  useEffect(() => {
    if (!user) return;
    const PROACTIVE_INTERVAL_MS = 12 * 60 * 1000;
    const VISIBILITY_STALE_MS = 10 * 60 * 1000;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void apiClient.refreshSessionOnce();
      }
    }, PROACTIVE_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const elapsed = Date.now() - apiClient.getLastRefreshedAt();
      if (elapsed >= VISIBILITY_STALE_MS) {
        void apiClient.refreshSessionOnce();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user]);

  // Sync settings form, voice preferences & game stats from DB when user loads
  useEffect(() => {
    if (user) {
      setSettingsName(user.fullName);
      if (user.preference) {
        setSettingsGoal(user.preference.dailyGoalMinutes);
        setSettingsCefr(user.preference.cefrLevel);
        syncVoiceFromPreference(user.preference);
        syncGameStatsFromPreference(user.preference.gameStats);
      }
    }
  }, [user, syncVoiceFromPreference, syncGameStatsFromPreference]);

  const lessonsQuery = useQuery({
    queryKey: ["lessons", lessonScope, lessonSearch],
    queryFn: () =>
      apiClient.listLessons({
        limit: 20,
        search: lessonSearch.trim() || undefined,
        scope: lessonScope,
      }),
    enabled: Boolean(user),
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      const hasActive = items.some(
        (l) => l.status !== "READY" && l.status !== "FAILED",
      );
      return hasActive ? 3000 : false;
    },
  });

  const myLessonsStatsQuery = useQuery({
    queryKey: ["lessons", "mine-stats"],
    queryFn: () =>
      apiClient.listLessons({
        limit: 50,
        scope: "mine",
      }),
    enabled: Boolean(user),
  });

  const progressQuery = useQuery({
    queryKey: ["progress-summary"],
    queryFn: () => apiClient.getProgressSummary(),
    enabled: Boolean(user),
  });

  const createLessonMutation = useMutation({
    mutationFn: async () => {
      const trimmed = newSourceUrl.trim();
      const isYt =
        importMode === "youtube" ||
        (() => {
          try {
            const h = new URL(trimmed).hostname.toLowerCase();
            return h === "youtu.be" || h === "youtube.com" || h.endsWith(".youtube.com");
          } catch {
            return false;
          }
        })();
      if (isYt) {
        return apiClient.importYouTubeLesson({
          youtubeUrl: trimmed,
          subtitleText: newSubtitleText.trim() || undefined,
        });
      }
      return apiClient.importLessonFromUrl({
        sourceUrl: trimmed,
        retainVideo: false,
      });
    },
    onSuccess: () => {
      setNewSourceUrl("");
      setNewSubtitleText("");
      setCreateUrlError(null);
      void queryClient.invalidateQueries({ queryKey: ["lessons"] });
      showToast(t("Lesson queued for AI processing!", "Đã đưa bài học vào hàng đợi xử lý AI!"));
      setSelectedLessonId(null);
      setActiveTab("listening");
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : t("Failed to create lesson", "Lỗi tạo bài học"));
    },
  });

  const retryLessonMutation = useMutation({
    mutationFn: (id: string) => apiClient.retryLesson(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["lessons"] });
      showToast(t("Retrying pipeline...", "Đang thử lại quy trình xử lý..."));
    },
  });

  const deleteLessonMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteLesson(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["lessons"] });
      showToast(t("Lesson deleted", "Đã xóa bài học"));
    },
  });

  const toggleLessonVisibilityMutation = useMutation({
    mutationFn: ({ id, isPublic }: { id: string; isPublic: boolean }) =>
      apiClient.updateLesson(id, { isPublic }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["lessons"] });
      showToast(
        updated.isPublic
          ? t("Published to Community Library!", "Đã công khai bài học lên Thư viện chung!")
          : t("Set to Private (only visible to you)", "Đã chuyển bài học sang Riêng tư!"),
      );
    },
    onError: (err) => {
      showToast(
        err instanceof Error
          ? err.message
          : t("Failed to update visibility", "Không đổi được trạng thái công khai"),
      );
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const updatedUser = await apiClient.updateMe({ fullName: settingsName.trim() });
      const updatedPref = await apiClient.updateMyPreferences({
        uiLanguage: lang,
        theme: darkMode ? "dark" : "light",
        cefrLevel: settingsCefr,
        dailyGoalMinutes: settingsGoal,
      });
      return { updatedUser, updatedPref };
    },
    onSuccess: ({ updatedUser, updatedPref }) => {
      setUser(updatedUser);
      setPreference(updatedPref);
      showToast(t("Settings saved", "Đã lưu cài đặt"));
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : t("Failed to save settings", "Lỗi lưu cài đặt"));
    },
  });

  const handleToggleDarkMode = () => {
    const nextDark = !darkMode;
    toggleDarkMode();
    if (user) {
      void apiClient
        .updateMyPreferences({ theme: nextDark ? "dark" : "light" })
        .catch(() => {
          // Ignore transient network errors
        });
    }
  };

  const handleToggleLang = () => {
    const nextLang = lang === UiLanguage.VI ? UiLanguage.EN : UiLanguage.VI;
    toggleLang();
    if (user) {
      void apiClient
        .updateMyPreferences({ uiLanguage: nextLang })
        .then((updatedPref) => setPreference(updatedPref))
        .catch(() => {
          // Ignore transient network errors
        });
    }
  };

  const handleLogout = async () => {
    try {
      await apiClient.logout();
    } catch {
      // Clear local state regardless
    }
    clearSession();
    queryClient.removeQueries({ queryKey: ["lessons"] });
    showToast(t("Signed out", "Đã đăng xuất"));
  };

  const navGroups = [
    {
      label: t("LEARN", "HỌC TẬP"),
      items: [
        { id: "overview" as const, label: t("Today", "Hôm nay"), icon: Home },
        { id: "listening" as const, label: t("Listening", "Luyện nghe"), icon: Headphones },
        { id: "speaking" as const, label: t("Speaking", "Giao tiếp AI"), icon: Mic },
        { id: "toeic" as const, label: t("TOEIC", "Luyện TOEIC"), icon: Award },
        { id: "translation" as const, label: t("Translation", "Luyện dịch"), icon: Languages },
      ],
    },
    {
      label: t("MY LEARNING", "HÀNH TRÌNH"),
      items: [
        { id: "vocabulary" as const, label: t("My Vocabulary", "Từ vựng"), icon: Bookmark },
        { id: "review" as const, label: t("Review", "Ôn tập"), icon: Layers },
        { id: "progress" as const, label: t("My Progress", "Tiến độ học"), icon: BarChart3 },
        { id: "settings" as const, label: t("Settings", "Cài đặt"), icon: Settings },
      ],
    },
  ];

  const pageTitleMap: Record<NavTabId, string> = {
    overview: t("Overview", "Tổng quan"),
    "coach-today": t("Today's AI 1-on-1 Lesson", "Học hôm nay (AI 1-1)"),
    "coach-roadmap": t("My Learning Roadmap", "Lộ trình của tôi"),
    "coach-exam": t("Level-Up Exam Center", "Phòng thi lên trình"),
    "coach-mistakes": t("Mistakes & FSRS Reviews", "Sổ lỗi & Ôn tập"),
    create: t("Create Lesson", "Tạo bài học mới"),
    listening: t("Listening & Lessons", "Luyện nghe & Bài học"),
    speaking: t("AI Speaking Roleplay", "Giao tiếp AI (Roleplay)"),
    reading: t("Smart Reading Studio", "Luyện đọc thông minh"),
    writing: t("Smart Writing Studio", "Luyện viết thông minh"),
    grammar: t("Grammar & 12 Tenses", "Ngữ pháp & 12 Thì"),
    toeic: t("TOEIC Practice & Mock Test", "Luyện & Thi TOEIC (7 Part)"),
    vocabulary: t("My Vocabulary", "Sổ tay từ vựng"),
    review: t("Smart Review", "Ôn tập thông minh"),
    translation: t("Translation Practice", "Luyện dịch Việt - Anh"),
    progress: t("My Progress", "Tiến độ học tập"),
    settings: t("Settings", "Cài đặt"),
  };

  const selectTab = (id: NavTabId) => {
    if (id === "listening") {
      setSelectedLessonId(null);
      setListeningInitialMode(undefined);
      if ((myLessonsStatsQuery.data?.items?.length ?? 0) === 0) {
        setLessonScope("community");
      }
    }
    if (id === "vocabulary") {
      setVocabResetSignal((n) => n + 1);
    }
    if (id !== "toeic") {
      setToeicResumeExam(false);
    }
    if (id !== "translation") {
      setTranslationLessonTopic(null);
      setTranslationLessonLevel(null);
    }
    setActiveTab(id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (id === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", id);
      }
      if (url.toString() !== window.location.href) {
        window.history.pushState({ tab: id }, "", url.toString());
      }
    }
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const validTabs = new Set<NavTabId>([
      "overview",
      "coach-today",
      "coach-roadmap",
      "coach-exam",
      "coach-mistakes",
      "create",
      "listening",
      "speaking",
      "reading",
      "writing",
      "grammar",
      "toeic",
      "vocabulary",
      "review",
      "translation",
      "progress",
      "settings",
    ]);
    const syncFromUrl = () => {
      const rawTab = new URLSearchParams(window.location.search).get("tab");
      const tabParam = (rawTab === "translate" ? "translation" : rawTab) as NavTabId | null;
      if (tabParam && validTabs.has(tabParam)) {
        setActiveTab(tabParam);
      } else if (!tabParam) {
        setActiveTab("overview");
      }
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const isListeningFocus = activeTab === "listening" && Boolean(selectedLessonId);
  const isMobileFocusLesson =
    isListeningFocus ||
    (activeTab === "toeic" && toeicFocused) ||
    ((activeTab === "speaking" || activeTab === "translation" || activeTab === "vocabulary" || activeTab === "grammar" || activeTab === "reading" || activeTab === "writing") && speakingFocused);

  const primaryTabs = [
    { id: "overview" as const, label: t("Today", "Hôm nay"), mobileLabel: t("Today", "Hôm nay"), icon: Home },
    { id: "listening" as const, label: t("Listening", "Luyện nghe"), mobileLabel: t("Listen", "Nghe"), icon: Headphones },
    { id: "speaking" as const, label: t("Speaking", "Giao tiếp"), mobileLabel: t("Speak", "Giao tiếp"), icon: Mic },
    { id: "toeic" as const, label: "TOEIC", mobileLabel: "TOEIC", icon: Award },
    { id: "translation" as const, label: t("Translate", "Luyện dịch"), mobileLabel: t("Trans", "Dịch"), icon: Languages },
    { id: "vocabulary" as const, label: t("Vocab", "Từ vựng"), mobileLabel: t("Vocab", "Từ vựng"), icon: Bookmark },
  ];

  const handleCreateLessonSubmit = (e: FormEvent) => {
    e.preventDefault();
    setCreateUrlError(null);
    const trimmed = newSourceUrl.trim();
    if (!trimmed) {
      setCreateUrlError(t("Please enter a valid URL.", "Vui lòng dán đường dẫn bài học."));
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      setCreateUrlError(
        t(
          "Invalid URL format. Please paste a full https:// link.",
          "Đường dẫn không hợp lệ. Vui lòng dán đầy đủ link bắt đầu bằng https://.",
        ),
      );
      return;
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      setCreateUrlError(
        t("Only http:// or https:// links are supported.", "Chỉ hỗ trợ đường dẫn http:// hoặc https://."),
      );
      return;
    }

    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const isYouTubeHost =
      host === "youtu.be" ||
      host === "youtube.com" ||
      host.endsWith(".youtube.com");
    const isTikTokValid =
      (host === "tiktok.com" || host.endsWith(".tiktok.com")) &&
      (host.startsWith("vm.") || host.startsWith("vt.") || path.includes("/video/") || path.includes("/t/"));
    const isFacebookReelValid =
      host === "fb.watch" ||
      ((host === "facebook.com" || host.endsWith(".facebook.com")) &&
        (path.startsWith("/reel/") || path.startsWith("/reels/") || path.startsWith("/share/r/") || path.startsWith("/share/v/")));

    if (importMode === "youtube" && !isYouTubeHost) {
      setCreateUrlError(
        t(
          "Please paste a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).",
          "Bạn đang chọn YouTube — vui lòng dán đúng link YouTube (youtube.com/watch?v=..., youtu.be/... hoặc youtube.com/shorts/...).",
        ),
      );
      return;
    }

    if (importMode === "facebook" && !isFacebookReelValid) {
      setCreateUrlError(
        t(
          "Please paste a valid Facebook Reel link (facebook.com/reel/... or fb.watch/...).",
          "Bạn đang chọn Facebook Reel — vui lòng dán đúng link Facebook Reel (facebook.com/reel/... hoặc fb.watch/...).",
        ),
      );
      return;
    }

    if (importMode === "tiktok" && !isTikTokValid) {
      setCreateUrlError(
        t(
          "Please paste a valid TikTok video link (tiktok.com/.../video/... or vt.tiktok.com/...).",
          "Bạn đang chọn TikTok — vui lòng dán đúng link video TikTok (tiktok.com/.../video/... hoặc vt.tiktok.com/...).",
        ),
      );
      return;
    }

    createLessonMutation.mutate();
  };

  const handleInlineCreateLesson = (e?: FormEvent): boolean => {
    e?.preventDefault();
    setCreateUrlError(null);
    const trimmed = newSourceUrl.trim();
    if (!trimmed) {
      setCreateUrlError(t("Please paste a video link.", "Vui lòng dán link video."));
      return false;
    }
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      setCreateUrlError(
        t(
          "Invalid URL format. Please paste a full https:// link.",
          "Đường dẫn không hợp lệ. Vui lòng dán đầy đủ link bắt đầu bằng https://.",
        ),
      );
      return false;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      setCreateUrlError(
        t("Only http:// or https:// links are supported.", "Chỉ hỗ trợ đường dẫn http:// hoặc https://."),
      );
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const isYouTubeHost = host === "youtu.be" || host === "youtube.com" || host.endsWith(".youtube.com");
    const isTikTokHost =
      (host === "tiktok.com" || host.endsWith(".tiktok.com")) &&
      (host.startsWith("vm.") || host.startsWith("vt.") || path.includes("/video/") || path.includes("/t/"));
    const isFacebookHost =
      host === "fb.watch" ||
      ((host === "facebook.com" || host.endsWith(".facebook.com")) &&
        (path.startsWith("/reel/") || path.startsWith("/reels/") || path.startsWith("/share/r/") || path.startsWith("/share/v/")));

    if (inlinePlatform === "youtube" && !isYouTubeHost) {
      setCreateUrlError(
        t(
          "Please paste a valid YouTube link or switch platform.",
          "Link không phải YouTube — hãy dán link YouTube hoặc chọn đúng nguồn bên dưới.",
        ),
      );
      return false;
    }
    if (inlinePlatform === "tiktok" && !isTikTokHost) {
      setCreateUrlError(
        t(
          "Please paste a valid TikTok video link (tiktok.com/.../video/... or vt.tiktok.com/...).",
          "Vui lòng dán đúng link video TikTok (tiktok.com/.../video/... hoặc vt.tiktok.com/...).",
        ),
      );
      return false;
    }
    if (inlinePlatform === "facebook" && !isFacebookHost) {
      setCreateUrlError(
        t(
          "Please paste a valid Facebook Reel link (facebook.com/reel/... or fb.watch/...).",
          "Chỉ hỗ trợ link Facebook Reel (facebook.com/reel/... hoặc fb.watch/...).",
        ),
      );
      return false;
    }

    setLessonScope("mine");
    setImportMode(inlinePlatform);
    createLessonMutation.mutate();
    return true;
  };

  const handleSaveSettingsSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveSettingsMutation.mutate();
  };

  const dailyGoal = user?.preference?.dailyGoalMinutes ?? 30;
  const userInitials = user
    ? user.fullName
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "LU";

  const dueCount = progressQuery.data?.vocabularyDue ?? 0;
  const readyLessons = (lessonsQuery.data?.items ?? []).filter((l) => l.status === "READY");

  useEffect(() => {
    if (user?.preference?.coachStateJson) {
      useCoachStore.getState().hydrateFromServer(user.preference.coachStateJson);
    }
  }, [user?.preference?.coachStateJson]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (initialized && !user && window.location.search) {
      window.history.replaceState(null, "", "/");
    }
  }, [initialized, user]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!userMenuOpen && !cefrPopoverOpen && !mobileAiLessonOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setCefrPopoverOpen(false);
        setMobileAiLessonOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [userMenuOpen, cefrPopoverOpen, mobileAiLessonOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    document.documentElement.dataset.accent = "panda";
    if (user?.preference) {
      setAiCoachHidden(Boolean(user.preference.aiCoachHidden));
    }
  }, [user?.preference?.aiCoachHidden]);

  const latestReadyLesson =
    (selectedLessonId ? readyLessons.find((l) => l.id === selectedLessonId) : undefined) ??
    readyLessons[0] ??
    null;

  const isPandaShell = Boolean(user) && !isListeningFocus;

  const coachProfileQuery = useQuery({
    queryKey: ["coach-v3-profile", user?.id],
    queryFn: () => apiClient.getCoachProfile(),
    enabled: Boolean(user) && COACH_V3_ENABLED,
    staleTime: 60_000,
  });

  const isGuidedCoachMode =
    COACH_V3_ENABLED && coachProfileQuery.data?.mode === "GUIDED";

  const coachModeMutation = useMutation({
    mutationFn: (mode: "GUIDED" | "FREE") =>
      apiClient.updateCoachProfile({ mode }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["coach-v3-profile", user?.id], updated);
      void queryClient.invalidateQueries({ queryKey: ["coach-v3-roadmap"] });
      if (updated.mode === "GUIDED") {
        selectTab("coach-today");
        showToast(
          t(
            "Switched to AI 1-on-1 Guided Mode",
            "Đã chuyển sang chế độ AI Kèm 1-1!",
          ),
        );
      } else {
        selectTab("overview");
        showToast(
          t(
            "Switched to Free Study Mode",
            "Đã chuyển sang chế độ Tự học tự do!",
          ),
        );
      }
    },
  });

  useEffect(() => {
    if (!coachProfileQuery.data) return;
    if (coachProfileQuery.data.mode === "GUIDED" && activeTab === "overview") {
      setActiveTab("coach-today");
    } else if (
      coachProfileQuery.data.mode === "FREE" &&
      activeTab.startsWith("coach-")
    ) {
      setActiveTab("overview");
    }
  }, [coachProfileQuery.data?.mode, activeTab]);

  const pandaSidebarSections: Array<{
    title?: string;
    items: Array<{ id: NavTabId; label: string; icon: typeof Home; badge?: number }>;
  }> = isGuidedCoachMode
    ? [
        {
          title: t("AI 1-ON-1 TUTOR", "AI KÈM 1-1"),
          items: [
            { id: "coach-today", label: t("Today's Lesson", "Học hôm nay"), icon: Sparkles },
            { id: "coach-roadmap", label: t("My Roadmap", "Lộ trình của tôi"), icon: BookOpen },
            { id: "coach-exam", label: t("Level-Up Exams", "Phòng thi lên trình"), icon: Award },
            { id: "coach-mistakes", label: t("Mistakes & FSRS", "Sổ lỗi & Ôn tập"), icon: RotateCcw },
          ],
        },
      ]
    : [
        {
          items: [
            { id: "overview", label: t("Today", "Hôm nay"), icon: Home },
            { id: "progress", label: t("My Progress", "Tiến độ học tập"), icon: BarChart3 },
          ],
        },
        {
          title: t("SKILLS", "KỸ NĂNG"),
          items: [
            { id: "listening", label: t("Listening", "Luyện nghe"), icon: Headphones },
            { id: "speaking", label: t("Speaking", "Giao tiếp"), icon: Mic },
            { id: "reading", label: t("Reading", "Luyện đọc"), icon: BookOpen },
            { id: "writing", label: t("Writing", "Luyện viết"), icon: PenTool },
            { id: "translation", label: t("Translation", "Luyện dịch"), icon: Languages },
            { id: "grammar", label: t("Grammar", "Ngữ pháp"), icon: Layers },
          ],
        },
        {
          title: t("REVIEW", "ÔN TẬP"),
          items: [
            { id: "vocabulary", label: t("Vocabulary", "Từ vựng"), icon: BookOpen },
          ],
        },
        {
          title: t("EXAMS", "LUYỆN THI"),
          items: [{ id: "toeic", label: "TOEIC", icon: Award }],
        },
      ];

  const pandaBreadcrumbLabel: Record<NavTabId, string> = {
    overview: t("Today", "Hôm nay"),
    "coach-today": t("Today's Lesson", "Học hôm nay"),
    "coach-roadmap": t("My Roadmap", "Lộ trình của tôi"),
    "coach-exam": t("Level-Up Exams", "Phòng thi lên trình"),
    "coach-mistakes": t("Mistakes & FSRS", "Sổ lỗi & Ôn tập"),
    progress: t("My Progress", "Tiến độ học tập"),
    listening: t("Listening", "Luyện nghe"),
    speaking: t("Speaking", "Giao tiếp"),
    reading: t("Reading", "Luyện đọc"),
    writing: t("Writing", "Luyện viết"),
    translation: t("Translation", "Luyện dịch"),
    grammar: t("Grammar", "Ngữ pháp"),
    create: t("Create Lesson", "Tạo bài học"),
    vocabulary: t("Vocabulary", "Từ vựng"),
    review: t("Smart Review", "Ôn tập"),
    toeic: "TOEIC",
    settings: t("Settings", "Cài đặt"),
  };

  return (
    <div className={darkMode ? "dark" : ""} data-accent="panda">
      <div
        className={`luma-aurora-bg relative min-h-screen flex ${
          isPandaShell ? "flex-row" : "flex-col"
        } overflow-x-clip`}
        style={{ color: "var(--text-primary)" }}
      >
        <ThemeAmbientBg darkMode={darkMode} />

        {/* Panda Studio Collapsible Left Sidebar (Desktop) */}
        {isPandaShell && (
          <aside
            className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen z-40 luma-panda-sidebar transition-[width] duration-200 ${
              sidebarCollapsed ? "w-[74px]" : "w-[228px]"
            }`}
          >
            {/* Sidebar Brand Header */}
            <div
              className={`flex items-center shrink-0 ${
                sidebarCollapsed
                  ? "flex-col justify-center gap-2 px-2 py-3"
                  : "h-16 px-4 justify-between gap-2"
              }`}
            >
              <button
                type="button"
                onClick={() => selectTab("overview")}
                className="flex items-center gap-2.5 min-w-0 group"
              >
                <LumaRobotAvatar className="w-9 h-9 shrink-0 transition-transform duration-200 group-hover:scale-105" />
                {!sidebarCollapsed && (
                  <span
                    className="text-[22px] font-black tracking-tight leading-none"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    luma.
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={toggleSidebar}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition hover:opacity-80"
                style={{
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-muted)",
                  backgroundColor: "var(--bg-surface)",
                }}
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={sidebarCollapsed ? t("Expand sidebar", "Mở rộng menu") : t("Collapse sidebar", "Thu gọn menu")}
              >
                {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Sidebar Navigation Groups */}
            <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
              {pandaSidebarSections.map((section, sIdx) => (
                <div key={section.title ?? `sec-${sIdx}`} className="space-y-1">
                  {section.title && !sidebarCollapsed && (
                    <div
                      className="px-3 pb-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {section.title}
                    </div>
                  )}
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectTab(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center ${
                          sidebarCollapsed ? "justify-center px-2" : "justify-between px-3"
                        } py-2.5 rounded-2xl text-[13.5px] transition-all ${
                          isActive ? "font-bold" : "font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                        }`}
                        style={{
                          backgroundColor: isActive ? "var(--brand-primary-soft)" : "transparent",
                          color: isActive ? "var(--brand-primary-text)" : "var(--text-secondary)",
                        }}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="w-[18px] h-[18px] shrink-0" />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </span>
                        {!sidebarCollapsed && item.badge !== undefined && (
                          <span
                            className="rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold"
                            style={{
                              backgroundColor: "var(--brand-primary)",
                              color: "#FFFFFF",
                            }}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* Sidebar Footer: Settings */}
            <div className="p-3 border-t shrink-0" style={{ borderColor: "var(--border-subtle)" }}>
              <button
                type="button"
                onClick={() => selectTab("settings")}
                title={sidebarCollapsed ? t("Settings", "Cài đặt") : undefined}
                className={`w-full flex items-center ${
                  sidebarCollapsed ? "justify-center px-2" : "gap-3 px-3"
                } py-2.5 rounded-2xl text-[13.5px] transition-all ${
                  activeTab === "settings"
                    ? "font-bold"
                    : "font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                }`}
                style={{
                  backgroundColor: activeTab === "settings" ? "var(--brand-primary-soft)" : "transparent",
                  color: activeTab === "settings" ? "var(--brand-primary-text)" : "var(--text-secondary)",
                }}
              >
                <Settings className="w-[18px] h-[18px] shrink-0" />
                {!sidebarCollapsed && <span>{t("Settings", "Cài đặt")}</span>}
              </button>
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Navigation (Panda Breadcrumb Topbar OR Nordic Frosted Glass Nav) */}
        {user && !isListeningFocus && (
        <header
          className={`luma-panda-topbar h-16 sticky top-0 z-40 transition-transform duration-300 ease-out will-change-transform ${
            mobileHeaderHidden ? "-translate-y-full lg:translate-y-0" : "translate-y-0"
          } ${isMobileFocusLesson ? "hidden lg:block" : ""}`}
        >
          <div className="max-w-[1340px] h-full mx-auto px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Mobile Brand & Desktop Breadcrumb */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden flex h-10 w-10 items-center justify-center rounded-full border bg-white/70 dark:bg-white/5"
                style={{ borderColor: "var(--border-subtle)" }}
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <button
                onClick={() => selectTab("overview")}
                className="lg:hidden flex items-center gap-2 text-left"
              >
                <LumaRobotAvatar className="w-8 h-8 shrink-0" />
                <span
                  className="text-[18px] font-black tracking-tight"
                  style={{ color: "var(--brand-primary)" }}
                >
                  luma.
                </span>
              </button>
              <div className="hidden lg:flex items-center gap-2 text-[13.5px]">
                <button
                  type="button"
                  onClick={() => selectTab(isGuidedCoachMode ? "coach-today" : "overview")}
                  className="inline-flex items-center gap-1.5 font-medium transition hover:opacity-80"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {isGuidedCoachMode ? (
                    <Sparkles className="w-4 h-4 text-[#4E7E6A]" />
                  ) : (
                    <Home className="w-4 h-4" />
                  )}
                  <span>
                    {isGuidedCoachMode
                      ? t("AI 1-on-1", "AI Kèm 1-1")
                      : t("Free Study", "Tự học tự do")}
                  </span>
                </button>
                <span style={{ color: "var(--text-muted)" }}>/</span>
                <span className="font-bold" style={{ color: "var(--brand-primary-text)" }}>
                  {pandaBreadcrumbLabel[activeTab]}
                </span>
              </div>
            </div>

            {/* Right Actions — Unified Cohesive Pill Cluster */}
            <div className="flex items-center gap-2 shrink-0">
              {user && COACH_V3_ENABLED && (
                <button
                  type="button"
                  onClick={() => selectTab("settings")}
                  className="hidden sm:inline-flex h-9 items-center gap-1.5 px-3 rounded-full border text-[11.5px] font-bold transition hover:opacity-90"
                  style={{
                    backgroundColor: isGuidedCoachMode
                      ? "rgba(78, 126, 106, 0.14)"
                      : "var(--bg-surface)",
                    borderColor: isGuidedCoachMode
                      ? "rgba(78, 126, 106, 0.4)"
                      : "var(--border-subtle)",
                    color: isGuidedCoachMode
                      ? "var(--brand-primary-text)"
                      : "var(--text-secondary)",
                  }}
                  title={t("Change learning mode in Settings", "Đổi chế độ học trong Cài đặt")}
                >
                  {isGuidedCoachMode ? (
                    <Sparkles className="h-3.5 w-3.5 text-[#4E7E6A]" />
                  ) : (
                    <Layers className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isGuidedCoachMode
                      ? t("AI 1-on-1 Mode", "AI Kèm 1-1")
                      : t("Free Study Mode", "Tự học tự do")}
                  </span>
                </button>
              )}
              {user && (
                <div className="relative hidden md:block">
                  <button
                    type="button"
                    onClick={() => setCefrPopoverOpen((v) => !v)}
                    className="flex h-9 items-center gap-1.5 px-3 rounded-full border text-[11.5px] font-extrabold transition hover:opacity-90"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--brand-primary-text)",
                    }}
                    title={t("Target CEFR & current estimate", "Mục tiêu CEFR & năng lực hiện tại")}
                  >
                    <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                    <span>{t("Target", "Mục tiêu")}: {user.preference?.cefrLevel ?? "B1"}</span>
                  </button>
                  {cefrPopoverOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setCefrPopoverOpen(false)} />
                      <div
                        className="absolute right-0 mt-2 w-64 rounded-2xl border p-3.5 shadow-2xl z-50 space-y-2.5"
                        style={{
                          backgroundColor: darkMode ? "#181c2c" : "#ffffff",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="space-y-1">
                          <div className="text-[12.5px] font-extrabold" style={{ color: "var(--text-primary)" }}>
                            {t("Target", "Mục tiêu")}: CEFR {user.preference?.cefrLevel ?? "B1"}
                          </div>
                          <div className="text-[11.5px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                            {t(
                              "Your estimated proficiency updates automatically as you complete listening, reading, speaking, and TOEIC drills.",
                              "Năng lực ước lượng trong Lộ trình học tự động cập nhật theo bài Nghe, Đọc, Giao tiếp và TOEIC bạn hoàn thành.",
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setCefrPopoverOpen(false);
                              selectTab("progress");
                            }}
                            className="flex-1 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-90"
                            style={{
                              backgroundColor: "var(--brand-primary-soft)",
                              color: "var(--brand-primary-text)",
                            }}
                          >
                            {t("View Progress", "Xem tiến bộ")}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCefrPopoverOpen(false);
                              selectTab("settings");
                            }}
                            className="flex-1 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-90"
                            style={{
                              borderColor: "var(--border-subtle)",
                              color: "var(--text-primary)",
                            }}
                          >
                            {t("Edit Goal", "Chỉnh mục tiêu")}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
              {user && !isGuidedCoachMode && (
                <button
                  type="button"
                  onClick={() => setAiCoachOpenSignal((n) => n + 1)}
                  className="flex h-9 items-center gap-1.5 px-2.5 sm:px-3 rounded-full border text-[11.5px] font-extrabold transition hover:opacity-90"
                  style={{
                    backgroundColor: "var(--accent-lavender-soft)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--accent-lavender-text)",
                  }}
                  title={t("Open Luma AI Coach", "Mở Trợ lý AI Luma")}
                  aria-label={t("Open Luma AI Coach", "Mở Trợ lý AI Luma")}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">AI Coach</span>
                </button>
              )}
              {user && (
                <div
                  className="hidden sm:flex h-9 items-center gap-1.5 px-3 rounded-full text-[12px] font-bold"
                  style={{
                    backgroundColor: "var(--accent-warm-soft)",
                    color: "var(--accent-warm-text)",
                  }}
                  title={t("Study streak", "Chuỗi ngày học")}
                >
                  <img
                    src="/illustrations/icons/icon-streak.png"
                    alt="Streak"
                    className="h-4 w-4 object-contain shrink-0"
                  />
                  <span>
                    {progressQuery.data?.studyStreakDays ?? 0} {t("d", "ngày")}
                  </span>
                </div>
              )}

              {/* Unified Control Pill: Lang + Dark/Light */}
              <div
                className="flex h-10 sm:h-9 items-center gap-1 rounded-full border bg-white/70 dark:bg-white/5 px-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                style={{ borderColor: "var(--border-glass)" }}
              >
                <button
                  type="button"
                  onClick={handleToggleLang}
                  className="flex h-8 min-w-[36px] sm:h-7 items-center justify-center rounded-full px-2.5 text-[11.5px] font-extrabold transition hover:bg-black/5 dark:hover:bg-white/10"
                  style={{ color: "var(--text-primary)" }}
                  title={t("Switch language", "Đổi ngôn ngữ")}
                >
                  {lang === UiLanguage.VI ? "VI" : "EN"}
                </button>

                <span className="h-3.5 w-px bg-slate-300/60 dark:bg-white/10" />

                <button
                  type="button"
                  onClick={handleToggleDarkMode}
                  className="flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full transition hover:bg-black/5 dark:hover:bg-white/10"
                  style={{ color: darkMode ? "#fbbf24" : "var(--text-primary)" }}
                  aria-label="Toggle theme"
                  title={darkMode ? t("Light mode", "Chế độ sáng") : t("Dark mode", "Chế độ tối")}
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>

              {user && (
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="flex h-10 sm:h-9 items-center gap-2 p-1 md:pl-1 md:pr-3 rounded-full border bg-white/75 dark:bg-white/5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition hover:bg-white dark:hover:bg-white/10"
                    style={{ borderColor: "var(--border-glass)" }}
                  >
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.fullName}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[11.5px] font-bold shrink-0"
                        style={{
                          backgroundColor: "var(--accent-lavender-soft)",
                          color: "var(--accent-lavender-text)",
                        }}
                      >
                        {userInitials}
                      </div>
                    )}
                    <span className="hidden md:inline text-[12.5px] font-semibold max-w-[100px] truncate">
                      {user.fullName}
                    </span>
                  </button>

                  {userMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setUserMenuOpen(false)}
                      />
                      <div
                        className="absolute right-0 mt-2 w-56 rounded-2xl border p-2 shadow-2xl z-50 space-y-1"
                        style={{
                          backgroundColor: darkMode ? "#181c2c" : "#ffffff",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="px-3 py-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                          <div className="text-[13px] font-bold truncate">{user.fullName}</div>
                          <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                            {t("Target", "Mục tiêu")}: {user.preference?.cefrLevel ?? "B1"} · {dailyGoal} {t("min/day", "phút/ngày")}
                          </div>
                        </div>
                        <button
                          onClick={() => selectTab("progress")}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium hover:opacity-80 text-left"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <BarChart3 className="w-4 h-4" />
                          <span>{t("My Progress", "Tiến độ học tập")}</span>
                        </button>
                        {!isGuidedCoachMode && (
                          <button
                            onClick={handleOpenAiCoachFromMenu}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium hover:opacity-80 text-left"
                            style={{ color: "var(--text-primary)" }}
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>{t("Open Luma AI Coach", "Mở Trợ lý AI Luma")}</span>
                          </button>
                        )}
                        <button
                          onClick={() => selectTab("settings")}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium hover:opacity-80 text-left"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <Settings className="w-4 h-4" />
                          <span>{t("Account & Preferences", "Tài khoản & Cài đặt")}</span>
                        </button>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium hover:opacity-80 text-left border-t mt-1 pt-2.5"
                          style={{ color: "var(--status-error-text)", borderColor: "var(--border-subtle)" }}
                        >
                          <LogOut className="w-4 h-4" />
                          <span>{t("Sign Out", "Đăng xuất")}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside
              className="relative w-[272px] max-w-[85vw] h-full p-4 flex flex-col z-10 border-r shadow-2xl backdrop-blur-2xl"
              style={{
                backgroundColor: darkMode ? "rgba(13, 20, 29, 0.96)" : "rgba(255, 255, 255, 0.97)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <LumaRobotAvatar className="w-8 h-8 drop-shadow-sm" />
                  <span
                    className="font-black text-[20px] tracking-tight leading-none"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    luma.
                  </span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-4 overflow-y-auto">
                {pandaSidebarSections
                  .map((sec) => ({
                    label: sec.title ?? t("Overview", "Tổng quan"),
                    items: sec.items,
                  }))
                  .map((group) => (
                  <div key={group.label}>
                    <div
                      className="px-2 mb-1 text-[11px] font-semibold uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {group.label}
                    </div>
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => selectTab(item.id)}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium"
                            style={{
                              backgroundColor: isActive
                                ? "var(--brand-primary-soft)"
                                : "transparent",
                              color: isActive
                                ? "var(--brand-primary-text)"
                                : "var(--text-secondary)",
                            }}
                          >
                            <Icon className="w-4 h-4" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-auto pt-3 border-t shrink-0" style={{ borderColor: "var(--border-subtle)" }}>
                <button
                  type="button"
                  onClick={() => selectTab("settings")}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium"
                  style={{
                    backgroundColor: activeTab === "settings" ? "var(--brand-primary-soft)" : "transparent",
                    color: activeTab === "settings" ? "var(--brand-primary-text)" : "var(--text-secondary)",
                  }}
                >
                  <Settings className="w-4 h-4" />
                  <span>{t("Settings", "Cài đặt")}</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Learning Canvas (no z-index so fixed modals inside main can rise above z-40 sidebar & header) */}
        <main
          className={`relative flex-1 min-w-0 max-w-[1380px] w-full mx-auto ${
            isMobileFocusLesson
              ? "px-0 py-0 pb-0 lg:px-6 lg:py-6 lg:pb-10 space-y-0 lg:space-y-5"
              : "px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-10 lg:pb-10 space-y-4 sm:space-y-6"
          }`}
        >
          {!initialized ? (
            <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
              <div className="luma-card px-8 py-6 flex items-center justify-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-[14px]">
                  {t("Restoring session...", "Đang khôi phục phiên đăng nhập...")}
                </span>
              </div>
            </div>
          ) : !user ? (
            <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-2 sm:py-6">
              <AuthCard
                onSuccess={(mode) =>
                  showToast(
                    mode === "register"
                      ? t("Welcome to Luma AI!", "Chào mừng bạn đến với Luma AI!")
                      : t("Welcome back!", "Chào mừng trở lại!"),
                  )
                }
              />
            </div>
          ) : (
            <>
              {!isGuidedCoachMode &&
                activeTab !== "overview" &&
                !activeTab.startsWith("coach-") &&
                !isMobileFocusLesson && (
                  <AiGuidedBar
                    t={t}
                    activeTab={activeTab}
                    onNavigate={(tab) => selectTab(tab)}
                    onToast={showToast}
                  />
                )}
              {(activeTab === "coach-today" ||
                activeTab === "coach-roadmap" ||
                activeTab === "coach-exam" ||
                activeTab === "coach-mistakes") &&
              COACH_V3_ENABLED ? (
                <CoachStudioScreen
                  lang={lang === UiLanguage.VI ? "vi" : "en"}
                  section={activeTab.replace("coach-", "") as CoachStudioSection}
                  onNavigateSection={(sec) => selectTab(`coach-${sec}` as NavTabId)}
                />
              ) : activeTab === "overview" ? (
            <div className="w-full">
              <TodayHome
                t={t}
                isLoading={!progressQuery.data || lessonsQuery.isLoading}
                userName={user.fullName}
                cefrLevel={user.preference?.cefrLevel ?? "B1"}
                studiedMinutes={Math.floor(studiedSeconds / 60)}
                dailyGoal={dailyGoal}
                streakDays={progressQuery.data?.studyStreakDays ?? 0}
                dueReviewCount={dueCount}
                savedVocabCount={progressQuery.data?.vocabularyLearned ?? 0}
                weeklyActivity={progressQuery.data?.weeklyActivity}
                readyLessons={readyLessons}
                onOpenLesson={(lessonId, mode) => {
                  setListeningInitialMode(mode);
                  setSelectedLessonId(lessonId);
                  setActiveTab("listening");
                  if (typeof window !== "undefined") {
                    const url = new URL(window.location.href);
                    url.searchParams.set("tab", "listening");
                    window.history.pushState({ tab: "listening" }, "", url.toString());
                    window.scrollTo({ top: 0, behavior: "instant" });
                  }
                }}
                onResumeToeicTest={() => {
                  setToeicResumeExam(true);
                  selectTab("toeic");
                }}
                onEnableCoachV3={
                  COACH_V3_ENABLED
                    ? () => coachModeMutation.mutate("GUIDED")
                    : undefined
                }
                onTranslateLesson={(lesson) => {
                  setTranslationLessonTopic(lesson.title);
                  setTranslationLessonLevel((lesson.cefrLevel as CefrLevel) ?? null);
                  selectTab("translation");
                }}
                onNavigate={(tab) => selectTab(tab)}
              />
            </div>
            ) : activeTab === "create" ? (
              <section className="luma-card p-6 max-w-2xl mx-auto space-y-5">
                <h2 className="text-xl font-bold">{t("Create New Lesson", "Tạo bài học mới")}</h2>

                <div
                  className="grid grid-cols-3 p-1 rounded-xl gap-1"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setImportMode("youtube");
                      setCreateUrlError(null);
                    }}
                    className="py-2 rounded-lg text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
                    style={{
                      backgroundColor: importMode === "youtube" ? "var(--bg-surface)" : "transparent",
                    }}
                  >
                    <Film className="w-4 h-4" />
                    <span>YouTube</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImportMode("facebook");
                      setCreateUrlError(null);
                    }}
                    className="py-2 rounded-lg text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
                    style={{
                      backgroundColor: importMode === "facebook" ? "var(--bg-surface)" : "transparent",
                    }}
                  >
                    <Link2 className="w-4 h-4" />
                    <span>Facebook Reel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImportMode("tiktok");
                      setCreateUrlError(null);
                    }}
                    className="py-2 rounded-lg text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
                    style={{
                      backgroundColor: importMode === "tiktok" ? "var(--bg-surface)" : "transparent",
                    }}
                  >
                    <Link2 className="w-4 h-4" />
                    <span>TikTok</span>
                  </button>
                </div>

                {/* Helpful guide note */}
                <div
                  className="rounded-xl border px-4 py-3 text-[12.5px] leading-relaxed space-y-1"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                    {t("Recommended links & duration", "Gợi ý chọn link & thời lượng tốt nhất")}
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {importMode === "youtube" ? (
                      <li>
                        {t(
                          "YouTube: English videos with CC/subtitles (TED-Ed, BBC, podcasts, YouTube Shorts).",
                          "YouTube: Ưu tiên video tiếng Anh có phụ đề (CC) như TED-Ed, BBC Learning English, Podcast hoặc Shorts.",
                        )}
                      </li>
                    ) : importMode === "facebook" ? (
                      <li>
                        {t(
                          "Facebook Reel: Paste a public English Reel link (facebook.com/reel/... or fb.watch/...).",
                          "Facebook Reel: Dán link Facebook Reel tiếng Anh công khai (facebook.com/reel/... hoặc fb.watch/...).",
                        )}
                      </li>
                    ) : (
                      <li>
                        {t(
                          "TikTok: Paste a public English TikTok video link (tiktok.com/.../video/... or vt.tiktok.com/...).",
                          "TikTok: Dán link video TikTok tiếng Anh công khai (tiktok.com/.../video/... hoặc vt.tiktok.com/...).",
                        )}
                      </li>
                    )}
                    <li>
                      {t(
                        "Best length: 1–10 minutes (max ~20 min) for fast AI processing and focused practice.",
                        "Thời lượng khuyên dùng: 1 – 10 phút (tối đa ~20 phút) để AI tách câu nhanh và học trọn vẹn trong 1 buổi.",
                      )}
                    </li>
                  </ul>
                </div>

                <form onSubmit={handleCreateLessonSubmit} className="space-y-4">
                  {importMode === "youtube" ? (
                    <div key="youtube" className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[13px] font-medium">
                          {t("YouTube Video URL", "Dán link YouTube")}
                        </label>
                        <input
                          type="url"
                          required
                          value={newSourceUrl}
                          onChange={(e) => {
                            setNewSourceUrl(e.target.value);
                            if (createUrlError) setCreateUrlError(null);
                          }}
                          placeholder="https://www.youtube.com/watch?v=... hoặc https://youtu.be/..."
                          className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: createUrlError ? "var(--status-error)" : "var(--border-subtle)",
                          }}
                        />
                      </div>
                      <details className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                        <summary className="cursor-pointer font-medium">
                          {t("Optional: Paste .SRT / .VTT subtitles", "Tùy chọn: Dán phụ đề .SRT / .VTT (nếu video không có CC)")}
                        </summary>
                        <textarea
                          rows={3}
                          value={newSubtitleText}
                          onChange={(e) => setNewSubtitleText(e.target.value)}
                          placeholder="00:00:01,000 --> 00:00:04,000&#10;Hello everyone..."
                          className="w-full mt-2 px-3.5 py-2.5 rounded-xl border text-[12.5px] outline-none"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />
                      </details>
                    </div>
                  ) : (
                    <div key="url" className="space-y-1">
                      <label className="text-[13px] font-medium">
                        {t("TikTok or Direct MP3 / MP4 URL", "Dán link TikTok hoặc URL MP3 / MP4 trực tiếp")}
                      </label>
                      <input
                        type="url"
                        required
                        value={newSourceUrl}
                        onChange={(e) => {
                          setNewSourceUrl(e.target.value);
                          if (createUrlError) setCreateUrlError(null);
                        }}
                        placeholder="https://www.tiktok.com/@.../video/... hoặc https://example.com/audio.mp3"
                        className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: createUrlError ? "var(--status-error)" : "var(--border-subtle)",
                        }}
                      />
                    </div>
                  )}

                  {createUrlError && (
                    <p
                      className="text-[12.5px] font-medium px-3 py-2 rounded-xl"
                      style={{
                        backgroundColor: "var(--status-error-soft)",
                        color: "var(--status-error-text)",
                      }}
                    >
                      {createUrlError}
                    </p>
                  )}

                  <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {t(
                      "Title and CEFR level will be detected automatically by AI.",
                      "Tiêu đề và trình độ CEFR sẽ được AI tự động nhận diện.",
                    )}
                  </p>

                  <button
                    type="submit"
                    disabled={createLessonMutation.isPending}
                    className="px-5 py-2.5 rounded-xl font-semibold text-[13.5px] inline-flex items-center gap-2 disabled:opacity-60"
                    style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                  >
                    {createLessonMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{t("Create Lesson", "Tạo bài học")}</span>
                  </button>
                </form>
              </section>
            ) : activeTab === "writing" ? (
              <WritingScreen
                t={t}
                onToast={showToast}
                onFocusModeChange={setSpeakingFocused}
              />
            ) : activeTab === "reading" ? (
              <ReadingScreen
                t={t}
                onToast={showToast}
                onFocusModeChange={setSpeakingFocused}
              />
            ) : activeTab === "grammar" ? (
              <GrammarScreen
                t={t}
                onToast={showToast}
                onFocusModeChange={setSpeakingFocused}
              />
            ) : activeTab === "listening" ? (
              selectedLessonId ? (
                <ListeningWorkspace
                  lessonId={selectedLessonId}
                  initialMode={listeningInitialMode}
                  onBack={() => {
                    setSelectedLessonId(null);
                    setListeningInitialMode(undefined);
                  }}
                  t={t}
                  onToast={showToast}
                />
              ) : (
                (() => {
                const allLessons = lessonsQuery.data?.items ?? [];
                const myLessons = myLessonsStatsQuery.data?.items ?? (lessonScope === "mine" ? allLessons : []);
                const filteredLessons =
                  lessonTypeFilter === "ALL"
                    ? [...allLessons].sort((a, b) => a.sourceType.localeCompare(b.sourceType))
                    : lessonTypeFilter === "YOUTUBE"
                      ? allLessons.filter((l) => l.sourceType === "YOUTUBE_EMBED")
                      : lessonTypeFilter === "FACEBOOK"
                        ? allLessons.filter(
                            (l) =>
                              l.sourceType === "DIRECT_URL" &&
                              Boolean(l.sourceUrl && /(facebook\.com|fb\.watch)/i.test(l.sourceUrl)),
                          )
                        : allLessons.filter(
                            (l) =>
                              l.sourceType === "DIRECT_URL" &&
                              Boolean(l.sourceUrl && /tiktok\.com/i.test(l.sourceUrl)),
                          );

                const completedLessonsCount = myLessons.filter((l) => l.progressPercent >= 100).length;
                const listeningGoal = 5;
                const listeningGoalCount = Math.min(
                  listeningGoal,
                  Math.max(
                    completedLessonsCount,
                    myLessons.filter((l) => l.progressPercent > 0).length,
                  ),
                );
                const listeningGoalPct = Math.min(
                  100,
                  Math.round((listeningGoalCount / listeningGoal) * 100),
                );
                const avgListeningProgress =
                  myLessons.length > 0
                    ? Math.round(
                        myLessons.reduce((acc, l) => acc + (l.progressPercent ?? 0), 0) /
                          myLessons.length,
                      )
                    : 0;

                return (
                  <section className="space-y-3.5 sm:space-y-5 pb-2 page-enter">
                    {/* ROW 1: HERO BANNER (8 cols) + LISTENING PROGRESS CARD (4 cols) */}
                    <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
                      {/* Hero Banner Card */}
                      <div
                        className="luma-card lg:col-span-8 relative overflow-hidden p-4 sm:p-6 flex flex-row items-center justify-between gap-3 sm:gap-4"
                        style={{
                          background: darkMode
                            ? "linear-gradient(135deg, #191e34 0%, #232a4b 100%)"
                            : "linear-gradient(135deg, #ececf9 0%, #f4f4fc 100%)",
                          borderColor: !darkMode ? "#e2e0f4" : undefined,
                        }}
                      >
                        <div className="relative z-10 min-w-0 flex-1 sm:max-w-lg space-y-2.5 sm:space-y-3">
                          <div
                            className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                            style={{ color: "var(--brand-primary-text)" }}
                          >
                            <Headphones className="w-3.5 h-3.5 shrink-0" />
                            <span>{t("LISTENING STUDIO", "LUYỆN NGHE")}</span>
                            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          </div>

                          <h1 className="text-[19px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
                            {t("Practice Listening with Real Videos", "Luyện nghe tiếng Anh qua video")}
                          </h1>

                          <p className="text-[12.5px] sm:text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                            {t(
                              "Paste any YouTube, TikTok, or Facebook video link — AI generates bilingual subtitles, dictation exercises, and smart vocabulary.",
                              "Dán link YouTube, TikTok hoặc Facebook — AI tự tạo phụ đề song ngữ, bài nghe chép chính tả và lưu từ vựng.",
                            )}
                          </p>

                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (latestReadyLesson) {
                                  setSelectedLessonId(latestReadyLesson.id);
                                } else {
                                  document.getElementById("inline-listening-url-input")?.focus();
                                }
                              }}
                              className="btn-primary rounded-xl inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-[12.5px] sm:text-[13px] font-extrabold shadow-sm transition hover:opacity-95"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>
                                {latestReadyLesson
                                  ? t("Continue Listening", "Tiếp tục luyện nghe")
                                  : t("Start Listening", "Bắt đầu luyện nghe")}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Right Listening Mascot (Vertically Centered on Mobile & Desktop) */}
                        <div className="flex relative shrink-0 items-center justify-center sm:items-end sm:self-end sm:-mb-5 sm:-mr-1 select-none pointer-events-none">
                          <div
                            className="hidden sm:block absolute -top-2 right-2 z-20 rounded-2xl rounded-bl-sm px-3 py-1.5 text-[11.5px] font-bold shadow-sm whitespace-nowrap"
                            style={{
                              backgroundColor: "var(--bg-surface-strong)",
                              color: "var(--text-primary)",
                              border: "1px solid var(--border-subtle)",
                            }}
                          >
                            Let&apos;s listen &amp; shadow! 🎧
                          </div>
                          <ThemeMascotImage
                            pandaVariant="listening"
                            alt="Luma AI Listening Coach"
                            className="h-28 w-28 sm:h-44 sm:w-44 lg:h-48 lg:w-48 object-contain drop-shadow-md"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                      </div>

                      {/* Listening Progress Card */}
                      <div className="luma-card lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
                            <BarChart3 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                            <span>{t("Listening Progress", "Tiến độ luyện nghe")}</span>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="text-[13.5px]">
                                <span className="text-[16px] font-extrabold" style={{ color: "var(--text-primary)" }}>
                                  {listeningGoalCount}/{listeningGoal}
                                </span>{" "}
                                <span style={{ color: "var(--text-secondary)" }}>
                                  {t("lessons", "bài nghe")}
                                </span>
                              </div>
                              <span className="text-[13px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                                {listeningGoalPct}%
                              </span>
                            </div>

                            <div
                              className="h-2.5 w-full overflow-hidden rounded-full"
                              style={{ backgroundColor: "var(--bg-elevated)" }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${listeningGoalPct}%`,
                                  backgroundColor: "var(--brand-primary)",
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                          <div className="rounded-xl p-2.5 text-center border bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25">
                            <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-4 w-4 shrink-0" />
                              <span>{completedLessonsCount}</span>
                            </div>
                            <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                              {t("Completed", "Đã xong")}
                            </div>
                          </div>

                          <div className="rounded-xl p-2.5 text-center border bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/25">
                            <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-indigo-700 dark:text-indigo-300">
                              <Headphones className="h-4 w-4 shrink-0" />
                              <span>{myLessons.length}</span>
                            </div>
                            <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                              {t("My Lessons", "Bài của tôi")}
                            </div>
                          </div>

                          <div className="rounded-xl p-2.5 text-center border bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/25">
                            <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold leading-tight text-amber-700 dark:text-amber-300">
                              <Award className="h-4 w-4 shrink-0" />
                              <span>{avgListeningProgress > 0 ? `${avgListeningProgress}%` : "—"}</span>
                            </div>
                            <div className="text-[10.5px] sm:text-[11px] mt-1 font-medium whitespace-nowrap" style={{ color: "var(--text-secondary)" }}>
                              {t("Avg. Progress", "Hoàn thành TB")}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ROW 2: CONTINUE LESSON (only when an in-progress lesson exists) + COMPACT CREATE AI BAR */}
                    <div className={`grid grid-cols-1 gap-4 ${latestReadyLesson ? "lg:grid-cols-12" : ""}`}>
                      {latestReadyLesson && (
                        <div className="luma-card lg:col-span-6 p-4 sm:p-5 flex flex-col justify-between gap-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
                              <span
                                className="flex h-6 w-6 items-center justify-center rounded-full"
                                style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}
                              >
                                <Play className="h-3 w-3 fill-current ml-0.5" />
                              </span>
                              <span>{t("Continue Lesson", "Tiếp tục bài học")}</span>
                            </div>
                            {completedLessonsCount > 0 && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                                style={{
                                  backgroundColor: "var(--status-success-soft)",
                                  color: "var(--status-success-text)",
                                }}
                              >
                                {completedLessonsCount} {t("done", "đã xong")}
                              </span>
                            )}
                          </div>

                          <div
                            className="flex items-center gap-3.5 rounded-2xl border p-3"
                            style={{
                              backgroundColor: "var(--bg-elevated)",
                              borderColor: "var(--border-subtle)",
                            }}
                          >
                            <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-black/80 shadow-xs">
                              {latestReadyLesson.sourceType === "YOUTUBE_EMBED" && latestReadyLesson.youtubeVideoId ? (
                                <img
                                  src={`https://i.ytimg.com/vi/${latestReadyLesson.youtubeVideoId}/hqdefault.jpg`}
                                  alt={latestReadyLesson.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <img
                                  src={apiClient.getLessonThumbnailUrl(latestReadyLesson.id)}
                                  alt={latestReadyLesson.title}
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="truncate text-[13.5px] font-extrabold leading-snug">
                                {latestReadyLesson.title}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: "var(--text-muted)" }}>
                                <span
                                  className="rounded-md px-1.5 py-0.5 font-bold"
                                  style={{
                                    backgroundColor: "var(--brand-primary-soft)",
                                    color: "var(--brand-primary-text)",
                                  }}
                                >
                                  {latestReadyLesson.cefrLevel ?? "B1"}
                                </span>
                                <span>
                                  {latestReadyLesson.sourceType === "YOUTUBE_EMBED"
                                    ? "YouTube"
                                    : latestReadyLesson.sourceUrl &&
                                        /(facebook\.com|fb\.watch)/i.test(latestReadyLesson.sourceUrl)
                                      ? "Facebook Reel"
                                      : latestReadyLesson.sourceUrl &&
                                          /tiktok\.com/i.test(latestReadyLesson.sourceUrl)
                                        ? "TikTok"
                                        : "Video / Audio"}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div
                                  className="h-1.5 flex-1 overflow-hidden rounded-full"
                                  style={{ backgroundColor: "var(--bg-surface-strong)" }}
                                >
                                  <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                      width: `${Math.max(8, latestReadyLesson.progressPercent)}%`,
                                      backgroundColor: "var(--brand-primary)",
                                    }}
                                  />
                                </div>
                                <span className="text-[11px] font-extrabold shrink-0" style={{ color: "var(--brand-primary-text)" }}>
                                  {latestReadyLesson.progressPercent}%
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedLessonId(latestReadyLesson.id)}
                              className="btn-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm transition hover:scale-105"
                              title={t("Continue lesson", "Tiếp tục học")}
                            >
                              <Play className="h-4 w-4 fill-current ml-0.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Compact Create Lesson with AI Trigger Bar -> Opens Modal Popup */}
                      <section
                        className={`luma-card p-3.5 sm:px-5 sm:py-4 flex items-center ${latestReadyLesson ? "lg:col-span-6" : ""}`}
                        style={{
                          background: darkMode
                            ? "linear-gradient(135deg, rgba(76, 52, 138, 0.34) 0%, rgba(28, 25, 48, 0.94) 100%)"
                            : "linear-gradient(135deg, #f4efff 0%, #faf6ff 100%)",
                          borderColor: darkMode ? "rgba(167, 139, 250, 0.32)" : "#dfd2fc",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setMobileAiLessonOpen(true)}
                          className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left"
                        >
                          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                              style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}
                            >
                              <Sparkles className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[14.5px] font-extrabold leading-snug">
                                {t("Create Lesson with AI", "Tạo bài nghe từ YouTube / TikTok / Facebook")}
                              </div>
                              <div className="text-[12px] mt-0.5 leading-snug" style={{ color: "var(--text-secondary)" }}>
                                {t(
                                  "Paste any video link — AI generates transcripts, translations & dictation drills.",
                                  "Dán link video bất kỳ — AI tự tách phụ đề song ngữ và bài tập nghe chép.",
                                )}
                              </div>
                            </div>
                          </div>
                          <span className="inline-flex w-full sm:w-auto justify-center shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-bold btn-ai-magic">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>{t("Create AI", "Tạo bài AI")}</span>
                          </span>
                        </button>
                      </section>
                    </div>

                    {/* Create Lesson with AI Modal Popup */}
                    {mobileAiLessonOpen && (
                      <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={t("Create Lesson with AI", "Tạo bài nghe bằng AI")}
                        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                        onClick={() => setMobileAiLessonOpen(false)}
                      >
                        <form
                          onSubmit={(e) => {
                            if (handleInlineCreateLesson(e)) {
                              setMobileAiLessonOpen(false);
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="luma-card w-full max-w-xl p-5 sm:p-6 space-y-4 shadow-2xl border luma-pop-in"
                          style={{
                            backgroundColor: "var(--bg-surface-strong)",
                            borderColor: "var(--border-subtle)",
                          }}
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
                                <div className="text-[15.5px] font-extrabold leading-tight">
                                  {t("Create Lesson with AI", "Tạo bài học bằng AI")}
                                </div>
                                <div className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                                  {t("Choose platform and paste a public video URL.", "Chọn nền tảng và dán link video công khai.")}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setMobileAiLessonOpen(false)}
                              className="h-9 w-9 inline-flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
                              style={{ color: "var(--text-muted)" }}
                              aria-label={t("Close", "Đóng")}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Platform Selector Pills: YouTube / TikTok / Facebook */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              [
                                { id: "youtube", label: "YouTube" },
                                { id: "tiktok", label: "TikTok" },
                                { id: "facebook", label: "Facebook" },
                              ] as const
                            ).map((plat) => {
                              const active = inlinePlatform === plat.id;
                              return (
                                <button
                                  key={plat.id}
                                  type="button"
                                  onClick={() => {
                                    setInlinePlatform(plat.id);
                                    setImportMode(plat.id);
                                    if (createUrlError) setCreateUrlError(null);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition hover:opacity-95"
                                  style={
                                    active
                                      ? {
                                          backgroundColor: "var(--brand-primary-action)",
                                          borderColor: "var(--brand-primary-action)",
                                          color: "#ffffff",
                                        }
                                      : {
                                          backgroundColor: "var(--bg-elevated)",
                                          borderColor: "var(--border-subtle)",
                                          color: "var(--text-secondary)",
                                        }
                                  }
                                >
                                  <span>{plat.label}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-1">
                              <Link2
                                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                style={{ color: "var(--text-muted)" }}
                              />
                              <input
                                id="inline-listening-url-input"
                                type="url"
                                value={newSourceUrl}
                                onChange={(e) => {
                                  setNewSourceUrl(e.target.value);
                                  if (createUrlError) setCreateUrlError(null);
                                }}
                                placeholder={
                                  inlinePlatform === "youtube"
                                    ? t("Paste YouTube link (youtube.com/watch?v=...)", "Dán link YouTube (youtube.com/watch?v=...)")
                                    : inlinePlatform === "tiktok"
                                      ? t("Paste TikTok link (tiktok.com/@.../video/...)", "Dán link TikTok (tiktok.com/@.../video/...)")
                                      : t("Paste Facebook Reel link (facebook.com/reel/...)", "Dán link Facebook Reel (facebook.com/reel/...)")
                                }
                                className="w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                                style={{
                                  backgroundColor: "var(--bg-canvas)",
                                  borderColor: createUrlError ? "var(--status-error)" : "var(--border-subtle)",
                                }}
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={createLessonMutation.isPending || !newSourceUrl.trim()}
                              className="btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold disabled:opacity-60"
                            >
                              {createLessonMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              )}
                              <span>
                                {createLessonMutation.isPending
                                  ? t("Creating...", "Đang tạo...")
                                  : t("Create Lesson", "Tạo bài học")}
                              </span>
                            </button>
                          </div>

                          {createUrlError && (
                            <div className="text-[12px] font-semibold" style={{ color: "var(--status-error-text)" }}>
                              {createUrlError}
                            </div>
                          )}
                        </form>
                      </div>
                    )}

                    {/* ROW 3: EXPLORE TOOLBAR (Scope + Source Filters + Search) */}
                    <div className="space-y-3 pt-1">
                      <h2 className="text-[18px] font-extrabold tracking-tight">
                        {lessonScope === "mine"
                          ? t("My Lessons", "Bài học của tôi")
                          : t("Community Library", "Thư viện chung")}
                      </h2>
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                          {/* Underline Scope Tabs */}
                          <div className="flex items-center gap-5">
                            {[
                              { id: "mine", label: t("My Lessons", "Bài của tôi") },
                              { id: "community", label: t("Community", "Thư viện chung") },
                            ].map((scopeTab) => {
                              const active = lessonScope === scopeTab.id;
                              return (
                                <button
                                  key={scopeTab.id}
                                  type="button"
                                  onClick={() => setLessonScope(scopeTab.id as "mine" | "community")}
                                  className="relative py-1.5 text-[13.5px] transition"
                                  style={{
                                    color: active ? "var(--brand-primary-text)" : "var(--text-secondary)",
                                    fontWeight: active ? 700 : 500,
                                  }}
                                >
                                  <span>{scopeTab.label}</span>
                                  {active && (
                                    <span
                                      className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full"
                                      style={{ backgroundColor: "var(--brand-primary)" }}
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          <span className="hidden sm:inline-block h-4 w-px" style={{ backgroundColor: "var(--border-subtle)" }} />

                          {/* Compact Source Filter Chips */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              [
                                { id: "ALL", label: t("All", "Tất cả") },
                                { id: "YOUTUBE", label: "YouTube" },
                                { id: "FACEBOOK", label: "Facebook Reel" },
                                { id: "TIKTOK", label: "TikTok" },
                              ] as const
                            ).map((tab) => {
                              const active = lessonTypeFilter === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setLessonTypeFilter(tab.id)}
                                  className="rounded-lg px-2.5 py-1 text-[12px] font-semibold transition"
                                  style={
                                    active
                                      ? {
                                          backgroundColor: "var(--brand-primary-soft)",
                                          color: "var(--brand-primary-text)",
                                          border: "1px solid var(--brand-primary)",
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
                        </div>

                        <div className="relative w-full sm:w-64 shrink-0">
                          <Search
                            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            style={{ color: "var(--text-muted)" }}
                          />
                          <input
                            type="text"
                            value={lessonSearch}
                            onChange={(e) => setLessonSearch(e.target.value)}
                            placeholder={t("Search lessons...", "Tìm kiếm bài học...")}
                            className="w-full pl-9 pr-3.5 py-2 rounded-xl border text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                            style={{
                              backgroundColor: "var(--bg-surface)",
                              borderColor: "var(--border-subtle)",
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* ROW 4: 4-COLUMN POLISHED LESSON GRID */}
                    <div className="space-y-3">

                      {lessonsQuery.isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                          {[1, 2, 3, 4].map((n) => (
                            <div key={n} className="luma-card p-5 h-64 animate-pulse" />
                          ))}
                        </div>
                      ) : filteredLessons.length === 0 ? (
                        <div className="luma-card p-8 text-center space-y-3">
                          <BookOpen className="w-8 h-8 mx-auto" style={{ color: "var(--text-muted)" }} />
                          <div className="font-semibold">
                            {t("No matching lessons", "Không có bài học nào")}
                          </div>
                          <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                            {t("Create a new lesson or try another filter.", "Hãy tạo bài học mới hoặc chọn bộ lọc khác.")}
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                          {filteredLessons.map((lesson) => {
                            const isDone = lesson.progressPercent >= 100;
                            const isInProgress = lesson.progressPercent > 0 && lesson.progressPercent < 100;
                            const dur = lesson.durationSeconds
                              ? `${Math.floor(lesson.durationSeconds / 60)}:${Math.floor(lesson.durationSeconds % 60).toString().padStart(2, "0")}`
                              : "";
                            const isDeleting = deletingLessonIds.includes(lesson.id);
                            return (
                              <div
                                key={lesson.id}
                                className={`luma-card luma-card-interactive p-3 flex flex-col justify-between gap-3 transition-all duration-300 ease-out ${
                                  isDeleting ? "opacity-0 scale-95 -translate-y-1 pointer-events-none" : "opacity-100 scale-100"
                                }`}
                              >
                                <div className="space-y-2.5">
                                  {/* Padded Rounded Thumbnail */}
                                  <div
                                    onClick={() => lesson.status === "READY" && setSelectedLessonId(lesson.id)}
                                    className="relative aspect-video rounded-xl overflow-hidden bg-black/85 cursor-pointer group"
                                  >
                                    {lesson.sourceType === "YOUTUBE_EMBED" && lesson.youtubeVideoId ? (
                                      <img
                                        src={`https://i.ytimg.com/vi/${lesson.youtubeVideoId}/hqdefault.jpg`}
                                        alt={lesson.title}
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                      />
                                    ) : lesson.sourceType === "DIRECT_URL" ? (
                                      <img
                                        src={apiClient.getLessonThumbnailUrl(lesson.id)}
                                        alt={lesson.title}
                                        onError={(e) => {
                                          e.currentTarget.style.display = "none";
                                        }}
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
                                        {lesson.sourceType === "UPLOAD_MP4" ? <Film className="w-7 h-7" /> : <Music className="w-7 h-7" />}
                                      </div>
                                    )}
                                    {dur && (
                                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-[10.5px] font-semibold text-white">
                                        {dur}
                                      </span>
                                    )}
                                  </div>

                                  {/* Title */}
                                  <h3 className="font-bold text-[14px] leading-snug line-clamp-2">
                                    {lesson.title}
                                  </h3>

                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: "var(--text-muted)" }}>
                                      <span style={{ color: "var(--brand-primary-text)", fontWeight: 700 }}>
                                        {lesson.cefrLevel ?? "B1"}
                                      </span>
                                      <span>·</span>
                                      <span>
                                        {lesson.sourceType === "YOUTUBE_EMBED"
                                          ? "YouTube"
                                          : lesson.sourceUrl &&
                                              /(facebook\.com|fb\.watch)/i.test(lesson.sourceUrl)
                                            ? "Facebook Reel"
                                            : lesson.sourceUrl &&
                                                /tiktok\.com/i.test(lesson.sourceUrl)
                                              ? "TikTok"
                                              : "Video URL"}
                                      </span>
                                    </div>

                                    <div
                                      className="flex items-center gap-1.5 text-[11.5px] font-semibold"
                                      style={{
                                        color:
                                          lesson.status === "FAILED"
                                            ? "var(--status-error-text)"
                                            : isDone
                                              ? "var(--status-success-text)"
                                              : isInProgress
                                                ? "var(--brand-primary-text)"
                                                : "var(--text-muted)",
                                      }}
                                    >
                                      {isDone && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                                      <span className="truncate">
                                        {lesson.status === "FAILED"
                                          ? t("Processing failed", "Lỗi xử lý")
                                          : lesson.status !== "READY"
                                            ? lesson.status
                                            : isDone
                                              ? t("Completed", "Đã hoàn thành")
                                              : isInProgress
                                                ? t("Studying", "Đang học")
                                                : t("Not started", "Chưa học")}
                                        {" · "}
                                        {lesson.progressPercent}% {t("done", "hoàn thành")}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Bottom Full-Width CTA + Actions */}
                                <div className="flex items-center gap-2 pt-1">
                                  {lesson.status === "READY" ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedLessonId(lesson.id);
                                        setActiveTab("listening");
                                      }}
                                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-bold transition ${
                                        isDone ? "glass-pill hover:opacity-85" : "btn-accent"
                                      }`}
                                    >
                                      {isDone ? (
                                        <>
                                          <RotateCcw className="h-3.5 w-3.5" />
                                          <span>{t("Review", "Xem lại")}</span>
                                        </>
                                      ) : (
                                        <>
                                          <Play className="h-3.5 w-3.5" />
                                          <span>{isInProgress ? t("Continue", "Tiếp tục học") : t("Start", "Bắt đầu học")}</span>
                                        </>
                                      )}
                                    </button>
                                  ) : (
                                    <div className="flex-1 text-center py-2 text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                                      {lesson.status}...
                                    </div>
                                  )}

                                  {lesson.userId === user?.id && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={toggleLessonVisibilityMutation.isPending}
                                        onClick={() =>
                                          toggleLessonVisibilityMutation.mutate({
                                            id: lesson.id,
                                            isPublic: !lesson.isPublic,
                                          })
                                        }
                                        className="glass-pill px-2.5 py-2 rounded-xl inline-flex items-center gap-1 text-[11.5px] font-bold transition hover:opacity-85 shrink-0 disabled:opacity-50"
                                        style={{
                                          color: lesson.isPublic
                                            ? "var(--brand-primary-text)"
                                            : "var(--text-muted)",
                                          backgroundColor: lesson.isPublic
                                            ? "var(--brand-primary-soft)"
                                            : undefined,
                                        }}
                                        title={
                                          lesson.isPublic
                                            ? t("Public — click to make Private", "Đang Công khai — bấm để chuyển sang Riêng tư")
                                            : t("Private — click to Publish", "Đang Riêng tư — bấm để Công khai lên Thư viện chung")
                                        }
                                      >
                                        {lesson.isPublic ? (
                                          <Globe className="w-3.5 h-3.5" />
                                        ) : (
                                          <Lock className="w-3.5 h-3.5" />
                                        )}
                                        <span className="hidden sm:inline">
                                          {lesson.isPublic
                                            ? t("Public", "Công khai")
                                            : t("Private", "Riêng tư")}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPendingDeleteLesson({
                                            id: lesson.id,
                                            title: lesson.title,
                                          })
                                        }
                                        className="glass-pill p-2 rounded-xl hover:text-rose-500 transition-colors shrink-0"
                                        style={{ color: "var(--text-muted)" }}
                                        title={t("Delete lesson", "Xóa bài học")}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                );
              })()
              )
            ) : activeTab === "speaking" ? (
              <SpeakingScreen
                t={t}
                defaultLevel={user.preference?.cefrLevel ?? "B1"}
                onToast={showToast}
                onFocusModeChange={setSpeakingFocused}
              />
            ) : activeTab === "toeic" ? (
              <ToeicScreen
                t={t}
                onToast={showToast}
                onFocusModeChange={setToeicFocused}
                initialResumeExam={toeicResumeExam}
              />
            ) : activeTab === "vocabulary" ? (
              <VocabularyScreen
                t={t}
                onStartReview={() => selectTab("review")}
                onToast={showToast}
                onFocusModeChange={setSpeakingFocused}
                resetSignal={vocabResetSignal}
              />
            ) : activeTab === "review" ? (
              <div className="space-y-4">
                <button
                  onClick={() => selectTab("vocabulary")}
                  className="px-3.5 py-1.5 rounded-xl text-[13px] font-semibold border inline-flex items-center gap-1.5 transition hover:opacity-80"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <span>← {t("Back to Vocabulary", "Quay lại Từ vựng")}</span>
                </button>
                <ReviewScreen t={t} onToast={showToast} />
              </div>
            ) : activeTab === "translation" ? (
              <TranslationScreen
                t={t}
                defaultLevel={user.preference?.cefrLevel ?? "A2"}
                initialLessonTopic={translationLessonTopic}
                initialLessonLevel={translationLessonLevel}
                onToast={showToast}
                onFocusModeChange={setSpeakingFocused}
              />
            ) : activeTab === "progress" ? (
              <ProgressScreen
                t={t}
                isAdmin={user.role === "ADMIN"}
                onToast={showToast}
              />
            ) : activeTab === "settings" ? (
              <section className="max-w-5xl mx-auto space-y-5">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  {t("Account & Preferences", "Tài khoản & Cài đặt")}
                </h1>

                {/* Learning Mode Selector (AI 1-on-1 Guided vs Free Study) */}
                {COACH_V3_ENABLED && (
                  <div className="luma-card p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-extrabold">
                          {t("Learning Mode", "Phương pháp học tập")}
                        </h2>
                        <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Choose how Luma organizes your workspace, sidebar, and daily lessons.",
                            "Chọn cách Luma bố trí giao diện, thanh menu bên trái và lộ trình học cho bạn.",
                          )}
                        </p>
                      </div>
                      {coachModeMutation.isPending && (
                        <Loader2 className="w-4 h-4 animate-spin text-[#4E7E6A]" />
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <button
                        type="button"
                        disabled={coachModeMutation.isPending}
                        onClick={() => coachModeMutation.mutate("FREE")}
                        className={`rounded-2xl border-2 p-4 text-left transition ${
                          !isGuidedCoachMode
                            ? "border-[#4E7E6A] bg-[#6B9D89]/12 shadow-sm"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[#6B9D89]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-sm font-extrabold">
                            <Layers className="w-4 h-4 text-[#5E5696]" />
                            {t("Free Study Studio (Default)", "Tự học tự do (Mặc định)")}
                          </span>
                          {!isGuidedCoachMode && (
                            <span className="rounded-full bg-[#4E7E6A] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              {t("Active", "Đang dùng")}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Full workspace with direct access to Listening, Speaking, Reading, Writing, Translation, Grammar, Vocabulary, and TOEIC whenever you want.",
                            "Giao diện đầy đủ: tự do mở ngay Luyện nghe, Giao tiếp, Đọc, Viết, Dịch, Ngữ pháp, Từ vựng và TOEIC bất cứ lúc nào.",
                          )}
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={coachModeMutation.isPending}
                        onClick={() => coachModeMutation.mutate("GUIDED")}
                        className={`rounded-2xl border-2 p-4 text-left transition ${
                          isGuidedCoachMode
                            ? "border-[#4E7E6A] bg-[#6B9D89]/12 shadow-sm"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[#6B9D89]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-sm font-extrabold">
                            <Sparkles className="w-4 h-4 text-[#4E7E6A]" />
                            {t("AI 1-on-1 Guided Coach", "AI Kèm 1-1 (Có lộ trình)")}
                          </span>
                          {isGuidedCoachMode && (
                            <span className="rounded-full bg-[#4E7E6A] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              {t("Active", "Đang dùng")}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Focused 4-item sidebar (Today's Lesson, Roadmap, Exam Center, Mistakes). AI tests your level, picks each lesson, teaches when you miss, and unlocks Level-Up exams.",
                            "Giao diện tối giản 4 mục (Học hôm nay, Lộ trình, Phòng thi, Sổ lỗi). AI test đầu vào, chọn sẵn bài mỗi ngày, giảng lại khi sai và mở phòng thi lên trình.",
                          )}
                        </p>
                      </button>
                    </div>

                    <div
                      className="rounded-xl border px-3.5 py-2.5 text-[11.5px] leading-relaxed"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {t(
                        "💾 Switching modes never deletes your data — your FSRS vocabulary, past Free Study progress, and AI 1-on-1 roadmap are always preserved and synced.",
                        "💾 Chuyển đổi qua lại giữa 2 chế độ hoàn toàn không làm mất dữ liệu cũ — kho từ vựng FSRS, lịch sử Học tự do và lộ trình AI Kèm 1-1 của bạn luôn được giữ nguyên và đồng bộ.",
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left Column (5 cols): Account Profile & Appearance */}
                  <div className="luma-card p-5 sm:p-6 lg:col-span-5 space-y-5">
                    {/* Appearance: Light/Dark */}
                    <div
                      className="rounded-2xl border p-4 space-y-4"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[13.5px] font-bold">
                            {t("Appearance", "Chế độ hiển thị")}
                          </div>
                          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                            {t(
                              "Switch between light and dark mode",
                              "Chuyển đổi giữa giao diện sáng và tối",
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleToggleDarkMode}
                          className="px-3 py-1.5 rounded-xl border text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          {darkMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                          <span>{darkMode ? t("Dark", "Tối") : t("Light", "Sáng")}</span>
                        </button>
                      </div>

                      <div
                        className="flex items-center justify-between gap-3 pt-3 border-t"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <div>
                          <div className="text-[13.5px] font-bold">
                            {t("Interface Language", "Ngôn ngữ giao diện")}
                          </div>
                          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                            {t(
                              "Switch between Vietnamese and English",
                              "Chuyển đổi giữa Tiếng Việt và Tiếng Anh",
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleToggleLang}
                          className="px-3 py-1.5 rounded-xl border text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <Languages className="w-3.5 h-3.5" />
                          <span>{lang === UiLanguage.VI ? "Tiếng Việt" : "English"}</span>
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleSaveSettingsSubmit} className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[13px] font-medium">
                          {t("Full Name", "Họ và tên")}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={settingsName}
                          onChange={(e) => setSettingsName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[13px] font-medium">
                            {t("Daily Goal (minutes)", "Mục tiêu mỗi ngày (phút)")}
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={480}
                            value={settingsGoal}
                            onChange={(e) => setSettingsGoal(Number(e.target.value))}
                            className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
                            style={{
                              backgroundColor: "var(--bg-canvas)",
                              borderColor: "var(--border-subtle)",
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[13px] font-medium">
                            {t("Target CEFR Level", "Mục tiêu CEFR")}
                          </label>
                          <select
                            value={settingsCefr}
                            onChange={(e) => setSettingsCefr(e.target.value as CefrLevel)}
                            className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
                            style={{
                              backgroundColor: "var(--bg-canvas)",
                              borderColor: "var(--border-subtle)",
                            }}
                          >
                            {(["A1", "A2", "B1", "B2", "C1", "C2"] as const).map((lvl) => (
                              <option key={lvl} value={lvl}>
                                {lvl}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={saveSettingsMutation.isPending}
                          className="px-5 py-2.5 rounded-xl font-semibold text-[13.5px] inline-flex items-center gap-2"
                          style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                        >
                          {saveSettingsMutation.isPending && (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          )}
                          <span>{t("Save Changes", "Lưu thay đổi")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="px-4 py-2.5 rounded-xl font-semibold text-[13.5px] border inline-flex items-center gap-2"
                          style={{
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          <LogOut className="w-4 h-4" />
                          <span>{t("Sign Out", "Đăng xuất")}</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right Column (7 cols): Voice & Speech Speed Settings */}
                  <div className="luma-card p-5 sm:p-6 lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-[14.5px] font-extrabold flex items-center gap-1.5">
                          <Volume2 className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
                          <span>{t("AI Voice & Speech Speed", "Giọng đọc AI & Tốc độ")}</span>
                        </div>
                        <div className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                          {t(
                            "Applied to Vocabulary, Translation, Reading, and Speaking across the app (100% free Neural TTS).",
                            "Áp dụng đồng bộ khi nghe ở Từ vựng, Luyện dịch, Đọc truyện và Giao tiếp (miễn phí 100%).",
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Speed Pills + Region Filter */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-1 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[12px] font-semibold mr-1" style={{ color: "var(--text-secondary)" }}>
                          {t("Speed:", "Tốc độ:")}
                        </span>
                        {SPEECH_RATES.map((r) => {
                          const active = Math.abs(speechRate - r) < 0.01;
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => {
                                setSpeechRate(r);
                                const currentOpt = VOICE_OPTIONS.find((v) => v.id === selectedVoice);
                                if (currentOpt) {
                                  speakText(currentOpt.sampleEn, r, currentOpt.id);
                                }
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[12px] font-bold transition ${
                                active ? "btn-accent shadow-sm" : "glass-pill hover:opacity-85"
                              }`}
                            >
                              {r.toFixed(1)}x
                            </button>
                          );
                        })}
                      </div>

                      {/* Region Filter Tabs (All | US | UK | AU/CA) */}
                      <div className="flex items-center gap-1">
                        {(
                          [
                            { id: "ALL", label: t("All", "Tất cả") },
                            { id: "US", label: "US" },
                            { id: "UK", label: "UK" },
                            { id: "OTHER", label: "AU/CA" },
                          ] as const
                        ).map((reg) => {
                          const active = voiceRegionFilter === reg.id;
                          return (
                            <button
                              key={reg.id}
                              type="button"
                              onClick={() => setVoiceRegionFilter(reg.id)}
                              className="rounded-lg px-2.5 py-1 text-[11.5px] font-bold border transition"
                              style={
                                active
                                  ? {
                                      backgroundColor: "var(--brand-primary-soft)",
                                      color: "var(--brand-primary-text)",
                                      borderColor: "var(--brand-primary)",
                                    }
                                  : {
                                      backgroundColor: "var(--bg-canvas)",
                                      color: "var(--text-secondary)",
                                      borderColor: "var(--border-subtle)",
                                    }
                              }
                            >
                              {reg.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Voice Cards Grid with Live Preview */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {VOICE_OPTIONS.filter((opt) => {
                        if (voiceRegionFilter === "ALL") return true;
                        if (voiceRegionFilter === "US") return opt.accent.toUpperCase().includes("US");
                        if (voiceRegionFilter === "UK") return opt.accent.toUpperCase().includes("UK");
                        return !opt.accent.toUpperCase().includes("US") && !opt.accent.toUpperCase().includes("UK");
                      }).map((opt) => {
                        const active = selectedVoice === opt.id;
                        const isPreviewing = previewingVoice === opt.id;
                        return (
                          <div
                            key={opt.id}
                            className="flex h-full min-h-[76px] items-center justify-between gap-2 rounded-xl border p-3 text-left transition hover:opacity-95"
                            style={{
                              backgroundColor: active
                                ? "var(--brand-primary-soft)"
                                : "var(--bg-canvas)",
                              borderColor: active
                                ? "var(--brand-primary)"
                                : "var(--border-subtle)",
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVoice(opt.id);
                                showToast(
                                  t(
                                    `Voice set to ${opt.name} (${opt.accent})`,
                                    `Đã chọn giọng đọc ${opt.name} (${opt.accent})`,
                                  ),
                                );
                              }}
                              className="min-w-0 flex-1 text-left space-y-1 cursor-pointer"
                            >
                              <div className="flex items-center gap-1 overflow-hidden">
                                <span className="text-[12.5px] font-extrabold shrink-0">{opt.name}</span>
                                <span
                                  className="rounded-md px-1.5 py-0.5 text-[9.5px] font-bold whitespace-nowrap shrink-0"
                                  style={{
                                    backgroundColor: "var(--bg-elevated)",
                                    color: "var(--text-secondary)",
                                  }}
                                >
                                  {opt.accent} · {opt.gender === "female" ? t("F", "Nữ") : t("M", "Nam")}
                                </span>
                                {opt.featured && (
                                  <span
                                    className="rounded-md px-1 py-0.5 text-[9.5px] font-bold whitespace-nowrap shrink-0"
                                    style={{
                                      backgroundColor: "var(--accent-warm-soft)",
                                      color: "var(--accent-warm-text)",
                                    }}
                                  >
                                    ✨ {t("Expressive", "Cảm xúc")}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11.5px] leading-snug line-clamp-1" style={{ color: "var(--text-muted)" }}>
                                {t(opt.tagEn, opt.tagVi)}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setPreviewingVoice(opt.id);
                                speakText(opt.sampleEn, speechRate, opt.id, () => {
                                  setPreviewingVoice((curr) => (curr === opt.id ? null : curr));
                                });
                              }}
                              className="glass-pill shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-85"
                              style={{ color: "var(--brand-primary-text)" }}
                              title={t("Preview voice", "Nghe thử giọng này")}
                            >
                              <Volume2 className={`w-3.5 h-3.5 ${isPreviewing ? "animate-pulse" : ""}`} />
                              <span>{t("Test", "Thử")}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Roleplay Character Voices Toggle */}
                    <div
                      className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold">
                          {t("Match character voices in Speaking", "Tự khớp giọng theo nhân vật ở Giao tiếp")}
                        </div>
                        <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {t(
                            "Male/female roleplay partners use matching expressive voices; turn off to always use your selected voice above.",
                            "Nhân vật nam/nữ tự nói giọng giàu cảm xúc phù hợp; tắt đi để luôn dùng giọng mặc định bạn chọn ở trên.",
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={useCharacterVoices}
                        onClick={() => setUseCharacterVoices(!useCharacterVoices)}
                        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
                        style={{
                          backgroundColor: useCharacterVoices
                            ? "var(--brand-primary-action)"
                            : "var(--border-strong)",
                        }}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            useCharacterVoices ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <section className="luma-card p-8 text-center space-y-3">
                <h2 className="text-xl font-bold">{pageTitleMap[activeTab]}</h2>
                <p className="text-[14px] max-w-lg mx-auto" style={{ color: "var(--text-secondary)" }}>
                  {t(
                    "This module is scheduled for Phases 2–6 in docs/TASKS.md.",
                    "Chức năng này nằm trong các giai đoạn 2–6 tại docs/TASKS.md.",
                  )}
                </p>
                <button
                  onClick={() => selectTab("overview")}
                  className="px-4 py-2 rounded-xl text-[13.5px] font-semibold inline-flex items-center gap-2"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <Home className="w-4 h-4" />
                  <span>{t("Back to Overview", "Quay lại Tổng quan")}</span>
                </button>
              </section>
              )}
            </>
          )}
          </main>
        </div>
      </div>

      {user && !isGuidedCoachMode && (
        <AiCoachWidget
          t={t}
          uiLanguage={lang === UiLanguage.EN ? "en" : "vi"}
          onNavigate={(tab) => selectTab(tab)}
          proactiveAlert={proactiveAlert}
          hidden={true}
          onHide={handleHideAiCoach}
          forceOpenSignal={aiCoachOpenSignal}
        />
      )}

      <GoalCelebration
        active={showCelebration && activeTab === "overview"}
        onDone={() => setShowCelebration(false)}
      />

      {user && <LumaFeedbackOverlay t={t} />}

      <ConfirmDialog
        open={Boolean(pendingDeleteLesson)}
        title={t("Delete this lesson?", "Xóa bài học này?")}
        description={
          pendingDeleteLesson
            ? t(
                `Delete "${pendingDeleteLesson.title}" permanently? This action cannot be undone.`,
                `Bạn có chắc muốn xóa vĩnh viễn bài học "${pendingDeleteLesson.title}" không? Hành động này không thể hoàn tác.`,
              )
            : ""
        }
        confirmLabel={t("Delete lesson", "Xóa bài học")}
        cancelLabel={t("Cancel", "Hủy")}
        loading={deleteLessonMutation.isPending}
        onCancel={() => setPendingDeleteLesson(null)}
        onConfirm={() => {
          if (!pendingDeleteLesson) return;
          const targetId = pendingDeleteLesson.id;
          setPendingDeleteLesson(null);
          setDeletingLessonIds((prev) => [...prev, targetId]);
          window.setTimeout(() => {
            deleteLessonMutation.mutate(targetId, {
              onSettled: () => {
                setDeletingLessonIds((prev) => prev.filter((id) => id !== targetId));
              },
            });
          }, 240);
        }}
      />

      {toast && (
        <div
          className="fixed top-16 lg:top-20 left-1/2 -translate-x-1/2 z-[80] max-w-[90vw] pointer-events-none px-4 py-2.5 rounded-xl shadow-lg text-[13px] font-medium text-center"
          style={{
            backgroundColor: "var(--text-primary)",
            color: "var(--bg-surface)",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
