"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LumaMascot } from "./luma-mascot";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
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
  Music,
  Volume2,
  X,
} from "lucide-react";
import type { CefrLevel } from "@english-learning/contracts";
import { UiLanguage } from "@english-learning/shared";
import { AiCoachWidget, type ProactiveCoachAlert } from "@/components/ai-coach-widget";
import { AuthCard } from "@/components/auth-card";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { GoalCelebration } from "@/components/goal-celebration";
import { ListeningWorkspace } from "@/components/listening-workspace";
import { ProgressScreen } from "@/components/progress-screen";
import { ReviewScreen } from "@/components/review-screen";
import { SpeakingScreen } from "@/components/speaking-screen";
import { ToeicScreen } from "@/components/toeic-screen";
import { TranslationScreen } from "@/components/translation-screen";
import { VocabularyScreen } from "@/components/vocabulary-screen";
import { apiClient } from "@/lib/api";
import { playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { ThemeAmbientBg } from "@/components/theme-ambient-bg";
import { useAuthStore } from "@/stores/auth-store";
import { type ThemeAccent, useUiStore } from "@/stores/ui-store";

const ACCENT_OPTIONS: Array<{
  id: ThemeAccent;
  labelVi: string;
  labelEn: string;
  swatch: string;
}> = [
  { id: "sage", labelVi: "Mặc định (Xanh Luma)", labelEn: "Default (Luma Green)", swatch: "#4E7E6A" },
  { id: "noel", labelVi: "Giáng Sinh (Noel 🎄)", labelEn: "Christmas (Noel 🎄)", swatch: "#C83E3B" },
];

type NavTabId =
  | "overview"
  | "create"
  | "listening"
  | "speaking"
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
    accent,
    setLang,
    setDarkMode,
    setAccent,
    toggleLang,
    toggleDarkMode,
  } = useUiStore();
  const { user, initialized, setSession, setUser, setPreference, setInitialized, clearSession } =
    useAuthStore();

  const [activeTab, setActiveTab] = useState<NavTabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [lessonSearch, setLessonSearch] = useState("");
  const [lessonScope, setLessonScope] = useState<"mine" | "community">("mine");
  const [lessonTypeFilter, setLessonTypeFilter] = useState<
    "ALL" | "YOUTUBE_EMBED" | "UPLOAD_MP3" | "UPLOAD_MP4" | "DIRECT_URL"
  >("ALL");
  const [toast, setToast] = useState<string | null>(null);

  // Create Lesson form state
  const [importMode, setImportMode] = useState<"youtube" | "url">("youtube");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newSubtitleText, setNewSubtitleText] = useState("");
  const [createUrlError, setCreateUrlError] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [toeicFocused, setToeicFocused] = useState(false);
  const [speakingFocused, setSpeakingFocused] = useState(false);
  const [pendingDeleteLesson, setPendingDeleteLesson] = useState<{
    id: string;
    title: string;
  } | null>(null);

  // Settings form state
  const [settingsName, setSettingsName] = useState("");
  const [settingsGoal, setSettingsGoal] = useState(30);
  const [settingsCefr, setSettingsCefr] = useState<CefrLevel>("B1");
  const [studiedSeconds, setStudiedSeconds] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [proactiveAlert, setProactiveAlert] = useState<ProactiveCoachAlert | null>(
    null,
  );

  // Track real daily study time in localStorage when actively studying
  useEffect(() => {
    if (typeof window === "undefined") return;
    const todayKey = `luma_study_sec_${new Date().toISOString().slice(0, 10)}`;
    const initial = Number(window.localStorage.getItem(todayKey) ?? "0");
    if (Number.isFinite(initial) && initial > 0) {
      setStudiedSeconds(initial);
    }

    const activeStudyTabs: NavTabId[] = [
      "listening",
      "speaking",
      "toeic",
      "translation",
      "vocabulary",
      "review",
    ];
    if (!user || !activeStudyTabs.includes(activeTab)) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setStudiedSeconds((prev) => {
        const next = prev + 10;
        window.localStorage.setItem(todayKey, String(next));
        return next;
      });
    }, 10_000);

    return () => window.clearInterval(timer);
  }, [user, activeTab]);

  // Trigger fireworks + proactive AI Coach message once per day when daily goal is reached
  useEffect(() => {
    if (!user || typeof window === "undefined") return;
    const goalMinutes = user.preference?.dailyGoalMinutes ?? 30;
    const studiedMinutes = Math.floor(studiedSeconds / 60);
    if (studiedMinutes < goalMinutes) return;

    const todayDate = new Date().toISOString().slice(0, 10);
    const celebratedKey = `luma_goal_celebrated_${todayDate}`;
    if (window.localStorage.getItem(celebratedKey)) return;

    window.localStorage.setItem(celebratedKey, "1");
    setShowCelebration(true);
    playSuccessSound();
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

  // Restore session silently via HttpOnly refresh cookie on mount
  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        if (document.cookie.includes("luma_csrf_token=")) {
          const auth = await apiClient.refresh();
          if (!cancelled) {
            setSession(auth);
            if (auth.user.preference) {
              setLang(auth.user.preference.uiLanguage === "en" ? UiLanguage.EN : UiLanguage.VI);
              setDarkMode(auth.user.preference.theme === "dark");
            }
          }
          return;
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

  // Sync settings form when user loads
  useEffect(() => {
    if (user) {
      setSettingsName(user.fullName);
      if (user.preference) {
        setSettingsGoal(user.preference.dailyGoalMinutes);
        setSettingsCefr(user.preference.cefrLevel);
      }
    }
  }, [user]);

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

  const progressQuery = useQuery({
    queryKey: ["progress-summary"],
    queryFn: () => apiClient.getProgressSummary(),
    enabled: Boolean(user),
  });

  const createLessonMutation = useMutation({
    mutationFn: async () => {
      if (importMode === "youtube") {
        return apiClient.importYouTubeLesson({
          youtubeUrl: newSourceUrl.trim(),
          subtitleText: newSubtitleText.trim() || undefined,
        });
      }
      return apiClient.importLessonFromUrl({
        sourceUrl: newSourceUrl.trim(),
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
    create: t("Create Lesson", "Tạo bài học mới"),
    listening: t("Listening & Lessons", "Luyện nghe & Bài học"),
    speaking: t("AI Speaking Roleplay", "Giao tiếp AI (Roleplay)"),
    toeic: t("TOEIC Listening", "Luyện nghe TOEIC"),
    vocabulary: t("My Vocabulary", "Sổ tay từ vựng"),
    review: t("Smart Review", "Ôn tập thông minh"),
    translation: t("Translation Practice", "Luyện dịch Việt - Anh"),
    progress: t("My Progress", "Tiến độ học tập"),
    settings: t("Settings", "Cài đặt"),
  };

  const selectTab = (id: NavTabId) => {
    if (id === "listening") {
      setSelectedLessonId(null);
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
      "create",
      "listening",
      "speaking",
      "toeic",
      "vocabulary",
      "review",
      "translation",
      "progress",
      "settings",
    ]);
    const syncFromUrl = () => {
      const tabParam = new URLSearchParams(window.location.search).get("tab") as NavTabId | null;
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
    (activeTab === "speaking" && speakingFocused);

  const primaryTabs = [
    { id: "overview" as const, label: t("Today", "Hôm nay"), icon: Home },
    { id: "listening" as const, label: t("Listening", "Luyện nghe"), icon: Headphones },
    { id: "speaking" as const, label: t("Speaking", "Giao tiếp"), icon: Mic },
    { id: "toeic" as const, label: "TOEIC", icon: Award },
    { id: "translation" as const, label: t("Translate", "Luyện dịch"), icon: Languages },
    { id: "vocabulary" as const, label: t("Vocab", "Từ vựng"), icon: Bookmark },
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
    const isYouTubeHost =
      host === "youtu.be" ||
      host === "youtube.com" ||
      host.endsWith(".youtube.com");

    if (importMode === "youtube" && !isYouTubeHost) {
      setCreateUrlError(
        t(
          "Please paste a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).",
          "Vui lòng dán đúng link YouTube (youtube.com/watch?v=..., youtu.be/... hoặc youtube.com/shorts/...).",
        ),
      );
      return;
    }

    if (importMode === "url" && isYouTubeHost) {
      setCreateUrlError(
        t(
          "This is a YouTube link — please switch to the YouTube tab above.",
          "Đây là link YouTube — bạn hãy chuyển sang tab YouTube ở trên nhé.",
        ),
      );
      return;
    }

    createLessonMutation.mutate();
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
  const handleSelectAccent = (next: ThemeAccent) => {
    setAccent(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("luma_theme_accent", next);
      document.documentElement.dataset.accent = next;
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("luma_theme_accent") as ThemeAccent | null;
    if (saved && ACCENT_OPTIONS.some((o) => o.id === saved)) {
      setAccent(saved);
      document.documentElement.dataset.accent = saved;
    } else {
      document.documentElement.dataset.accent = accent;
    }
  }, [accent, setAccent]);

  const latestReadyLesson =
    (selectedLessonId ? readyLessons.find((l) => l.id === selectedLessonId) : undefined) ??
    readyLessons[0] ??
    null;

  return (
    <div className={darkMode ? "dark" : ""} data-accent={accent}>
      <div
        className="luma-aurora-bg relative min-h-screen flex flex-col transition-colors duration-200"
        style={{ color: "var(--text-primary)" }}
      >
        <ThemeAmbientBg accent={accent} darkMode={darkMode} />
        {/* Top App Bar (only shown when logged in) */}
        {user && !isListeningFocus && (
        <header
          className={`h-[64px] sticky top-0 z-30 border-b backdrop-blur-md ${isMobileFocusLesson ? "hidden lg:block" : ""}`}
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="max-w-[1380px] h-full mx-auto px-4 md:px-6 flex items-center justify-between gap-3">
            {/* Brand */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl"
                style={{ backgroundColor: "var(--bg-elevated)" }}
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                onClick={() => selectTab("overview")}
                className="flex items-center gap-2.5 text-left group"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                  style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                >
                  <LumaMascot className="w-8 h-8" />
                </div>
                <div className="hidden sm:block">
                  <div className="text-[15.5px] font-bold tracking-tight leading-tight">Luma AI</div>
                  <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {t("Learn English", "Học tiếng Anh")}
                  </div>
                </div>
              </button>
            </div>

            {/* Center Learning Navigation (Desktop) */}
            {user && (
              <nav className="hidden lg:flex items-center gap-1 p-1 rounded-2xl" style={{ backgroundColor: "var(--bg-elevated)" }}>
                {primaryTabs.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    activeTab === item.id ||
                    (item.id === "vocabulary" && activeTab === "review");
                  const showDueBadge = item.id === "vocabulary" && dueCount > 0;
                  return (
                    <button
                      key={item.id}
                      onClick={() => selectTab(item.id)}
                      className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[13px] font-semibold transition-all"
                      style={{
                        backgroundColor: isActive ? "var(--bg-surface)" : "transparent",
                        color: isActive ? "var(--brand-primary-text)" : "var(--text-secondary)",
                        boxShadow: isActive ? "var(--shadow-soft)" : "none",
                      }}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                      {showDueBadge && (
                        <span
                          className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10.5px] font-bold leading-none"
                          style={{
                            backgroundColor: "var(--accent-warm-soft)",
                            color: "var(--accent-warm-text)",
                          }}
                        >
                          {dueCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Right Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {user && (
                <div
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[12px] font-semibold"
                  style={{
                    backgroundColor: "var(--accent-warm-soft)",
                    color: "var(--accent-warm-text)",
                  }}
                  title={t("Study streak", "Chuỗi ngày học")}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>
                    {progressQuery.data?.studyStreakDays ?? 0} {t("d", "ngày")}
                  </span>
                </div>
              )}

              <button
                onClick={toggleLang}
                className="px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                {lang === UiLanguage.VI ? "VI" : "EN"}
              </button>

              <button
                onClick={handleToggleDarkMode}
                className="p-2 rounded-xl border transition-colors"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {user && (
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border transition-colors"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.fullName}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-lg object-cover shrink-0"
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
                        className="fixed inset-0 z-30"
                        onClick={() => setUserMenuOpen(false)}
                      />
                      <div
                        className="absolute right-0 mt-2 w-56 rounded-2xl border p-2 shadow-xl z-40 space-y-1"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="px-3 py-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                          <div className="text-[13px] font-bold truncate">{user.fullName}</div>
                          <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                            {user.preference?.cefrLevel ?? "B1"} · {dailyGoal} {t("min/day", "phút/ngày")}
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
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium hover:opacity-80 text-left"
                          style={{ color: "var(--status-error-text)" }}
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
            <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
            <aside
              className="relative w-[272px] max-w-[85vw] h-full p-4 flex flex-col z-10"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                  >
                    <LumaMascot className="w-7 h-7" />
                  </div>
                  <span className="font-bold text-[15px]">Luma AI</span>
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
                {navGroups.map((group) => (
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
            </aside>
          </div>
        )}

        {/* Main Learning Canvas */}
        <main
          className={`relative z-10 flex-1 max-w-[1380px] w-full mx-auto ${
            isMobileFocusLesson
              ? "px-0 py-0 pb-6 lg:px-6 lg:py-7 lg:pb-8 space-y-2 lg:space-y-6"
              : "px-4 md:px-6 py-5 md:py-7 pb-24 lg:pb-8 space-y-6"
          }`}
        >
          {!initialized ? (
            <div className="luma-card p-8 flex items-center justify-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-[14px]">
                {t("Restoring session...", "Đang khôi phục phiên đăng nhập...")}
              </span>
            </div>
          ) : !user ? (
            <div className="py-6">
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
          ) : activeTab === "overview" ? (
            <div className="space-y-6 max-w-5xl mx-auto">
              {/* Modern 2-Column Hero Showcase */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-2">
                {/* Left: Editorial Headline + CTAs */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold border"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--accent-warm)" }} />
                      <span>
                        {t(
                          "Luma AI · Smart English & TOEIC Platform",
                          "Luma AI · Nền tảng luyện Tiếng Anh & TOEIC toàn diện",
                        )}
                      </span>
                    </span>
                    <span
                      className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-semibold"
                      style={{
                        backgroundColor:
                          Math.floor(studiedSeconds / 60) >= dailyGoal
                            ? "var(--status-success-soft)"
                            : "var(--brand-primary-soft)",
                        color:
                          Math.floor(studiedSeconds / 60) >= dailyGoal
                            ? "var(--status-success-text)"
                            : "var(--brand-primary-text)",
                      }}
                    >
                      {t("Today", "Hôm nay")}: {Math.floor(studiedSeconds / 60)}/{dailyGoal}{" "}
                      {t("min", "phút")} · {user.preference?.cefrLevel ?? "B1"}
                      {Math.floor(studiedSeconds / 60) >= dailyGoal ? " ✓" : ""}
                    </span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.15]">
                    {t("Master ", "Học & Luyện ")}
                    <span className="relative inline-block" style={{ color: "var(--brand-primary)" }}>
                      {t("TOEIC & English", "TOEIC & Tiếng Anh")}
                      <svg
                        viewBox="0 0 220 12"
                        fill="none"
                        className="absolute -bottom-1.5 left-0 w-full h-2.5"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 9C55 2 165 2 217 8"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          opacity="0.7"
                        />
                      </svg>
                    </span>
                    <br />
                    <span className="text-2xl sm:text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                      {t(`Welcome back, ${user.fullName}`, `Chào ${user.fullName}, sẵn sàng bứt phá chưa?`)}
                    </span>
                  </h1>

                  <p className="text-[14.5px] leading-relaxed max-w-xl" style={{ color: "var(--text-secondary)" }}>
                    {t(
                      "Vocabulary by topic, 7-Part TOEIC with 200-question mock tests, dictation from YouTube/audio, and AI translation coaching.",
                      "Từ vựng 600 TOEIC theo chủ đề, luyện đề đủ 7 Part & thi thử 200 câu chuẩn ETS, nghe chép chính tả từ YouTube và luyện dịch cùng AI Coach.",
                    )}
                  </p>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {latestReadyLesson ? (
                      <button
                        onClick={() => {
                          setSelectedLessonId(latestReadyLesson.id);
                          setActiveTab("listening");
                        }}
                        className="px-5 py-3 rounded-xl font-bold text-[13.5px] inline-flex items-center gap-2 shadow-md transition hover:opacity-95"
                        style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>{t("Continue Listening", "Học tiếp ngay")}</span>
                      </button>
                    ) : null}
                    <button
                      onClick={() => selectTab("toeic")}
                      className="px-5 py-3 rounded-xl font-bold text-[13.5px] inline-flex items-center gap-2 border transition hover:opacity-90"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        borderColor: "var(--brand-primary)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <Award className="w-4 h-4" />
                      <span>{t("TOEIC Mock Exam", "Luyện & Thi TOEIC")}</span>
                    </button>
                    <button
                      onClick={() => selectTab("create")}
                      className="px-4 py-3 rounded-xl font-semibold text-[13.5px] border inline-flex items-center gap-1.5 transition hover:opacity-90"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t("Add Lesson", "Thêm bài mới")}</span>
                    </button>
                  </div>
                </div>

                {/* Right: Interactive TOEIC Word of the Day Card */}
                {(() => {
                  const dailyWords = [
                    {
                      term: "deadline",
                      ipa: "/ˈded.laɪn/",
                      pos: "n",
                      topic: "Office & Workplace",
                      vi: "hạn chót, thời hạn cuối cùng",
                      enDef: "the latest time or date by which something should be completed",
                      en: "All quarterly reports must be submitted before Friday's deadline.",
                    },
                    {
                      term: "accommodate",
                      ipa: "/əˈkɒm.ə.deɪt/",
                      pos: "v",
                      topic: "Conferences & Events",
                      vi: "chứa được, đáp ứng nhu cầu",
                      enDef: "to provide enough space or fit the needs of someone",
                      en: "The conference hall can accommodate up to 400 guests.",
                    },
                    {
                      term: "reimburse",
                      ipa: "/ˌriː.ɪmˈbɜːrs/",
                      pos: "v",
                      topic: "Finance & Travel",
                      vi: "hoàn trả chi phí công tác",
                      enDef: "to repay a person who has spent or lost money",
                      en: "Accounting will reimburse your approved travel expenses.",
                    },
                  ];
                  const word = dailyWords[new Date().getDate() % dailyWords.length]!;
                  return (
                    <div className="lg:col-span-5 relative">
                      {/* Floating Streak Badge */}
                      <div
                        className="absolute -top-3 right-3 z-10 inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 shadow-lg"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <span
                          className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                        >
                          {progressQuery.data?.studyStreakDays ?? 0}
                        </span>
                        <span className="text-xs font-bold">
                          {t("Day Streak", "Ngày liên tiếp")}
                        </span>
                      </div>

                      <div className="luma-card p-5 sm:p-6 space-y-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: "var(--brand-primary-soft)",
                              color: "var(--brand-primary-text)",
                            }}
                          >
                            <BookOpen className="w-5 h-5" />
                          </span>
                          <div>
                            <div className="text-[13px] font-bold">
                              {t("Vocabulary TOEIC", "Từ vựng TOEIC hôm nay")}
                            </div>
                            <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                              {word.topic}
                            </div>
                          </div>
                        </div>

                        <div
                          className="rounded-2xl border p-4 space-y-2"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xl font-extrabold">{word.term}</span>
                                <span
                                  className="rounded-md px-1.5 py-0.5 text-[11px] font-bold"
                                  style={{
                                    backgroundColor: "var(--bg-elevated)",
                                    color: "var(--text-secondary)",
                                  }}
                                >
                                  {word.pos}
                                </span>
                              </div>
                              <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                                {word.ipa}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakText(word.term, 0.95, "en-US-AriaNeural")}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl transition hover:opacity-85"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                              title={t("Pronounce", "Nghe phát âm")}
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div
                            className="text-sm font-bold"
                            style={{ color: "var(--brand-primary-text)" }}
                          >
                            {t(word.enDef, word.vi)}
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                            “{word.en}”
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => selectTab("vocabulary")}
                          className="w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition hover:opacity-90"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                        >
                          <span>{t("Explore 600 TOEIC Topics", "Khám phá bộ 600 từ TOEIC")}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </section>

              {/* Streak & Progress Overview on Home */}
              <section className="luma-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4" style={{ color: "var(--accent-warm-text)" }} />
                    <h2 className="text-[15px] font-bold">
                      {t("Streak & Learning Progress", "Chuỗi ngày học & Tiến độ tổng quan")}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab("progress")}
                    className="text-[12.5px] font-semibold inline-flex items-center gap-1 hover:opacity-80"
                    style={{ color: "var(--brand-primary-text)" }}
                  >
                    <span>{t("Full analytics", "Xem chi tiết")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {/* Streak + 7-day activity */}
                  <div
                    className="rounded-2xl border p-3.5 space-y-2.5"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                        {t("Study Streak", "Chuỗi ngày học")}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--accent-warm-soft)",
                          color: "var(--accent-warm-text)",
                        }}
                      >
                        {progressQuery.data?.studyStreakDays ?? 0} {t("days", "ngày")}
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-1 pt-1">
                      {(progressQuery.data?.weeklyActivity ?? []).slice(-7).map((day) => {
                        const active = day.attemptsCount > 0;
                        const label = day.date.slice(5);
                        return (
                          <div key={day.date} className="flex flex-col items-center gap-1 flex-1">
                            <div
                              className="w-full h-2.5 rounded-full transition-colors"
                              style={{
                                backgroundColor: active
                                  ? "var(--brand-primary-action)"
                                  : "var(--bg-elevated)",
                              }}
                              title={`${day.date}: ${day.attemptsCount}`}
                            />
                            <span className="text-[9.5px]" style={{ color: "var(--text-muted)" }}>
                              {label}
                            </span>
                          </div>
                        );
                      })}
                      {(progressQuery.data?.weeklyActivity?.length ?? 0) === 0 && (
                        <span className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                          {t("Start a lesson today!", "Học 1 bài để bắt đầu chuỗi!")}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Daily Goal Progress */}
                  <div
                    className="rounded-2xl border p-3.5 space-y-2"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                        {t("Today's Goal", "Mục tiêu hôm nay")}
                      </span>
                      <span className="text-[12px] font-bold">
                        {Math.floor(studiedSeconds / 60)}/{dailyGoal} {t("min", "phút")}
                      </span>
                    </div>
                    <div
                      className="w-full h-2 rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--bg-elevated)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((Math.floor(studiedSeconds / 60) / Math.max(1, dailyGoal)) * 100),
                          )}%`,
                          backgroundColor: "var(--brand-primary-action)",
                        }}
                      />
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {Math.floor(studiedSeconds / 60) >= dailyGoal
                        ? t("Daily goal reached!", "Đã hoàn thành mục tiêu hôm nay!")
                        : t("Keep going to hit your daily target", "Tiếp tục để đạt mục tiêu mỗi ngày")}
                    </div>
                  </div>

                  {/* Listening & Translation Accuracy */}
                  <div
                    className="rounded-2xl border p-3.5 space-y-1.5"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                      {t("Listening & Translation", "Độ chính xác Nghe & Dịch")}
                    </div>
                    <div className="flex items-baseline gap-3">
                      <div>
                        <span className="text-lg font-bold">
                          {progressQuery.data?.listeningAccuracy ?? 0}%
                        </span>
                        <span className="ml-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {t("Listening", "Nghe")}
                        </span>
                      </div>
                      <div>
                        <span className="text-lg font-bold">
                          {progressQuery.data?.translationAverageScore ?? 0}%
                        </span>
                        <span className="ml-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {t("Translate", "Dịch")}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {t("Writing avg", "Viết TB")}: {progressQuery.data?.writingAverageScore ?? 0}%
                    </div>
                  </div>

                  {/* Vocabulary & Lessons */}
                  <div
                    className="rounded-2xl border p-3.5 space-y-1.5"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                      {t("Vocabulary & Lessons", "Từ vựng & Bài học")}
                    </div>
                    <div className="flex items-baseline gap-3">
                      <div>
                        <span className="text-lg font-bold">
                          {progressQuery.data?.vocabularyLearned ?? 0}
                        </span>
                        <span className="ml-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {t("words", "từ")}
                        </span>
                      </div>
                      <div>
                        <span className="text-lg font-bold">
                          {progressQuery.data?.completedLessons ?? 0}/
                          {progressQuery.data?.totalLessons ?? 0}
                        </span>
                        <span className="ml-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {t("lessons", "bài")}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {dueCount > 0
                        ? `${dueCount} ${t("words due for review", "từ đến hạn ôn tập")}`
                        : t("No overdue reviews", "Không có từ quá hạn")}
                    </div>
                  </div>
                </div>
              </section>

              {/* Daily 15-Minute Mission (Beginner-friendly roadmap) */}
              <section className="luma-card p-4 md:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-bold">
                      {t("Today's 15-Min Plan", "Nhiệm vụ 15 phút hôm nay")}
                    </h2>
                    <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                      {t(
                        "Not sure where to start? Just follow these 3 quick steps.",
                        "Chưa biết học gì trước? Cứ đi lần lượt 3 bước ngắn dưới đây.",
                      )}
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[11.5px] font-bold shrink-0"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    {t("3 steps", "3 bước")}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <button
                    onClick={() => {
                      setLessonScope("community");
                      selectTab("listening");
                    }}
                    className="p-3 rounded-xl border text-left transition hover:scale-[1.01] flex items-center gap-3"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span
                      className="w-7 h-7 rounded-lg text-[12px] font-bold flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--brand-primary-action)",
                        color: "#FFFFFF",
                      }}
                    >
                      1
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold truncate">
                        {t("Listen & Shadow (5m)", "Nghe & Nhại lại (5p)")}
                      </div>
                      <div className="text-[11.5px] truncate" style={{ color: "var(--text-muted)" }}>
                        {t("Open a video in Library", "Mở 1 bài trong Thư viện")}
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => selectTab("toeic")}
                    className="p-3 rounded-xl border text-left transition hover:scale-[1.01] flex items-center gap-3"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span
                      className="w-7 h-7 rounded-lg text-[12px] font-bold flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      2
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold truncate">
                        {t("Quick TOEIC Drill (5m)", "Làm nhanh TOEIC (5p)")}
                      </div>
                      <div className="text-[11.5px] truncate" style={{ color: "var(--text-muted)" }}>
                        {t("5–10 questions with AI tips", "5–10 câu kèm giải thích")}
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => selectTab("review")}
                    className="p-3 rounded-xl border text-left transition hover:scale-[1.01] flex items-center gap-3"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span
                      className="w-7 h-7 rounded-lg text-[12px] font-bold flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      3
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold truncate">
                        {t("Review Flashcards (5m)", "Ôn Flashcard (5p)")}
                      </div>
                      <div className="text-[11.5px] truncate" style={{ color: "var(--text-muted)" }}>
                        {dueCount > 0
                          ? t(`${dueCount} words due today`, `${dueCount} từ cần ôn hôm nay`)
                          : t("Review saved words", "Củng cố từ vựng đã lưu")}
                      </div>
                    </div>
                  </button>
                </div>
              </section>

              {/* 2-Column Study Focus */}
              <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Continue Latest Lesson */}
                <div className="md:col-span-7 luma-card p-5 md:p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15.5px] font-bold">
                      {t("Current Lesson", "Bài học đang chờ bạn")}
                    </h2>
                    <button
                      onClick={() => selectTab("listening")}
                      className="text-[12.5px] font-semibold inline-flex items-center gap-1"
                      style={{ color: "var(--brand-primary-text)" }}
                    >
                      <span>{t("All lessons", "Xem tất cả bài")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {latestReadyLesson ? (
                    <div className="flex flex-col sm:flex-row gap-4 items-start">
                      {latestReadyLesson.sourceType === "YOUTUBE_EMBED" &&
                      latestReadyLesson.youtubeVideoId ? (
                        <img
                          src={`https://i.ytimg.com/vi/${latestReadyLesson.youtubeVideoId}/hqdefault.jpg`}
                          alt={latestReadyLesson.title}
                          className="w-full sm:w-44 aspect-video object-cover rounded-xl shrink-0"
                        />
                      ) : latestReadyLesson.sourceType === "DIRECT_URL" ? (
                        <div
                          className="relative w-full sm:w-44 aspect-video rounded-xl overflow-hidden flex items-center justify-center shrink-0"
                          style={{ backgroundColor: "var(--bg-elevated)" }}
                        >
                          <Headphones className="w-8 h-8" style={{ color: "var(--brand-primary-text)" }} />
                          <img
                            src={apiClient.getLessonThumbnailUrl(latestReadyLesson.id)}
                            alt={latestReadyLesson.title}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className="w-full sm:w-44 aspect-video rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: "var(--bg-elevated)" }}
                        >
                          <Headphones className="w-8 h-8" style={{ color: "var(--brand-primary-text)" }} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0 space-y-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            {latestReadyLesson.cefrLevel && (
                              <span
                                className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                                style={{
                                  backgroundColor: "var(--accent-lavender-soft)",
                                  color: "var(--accent-lavender-text)",
                                }}
                              >
                                {latestReadyLesson.cefrLevel}
                              </span>
                            )}
                            <span className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                              {latestReadyLesson.sourceType === "YOUTUBE_EMBED"
                                ? "YouTube"
                                : latestReadyLesson.sourceType === "UPLOAD_MP3"
                                  ? "Audio MP3"
                                  : latestReadyLesson.sourceType === "UPLOAD_MP4"
                                    ? "Video MP4"
                                    : "Media URL"}
                            </span>
                          </div>
                          <h3 className="font-bold text-[15.5px] leading-snug line-clamp-2">
                            {latestReadyLesson.title}
                          </h3>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => {
                              setSelectedLessonId(latestReadyLesson.id);
                              setActiveTab("listening");
                            }}
                            className="px-3.5 py-2 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
                            style={{
                              backgroundColor: "var(--brand-primary-action)",
                              color: "#FFFFFF",
                            }}
                          >
                            <Headphones className="w-3.5 h-3.5" />
                            <span>{t("Listening", "Luyện nghe")}</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedLessonId(latestReadyLesson.id);
                              selectTab("translation");
                            }}
                            className="px-3.5 py-2 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
                            style={{
                              backgroundColor: "var(--accent-lavender-soft)",
                              color: "var(--accent-lavender-text)",
                            }}
                          >
                            <Languages className="w-3.5 h-3.5" />
                            <span>{t("Translate", "Luyện dịch")}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                        {t(
                          "Pick a ready-to-study track below or import your own YouTube/audio lesson:",
                          "Chọn một lộ trình có sẵn để học ngay, hoặc tự tạo bài luyện nghe từ YouTube/audio:",
                        )}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          onClick={() => selectTab("toeic")}
                          className="p-3.5 rounded-xl border text-left transition hover:scale-[1.01] flex flex-col justify-between gap-2.5"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center"
                              style={{
                                backgroundColor: "var(--brand-primary-action)",
                                color: "#FFFFFF",
                              }}
                            >
                              <Award className="w-4 h-4" />
                            </span>
                            <span
                              className="px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              {t("Ready now", "Sẵn sàng")}
                            </span>
                          </div>
                          <div>
                            <div className="font-bold text-[14px]">
                              {t("TOEIC Practice", "Luyện đề TOEIC")}
                            </div>
                            <div className="text-[12px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                              {t("Part 1–7, Mini Test & AI explanations", "Part 1–7, Mini Test & giải thích chi tiết")}
                            </div>
                          </div>
                        </button>

                        <button
                          onClick={() => selectTab("create")}
                          className="p-3.5 rounded-xl border text-left transition hover:scale-[1.01] flex flex-col justify-between gap-2.5"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center"
                              style={{
                                backgroundColor: "var(--accent-lavender-soft)",
                                color: "var(--accent-lavender-text)",
                              }}
                            >
                              <Headphones className="w-4 h-4" />
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
                          </div>
                          <div>
                            <div className="font-bold text-[14px]">
                              {t("Create Listening Lesson", "Tạo bài Luyện nghe")}
                            </div>
                            <div className="text-[12px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                              {t("Paste YouTube, TikTok, or direct URL", "Dán link YouTube, TikTok hoặc URL trực tiếp")}
                            </div>
                          </div>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                          {t("Or try:", "Hoặc học ngay:")}
                        </span>
                        <button
                          onClick={() => selectTab("translation")}
                          className="px-2.5 py-1 rounded-lg text-[12px] font-medium inline-flex items-center gap-1 transition hover:opacity-80"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--text-primary)",
                          }}
                        >
                          <Languages className="w-3 h-3" />
                          <span>{t("Translation", "Luyện dịch")}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Daily Vocab Review & Quick Practice */}
                <div className="md:col-span-5 luma-card p-5 md:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h2 className="text-[15.5px] font-bold">
                        {t("Smart Review", "Ôn tập từ vựng")}
                      </h2>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold"
                        style={{
                          backgroundColor:
                            dueCount > 0 ? "var(--accent-warm-soft)" : "var(--status-success-soft)",
                          color:
                            dueCount > 0 ? "var(--accent-warm-text)" : "var(--status-success-text)",
                        }}
                      >
                        {dueCount > 0
                          ? `${dueCount} ${t("due", "từ cần ôn")}`
                          : t("All caught up", "Đã ôn xong")}
                      </span>
                    </div>
                    <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                      {dueCount > 0
                        ? t(
                            `You have ${dueCount} words scheduled by FSRS today.`,
                            `Có ${dueCount} từ vựng đến lịch nhắc lại hôm nay để nhớ lâu hơn.`,
                          )
                        : t(
                            `You've saved ${progressQuery.data?.vocabularyLearned ?? 0} words. Keep adding new words while listening!`,
                            `Bạn đã lưu ${progressQuery.data?.vocabularyLearned ?? 0} từ. Bấm vào từ mới lúc nghe để thêm vào sổ tay nhé!`,
                          )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => selectTab("review")}
                      className="flex-1 px-4 py-2.5 rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                      style={{
                        backgroundColor: "var(--brand-primary-action)",
                        color: "#FFFFFF",
                      }}
                    >
                      <Layers className="w-4 h-4" />
                      <span>{t("Review Flashcards", "Ôn Flashcard")}</span>
                    </button>
                    <button
                      onClick={() => selectTab("vocabulary")}
                      className="px-4 py-2.5 rounded-xl text-[13px] font-semibold border inline-flex items-center gap-1.5"
                      style={{
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <Bookmark className="w-4 h-4" />
                      <span>{t("Vocabulary", "Sổ tay từ vựng")}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Recent Ready Lessons */}
              {readyLessons.length > 1 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15.5px] font-bold">
                      {t("Recent Lessons", "Bài học gần đây")}
                    </h2>
                    <button
                      onClick={() => selectTab("listening")}
                      className="text-[12.5px] font-semibold"
                      style={{ color: "var(--brand-primary-text)" }}
                    >
                      {t("See all", "Xem tất cả")}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {readyLessons.slice(0, 3).map((lesson) => (
                      <button
                        key={lesson.id}
                        onClick={() => {
                          setSelectedLessonId(lesson.id);
                          setActiveTab("listening");
                        }}
                        className="luma-card overflow-hidden text-left group transition-transform hover:-translate-y-0.5"
                      >
                        {lesson.sourceType === "YOUTUBE_EMBED" && lesson.youtubeVideoId ? (
                          <div className="aspect-video bg-black overflow-hidden">
                            <img
                              src={`https://i.ytimg.com/vi/${lesson.youtubeVideoId}/hqdefault.jpg`}
                              alt={lesson.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        ) : lesson.sourceType === "DIRECT_URL" ? (
                          <div
                            className="relative aspect-video overflow-hidden flex items-center justify-center"
                            style={{ backgroundColor: "var(--bg-elevated)" }}
                          >
                            <Headphones className="w-8 h-8" style={{ color: "var(--text-muted)" }} />
                            <img
                              src={apiClient.getLessonThumbnailUrl(lesson.id)}
                              alt={lesson.title}
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        ) : (
                          <div
                            className="aspect-video flex items-center justify-center"
                            style={{ backgroundColor: "var(--bg-elevated)" }}
                          >
                            <Headphones className="w-8 h-8" style={{ color: "var(--text-muted)" }} />
                          </div>
                        )}
                        <div className="p-4 space-y-1">
                          <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
                            <span>{lesson.cefrLevel ?? "B1"}</span>
                            <span>·</span>
                            <span className="truncate">
                              {lesson.sourceType === "YOUTUBE_EMBED"
                                ? "YouTube"
                                : lesson.sourceType === "UPLOAD_MP3"
                                  ? "Audio MP3"
                                  : lesson.sourceType === "UPLOAD_MP4"
                                    ? "Video MP4"
                                    : "Media URL"}
                            </span>
                          </div>
                          <div className="font-bold text-[14px] line-clamp-2">{lesson.title}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
            ) : activeTab === "create" ? (
              <section className="luma-card p-6 max-w-2xl mx-auto space-y-5">
                <h2 className="text-xl font-bold">{t("Create New Lesson", "Tạo bài học mới")}</h2>

                <div
                  className="grid grid-cols-2 p-1 rounded-xl gap-1"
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
                      setImportMode("url");
                      setCreateUrlError(null);
                    }}
                    className="py-2 rounded-lg text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
                    style={{
                      backgroundColor: importMode === "url" ? "var(--bg-surface)" : "transparent",
                    }}
                  >
                    <Link2 className="w-4 h-4" />
                    <span>{t("TikTok / Facebook / URL", "TikTok / Facebook / URL")}</span>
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
                    ) : (
                      <li>
                        {t(
                          "TikTok / Direct URL: Direct .mp3 / .mp4 / .m4a media links or public short video URLs.",
                          "TikTok / URL trực tiếp: Link file .mp3 / .mp4 / .m4a trực tiếp hoặc link video ngắn công khai.",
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
            ) : activeTab === "listening" ? (
              selectedLessonId ? (
                <ListeningWorkspace
                  lessonId={selectedLessonId}
                  onBack={() => setSelectedLessonId(null)}
                  t={t}
                  onToast={showToast}
                />
              ) : (
                (() => {
                const allLessons = lessonsQuery.data?.items ?? [];
                const filteredLessons =
                  lessonTypeFilter === "ALL"
                    ? [...allLessons].sort((a, b) => a.sourceType.localeCompare(b.sourceType))
                    : allLessons.filter((l) => l.sourceType === lessonTypeFilter);

                return (
                  <section className="space-y-4">
                    {/* Scope Tabs: My Lessons vs Community Library */}
                    <div className="flex items-center gap-2">
                      {(
                        [
                          { id: "mine", label: t("My Lessons", "Bài của tôi") },
                          { id: "community", label: t("Community Library", "Thư viện chung") },
                        ] as const
                      ).map((scopeTab) => {
                        const active = lessonScope === scopeTab.id;
                        return (
                          <button
                            key={scopeTab.id}
                            onClick={() => setLessonScope(scopeTab.id)}
                            className="px-4 py-2 rounded-xl text-[13px] font-semibold border transition-colors"
                            style={{
                              backgroundColor: active
                                ? "var(--brand-primary-action)"
                                : "var(--bg-surface)",
                              borderColor: active
                                ? "var(--brand-primary-action)"
                                : "var(--border-subtle)",
                              color: active ? "#FFFFFF" : "var(--text-secondary)",
                            }}
                          >
                            {scopeTab.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        <div className="relative flex-1 min-w-[200px] max-w-md">
                          <Search
                            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                            style={{ color: "var(--text-muted)" }}
                          />
                          <input
                            type="text"
                            value={lessonSearch}
                            onChange={(e) => setLessonSearch(e.target.value)}
                            placeholder={t("Search lessons...", "Tìm kiếm bài học...")}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-[13.5px] outline-none"
                            style={{
                              backgroundColor: "var(--bg-surface)",
                              borderColor: "var(--border-subtle)",
                            }}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { id: "ALL", label: t("All", "Tất cả") },
                              { id: "YOUTUBE_EMBED", label: "YouTube" },
                              { id: "DIRECT_URL", label: "TikTok / URL" },
                            ] as const
                          ).map((tab) => {
                            const active = lessonTypeFilter === tab.id;
                            return (
                              <button
                                key={tab.id}
                                onClick={() => setLessonTypeFilter(tab.id)}
                                className="px-3 py-2 rounded-xl border text-[12px] font-semibold transition-colors"
                                style={{
                                  backgroundColor: active
                                    ? "var(--brand-primary-soft)"
                                    : "var(--bg-surface)",
                                  borderColor: active
                                    ? "var(--brand-primary)"
                                    : "var(--border-subtle)",
                                  color: active
                                    ? "var(--brand-primary-text)"
                                    : "var(--text-secondary)",
                                }}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        onClick={() => selectTab("create")}
                        className="px-4 py-2.5 rounded-xl font-semibold text-[13.5px] inline-flex items-center gap-2 shrink-0"
                        style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                      >
                        <Plus className="w-4 h-4" />
                        <span>{t("New Lesson", "Bài học mới")}</span>
                      </button>
                    </div>

                    {lessonsQuery.isLoading ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3].map((n) => (
                          <div key={n} className="luma-card p-5 h-56 animate-pulse" />
                        ))}
                      </div>
                    ) : filteredLessons.length === 0 ? (
                      <div className="luma-card p-8 text-center space-y-3">
                        <BookOpen className="w-8 h-8 mx-auto" style={{ color: "var(--text-muted)" }} />
                        <div className="font-semibold">
                          {t("No matching lessons", "Không có bài học nào")}
                        </div>
                        <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                          {t(
                            "Create a new lesson or try another filter.",
                            "Hãy tạo bài học mới hoặc chọn bộ lọc khác.",
                          )}
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredLessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="luma-card overflow-hidden flex flex-col justify-between"
                          >
                            <div>
                              {lesson.sourceType === "YOUTUBE_EMBED" && lesson.youtubeVideoId ? (
                                <div className="relative aspect-video bg-black overflow-hidden">
                                  <img
                                    src={`https://i.ytimg.com/vi/${lesson.youtubeVideoId}/hqdefault.jpg`}
                                    alt={lesson.title}
                                    className="w-full h-full object-cover"
                                  />
                                  <span
                                    className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                                    style={{ backgroundColor: "rgba(0,0,0,0.72)", color: "#FFFFFF" }}
                                  >
                                    YouTube · {lesson.cefrLevel ?? "B1"}
                                  </span>
                                </div>
                              ) : lesson.sourceType === "DIRECT_URL" ? (
                                <div
                                  className="relative aspect-video overflow-hidden flex items-center justify-center"
                                  style={{ backgroundColor: "var(--bg-elevated)" }}
                                >
                                  <div className="flex items-center gap-2 text-[12px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
                                    <Link2 className="w-5 h-5" />
                                    <span>DIRECT URL · {lesson.cefrLevel ?? "B1"}</span>
                                  </div>
                                  <img
                                    src={apiClient.getLessonThumbnailUrl(lesson.id)}
                                    alt={lesson.title}
                                    onError={(e) => {
                                      e.currentTarget.style.display = "none";
                                    }}
                                    className="absolute inset-0 w-full h-full object-cover"
                                  />
                                  <span
                                    className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                                    style={{ backgroundColor: "rgba(0,0,0,0.72)", color: "#FFFFFF" }}
                                  >
                                    Video URL · {lesson.cefrLevel ?? "B1"}
                                  </span>
                                </div>
                              ) : (
                                <div
                                  className="h-24 px-4 flex items-center justify-between"
                                  style={{ backgroundColor: "var(--bg-elevated)" }}
                                >
                                  <div className="flex items-center gap-2 text-[12px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
                                    {lesson.sourceType === "UPLOAD_MP4" ? (
                                      <Film className="w-5 h-5" />
                                    ) : lesson.sourceType === "UPLOAD_MP3" ? (
                                      <Music className="w-5 h-5" />
                                    ) : (
                                      <Link2 className="w-5 h-5" />
                                    )}
                                    <span>
                                      {lesson.sourceType.replace("UPLOAD_", "").replace("_", " ")} ·{" "}
                                      {lesson.cefrLevel ?? "B1"}
                                    </span>
                                  </div>
                                </div>
                              )}

                              <div className="p-4 space-y-1.5">
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="font-bold text-[15px] leading-snug line-clamp-2">
                                    {lesson.title}
                                  </h3>
                                  {lesson.userId === user?.id && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setPendingDeleteLesson({
                                          id: lesson.id,
                                          title: lesson.title,
                                        });
                                      }}
                                      className="p-1.5 rounded-lg shrink-0 hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
                                      style={{ color: "var(--text-muted)" }}
                                      title={t("Delete lesson", "Xóa bài học")}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                                  {lesson.authorName ? (
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      {lesson.authorAvatarUrl ? (
                                        <img
                                          src={lesson.authorAvatarUrl}
                                          alt={lesson.authorName}
                                          referrerPolicy="no-referrer"
                                          className="w-5 h-5 rounded-full object-cover shrink-0 border"
                                          style={{ borderColor: "var(--border-subtle)" }}
                                        />
                                      ) : (
                                        <div
                                          className="w-5 h-5 rounded-full flex items-center justify-center text-[9.5px] font-bold shrink-0"
                                          style={{
                                            backgroundColor: "var(--accent-lavender-soft)",
                                            color: "var(--accent-lavender-text)",
                                          }}
                                        >
                                          {lesson.authorName.slice(0, 1).toUpperCase()}
                                        </div>
                                      )}
                                      <span className="truncate" style={{ color: "var(--text-secondary)" }}>
                                        {lesson.authorName}
                                      </span>
                                    </div>
                                  ) : (
                                    <span />
                                  )}
                                  {lesson.userId === user?.id && (
                                    <button
                                      onClick={async () => {
                                        await apiClient.updateLesson(lesson.id, {
                                          isPublic: !lesson.isPublic,
                                        });
                                        void queryClient.invalidateQueries({ queryKey: ["lessons"] });
                                        setToast(
                                          !lesson.isPublic
                                            ? t("Shared to Community Library", "Đã chia sẻ lên Thư viện chung")
                                            : t("Set to Private", "Đã chuyển về Riêng tư"),
                                        );
                                      }}
                                      className="px-2 py-0.5 rounded-full font-semibold border transition hover:opacity-80"
                                      style={{
                                        backgroundColor: lesson.isPublic
                                          ? "var(--brand-primary-soft)"
                                          : "var(--bg-elevated)",
                                        borderColor: "var(--border-subtle)",
                                        color: lesson.isPublic
                                          ? "var(--brand-primary-text)"
                                          : "var(--text-muted)",
                                      }}
                                      title={t(
                                        "Toggle Community Library visibility",
                                        "Bật/tắt chia sẻ lên Thư viện chung",
                                      )}
                                    >
                                      {lesson.isPublic
                                        ? t("Public", "Công khai")
                                        : t("Private", "Riêng tư")}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="px-4 pb-4 space-y-2.5">
                              {lesson.status !== "READY" && (
                                <div
                                  className="w-full h-1.5 rounded-full overflow-hidden"
                                  style={{ backgroundColor: "var(--bg-elevated)" }}
                                >
                                  <div
                                    className="h-full transition-all duration-300"
                                    style={{
                                      width: `${lesson.progressPercent}%`,
                                      backgroundColor:
                                        lesson.status === "FAILED"
                                          ? "var(--status-error)"
                                          : "var(--brand-primary-action)",
                                    }}
                                  />
                                </div>
                              )}
                              <div className="flex items-center justify-between text-[12.5px]">
                                <span style={{ color: "var(--text-muted)" }}>
                                  {lesson.status === "READY"
                                    ? t("Ready", "Sẵn sàng")
                                    : `${lesson.status} (${lesson.progressPercent}%)`}
                                </span>
                                {lesson.status === "READY" && (
                                  <button
                                    onClick={() => {
                                      setSelectedLessonId(lesson.id);
                                      setActiveTab("listening");
                                    }}
                                    className="px-3 py-1.5 rounded-xl font-semibold text-[12.5px]"
                                    style={{
                                      backgroundColor: "var(--brand-primary-soft)",
                                      color: "var(--brand-primary-text)",
                                    }}
                                  >
                                    {t("Practice Listening", "Luyện nghe")}
                                  </button>
                                )}
                                {lesson.status === "FAILED" && (
                                  <button
                                    onClick={() => retryLessonMutation.mutate(lesson.id)}
                                    className="font-semibold inline-flex items-center gap-1"
                                    style={{ color: "var(--status-error-text)" }}
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    <span>{t("Retry", "Thử lại")}</span>
                                  </button>
                                )}
                              </div>
                              {lesson.errorMessage && (
                                <p
                                  className="text-[11.5px]"
                                  style={{ color: "var(--status-error-text)" }}
                                >
                                  {lesson.errorMessage}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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
              />
            ) : activeTab === "vocabulary" ? (
              <VocabularyScreen
                t={t}
                onStartReview={() => selectTab("review")}
                onToast={showToast}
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
                lessons={lessonsQuery.data?.items ?? []}
                initialLessonId={selectedLessonId}
                defaultLevel={user.preference?.cefrLevel ?? "A2"}
                onToast={showToast}
              />
            ) : activeTab === "progress" ? (
              <ProgressScreen
                t={t}
                isAdmin={user.role === "ADMIN"}
                onToast={showToast}
              />
            ) : activeTab === "settings" ? (
              <section className="luma-card p-6 max-w-xl mx-auto space-y-6">
                <h2 className="text-xl font-bold">{t("Account & Preferences", "Tài khoản & Cài đặt")}</h2>

                {/* Appearance: Light/Dark + Primary Color Theme */}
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
                        {t("Appearance & Theme Color", "Giao diện & Màu chủ đạo")}
                      </div>
                      <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                        {t(
                          "Customize light/dark mode and primary accent color",
                          "Tùy chọn chế độ sáng/tối và bảng màu chủ đạo theo sở thích",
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

                  <div className="grid grid-cols-2 gap-3">
                    {ACCENT_OPTIONS.map((opt) => {
                      const active = accent === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectAccent(opt.id)}
                          className="flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor: active ? opt.swatch : "var(--border-subtle)",
                            boxShadow: active ? `0 0 0 2px ${opt.swatch}40` : undefined,
                          }}
                        >
                          <span
                            className="h-6 w-6 rounded-full shadow-sm"
                            style={{ backgroundColor: opt.swatch }}
                          />
                          <span className="text-[11px] font-semibold leading-tight">
                            {t(opt.labelEn, opt.labelVi)}
                          </span>
                        </button>
                      );
                    })}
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
                        {t("Current CEFR Level", "Trình độ CEFR")}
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

                  <div className="flex items-center gap-3 pt-2">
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
          </main>

        {/* Mobile Bottom Tab Bar (hidden during focused lesson / chat / translation / flashcard review) */}
        {user && !isMobileFocusLesson && activeTab !== "review" && activeTab !== "translation" && (
          <nav
            className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 py-1.5 flex items-center justify-around backdrop-blur-md"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {primaryTabs.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold"
                  style={{
                    color: isActive ? "var(--brand-primary-text)" : "var(--text-muted)",
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {user && activeTab !== "speaking" && !isMobileFocusLesson && (
        <AiCoachWidget
          t={t}
          uiLanguage={lang === UiLanguage.EN ? "en" : "vi"}
          onNavigate={(tab) => selectTab(tab === "reading" ? "overview" : tab)}
          proactiveAlert={proactiveAlert}
        />
      )}

      <GoalCelebration
        active={showCelebration}
        onDone={() => setShowCelebration(false)}
      />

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
          deleteLessonMutation.mutate(pendingDeleteLesson.id, {
            onSettled: () => setPendingDeleteLesson(null),
          });
        }}
      />

      {toast && (
        <div
          className="fixed bottom-20 right-5 z-50 px-4 py-2.5 rounded-xl shadow-lg text-[13px] font-medium"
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
