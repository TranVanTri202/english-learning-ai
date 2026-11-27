import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Home,
  Plus,
  BookOpen,
  Headphones,
  Languages,
  PenTool,
  Bookmark,
  Layers,
  BarChart3,
  Settings,
  Search,
  Flame,
  Bell,
  Moon,
  Sun,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Check,
  X,
  Sparkles,
  HelpCircle,
  Eye,
  Upload,
  Link2,
  Film,
  Music,
  CheckCircle2,
  Clock,
  Award,
  ArrowRight,
  Cpu,
  Menu,
  Grid,
  List,
  RefreshCw,
  FileText,
  Target,
  TrendingUp,
  ChevronRight,
  Sliders,
} from "lucide-react";

// ============================================================================
// SPEECH SYNTHESIS HELPERS (Web Speech API)
// ============================================================================
function speakText(text, rate = 1.0, onEnd) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (onEnd) setTimeout(onEnd, 1200);
      return false;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = rate;
    utter.onend = () => {
      if (onEnd) onEnd();
    };
    utter.onerror = () => {
      if (onEnd) onEnd();
    };
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    if (onEnd) onEnd();
    return false;
  }
}

function stopSpeech() {
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore speech synthesis errors
  }
}

// ============================================================================
// ISOLATED MOCK DATA (Learning Content, Vocabulary, Exercises)
// ============================================================================
const INITIAL_LESSONS = [
  {
    id: "l1",
    title: "How AI Is Quietly Reshaping Everyday Work",
    source: "YouTube",
    category: "Technology",
    cefr: "B2",
    duration: "12 min",
    sentences: 24,
    vocabCount: 16,
    progress: 64,
    status: "in_progress",
    lastStudied: "Today, 9:15 AM",
    accent: "#E8F2EC",
  },
  {
    id: "l2",
    title: "The Science of Deep Rest and Slow Mornings",
    source: "Podcast MP3",
    category: "Lifestyle",
    cefr: "B1",
    duration: "9 min",
    sentences: 18,
    vocabCount: 12,
    progress: 100,
    status: "completed",
    lastStudied: "Yesterday",
    accent: "#F0EEF9",
  },
  {
    id: "l3",
    title: "Designing Calm Products That Respect Attention",
    source: "Video MP4",
    category: "Design",
    cefr: "C1",
    duration: "15 min",
    sentences: 30,
    vocabCount: 22,
    progress: 0,
    status: "new",
    lastStudied: "Not started",
    accent: "#FDF6E5",
  },
  {
    id: "l4",
    title: "Coffee Culture Across Saigon and Melbourne",
    source: "Podcast MP3",
    category: "Culture",
    cefr: "B1",
    duration: "8 min",
    sentences: 16,
    vocabCount: 11,
    progress: 35,
    status: "in_progress",
    lastStudied: "2 days ago",
    accent: "#E8F2EC",
  },
];

const DICTIONARY_DB = {
  streamline: {
    word: "streamline",
    ipa: "/ˈstriːm.laɪn/",
    type: "verb",
    cefr: "B2",
    viMeaning: "tinh gọn, tối ưu hóa quy trình",
    enDef: "To make a system or organization simpler and more effective.",
    contextMeaning: "Đơn giản hóa và tăng hiệu quả các tác vụ vận hành hằng ngày.",
    originalSentence:
      "Artificial intelligence can help businesses streamline their daily operations and improve efficiency.",
    example: "We introduced a new template to streamline our weekly team updates.",
    collocations: ["streamline operations", "streamline the process", "streamline workflows"],
    synonyms: ["optimize", "simplify", "modernize"],
  },
  efficiency: {
    word: "efficiency",
    ipa: "/ɪˈfɪʃ.ən.si/",
    type: "noun",
    cefr: "B2",
    viMeaning: "hiệu suất, sự hiệu quả",
    enDef: "The ability to do something well without wasting time or resources.",
    contextMeaning: "Mức độ hoàn thành công việc nhanh và ít lãng phí nguồn lực.",
    originalSentence:
      "Artificial intelligence can help businesses streamline their daily operations and improve efficiency.",
    example: "Switching to solar energy significantly improved the building's efficiency.",
    collocations: ["operational efficiency", "improve efficiency", "energy efficiency"],
    synonyms: ["productivity", "effectiveness", "competence"],
  },
  repetitive: {
    word: "repetitive",
    ipa: "/rɪˈpet.ə.tɪv/",
    type: "adjective",
    cefr: "B1",
    viMeaning: "lặp đi lặp lại (dễ gây nhàm chán)",
    enDef: "Involving doing or saying the same thing several times, especially in a boring way.",
    contextMeaning: "Những đầu việc lặp lại theo khuôn mẫu có thể giao cho máy móc.",
    originalSentence:
      "When teams automate repetitive tasks, people have more energy for creative thinking.",
    example: "Automation frees employees from repetitive data entry.",
    collocations: ["repetitive tasks", "repetitive work", "highly repetitive"],
    synonyms: ["monotonous", "routine", "tedious"],
  },
  empathy: {
    word: "empathy",
    ipa: "/ˈem.pə.θi/",
    type: "noun",
    cefr: "B2",
    viMeaning: "sự thấu cảm, đồng cảm",
    enDef: "The ability to understand and share the feelings of another person.",
    contextMeaning: "Khả năng lắng nghe và thấu hiểu cảm xúc của đồng nghiệp và khách hàng.",
    originalSentence:
      "Even with smart tools, human empathy remains essential for meaningful collaboration.",
    example: "Great leaders listen with genuine empathy during difficult conversations.",
    collocations: ["human empathy", "show empathy", "deep empathy"],
    synonyms: ["compassion", "understanding", "sensitivity"],
  },
  collaboration: {
    word: "collaboration",
    ipa: "/kəˌlæb.əˈreɪ.ʃən/",
    type: "noun",
    cefr: "B2",
    viMeaning: "sự hợp tác, phối hợp làm việc",
    enDef: "The situation of two or more people working together to create or achieve the same thing.",
    contextMeaning: "Quá trình cùng nhau phối hợp để tạo ra giá trị chung.",
    originalSentence:
      "Even with smart tools, human empathy remains essential for meaningful collaboration.",
    example: "The design studio is known for its close collaboration with local artisans.",
    collocations: ["meaningful collaboration", "close collaboration", "in collaboration with"],
    synonyms: ["teamwork", "partnership", "cooperation"],
  },
  sustainable: {
    word: "sustainable",
    ipa: "/səˈsteɪ.nə.bəl/",
    type: "adjective",
    cefr: "B2",
    viMeaning: "bền vững, duy trì được lâu dài",
    enDef: "Able to continue over a period of time without causing exhaustion or harm.",
    contextMeaning: "Nhịp độ học tập và làm việc nhẹ nhàng, giữ được đều đặn mỗi ngày.",
    originalSentence:
      "Building a sustainable daily habit matters much more than studying intensely once a month.",
    example: "Walking twenty minutes a day is a sustainable way to stay active.",
    collocations: ["sustainable habit", "sustainable pace", "sustainable growth"],
    synonyms: ["maintainable", "lasting", "steady"],
  },
};

const LISTENING_SENTENCES = [
  {
    id: 1,
    timestamp: "00:14",
    duration: 5.5,
    fullText:
      "Artificial intelligence can help businesses streamline their daily operations and improve efficiency.",
    segments: [
      { type: "text", value: "Artificial intelligence can help businesses " },
      { type: "blank", id: "b1", answer: "streamline" },
      { type: "text", value: " their daily operations and improve " },
      { type: "blank", id: "b2", answer: "efficiency" },
      { type: "text", value: "." },
    ],
    suggestedWords: ["streamline", "efficiency"],
  },
  {
    id: 2,
    timestamp: "00:26",
    duration: 5.0,
    fullText:
      "When teams automate repetitive tasks, people have more energy for creative thinking.",
    segments: [
      { type: "text", value: "When teams automate " },
      { type: "blank", id: "b1", answer: "repetitive" },
      { type: "text", value: " tasks, people have more energy for creative thinking." },
    ],
    suggestedWords: ["repetitive"],
  },
  {
    id: 3,
    timestamp: "00:38",
    duration: 5.2,
    fullText:
      "Even with smart tools, human empathy remains essential for meaningful collaboration.",
    segments: [
      { type: "text", value: "Even with smart tools, human " },
      { type: "blank", id: "b1", answer: "empathy" },
      { type: "text", value: " remains essential for meaningful " },
      { type: "blank", id: "b2", answer: "collaboration" },
      { type: "text", value: "." },
    ],
    suggestedWords: ["empathy", "collaboration"],
  },
  {
    id: 4,
    timestamp: "00:51",
    duration: 5.4,
    fullText:
      "Building a sustainable daily habit matters much more than studying intensely once a month.",
    segments: [
      { type: "text", value: "Building a " },
      { type: "blank", id: "b1", answer: "sustainable" },
      { type: "text", value: " daily habit matters much more than studying intensely once a month." },
    ],
    suggestedWords: ["sustainable"],
  },
];

const INITIAL_VOCABULARY = [
  {
    id: "v1",
    ...DICTIONARY_DB.streamline,
    status: "learning",
    mastery: 3,
    nextReview: "Due today",
    lessonTitle: "How AI Is Quietly Reshaping Everyday Work",
    note: "Hay đi với 'operations' hoặc 'workflows'.",
  },
  {
    id: "v2",
    ...DICTIONARY_DB.efficiency,
    status: "mastered",
    mastery: 5,
    nextReview: "In 6 days",
    lessonTitle: "How AI Is Quietly Reshaping Everyday Work",
    note: "Chú ý đuôi -cy.",
  },
  {
    id: "v3",
    ...DICTIONARY_DB.empathy,
    status: "due",
    mastery: 2,
    nextReview: "Due today",
    lessonTitle: "How AI Is Quietly Reshaping Everyday Work",
    note: "Khác với sympathy (thương cảm).",
  },
  {
    id: "v4",
    ...DICTIONARY_DB.repetitive,
    status: "new",
    mastery: 1,
    nextReview: "Due today",
    lessonTitle: "How AI Is Quietly Reshaping Everyday Work",
    note: "",
  },
  {
    id: "v5",
    ...DICTIONARY_DB.sustainable,
    status: "learning",
    mastery: 4,
    nextReview: "Tomorrow",
    lessonTitle: "The Science of Deep Rest and Slow Mornings",
    note: "Dùng cho cả môi trường lẫn thói quen sống.",
  },
];

const TRANSLATION_EXERCISES = [
  {
    id: "t1",
    vi: "Trí tuệ nhân tạo giúp doanh nghiệp nâng cao hiệu quả hoạt động.",
    originalEn:
      "Artificial intelligence helps businesses improve their operational efficiency.",
    hints: ["artificial intelligence", "operational efficiency", "businesses"],
    alternatives: [
      "AI enables companies to boost their operational efficiency.",
      "Artificial intelligence helps businesses streamline their daily operations.",
    ],
  },
  {
    id: "t2",
    vi: "Duy trì thói quen học 20 phút mỗi ngày hiệu quả hơn học dồn vào cuối tuần.",
    originalEn:
      "Maintaining a 20-minute daily study habit is more effective than cramming on weekends.",
    hints: ["maintain a habit", "effective", "cramming on weekends"],
    alternatives: [
      "Studying for 20 minutes every day works better than trying to learn everything over the weekend.",
      "A consistent 20-minute daily routine beats last-minute weekend study sessions.",
    ],
  },
];

// ============================================================================
// EDITORIAL SVG ILLUSTRATION (Minimalist Organic Pastel)
// ============================================================================
function StudyIllustration({ className = "w-44 h-36" }) {
  return (
    <svg viewBox="0 0 220 160" fill="none" className={className} aria-hidden="true">
      {/* Soft organic backdrop blob */}
      <path
        d="M28 96C20 58 54 22 108 24C162 26 202 52 196 98C190 144 132 150 86 146C40 142 36 134 28 96Z"
        fill="var(--brand-primary-soft)"
      />
      {/* Warm sun / circle accent */}
      <circle cx="164" cy="46" r="18" fill="var(--accent-warm)" opacity="0.85" />
      {/* Desk line */}
      <rect x="34" y="124" width="152" height="6" rx="3" fill="var(--border-strong)" />
      {/* Potted plant */}
      <rect x="48" y="102" width="22" height="22" rx="6" fill="var(--accent-lavender)" opacity="0.85" />
      <path d="M59 102C59 86 48 80 44 74C52 74 58 80 59 90Z" fill="var(--brand-primary)" />
      <path d="M59 102C59 84 72 76 76 70C68 72 62 78 59 88Z" fill="var(--brand-primary-action)" />
      {/* Open notebook */}
      <path
        d="M90 124L98 96C110 92 122 94 128 100C134 94 146 92 158 96L166 124H90Z"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line x1="128" y1="100" x2="128" y2="124" stroke="var(--border-strong)" strokeWidth="1.5" />
      {/* Minimalist Headphones */}
      <path
        d="M98 78C98 58 112 46 128 46C144 46 158 58 158 78"
        stroke="var(--text-primary)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x="92" y="72" width="12" height="20" rx="6" fill="var(--brand-primary)" />
      <rect x="152" y="72" width="12" height="20" rx="6" fill="var(--brand-primary)" />
      {/* Soft soundwave notes */}
      <path
        d="M116 68C120 63 126 63 130 68C134 73 140 73 144 68"
        stroke="var(--accent-lavender)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================
export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState("vi"); // 'en' | 'vi'
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const [lessons, setLessons] = useState(INITIAL_LESSONS);
  const [vocabulary, setVocabulary] = useState(INITIAL_VOCABULARY);
  const [toast, setToast] = useState(null);

  const t = (en, vi) => (lang === "vi" ? vi : en);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  // Stop speech synthesis on tab switch & auto-collapse sidebar in Listening Workspace
  useEffect(() => {
    stopSpeech();
    if (activeTab === "listening") {
      setSidebarCollapsed(true);
    }
    if (activeTab !== "listening" && focusMode) {
      setFocusMode(false);
    }
  }, [activeTab]);

  const handleSaveWord = (wordKey) => {
    const cleanKey = wordKey.toLowerCase().replace(/[^a-z]/g, "");
    const existing = vocabulary.find((v) => v.word.toLowerCase() === cleanKey);
    if (existing) {
      showToast(t(`"${existing.word}" is already in your vocabulary.`, `"${existing.word}" đã có trong sổ từ vựng.`));
      return;
    }
    const entry = DICTIONARY_DB[cleanKey] || {
      word: cleanKey || wordKey,
      ipa: "/.../",
      type: "phrase",
      cefr: "B2",
      viMeaning: "Cụm từ hữu ích đã lưu từ bài học",
      enDef: "Saved expression from your learning session.",
      contextMeaning: "Được lưu trực tiếp từ ngữ cảnh bài luyện tập.",
      originalSentence: "",
      example: "",
      collocations: [],
      synonyms: [],
    };
    setVocabulary((prev) => [
      {
        id: `v-${Date.now()}`,
        ...entry,
        status: "new",
        mastery: 1,
        nextReview: "Due today",
        lessonTitle: "How AI Is Quietly Reshaping Everyday Work",
        note: "",
      },
      ...prev,
    ]);
    showToast(t(`Saved "${entry.word}" to My Vocabulary`, `Đã lưu "${entry.word}" vào Từ vựng của tôi`));
  };

  const navGroups = [
    {
      label: t("LEARN", "HỌC TẬP"),
      items: [
        { id: "overview", label: t("Overview", "Tổng quan"), icon: Home },
        { id: "lessons", label: t("My Lessons", "Bài học của tôi"), icon: BookOpen },
        { id: "listening", label: t("Listening", "Luyện nghe"), icon: Headphones },
        { id: "translation", label: t("Translation", "Luyện dịch"), icon: Languages },
        { id: "writing", label: t("Writing", "Luyện viết"), icon: PenTool },
      ],
    },
    {
      label: t("MY LEARNING", "HÀNH TRÌNH"),
      items: [
        {
          id: "vocabulary",
          label: t("My Vocabulary", "Từ vựng"),
          icon: Bookmark,
          badge: vocabulary.filter((v) => v.nextReview === "Due today").length,
        },
        { id: "review", label: t("Daily Review", "Ôn tập Flashcard"), icon: Layers },
        { id: "progress", label: t("My Progress", "Tiến độ học"), icon: BarChart3 },
      ],
    },
  ];

  const pageTitleMap = {
    overview: t("Overview", "Tổng quan"),
    create: t("Create Lesson", "Tạo bài học mới"),
    lessons: t("My Lessons", "Thư viện bài học"),
    listening: t("Listening Workspace", "Không gian luyện nghe"),
    vocabulary: t("My Vocabulary", "Sổ tay từ vựng"),
    review: t("Daily Review", "Ôn tập thông minh"),
    translation: t("Translation Practice", "Luyện dịch Việt - Anh"),
    writing: t("Writing Practice", "Luyện viết tiếng Anh"),
    progress: t("My Progress", "Tiến độ học tập"),
    settings: t("Settings", "Cài đặt"),
  };

  return (
    <div className={darkMode ? "dark" : ""}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

        :root {
          --bg-canvas: #F8F9F5;
          --bg-surface: #FFFFFF;
          --bg-elevated: #F2F5F0;
          --brand-primary: #6B9D89;
          --brand-primary-action: #4E7E6A;
          --brand-primary-hover: #416B59;
          --brand-primary-soft: #E8F2EC;
          --brand-primary-text: #396654;
          --accent-lavender: #A6A1D9;
          --accent-lavender-action: #6A63B5;
          --accent-lavender-soft: #F0EEF9;
          --accent-lavender-text: #57509A;
          --accent-warm: #F5D99B;
          --accent-warm-soft: #FDF6E5;
          --accent-warm-text: #7D5B14;
          --text-primary: #293C36;
          --text-secondary: #596861;
          --text-muted: #6F7E77;
          --border-subtle: #E5EAE6;
          --border-strong: #CDD7D0;
          --status-success: #78B794;
          --status-success-soft: #EAF5EE;
          --status-success-text: #2D6A4A;
          --status-error: #E69A96;
          --status-error-soft: #FDF0EF;
          --status-error-text: #A83E3A;
          --shadow-soft: 0 2px 12px -2px rgba(41, 60, 54, 0.05);
        }

        .dark {
          --bg-canvas: #19221E;
          --bg-surface: #232F29;
          --bg-elevated: #2B3932;
          --brand-primary: #8BBBA5;
          --brand-primary-action: #6DA48C;
          --brand-primary-hover: #7EB39C;
          --brand-primary-soft: #243A31;
          --brand-primary-text: #A6D6C0;
          --accent-lavender: #B4AFE5;
          --accent-lavender-action: #8E88CC;
          --accent-lavender-soft: #2C2A42;
          --accent-lavender-text: #CFCBF5;
          --accent-warm: #E8C97F;
          --accent-warm-soft: #363022;
          --accent-warm-text: #F5DFA6;
          --text-primary: #EDF3EE;
          --text-secondary: #A7B7AE;
          --text-muted: #82948A;
          --border-subtle: #39483F;
          --border-strong: #4A5D52;
          --status-success: #68A884;
          --status-success-soft: #1F352A;
          --status-success-text: #8FD1AC;
          --status-error: #D9827E;
          --status-error-soft: #3B2524;
          --status-error-text: #F2ACA8;
          --shadow-soft: 0 4px 16px -2px rgba(0, 0, 0, 0.25);
        }

        body {
          font-family: 'Plus Jakarta Sans', 'Be Vietnam Pro', system-ui, -apple-system, sans-serif;
        }
        .font-vi {
          font-family: 'Be Vietnam Pro', 'Plus Jakarta Sans', system-ui, sans-serif;
        }
        .luma-card {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 18px;
          box-shadow: var(--shadow-soft);
        }
        .perspective-1000 {
          perspective: 1000px;
        }
        .preserve-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
      `}</style>

      <div
        className="min-h-screen flex transition-colors duration-200"
        style={{ backgroundColor: "var(--bg-canvas)", color: "var(--text-primary)" }}
      >
        {/* ================= DESKTOP SIDEBAR ================= */}
        {!focusMode && (
          <aside
            className={`hidden md:flex flex-col shrink-0 border-r transition-all duration-200 ${
              sidebarCollapsed ? "w-[74px]" : "w-[248px]"
            }`}
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {/* Brand Header */}
            <div className="h-[60px] px-4 flex items-center justify-between border-b" style={{ borderColor: "var(--border-subtle)" }}>
              <button
                onClick={() => setActiveTab("overview")}
                className="flex items-center gap-2.5 overflow-hidden"
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                {!sidebarCollapsed && (
                  <span className="font-semibold text-[16px] tracking-tight">Luma</span>
                )}
              </button>
              <button
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: "var(--text-muted)" }}
                title={t("Toggle Sidebar", "Thu gọn thanh bên")}
              >
                {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            </div>

            {/* Create Lesson CTA */}
            <div className="p-3">
              <button
                onClick={() => setActiveTab("create")}
                className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-[13px] font-semibold transition-all ${
                  sidebarCollapsed ? "px-0" : ""
                }`}
                style={{
                  backgroundColor: "var(--brand-primary-action)",
                  color: "#FFFFFF",
                }}
              >
                <Plus className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>{t("Create Lesson", "Tạo bài học")}</span>}
              </button>
            </div>

            {/* Navigation Groups */}
            <nav className="flex-1 px-2.5 py-1 space-y-5 overflow-y-auto">
              {navGroups.map((group) => (
                <div key={group.label} className="space-y-1">
                  {!sidebarCollapsed && (
                    <div
                      className="px-3 pb-1 text-[11px] font-semibold tracking-wider"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {group.label}
                    </div>
                  )}
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center ${
                          sidebarCollapsed ? "justify-center px-0" : "justify-between px-3"
                        } py-2.5 rounded-xl text-[13.5px] font-medium transition-colors relative`}
                        style={{
                          backgroundColor: isActive ? "var(--brand-primary-soft)" : "transparent",
                          color: isActive ? "var(--brand-primary-text)" : "var(--text-secondary)",
                        }}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                          {!sidebarCollapsed && <span>{item.label}</span>}
                        </span>
                        {!sidebarCollapsed && item.badge > 0 && (
                          <span
                            className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: "var(--accent-warm-soft)",
                              color: "var(--accent-warm-text)",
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

            {/* User Footer */}
            <div className="p-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <div
                className={`flex items-center ${
                  sidebarCollapsed ? "justify-center" : "justify-between"
                } gap-2 p-2 rounded-xl`}
                style={{ backgroundColor: "var(--bg-elevated)" }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-semibold shrink-0"
                    style={{
                      backgroundColor: "var(--accent-lavender-soft)",
                      color: "var(--accent-lavender-text)",
                    }}
                  >
                    MA
                  </div>
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold truncate">Minh Anh</div>
                      <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        Level B1 · Daily 30m
                      </div>
                    </div>
                  )}
                </div>
                {!sidebarCollapsed && (
                  <button
                    onClick={() => setActiveTab("settings")}
                    className="p-1.5 rounded-lg"
                    style={{ color: "var(--text-secondary)" }}
                    title={t("Settings", "Cài đặt")}
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* ================= MAIN COLUMN ================= */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Navigation Bar */}
          {!focusMode && (
            <header
              className="h-[60px] sticky top-0 z-20 px-4 md:px-6 flex items-center justify-between border-b backdrop-blur-sm"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="md:hidden p-2 rounded-xl"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                  aria-label="Open menu"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 text-[13.5px] truncate">
                  <span className="hidden sm:inline" style={{ color: "var(--text-muted)" }}>
                    Luma
                  </span>
                  <ChevronRight className="hidden sm:inline w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
                  <span className="font-semibold truncate">{pageTitleMap[activeTab]}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* Compact Streak Pill */}
                <div
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-semibold"
                  style={{
                    backgroundColor: "var(--accent-warm-soft)",
                    color: "var(--accent-warm-text)",
                  }}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>12 {t("days", "ngày")}</span>
                </div>

                {/* Daily Goal Pill */}
                <div
                  className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px] font-medium border"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <Target className="w-3.5 h-3.5" style={{ color: "var(--brand-primary-text)" }} />
                  <span>18 / 30m</span>
                </div>

                {/* Language Switcher */}
                <button
                  onClick={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
                  className="px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                  title={t("Switch interface language", "Đổi ngôn ngữ giao diện")}
                >
                  {lang === "vi" ? "VI" : "EN"}
                </button>

                {/* Theme Toggle */}
                <button
                  onClick={() => setDarkMode((d) => !d)}
                  className="p-2 rounded-xl border transition-colors"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                  title={t("Toggle Light / Dark theme", "Chuyển giao diện Sáng / Tối")}
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => showToast(t("You have 3 words ready for review today.", "Bạn có 3 từ vựng đến hạn ôn hôm nay."))}
                  className="hidden sm:flex p-2 rounded-xl border transition-colors relative"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  <span
                    className="w-2 h-2 rounded-full absolute top-1.5 right-1.5"
                    style={{ backgroundColor: "var(--accent-warm)" }}
                  />
                </button>
              </div>
            </header>
          )}

          {/* Main Workspace Area */}
          <main className={`flex-1 ${focusMode ? "p-4 md:p-8" : "p-4 md:p-6 pb-24 md:pb-8"} max-w-[1440px] w-full mx-auto`}>
            {activeTab === "overview" && (
              <DashboardScreen
                t={t}
                lessons={lessons}
                vocabulary={vocabulary}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === "create" && (
              <CreateLessonScreen
                t={t}
                onLessonCreated={(newLesson) => {
                  setLessons((prev) => [newLesson, ...prev]);
                  showToast(t("Your new lesson is ready!", "Bài học mới đã sẵn sàng!"));
                  setActiveTab("listening");
                }}
              />
            )}
            {activeTab === "lessons" && (
              <LessonsLibraryScreen
                t={t}
                lessons={lessons}
                onOpenLesson={() => setActiveTab("listening")}
                onCreateNew={() => setActiveTab("create")}
              />
            )}
            {activeTab === "listening" && (
              <ListeningWorkspaceScreen
                t={t}
                focusMode={focusMode}
                setFocusMode={setFocusMode}
                vocabulary={vocabulary}
                onSaveWord={handleSaveWord}
              />
            )}
            {activeTab === "vocabulary" && (
              <VocabularyScreen
                t={t}
                vocabulary={vocabulary}
                onStartReview={() => setActiveTab("review")}
                onOpenLesson={() => setActiveTab("listening")}
              />
            )}
            {activeTab === "review" && (
              <FlashcardReviewScreen
                t={t}
                vocabulary={vocabulary}
                onFinish={() => setActiveTab("overview")}
              />
            )}
            {activeTab === "translation" && (
              <TranslationScreen t={t} onSavePhrase={handleSaveWord} />
            )}
            {activeTab === "writing" && (
              <WritingScreen t={t} showToast={showToast} />
            )}
            {activeTab === "progress" && <ProgressScreen t={t} />}
            {activeTab === "settings" && (
              <SettingsScreen
                t={t}
                darkMode={darkMode}
                setDarkMode={setDarkMode}
                lang={lang}
                setLang={setLang}
                showToast={showToast}
              />
            )}
          </main>
        </div>

        {/* ================= MOBILE BOTTOM NAV ================= */}
        {!focusMode && (
          <nav
            className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 py-1.5 flex items-center justify-around"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {[
              { id: "overview", icon: Home, label: t("Home", "Trang chủ") },
              { id: "listening", icon: Headphones, label: t("Listen", "Nghe") },
              { id: "create", icon: Plus, label: t("Create", "Tạo") },
              { id: "vocabulary", icon: Bookmark, label: t("Vocab", "Từ vựng") },
              { id: "progress", icon: BarChart3, label: t("Progress", "Tiến độ") },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium"
                  style={{
                    color: active ? "var(--brand-primary-text)" : "var(--text-muted)",
                    backgroundColor: active ? "var(--brand-primary-soft)" : "transparent",
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/30"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              className="relative w-72 max-w-[82vw] h-full p-4 flex flex-col gap-4 overflow-y-auto"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[16px]">Luma</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg"
                  style={{ color: "var(--text-muted)" }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {navGroups.map((g) => (
                <div key={g.label} className="space-y-1">
                  <div className="text-[11px] font-semibold px-2" style={{ color: "var(--text-muted)" }}>
                    {g.label}
                  </div>
                  {g.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[14px] font-medium"
                        style={{
                          backgroundColor: activeTab === item.id ? "var(--brand-primary-soft)" : "transparent",
                          color: activeTab === item.id ? "var(--brand-primary-text)" : "var(--text-secondary)",
                        }}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
              <button
                onClick={() => {
                  setActiveTab("settings");
                  setMobileMenuOpen(false);
                }}
                className="mt-auto flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[14px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                <Settings className="w-4 h-4" />
                <span>{t("Settings", "Cài đặt")}</span>
              </button>
            </div>
          </div>
        )}

        {/* Subtle Floating Toast */}
        {toast && (
          <div
            className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 px-4 py-3 rounded-2xl border flex items-center gap-2.5 text-[13px] font-medium shadow-lg"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--brand-primary)",
              color: "var(--text-primary)",
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "var(--brand-primary-text)" }} />
            <span>{toast}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 1: LEARNING DASHBOARD (OVERVIEW)
// ============================================================================
function DashboardScreen({ t, lessons, vocabulary, onNavigate }) {
  const dueCount = vocabulary.filter((v) => v.nextReview === "Due today").length;
  const activeLesson = lessons[0];
  const weeklyData = [
    { day: "Mon", mins: 22 },
    { day: "Tue", mins: 34 },
    { day: "Wed", mins: 18 },
    { day: "Thu", mins: 30 },
    { day: "Fri", mins: 26 },
    { day: "Sat", mins: 42 },
    { day: "Sun", mins: 18 },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section
        className="luma-card p-6 md:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
        style={{ backgroundColor: "var(--bg-surface)" }}
      >
        <div className="space-y-4 flex-1">
          <div className="space-y-1.5">
            <h1 className="text-[24px] md:text-[28px] font-semibold tracking-tight font-vi">
              {t("Ready to learn something new today?", "Hôm nay, mình cùng học thêm điều mới nhé!")}
            </h1>
            <p className="text-[14.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
              {t(
                `You have ${dueCount} vocabulary cards ready for a calm 3-minute review.`,
                `Bạn đang có ${dueCount} từ vựng sẵn sàng cho phiên ôn nhẹ nhàng 3 phút.`
              )}
            </p>
          </div>

          {/* 4 Calm Daily Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {[
              {
                label: t("Daily Goal", "Mục tiêu hôm nay"),
                value: "18 / 30 min",
                bg: "var(--brand-primary-soft)",
                color: "var(--brand-primary-text)",
              },
              {
                label: t("Study Streak", "Chuỗi học đều"),
                value: t("12 days", "12 ngày"),
                bg: "var(--accent-warm-soft)",
                color: "var(--accent-warm-text)",
              },
              {
                label: t("Words Learned", "Từ đã học"),
                value: `${vocabulary.length + 137}`,
                bg: "var(--bg-elevated)",
                color: "var(--text-primary)",
              },
              {
                label: t("Due for Review", "Cần ôn hôm nay"),
                value: `${dueCount} ${t("words", "từ")}`,
                bg: "var(--accent-lavender-soft)",
                color: "var(--accent-lavender-text)",
                action: () => onNavigate("review"),
              },
            ].map((stat) => (
              <div
                key={stat.label}
                onClick={stat.action}
                className={`p-3 rounded-2xl transition-transform ${stat.action ? "cursor-pointer hover:-translate-y-0.5" : ""}`}
                style={{ backgroundColor: stat.bg }}
              >
                <div className="text-[11.5px] font-medium opacity-80" style={{ color: stat.color }}>
                  {stat.label}
                </div>
                <div className="text-[16px] font-semibold mt-0.5" style={{ color: stat.color }}>
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden md:block shrink-0">
          <StudyIllustration className="w-48 h-36" />
        </div>
      </section>

      {/* Continue Learning (8 cols) + Create New Lesson (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 luma-card p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[12px] font-semibold px-3 py-1 rounded-full"
              style={{
                backgroundColor: "var(--brand-primary-soft)",
                color: "var(--brand-primary-text)",
              }}
            >
              {t("Continue Learning", "Tiếp tục bài đang học")}
            </span>
            <span className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
              {activeLesson.lastStudied}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            <div
              className="w-full sm:w-44 h-28 rounded-2xl flex flex-col items-center justify-center shrink-0 gap-2 border"
              style={{
                backgroundColor: "var(--brand-primary-soft)",
                borderColor: "var(--border-subtle)",
                color: "var(--brand-primary-text)",
              }}
            >
              <Headphones className="w-7 h-7" />
              <span className="text-[11px] font-semibold">{activeLesson.source}</span>
            </div>

            <div className="flex-1 space-y-3 w-full">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span
                  className="px-2.5 py-0.5 rounded-full font-semibold"
                  style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-primary)" }}
                >
                  {activeLesson.cefr}
                </span>
                <span style={{ color: "var(--text-muted)" }}>· {activeLesson.duration}</span>
                <span style={{ color: "var(--text-muted)" }}>
                  · {activeLesson.sentences} {t("sentences", "câu")}
                </span>
              </div>
              <h2 className="text-[19px] font-semibold leading-snug">{activeLesson.title}</h2>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px]" style={{ color: "var(--text-secondary)" }}>
                  <span>{t("Listening progress", "Tiến độ luyện nghe")}</span>
                  <span className="font-semibold">{activeLesson.progress}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-elevated)" }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${activeLesson.progress}%`, backgroundColor: "var(--brand-primary)" }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              onClick={() => onNavigate("translation")}
              className="px-4 py-2.5 rounded-xl text-[13.5px] font-medium border"
              style={{
                backgroundColor: "var(--accent-lavender-soft)",
                borderColor: "transparent",
                color: "var(--accent-lavender-text)",
              }}
            >
              {t("Practice Translation", "Luyện dịch bài này")}
            </button>
            <button
              onClick={() => onNavigate("listening")}
              className="px-5 py-2.5 rounded-xl text-[13.5px] font-semibold flex items-center gap-2"
              style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
            >
              <span>{t("Continue Listening", "Tiếp tục luyện nghe")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Create New Lesson Quick Tiles */}
        <div className="lg:col-span-4 luma-card p-6 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold">{t("Create New Lesson", "Tạo bài học mới")}</h2>
            <p className="text-[13px] mt-0.5 font-vi" style={{ color: "var(--text-secondary)" }}>
              {t("Learn from content you love.", "Học từ nội dung bạn yêu thích.")}
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              {
                icon: Link2,
                title: t("Import from URL", "Dán đường dẫn URL"),
                sub: "YouTube, Podcast, Article",
                bg: "var(--brand-primary-soft)",
                color: "var(--brand-primary-text)",
              },
              {
                icon: Music,
                title: t("Upload Audio (MP3)", "Tải lên file âm thanh"),
                sub: "Podcasts, voice notes",
                bg: "var(--accent-warm-soft)",
                color: "var(--accent-warm-text)",
              },
              {
                icon: Film,
                title: t("Upload Video (MP4)", "Tải lên video MP4"),
                sub: "Talks, short clips",
                bg: "var(--accent-lavender-soft)",
                color: "var(--accent-lavender-text)",
              },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.title}
                  onClick={() => onNavigate("create")}
                  className="w-full p-3 rounded-2xl border flex items-center gap-3 text-left transition-all hover:-translate-y-0.5"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: opt.bg, color: opt.color }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold truncate">{opt.title}</div>
                    <div className="text-[12px] truncate" style={{ color: "var(--text-muted)" }}>
                      {opt.sub}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" style={{ color: "var(--text-muted)" }} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* My Learning Journey (4 Skill Cards) */}
      <section className="space-y-3">
        <h2 className="text-[16px] font-semibold">{t("My Learning Journey", "Hành trình kỹ năng")}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              id: "listening",
              title: t("Listening", "Luyện nghe"),
              metric: "86% accuracy",
              pct: 72,
              bar: "var(--brand-primary)",
              bg: "var(--brand-primary-soft)",
              color: "var(--brand-primary-text)",
              icon: Headphones,
            },
            {
              id: "vocabulary",
              title: t("Vocabulary", "Từ vựng"),
              metric: "142 saved words",
              pct: 60,
              bar: "var(--accent-warm)",
              bg: "var(--accent-warm-soft)",
              color: "var(--accent-warm-text)",
              icon: Bookmark,
            },
            {
              id: "translation",
              title: t("Translation", "Luyện dịch"),
              metric: "8.4 / 10 avg score",
              pct: 84,
              bar: "var(--accent-lavender)",
              bg: "var(--accent-lavender-soft)",
              color: "var(--accent-lavender-text)",
              icon: Languages,
            },
            {
              id: "writing",
              title: t("Writing", "Luyện viết"),
              metric: "4 drafts reviewed",
              pct: 55,
              bar: "var(--accent-lavender)",
              bg: "var(--accent-lavender-soft)",
              color: "var(--accent-lavender-text)",
              icon: PenTool,
            },
          ].map((skill) => {
            const Icon = skill.icon;
            return (
              <button
                key={skill.id}
                onClick={() => onNavigate(skill.id)}
                className="luma-card p-5 text-left space-y-3 transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: skill.bg, color: skill.color }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {skill.pct}%
                  </span>
                </div>
                <div>
                  <div className="text-[15px] font-semibold">{skill.title}</div>
                  <div className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                    {skill.metric}
                  </div>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-elevated)" }}>
                  <div className="h-full rounded-full" style={{ width: `${skill.pct}%`, backgroundColor: skill.bar }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Lessons & Weekly Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 luma-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">{t("Recent Lessons", "Bài học gần đây")}</h2>
            <button
              onClick={() => onNavigate("lessons")}
              className="text-[13px] font-medium"
              style={{ color: "var(--brand-primary-text)" }}
            >
              {t("View all", "Xem tất cả")}
            </button>
          </div>
          <div className="space-y-2.5">
            {lessons.slice(0, 3).map((lesson) => (
              <div
                key={lesson.id}
                onClick={() => onNavigate("listening")}
                className="p-3.5 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer transition-colors"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold truncate">{lesson.title}</div>
                  <div className="text-[12px] mt-0.5 flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
                    <span>{lesson.cefr}</span>
                    <span>·</span>
                    <span>{lesson.duration}</span>
                    <span>·</span>
                    <span>{lesson.lastStudied}</span>
                  </div>
                </div>
                <span
                  className="text-[12px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                  style={{
                    backgroundColor: lesson.progress === 100 ? "var(--status-success-soft)" : "var(--brand-primary-soft)",
                    color: lesson.progress === 100 ? "var(--status-success-text)" : "var(--brand-primary-text)",
                  }}
                >
                  {lesson.progress}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 luma-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold">{t("Weekly Activity", "Thời gian học tuần này")}</h2>
              <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                {t("3h 10m total · Daily goal 30m", "Tổng 3 giờ 10 phút · Mục tiêu 30p/ngày")}
              </p>
            </div>
          </div>

          <div className="flex items-end justify-between gap-2 h-40 pt-4">
            {weeklyData.map((d) => {
              const heightPct = Math.min(100, Math.round((d.mins / 45) * 100));
              const metGoal = d.mins >= 30;
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {d.mins}m
                  </span>
                  <div
                    className="w-full max-w-[28px] rounded-xl transition-all"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: metGoal ? "var(--brand-primary)" : "var(--brand-primary-soft)",
                    }}
                  />
                  <span className="text-[11.5px] font-medium" style={{ color: "var(--text-secondary)" }}>
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 2: CREATE LESSON + 7-STEP PROCESSING
// ============================================================================
function CreateLessonScreen({ t, onLessonCreated }) {
  const [sourceType, setSourceType] = useState("url"); // 'url' | 'mp3' | 'mp4'
  const [urlInput, setUrlInput] = useState("https://youtube.com/watch?v=calm-work-future");
  const [lessonName, setLessonName] = useState("Calm Productivity & Deep Focus");
  const [difficulty, setDifficulty] = useState("B2");
  const [keepVideo, setKeepVideo] = useState(false);
  const [activities, setActivities] = useState({
    listening: true,
    vocabulary: true,
    translation: true,
    writing: false,
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  const processingSteps = [
    t("Importing content", "Đang tải nội dung nguồn"),
    t("Extracting audio", "Đang tách âm thanh rõ nét"),
    t("Transcribing speech", "Đang chuyển giọng nói thành văn bản"),
    t("Analyzing vocabulary", "Đang phân tích từ vựng theo ngữ cảnh"),
    t("Translating sentences", "Đang biên dịch từng câu sang tiếng Việt"),
    t("Creating exercises", "Đang tạo bài tập điền từ & luyện dịch"),
    t("Preparing your lesson", "Đang hoàn thiện không gian học"),
  ];

  useEffect(() => {
    if (!isProcessing) return;
    if (stepIdx >= processingSteps.length) {
      const doneTimer = setTimeout(() => {
        onLessonCreated({
          id: `l-${Date.now()}`,
          title: lessonName || "Untitled English Lesson",
          source: sourceType === "url" ? "YouTube" : sourceType.toUpperCase(),
          category: "Custom",
          cefr: difficulty,
          duration: "10 min",
          sentences: 20,
          vocabCount: 14,
          progress: 0,
          status: "new",
          lastStudied: "Just created",
          accent: "#E8F2EC",
        });
      }, 500);
      return () => clearTimeout(doneTimer);
    }
    const timer = setTimeout(() => setStepIdx((s) => s + 1), 650);
    return () => clearTimeout(timer);
  }, [isProcessing, stepIdx]);

  if (isProcessing) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="luma-card p-8 space-y-6">
          <div className="text-center space-y-2">
            <div
              className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center animate-pulse"
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
            >
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-[20px] font-semibold">
              {t("Preparing your personalized lesson", "Đang chuẩn bị bài học dành riêng cho bạn")}
            </h2>
            <p className="text-[13.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
              {lessonName}
            </p>
          </div>

          <div className="space-y-3">
            {processingSteps.map((label, idx) => {
              const done = idx < stepIdx;
              const active = idx === stepIdx;
              return (
                <div
                  key={label}
                  className="flex items-center justify-between px-4 py-3 rounded-xl border transition-all"
                  style={{
                    backgroundColor: active ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                    borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4" style={{ color: "var(--status-success-text)" }} />
                    ) : active ? (
                      <RefreshCw className="w-4 h-4 animate-spin" style={{ color: "var(--brand-primary-text)" }} />
                    ) : (
                      <Clock className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
                    )}
                    <span
                      className="text-[13.5px] font-medium font-vi"
                      style={{ color: done || active ? "var(--text-primary)" : "var(--text-muted)" }}
                    >
                      {label}
                    </span>
                  </div>
                  <span className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                    {done ? t("Done", "Xong") : active ? t("Processing...", "Đang xử lý...") : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-1.5">
        <h1 className="text-[26px] font-semibold tracking-tight font-vi">
          {t("Turn anything into an English lesson.", "Biến mọi nội dung yêu thích thành bài học tiếng Anh.")}
        </h1>
        <p className="text-[14.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
          {t("Learn English from the content you love.", "Học tự nhiên qua podcast, video và bài nói chuyện thực tế.")}
        </p>
      </div>

      {/* Source Tabs */}
      <div className="luma-card p-6 space-y-5">
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl" style={{ backgroundColor: "var(--bg-elevated)" }}>
          {[
            { id: "url", label: t("Paste a URL", "Dán URL"), icon: Link2 },
            { id: "mp3", label: t("Upload MP3", "Tải MP3"), icon: Music },
            { id: "mp4", label: t("Upload MP4", "Tải MP4"), icon: Film },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = sourceType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSourceType(tab.id)}
                className="py-2.5 px-3 rounded-xl text-[13.5px] font-semibold flex items-center justify-center gap-2 transition-all"
                style={{
                  backgroundColor: active ? "var(--bg-surface)" : "transparent",
                  color: active ? "var(--brand-primary-text)" : "var(--text-secondary)",
                  boxShadow: active ? "var(--shadow-soft)" : "none",
                }}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {sourceType === "url" ? (
          <div className="space-y-2">
            <label className="text-[13px] font-medium">{t("Content URL", "Đường dẫn nội dung")}</label>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full px-4 py-3 rounded-xl border outline-none text-[14px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
              }}
            />
          </div>
        ) : (
          <div
            className="border-2 border-dashed rounded-2xl p-8 text-center space-y-2"
            style={{
              backgroundColor: "var(--brand-primary-soft)",
              borderColor: "var(--brand-primary)",
            }}
          >
            <Upload className="w-7 h-7 mx-auto" style={{ color: "var(--brand-primary-text)" }} />
            <div className="text-[14.5px] font-semibold">
              {t(`Drop your ${sourceType.toUpperCase()} file here, or click to browse`, `Kéo thả file ${sourceType.toUpperCase()} vào đây hoặc bấm để chọn`)}
            </div>
            <div className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
              {t("Supports files up to 200MB · Clear speech recommended", "Hỗ trợ tối đa 200MB · Khuyên dùng âm thanh rõ lời")}
            </div>
          </div>
        )}

        {/* Configuration Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium">{t("Lesson Name", "Tên bài học")}</label>
            <input
              type="text"
              value={lessonName}
              onChange={(e) => setLessonName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border outline-none text-[14px]"
              style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium">{t("Difficulty Level", "Độ khó (CEFR)")}</label>
            <div className="flex gap-2">
              {["A2", "B1", "B2", "C1"].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setDifficulty(lvl)}
                  className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold border"
                  style={{
                    backgroundColor: difficulty === lvl ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                    borderColor: difficulty === lvl ? "var(--brand-primary)" : "var(--border-subtle)",
                    color: difficulty === lvl ? "var(--brand-primary-text)" : "var(--text-secondary)",
                  }}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Learning Activities */}
        <div className="space-y-2">
          <label className="text-[13px] font-medium">
            {t("Activities to generate", "Các hoạt động muốn tạo tự động")}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: "listening", label: t("Listening", "Luyện nghe") },
              { id: "vocabulary", label: t("Vocabulary", "Từ vựng") },
              { id: "translation", label: t("Translation", "Luyện dịch") },
              { id: "writing", label: t("Writing", "Luyện viết") },
            ].map((act) => {
              const checked = activities[act.id];
              return (
                <button
                  key={act.id}
                  onClick={() => setActivities((prev) => ({ ...prev, [act.id]: !prev[act.id] }))}
                  className="px-3 py-2.5 rounded-xl border text-[13px] font-medium flex items-center justify-between"
                  style={{
                    backgroundColor: checked ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                    borderColor: checked ? "var(--brand-primary)" : "var(--border-subtle)",
                    color: checked ? "var(--brand-primary-text)" : "var(--text-secondary)",
                  }}
                >
                  <span>{act.label}</span>
                  {checked && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
          <label className="flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: "var(--text-secondary)" }}>
            <input
              type="checkbox"
              checked={keepVideo}
              onChange={(e) => setKeepVideo(e.target.checked)}
              className="rounded"
            />
            <span>{t("Keep original video player (otherwise audio-only)", "Giữ lại khung video gốc (mặc định chỉ giữ âm thanh)")}</span>
          </label>

          <button
            onClick={() => {
              setStepIdx(0);
              setIsProcessing(true);
            }}
            className="px-6 py-3 rounded-xl text-[14px] font-semibold flex items-center gap-2"
            style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
          >
            <Sparkles className="w-4 h-4" />
            <span>{t("Generate Lesson", "Tạo bài học ngay")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 3: MY LESSONS LIBRARY
// ============================================================================
function LessonsLibraryScreen({ t, lessons, onOpenLesson, onCreateNew }) {
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid");

  const filtered = lessons.filter((l) => {
    const matchesQ = l.title.toLowerCase().includes(query.toLowerCase());
    const matchesLvl = levelFilter === "ALL" || l.cefr === levelFilter;
    return matchesQ && matchesLvl;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold">{t("My Lessons", "Thư viện bài học")}</h1>
          <p className="text-[13.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
            {t("Your personal collection of podcasts, talks, and articles.", "Bộ sưu tập bài nghe và luyện tập cá nhân của bạn.")}
          </p>
        </div>
        <button
          onClick={onCreateNew}
          className="px-4 py-2.5 rounded-xl text-[13.5px] font-semibold flex items-center gap-2"
          style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
        >
          <Plus className="w-4 h-4" />
          <span>{t("New Lesson", "Tạo bài mới")}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="luma-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] px-3 py-2 rounded-xl" style={{ backgroundColor: "var(--bg-canvas)" }}>
          <Search className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search lessons...", "Tìm kiếm bài học...")}
            className="bg-transparent outline-none text-[13.5px] w-full"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {["ALL", "B1", "B2", "C1"].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setLevelFilter(lvl)}
              className="px-3 py-1.5 rounded-xl text-[12.5px] font-medium"
              style={{
                backgroundColor: levelFilter === lvl ? "var(--brand-primary-soft)" : "transparent",
                color: levelFilter === lvl ? "var(--brand-primary-text)" : "var(--text-secondary)",
              }}
            >
              {lvl === "ALL" ? t("All levels", "Mọi trình độ") : lvl}
            </button>
          ))}
          <div className="flex items-center gap-1 pl-2 border-l" style={{ borderColor: "var(--border-subtle)" }}>
            <button
              onClick={() => setViewMode("grid")}
              className="p-2 rounded-lg"
              style={{
                backgroundColor: viewMode === "grid" ? "var(--bg-elevated)" : "transparent",
                color: "var(--text-secondary)",
              }}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className="p-2 rounded-lg"
              style={{
                backgroundColor: viewMode === "list" ? "var(--bg-elevated)" : "transparent",
                color: "var(--text-secondary)",
              }}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Lessons Grid / List */}
      <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" : "space-y-3"}>
        {filtered.map((lesson) => (
          <div
            key={lesson.id}
            onClick={onOpenLesson}
            className={`luma-card p-5 cursor-pointer transition-transform hover:-translate-y-0.5 ${
              viewMode === "list" ? "flex flex-col sm:flex-row sm:items-center justify-between gap-4" : "space-y-4"
            }`}
          >
            <div className="space-y-2.5 flex-1">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span
                  className="px-2.5 py-0.5 rounded-full font-semibold"
                  style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                >
                  {lesson.category} · {lesson.cefr}
                </span>
                <span style={{ color: "var(--text-muted)" }}>{lesson.source}</span>
              </div>
              <h3 className="text-[16px] font-semibold leading-snug">{lesson.title}</h3>
              <div className="text-[12.5px] flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
                <span>{lesson.duration}</span>
                <span>·</span>
                <span>{lesson.sentences} {t("sentences", "câu")}</span>
                <span>·</span>
                <span>{lesson.vocabCount} {t("words", "từ")}</span>
              </div>
            </div>

            <div className={viewMode === "list" ? "w-full sm:w-44 space-y-1.5" : "space-y-1.5 pt-1"}>
              <div className="flex justify-between text-[12px]" style={{ color: "var(--text-secondary)" }}>
                <span>{lesson.lastStudied}</span>
                <span className="font-semibold">{lesson.progress}%</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-elevated)" }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${lesson.progress}%`, backgroundColor: "var(--brand-primary)" }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 4: LISTENING WORKSPACE & FOCUS MODE (CORE SCREEN + UX UPGRADES #1 & #2)
// ============================================================================
function ListeningWorkspaceScreen({ t, focusMode, setFocusMode, vocabulary, onSaveWord }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [mode, setMode] = useState("blanks"); // 'blanks' | 'dictation' | 'read'
  const [difficulty, setDifficulty] = useState("normal"); // 'easy' | 'normal' | 'hard'
  const [mobilePanel, setMobilePanel] = useState("exercise");
  // UX Upgrade #1C: Hidden by default on desktop so the center exercise stays spacious on 13–14" laptops
  const [vocabPanelOpen, setVocabPanelOpen] = useState(false);
  const [transcriptQuery, setTranscriptQuery] = useState("");

  // Audio playback & Auto-loop (1.5s breathing pause) state
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [repeatLoop, setRepeatLoop] = useState(false);
  const [loopCountdown, setLoopCountdown] = useState(null);

  // Exercise input & grading state
  const [blankInputs, setBlankInputs] = useState({});
  const [dictationInput, setDictationInput] = useState("");
  const [checkResult, setCheckResult] = useState(null);
  const [hintActive, setHintActive] = useState(false);
  const [completedIds, setCompletedIds] = useState([]);

  // Selected Vocabulary Word
  const [selectedWordKey, setSelectedWordKey] = useState("streamline");

  const playTimerRef = useRef(null);
  const loopTimeoutRef = useRef(null);
  const loopIntervalRef = useRef(null);
  const repeatLoopRef = useRef(repeatLoop);
  repeatLoopRef.current = repeatLoop;

  const sentence = LISTENING_SENTENCES[currentIdx];

  const waveformBars = useMemo(
    () => [32, 48, 66, 44, 78, 92, 58, 40, 72, 86, 62, 46, 84, 96, 68, 52, 76, 60, 42, 80, 90, 56, 48, 70, 54, 38, 64, 44, 30, 50, 68, 42],
    []
  );

  const clearAllAudioTimers = () => {
    clearInterval(playTimerRef.current);
    clearTimeout(loopTimeoutRef.current);
    clearInterval(loopIntervalRef.current);
    setLoopCountdown(null);
  };

  useEffect(() => {
    setBlankInputs({});
    setDictationInput("");
    setCheckResult(null);
    setHintActive(false);
    setProgressPct(0);
    setIsPlaying(false);
    stopSpeech();
    clearAllAudioTimers();
    if (sentence.suggestedWords[0]) {
      setSelectedWordKey(sentence.suggestedWords[0]);
    }
    return () => clearAllAudioTimers();
  }, [currentIdx, mode]);

  useEffect(() => {
    if (!repeatLoop) {
      clearTimeout(loopTimeoutRef.current);
      clearInterval(loopIntervalRef.current);
      setLoopCountdown(null);
    }
  }, [repeatLoop]);

  // Global keyboard shortcuts (Esc to exit Focus Mode, Alt+H for Hint, F for Focus Mode)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && focusMode) {
        setFocusMode(false);
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        setHintActive((h) => !h);
        return;
      }
      const tag = document.activeElement?.tagName;
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "f" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        setFocusMode((f) => !f);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusMode, setFocusMode]);

  const playCurrentSentence = () => {
    clearAllAudioTimers();
    stopSpeech();
    setIsPlaying(true);
    setProgressPct(0);

    const totalMs = (sentence.duration * 1000) / playbackRate;
    const startTime = Date.now();

    const triggerLoopBreathingPause = () => {
      setIsPlaying(false);
      setProgressPct(100);
      clearInterval(playTimerRef.current);

      if (repeatLoopRef.current) {
        let remaining = 1.5;
        setLoopCountdown(remaining);
        loopIntervalRef.current = setInterval(() => {
          remaining = Math.max(0, Number((remaining - 0.5).toFixed(1)));
          setLoopCountdown(remaining > 0 ? remaining : null);
        }, 500);
        loopTimeoutRef.current = setTimeout(() => {
          clearInterval(loopIntervalRef.current);
          setLoopCountdown(null);
          if (repeatLoopRef.current) {
            playCurrentSentence();
          }
        }, 1500);
      }
    };

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      triggerLoopBreathingPause();
    };

    speakText(sentence.fullText, playbackRate, finishOnce);

    playTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setProgressPct(pct);
      if (pct >= 100) {
        finishOnce();
      }
    }, 60);
  };

  const handleTogglePlay = () => {
    if (isPlaying || loopCountdown !== null) {
      setIsPlaying(false);
      stopSpeech();
      clearAllAudioTimers();
      return;
    }
    playCurrentSentence();
  };

  const handleCheckAnswer = () => {
    if (mode === "blanks") {
      const states = {};
      let allCorrect = true;
      sentence.segments.forEach((seg) => {
        if (seg.type === "blank") {
          const val = (blankInputs[seg.id] || "").trim().toLowerCase();
          const ok = val === seg.answer.toLowerCase();
          states[seg.id] = ok ? "correct" : "incorrect";
          if (!ok) allCorrect = false;
        }
      });
      setCheckResult({
        passed: allCorrect,
        blankStates: states,
        feedback: allCorrect
          ? t("Spot on — great ear for natural phrasing!", "Chính xác rồi — tai nghe của bạn rất nhạy!")
          : t("Almost there! Check the highlighted words and try again.", "Gần đúng rồi! Xem lại từ được đánh dấu bên trên nhé."),
      });
      if (allCorrect && !completedIds.includes(sentence.id)) {
        setCompletedIds((prev) => [...prev, sentence.id]);
      }
    } else if (mode === "dictation") {
      const cleanUser = dictationInput.trim().toLowerCase().replace(/[.,!?]/g, "");
      const cleanTarget = sentence.fullText.toLowerCase().replace(/[.,!?]/g, "");
      const passed = cleanUser === cleanTarget;
      setCheckResult({
        passed,
        blankStates: {},
        feedback: passed
          ? t("Perfect full-sentence dictation!", "Chép chính tả chuẩn xác hoàn toàn!")
          : t("Compare your sentence with the transcript and refine.", "Đối chiếu nhẹ với câu gốc rồi thử lại nhé."),
      });
      if (passed && !completedIds.includes(sentence.id)) {
        setCompletedIds((prev) => [...prev, sentence.id]);
      }
    }
  };

  const handleShowAnswer = () => {
    const filled = {};
    const states = {};
    sentence.segments.forEach((seg) => {
      if (seg.type === "blank") {
        filled[seg.id] = seg.answer;
        states[seg.id] = "correct";
      }
    });
    setBlankInputs(filled);
    setDictationInput(sentence.fullText);
    setCheckResult({
      passed: true,
      blankStates: states,
      feedback: t("Answer revealed. Click any word to inspect its meaning.", "Đã hiện đáp án. Bạn có thể bấm vào bất kỳ từ nào để tra nghĩa."),
    });
  };

  const handleNextSentence = () => {
    setCurrentIdx((idx) => (idx + 1) % LISTENING_SENTENCES.length);
  };

  const handlePrevSentence = () => {
    setCurrentIdx((idx) => (idx - 1 + LISTENING_SENTENCES.length) % LISTENING_SENTENCES.length);
  };

  const handleWordClick = (rawWord) => {
    const clean = rawWord.toLowerCase().replace(/[^a-z]/g, "");
    if (!clean) return;
    setSelectedWordKey(clean);
    setVocabPanelOpen(true);
    setMobilePanel("vocab");
  };

  const activeWordData = DICTIONARY_DB[selectedWordKey] || {
    word: selectedWordKey,
    ipa: "/.../",
    type: "word",
    cefr: "B1",
    viMeaning: "Từ vựng trong ngữ cảnh bài nghe",
    enDef: "Click pronunciation or save this word to review later.",
    contextMeaning: "Xuất hiện trực tiếp trong câu bạn đang luyện nghe.",
    originalSentence: sentence.fullText,
    example: "",
    collocations: [],
    synonyms: [],
  };

  const isWordSaved = vocabulary.some(
    (v) => v.word.toLowerCase() === activeWordData.word.toLowerCase()
  );

  const isSentenceRevealed = mode === "read" || checkResult?.passed || completedIds.includes(sentence.id);

  return (
    <div className="space-y-4">
      {/* Mobile Panel Switcher */}
      {!focusMode && (
        <div className="flex lg:hidden p-1 rounded-2xl gap-1" style={{ backgroundColor: "var(--bg-elevated)" }}>
          {[
            { id: "transcript", label: t("Transcript", "Lời thoại") },
            { id: "exercise", label: t("Exercise", "Bài nghe") },
            { id: "vocab", label: t("Vocabulary", "Từ vựng") },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMobilePanel(tab.id)}
              className="flex-1 py-2 rounded-xl text-[13px] font-semibold"
              style={{
                backgroundColor: mobilePanel === tab.id ? "var(--bg-surface)" : "transparent",
                color: mobilePanel === tab.id ? "var(--brand-primary-text)" : "var(--text-secondary)",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Three-Panel Responsive Workspace */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* LEFT PANEL: Transcript & Sentence Navigation */}
        {!focusMode && (
          <aside
            className={`${
              mobilePanel === "transcript" ? "block" : "hidden lg:block"
            } w-full lg:w-[270px] shrink-0 luma-card p-4 space-y-3`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold">{t("Transcript", "Danh sách câu")}</h3>
              <span className="text-[12px] font-medium" style={{ color: "var(--brand-primary-text)" }}>
                {completedIds.length}/{LISTENING_SENTENCES.length}
              </span>
            </div>

            <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ backgroundColor: "var(--bg-canvas)" }}>
              <Search className="w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
              <input
                type="text"
                value={transcriptQuery}
                onChange={(e) => setTranscriptQuery(e.target.value)}
                placeholder={t("Filter transcript...", "Tìm trong lời thoại...")}
                className="bg-transparent outline-none text-[12.5px] w-full"
              />
            </div>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {LISTENING_SENTENCES.filter((s) =>
                s.fullText.toLowerCase().includes(transcriptQuery.toLowerCase())
              ).map((item, idx) => {
                const isCurrent = item.id === sentence.id;
                const isDone = completedIds.includes(item.id);
                const hideAnswers = mode !== "read" && !isDone && !(isCurrent && checkResult?.passed);

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setCurrentIdx(idx);
                      setMobilePanel("exercise");
                    }}
                    className="w-full text-left p-3 rounded-xl border transition-all space-y-1"
                    style={{
                      backgroundColor: isCurrent ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                      borderColor: isCurrent ? "var(--brand-primary)" : "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold" style={{ color: "var(--text-muted)" }}>
                        #{item.id} · {item.timestamp}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--status-success-text)" }} />
                      )}
                    </div>
                    <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                      {hideAnswers
                        ? item.segments.map((seg, sIdx) =>
                            seg.type === "blank" ? (
                              <span
                                key={sIdx}
                                className="inline-block px-1.5 mx-0.5 rounded text-[11px] select-none"
                                style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-muted)" }}
                              >
                                •••••
                              </span>
                            ) : (
                              <span key={sIdx}>{seg.value}</span>
                            )
                          )
                        : item.fullText}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* CENTER PANEL: Main Listening Exercise */}
        <section
          className={`${
            mobilePanel === "exercise" ? "block" : "hidden lg:block"
          } flex-1 min-w-0 w-full ${focusMode ? "max-w-3xl mx-auto" : ""}`}
        >
          <div className="luma-card p-5 md:p-7 space-y-6">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                    style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                  >
                    B2
                  </span>
                  <span className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                    {t("Sentence", "Câu")} {currentIdx + 1} / {LISTENING_SENTENCES.length}
                  </span>
                </div>
                <h2 className="text-[18px] font-semibold">
                  How AI Is Quietly Reshaping Everyday Work
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFocusMode((f) => !f)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: focusMode ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                    borderColor: focusMode ? "var(--brand-primary)" : "var(--border-subtle)",
                    color: focusMode ? "var(--brand-primary-text)" : "var(--text-secondary)",
                  }}
                >
                  {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{focusMode ? t("Exit Focus (Esc)", "Thoát tập trung (Esc)") : t("Focus Mode", "Chế độ tập trung")}</span>
                </button>

                {!focusMode && (
                  <button
                    onClick={() => setVocabPanelOpen((prev) => !prev)}
                    className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-medium transition-colors"
                    style={{
                      backgroundColor: vocabPanelOpen ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                      borderColor: vocabPanelOpen ? "var(--brand-primary)" : "var(--border-subtle)",
                      color: vocabPanelOpen ? "var(--brand-primary-text)" : "var(--text-secondary)",
                    }}
                    title={t("Toggle Vocabulary Assistant", "Ẩn/Hiện Trợ lý Từ vựng")}
                  >
                    {vocabPanelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                    <span>{t("Vocab Panel", "Từ vựng")}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Exercise Mode + Difficulty Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl gap-1" style={{ backgroundColor: "var(--bg-elevated)" }}>
                {[
                  { id: "blanks", label: t("Fill in Blanks", "Điền từ") },
                  { id: "dictation", label: t("Dictation", "Chép chính tả") },
                  { id: "read", label: t("Listen & Read", "Nghe & đọc") },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className="px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-all"
                    style={{
                      backgroundColor: mode === m.id ? "var(--bg-surface)" : "transparent",
                      color: mode === m.id ? "var(--brand-primary-text)" : "var(--text-secondary)",
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-[12px]">
                <span style={{ color: "var(--text-muted)" }}>{t("Level:", "Mức:")}</span>
                {["easy", "normal", "hard"].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setDifficulty(lvl)}
                    className="px-2.5 py-1 rounded-lg capitalize font-medium transition-colors"
                    style={{
                      backgroundColor: difficulty === lvl ? "var(--brand-primary-soft)" : "transparent",
                      color: difficulty === lvl ? "var(--brand-primary-text)" : "var(--text-muted)",
                    }}
                  >
                    {lvl}
                  </button>
                ))}
                {difficulty === "hard" && (
                  <span
                    className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ml-1"
                    style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}
                    title={t("All blanks have identical width so word length is hidden", "Mọi ô trống có độ dài cố định như nhau để không lộ số ký tự")}
                  >
                    {t("Uniform blanks", "Không lộ độ dài")}
                  </span>
                )}
              </div>
            </div>

            {/* Warm-Surface Audio Player */}
            <div
              className="p-4 md:p-5 rounded-2xl border space-y-4"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              {/* Waveform Bars */}
              <div
                className="flex items-center justify-between gap-1 h-12 cursor-pointer px-1"
                onClick={playCurrentSentence}
                title={t("Click waveform to replay sentence", "Nhấn vào sóng âm để nghe lại")}
              >
                {waveformBars.map((h, idx) => {
                  const barPct = (idx / waveformBars.length) * 100;
                  const played = barPct <= progressPct;
                  return (
                    <div
                      key={idx}
                      className="flex-1 rounded-full transition-all duration-150"
                      style={{
                        height: `${h}%`,
                        backgroundColor: played ? "var(--brand-primary)" : "var(--border-strong)",
                        opacity: played ? 1 : 0.65,
                      }}
                    />
                  );
                })}
              </div>

              {/* Player Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handlePrevSentence}
                    className="p-2 rounded-xl border"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                    title={t("Previous sentence", "Câu trước")}
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    onClick={handleTogglePlay}
                    className="w-11 h-11 rounded-full flex items-center justify-center transition-transform hover:scale-105"
                    style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                    title={isPlaying ? t("Pause", "Tạm dừng") : t("Play sentence", "Phát câu")}
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>

                  <button
                    onClick={handleNextSentence}
                    className="p-2 rounded-xl border"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                    title={t("Next sentence", "Câu tiếp")}
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setRepeatLoop((r) => !r)}
                    className="px-2.5 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 text-[12px] font-medium border"
                    style={{
                      backgroundColor: repeatLoop ? "var(--brand-primary-soft)" : "var(--bg-surface)",
                      borderColor: repeatLoop ? "var(--brand-primary)" : "var(--border-subtle)",
                      color: repeatLoop ? "var(--brand-primary-text)" : "var(--text-secondary)",
                    }}
                    title={t("Auto-repeat sentence with a 1.5s pause to type", "Tự động lặp lại câu, nghỉ 1.5 giây giữa mỗi lần để kịp gõ")}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t("Auto-loop (1.5s)", "Tự lặp (1.5s)")}</span>
                  </button>

                  {loopCountdown !== null && (
                    <span
                      className="text-[12px] font-medium px-2.5 py-1 rounded-full animate-pulse"
                      style={{
                        backgroundColor: "var(--accent-warm-soft)",
                        color: "var(--accent-warm-text)",
                      }}
                    >
                      {t(`Repeating in ${loopCountdown.toFixed(1)}s...`, `Lặp lại sau ${loopCountdown.toFixed(1)}s...`)}
                    </span>
                  )}
                </div>

                {/* Speed Control */}
                <div className="flex items-center gap-2">
                  {[0.75, 1.0, 1.25].map((rate) => (
                    <button
                      key={rate}
                      onClick={() => setPlaybackRate(rate)}
                      className="px-2 py-1 rounded-lg text-[12px] font-semibold"
                      style={{
                        backgroundColor: playbackRate === rate ? "var(--bg-surface)" : "transparent",
                        color: playbackRate === rate ? "var(--brand-primary-text)" : "var(--text-muted)",
                      }}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Exercise Stage */}
            <div className="py-4 px-2">
              {mode === "blanks" && (
                <div className="text-[20px] md:text-[22px] leading-[2.1] font-normal">
                  {sentence.segments.map((seg, idx) => {
                    if (seg.type === "text") {
                      return (
                        <span key={idx}>
                          {seg.value.split(" ").map((word, wIdx, arr) => (
                            <React.Fragment key={wIdx}>
                              <span
                                onClick={() => handleWordClick(word)}
                                className="cursor-pointer rounded px-0.5 hover:bg-[var(--brand-primary-soft)] transition-colors"
                              >
                                {word}
                              </span>
                              {wIdx < arr.length - 1 ? " " : ""}
                            </React.Fragment>
                          ))}
                        </span>
                      );
                    }

                    const status = checkResult?.blankStates?.[seg.id] || (hintActive ? "hint" : "idle");
                    // UX Upgrade #2: Fixed uniform width (12ch) in Hard mode so word length is never leaked
                    const widthCh = difficulty === "hard" ? 12 : Math.max(seg.answer.length + 2, 8);

                    const borderStyle =
                      status === "correct"
                        ? "var(--status-success)"
                        : status === "incorrect"
                        ? "var(--status-error)"
                        : status === "hint"
                        ? "var(--accent-lavender)"
                        : "var(--border-strong)";

                    const bgStyle =
                      status === "correct"
                        ? "var(--status-success-soft)"
                        : status === "incorrect"
                        ? "var(--status-error-soft)"
                        : status === "hint"
                        ? "var(--accent-lavender-soft)"
                        : "var(--bg-surface)";

                    const textStyle =
                      status === "correct"
                        ? "var(--status-success-text)"
                        : status === "incorrect"
                        ? "var(--status-error-text)"
                        : status === "hint"
                        ? "var(--accent-lavender-text)"
                        : "var(--text-primary)";

                    return (
                      <span key={seg.id} className="inline-flex flex-col align-baseline mx-1">
                        <span
                          className="inline-flex items-center gap-1 rounded-[10px] px-2.5 py-0.5 border transition-all"
                          style={{
                            borderColor: borderStyle,
                            borderStyle: status === "incorrect" ? "dashed" : "solid",
                            backgroundColor: bgStyle,
                            color: textStyle,
                          }}
                        >
                          <input
                            type="text"
                            value={blankInputs[seg.id] || ""}
                            onChange={(e) =>
                              setBlankInputs((prev) => ({ ...prev, [seg.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              // UX Upgrade #1B: Keyboard-first controls directly inside blank inputs
                              if (e.key === "Tab") {
                                e.preventDefault();
                                playCurrentSentence();
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                if (checkResult?.passed) {
                                  handleNextSentence();
                                } else {
                                  handleCheckAnswer();
                                }
                              } else if (e.altKey && e.key.toLowerCase() === "h") {
                                e.preventDefault();
                                setHintActive((h) => !h);
                              }
                            }}
                            placeholder={status === "hint" ? `${seg.answer[0]}•••` : "••••"}
                            style={{ width: `${widthCh}ch` }}
                            className="bg-transparent outline-none text-[19px] font-medium placeholder:opacity-55"
                          />
                          {status === "correct" && <Check className="w-4 h-4 shrink-0" />}
                          {status === "incorrect" && <X className="w-4 h-4 shrink-0" />}
                          {status === "hint" && <Sparkles className="w-3.5 h-3.5 shrink-0" />}
                        </span>
                        {status === "incorrect" && (
                          <span
                            className="text-[12px] font-semibold text-center mt-0.5"
                            style={{ color: "var(--brand-primary-text)" }}
                          >
                            {seg.answer}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}

              {mode === "dictation" && (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={dictationInput}
                    onChange={(e) => setDictationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Tab") {
                        e.preventDefault();
                        playCurrentSentence();
                      }
                    }}
                    placeholder={t("Type the complete sentence you hear... (Press Tab to replay)", "Gõ lại toàn bộ câu bạn nghe được... (Bấm Tab để nghe lại)")}
                    className="w-full p-4 rounded-2xl border outline-none text-[18px] leading-relaxed"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-strong)",
                    }}
                  />
                  {hintActive && (
                    <div
                      className="text-[13px] px-3.5 py-2 rounded-xl"
                      style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}
                    >
                      {t("Starts with:", "Bắt đầu bằng:")} <strong>{sentence.fullText.split(" ").slice(0, 3).join(" ")}...</strong>
                    </div>
                  )}
                </div>
              )}

              {mode === "read" && (
                <p className="text-[21px] leading-[1.9]">
                  {sentence.fullText.split(" ").map((word, idx) => (
                    <React.Fragment key={idx}>
                      <span
                        onClick={() => handleWordClick(word)}
                        className="cursor-pointer rounded px-0.5 hover:bg-[var(--brand-primary-soft)] transition-colors"
                      >
                        {word}
                      </span>{" "}
                    </React.Fragment>
                  ))}
                </p>
              )}

              {/* Gentle Inline Feedback Banner */}
              {checkResult && (
                <div
                  className="mt-5 px-4 py-3 rounded-2xl flex items-center gap-2.5 text-[14px] font-medium font-vi"
                  style={{
                    backgroundColor: checkResult.passed ? "var(--status-success-soft)" : "var(--status-error-soft)",
                    color: checkResult.passed ? "var(--status-success-text)" : "var(--status-error-text)",
                  }}
                >
                  {checkResult.passed ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <HelpCircle className="w-4 h-4 shrink-0" />}
                  <span>{checkResult.feedback}</span>
                </div>
              )}
            </div>

            {/* Action Footer */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={playCurrentSentence}
                  className="px-3.5 py-2 rounded-xl border text-[13px] font-medium flex items-center gap-1.5"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t("Replay (Tab)", "Nghe lại (Tab)")}</span>
                </button>
                {mode !== "read" && (
                  <>
                    <button
                      onClick={() => setHintActive((h) => !h)}
                      className="px-3.5 py-2 rounded-xl text-[13px] font-medium flex items-center gap-1.5"
                      style={{
                        backgroundColor: "var(--accent-lavender-soft)",
                        color: "var(--accent-lavender-text)",
                      }}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{t("Hint (Alt+H)", "Gợi ý (Alt+H)")}</span>
                    </button>
                    <button
                      onClick={handleShowAnswer}
                      className="px-3.5 py-2 rounded-xl text-[13px] font-medium flex items-center gap-1.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t("Show Answer", "Xem đáp án")}</span>
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleNextSentence}
                  className="px-3.5 py-2 rounded-xl text-[13px] font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {t("Skip", "Bỏ qua")}
                </button>
                {mode !== "read" && !checkResult?.passed ? (
                  <button
                    onClick={handleCheckAnswer}
                    className="px-5 py-2.5 rounded-xl text-[13.5px] font-semibold"
                    style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                  >
                    {t("Check Answer", "Kiểm tra")}
                  </button>
                ) : (
                  <button
                    onClick={handleNextSentence}
                    className="px-5 py-2.5 rounded-xl text-[13.5px] font-semibold flex items-center gap-1.5"
                    style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                  >
                    <span>{t("Next Sentence", "Câu tiếp theo")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Subtle Keyboard Legend */}
            <div className="hidden sm:flex flex-wrap items-center justify-center gap-3 text-[11px]" style={{ color: "var(--text-muted)" }}>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded border font-mono text-[10px]" style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>Tab</kbd>
                {t("Replay audio", "Nghe lại")}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded border font-mono text-[10px]" style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>Enter</kbd>
                {t("Check / Next", "Kiểm tra / Tiếp")}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded border font-mono text-[10px]" style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>Alt+H</kbd>
                {t("Hint", "Gợi ý")}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded border font-mono text-[10px]" style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>F</kbd>
                {t("Focus Mode", "Tập trung")}
              </span>
              <span>·</span>
              <span>{t("Click any word for dictionary", "Bấm vào từ để tra nghĩa")}</span>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Contextual Vocabulary Assistant */}
        {!focusMode && (vocabPanelOpen || mobilePanel === "vocab") && (
          <aside
            className={`${
              mobilePanel === "vocab" ? "block" : "hidden lg:block"
            } w-full lg:w-[320px] shrink-0 luma-card p-5 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                {t("Vocabulary Assistant", "Trợ lý từ vựng")}
              </span>
              <button
                onClick={() => setVocabPanelOpen(false)}
                className="hidden lg:block p-1 rounded-lg"
                style={{ color: "var(--text-muted)" }}
                title={t("Close panel", "Đóng khung từ vựng")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[22px] font-semibold leading-tight">{activeWordData.word}</h3>
                  <div className="flex items-center gap-2 mt-1 text-[12.5px]">
                    <span className="font-mono" style={{ color: "var(--text-muted)" }}>
                      {activeWordData.ipa}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                      style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                    >
                      {activeWordData.type}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => speakText(activeWordData.word, 0.9)}
                  className="p-2.5 rounded-xl shrink-0"
                  style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                  title={t("Pronounce", "Phát âm")}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* Contextual Meaning */}
              <div className="p-3.5 rounded-2xl space-y-1 font-vi" style={{ backgroundColor: "var(--accent-warm-soft)" }}>
                <div className="text-[11px] font-semibold uppercase" style={{ color: "var(--accent-warm-text)" }}>
                  {t("Meaning in context", "Nghĩa trong ngữ cảnh")}
                </div>
                <div className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
                  {activeWordData.viMeaning}
                </div>
                <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                  {activeWordData.contextMeaning}
                </p>
              </div>

              <div className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                <strong style={{ color: "var(--text-primary)" }}>{t("Definition:", "Định nghĩa:")}</strong>{" "}
                {activeWordData.enDef}
              </div>

              {activeWordData.example && (
                <div className="p-3 rounded-xl border text-[12.5px] italic" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
                  "{activeWordData.example}"
                </div>
              )}

              {activeWordData.collocations?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {t("Common collocations", "Cụm từ đi kèm")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeWordData.collocations.map((col) => (
                      <span
                        key={col}
                        className="text-[11.5px] px-2.5 py-1 rounded-full"
                        style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => onSaveWord(activeWordData.word)}
                className="w-full py-2.5 rounded-xl text-[13.5px] font-semibold flex items-center justify-center gap-2 transition-colors"
                style={{
                  backgroundColor: isWordSaved ? "var(--status-success-soft)" : "var(--brand-primary-action)",
                  color: isWordSaved ? "var(--status-success-text)" : "#FFFFFF",
                }}
              >
                {isWordSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                <span>{isWordSaved ? t("Saved in My Vocabulary", "Đã lưu vào Từ vựng") : t("Add to Vocabulary", "Lưu vào Từ vựng")}</span>
              </button>
            </div>

            {/* Suggested words only when revealed so answers aren't spoiled */}
            {isSentenceRevealed && sentence.suggestedWords.length > 0 && (
              <div className="pt-3 border-t space-y-2" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                  {t("Key words in this sentence", "Từ đáng chú ý trong câu")}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sentence.suggestedWords.map((w) => (
                    <button
                      key={w}
                      onClick={() => setSelectedWordKey(w)}
                      className="text-[12px] px-2.5 py-1 rounded-full font-medium"
                      style={{
                        backgroundColor: selectedWordKey === w ? "var(--brand-primary-soft)" : "var(--bg-elevated)",
                        color: selectedWordKey === w ? "var(--brand-primary-text)" : "var(--text-secondary)",
                      }}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 5: MY VOCABULARY JOURNAL
// ============================================================================
function VocabularyScreen({ t, vocabulary, onStartReview, onOpenLesson }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = vocabulary.filter((v) => {
    const matchesQ =
      v.word.toLowerCase().includes(query.toLowerCase()) ||
      v.viMeaning.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === "all" || v.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  const dueCount = vocabulary.filter((v) => v.nextReview === "Due today").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold">{t("My Vocabulary", "Sổ tay từ vựng")}</h1>
          <p className="text-[13.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
            {t("Words and expressions collected naturally from your lessons.", "Từ vựng và cụm từ tự nhiên bạn đã góp nhặt qua các bài học.")}
          </p>
        </div>
        <button
          onClick={onStartReview}
          className="px-4 py-2.5 rounded-xl text-[13.5px] font-semibold flex items-center gap-2"
          style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
        >
          <Layers className="w-4 h-4" />
          <span>{t(`Review ${dueCount} Due Words`, `Ôn tập ${dueCount} từ đến hạn`)}</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {[
          { label: t("Total Words", "Tổng số từ"), val: vocabulary.length, bg: "var(--bg-surface)" },
          { label: t("New", "Từ mới"), val: vocabulary.filter((v) => v.status === "new").length, bg: "var(--accent-lavender-soft)" },
          { label: t("Learning", "Đang học"), val: vocabulary.filter((v) => v.status === "learning").length, bg: "var(--brand-primary-soft)" },
          { label: t("Due Today", "Cần ôn hôm nay"), val: dueCount, bg: "var(--accent-warm-soft)" },
        ].map((card) => (
          <div key={card.label} className="luma-card p-4" style={{ backgroundColor: card.bg }}>
            <div className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
              {card.label}
            </div>
            <div className="text-[22px] font-semibold mt-1">{card.val}</div>
          </div>
        ))}
      </div>

      {/* Search & Status Filters */}
      <div className="luma-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] px-3 py-2 rounded-xl" style={{ backgroundColor: "var(--bg-canvas)" }}>
          <Search className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search word or Vietnamese meaning...", "Tìm từ tiếng Anh hoặc nghĩa tiếng Việt...")}
            className="bg-transparent outline-none text-[13.5px] w-full"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {["all", "new", "learning", "mastered"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className="px-3 py-1.5 rounded-xl text-[12.5px] capitalize font-medium"
              style={{
                backgroundColor: statusFilter === st ? "var(--brand-primary-soft)" : "transparent",
                color: statusFilter === st ? "var(--brand-primary-text)" : "var(--text-secondary)",
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Vocabulary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div key={item.id} className="luma-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[18px] font-semibold">{item.word}</h3>
                  <div className="text-[12px] font-mono" style={{ color: "var(--text-muted)" }}>
                    {item.ipa} · {item.type}
                  </div>
                </div>
                <button
                  onClick={() => speakText(item.word, 0.9)}
                  className="p-2 rounded-xl"
                  style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className="text-[14.5px] font-semibold font-vi" style={{ color: "var(--brand-primary-text)" }}>
                {item.viMeaning}
              </div>

              {item.originalSentence && (
                <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  "{item.originalSentence}"
                </p>
              )}
            </div>

            <div className="pt-3 border-t flex items-center justify-between text-[12px]" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((dot) => (
                  <span
                    key={dot}
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: dot <= item.mastery ? "var(--brand-primary)" : "var(--border-subtle)",
                    }}
                  />
                ))}
                <span className="ml-1.5" style={{ color: "var(--text-muted)" }}>
                  {item.nextReview}
                </span>
              </div>
              <button
                onClick={onOpenLesson}
                className="font-medium"
                style={{ color: "var(--brand-primary-text)" }}
              >
                {t("Source", "Bài gốc")} →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 6: FLASHCARD & SMART REVIEW (UX UPGRADE #4: AUTO-PLAY PRONUNCIATION)
// ============================================================================
function FlashcardReviewScreen({ t, vocabulary, onFinish }) {
  const deck = vocabulary.slice(0, 5);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [stats, setStats] = useState({ good: 0, hard: 0 });
  // UX Upgrade #4: Auto-play pronunciation toggle (ON by default)
  const [autoPlayAudio, setAutoPlayAudio] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const card = deck[index];

  const speakCardWord = (word) => {
    if (!word) return;
    setIsSpeaking(true);
    const ok = speakText(word, 0.9, () => setIsSpeaking(false));
    if (!ok) setIsSpeaking(false);
  };

  useEffect(() => {
    if (!completed && autoPlayAudio && card) {
      const timer = setTimeout(() => {
        speakCardWord(card.word);
      }, 220);
      return () => {
        clearTimeout(timer);
        stopSpeech();
      };
    }
  }, [index, completed, autoPlayAudio]);

  const handleRate = (rating) => {
    stopSpeech();
    setIsSpeaking(false);
    setStats((prev) => ({
      good: prev.good + (rating === "good" || rating === "easy" ? 1 : 0),
      hard: prev.hard + (rating === "again" || rating === "hard" ? 1 : 0),
    }));
    setFlipped(false);
    if (index + 1 >= deck.length) {
      setTimeout(() => setCompleted(true), 180);
    } else {
      setTimeout(() => setIndex((i) => i + 1), 160);
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (completed) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped) {
        if (e.key === "1") handleRate("again");
        if (e.key === "2") handleRate("hard");
        if (e.key === "3") handleRate("good");
        if (e.key === "4") handleRate("easy");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flipped, completed, index]);

  if (completed) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="luma-card p-8 text-center space-y-5">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}
          >
            <Award className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-[22px] font-semibold font-vi">
              {t("Wonderful session!", "Hoàn thành phiên ôn tập rồi!")}
            </h2>
            <p className="text-[14px] font-vi" style={{ color: "var(--text-secondary)" }}>
              {t(`You reviewed ${deck.length} words and kept your 12-day streak alive.`, `Bạn vừa ôn xong ${deck.length} từ vựng và giữ vững chuỗi 12 ngày học đều.`)}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl" style={{ backgroundColor: "var(--status-success-soft)", color: "var(--status-success-text)" }}>
              <div className="text-[20px] font-semibold">{stats.good}</div>
              <div className="text-[12px]">{t("Confident", "Nhớ vững")}</div>
            </div>
            <div className="p-3.5 rounded-2xl" style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}>
              <div className="text-[20px] font-semibold">{stats.hard}</div>
              <div className="text-[12px]">{t("Needs repetition", "Cần ôn thêm")}</div>
            </div>
          </div>
          <button
            onClick={onFinish}
            className="w-full py-3 rounded-xl text-[14px] font-semibold"
            style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
          >
            {t("Back to Overview", "Quay lại Tổng quan")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-2">
      {/* Progress Header + Auto-Play Audio Toggle */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="font-medium">
            {t("Card", "Thẻ")} {index + 1} / {deck.length}
            <span className="ml-2 font-normal" style={{ color: "var(--text-muted)" }}>
              · {deck.length - index} {t("remaining", "còn lại")}
            </span>
          </span>

          <button
            onClick={() => setAutoPlayAudio((a) => !a)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: autoPlayAudio ? "var(--brand-primary-soft)" : "var(--bg-surface)",
              borderColor: autoPlayAudio ? "var(--brand-primary)" : "var(--border-subtle)",
              color: autoPlayAudio ? "var(--brand-primary-text)" : "var(--text-secondary)",
            }}
          >
            <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? "animate-pulse" : ""}`} />
            <span>{t("Auto-play audio", "Tự động phát âm")}</span>
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{
                backgroundColor: autoPlayAudio ? "var(--brand-primary-action)" : "var(--bg-elevated)",
                color: autoPlayAudio ? "#FFFFFF" : "var(--text-muted)",
              }}
            >
              {autoPlayAudio ? "ON" : "OFF"}
            </span>
          </button>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-elevated)" }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${((index + 1) / deck.length) * 100}%`, backgroundColor: "var(--brand-primary)" }}
          />
        </div>
      </div>

      {/* 3D Flip Flashcard */}
      <div className="perspective-1000 h-[340px] cursor-pointer" onClick={() => setFlipped((f) => !f)}>
        <div
          className={`relative w-full h-full transition-transform duration-300 preserve-3d ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front Side */}
          <div className="absolute inset-0 backface-hidden luma-card p-8 flex flex-col items-center justify-center text-center gap-4">
            <span
              className="text-[11px] font-semibold px-3 py-1 rounded-full"
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
            >
              {card.type} · {card.cefr}
            </span>
            <h2 className="text-[36px] font-semibold tracking-tight">{card.word}</h2>
            <div className="text-[16px] font-mono" style={{ color: "var(--text-muted)" }}>
              {card.ipa}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                speakCardWord(card.word);
              }}
              className={`mt-2 p-3 rounded-full transition-transform ${isSpeaking ? "scale-110" : ""}`}
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
              title={t("Listen pronunciation", "Nghe phát âm")}
            >
              <Volume2 className={`w-5 h-5 ${isSpeaking ? "animate-pulse" : ""}`} />
            </button>
            <span className="text-[12px] mt-4" style={{ color: "var(--text-muted)" }}>
              {t("Click card or press Space to reveal meaning", "Nhấn vào thẻ hoặc phím Space để lật")}
            </span>
          </div>

          {/* Back Side */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 luma-card p-8 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[18px] font-semibold">{card.word}</span>
                <span className="text-[13px] font-mono" style={{ color: "var(--text-muted)" }}>
                  {card.ipa}
                </span>
              </div>
              <div className="text-[22px] font-semibold font-vi" style={{ color: "var(--brand-primary-text)" }}>
                {card.viMeaning}
              </div>
              <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
                {card.enDef}
              </p>
              {card.originalSentence && (
                <div className="p-3.5 rounded-xl text-[13.5px] italic" style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                  "{card.originalSentence}"
                </div>
              )}
            </div>
            <div className="text-[12px] text-center" style={{ color: "var(--text-muted)" }}>
              {t("Rate how well you remembered this word (keys 1–4)", "Chọn mức độ nhớ của bạn bên dưới (phím 1–4)")}
            </div>
          </div>
        </div>
      </div>

      {/* Rating Controls */}
      {flipped ? (
        <div className="grid grid-cols-4 gap-2.5">
          {[
            { id: "again", keyNum: "1", label: t("Again", "Học lại"), time: "1m", bg: "var(--status-error-soft)", color: "var(--status-error-text)" },
            { id: "hard", keyNum: "2", label: t("Hard", "Khó"), time: "1d", bg: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" },
            { id: "good", keyNum: "3", label: t("Good", "Tốt"), time: "4d", bg: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" },
            { id: "easy", keyNum: "4", label: t("Easy", "Dễ"), time: "7d", bg: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => handleRate(btn.id)}
              className="py-3 rounded-xl font-semibold text-[13px] flex flex-col items-center gap-0.5 transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: btn.bg, color: btn.color }}
            >
              <span>{btn.label}</span>
              <span className="text-[11px] opacity-80 font-normal">
                {btn.time} · [{btn.keyNum}]
              </span>
            </button>
          ))}
        </div>
      ) : (
        <button
          onClick={() => setFlipped(true)}
          className="w-full py-3.5 rounded-xl font-semibold text-[14px]"
          style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
        >
          {t("Show Answer (Space)", "Lật xem nghĩa (Space)")}
        </button>
      )}
    </div>
  );
}

// ============================================================================
// SCREEN 7: TRANSLATION PRACTICE & AI FEEDBACK (UX UPGRADE #3)
// ============================================================================
function TranslationScreen({ t, onSavePhrase }) {
  const [exIdx, setExIdx] = useState(0);
  const [userText, setUserText] = useState(
    "Artificial intelligence helps business improve their working efficiency."
  );
  const [showHints, setShowHints] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  // UX Upgrade #3: Progressive disclosure so learners aren't overwhelmed
  const [showMinorPolish, setShowMinorPolish] = useState(false);

  const exercise = TRANSLATION_EXERCISES[exIdx];

  const handleSwitch = () => {
    const next = (exIdx + 1) % TRANSLATION_EXERCISES.length;
    setExIdx(next);
    setUserText("");
    setSubmitted(false);
    setShowHints(false);
    setShowOriginal(false);
    setShowMinorPolish(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <span
            className="text-[11.5px] font-semibold px-3 py-1 rounded-full"
            style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}
          >
            {t("Vietnamese → English Translation", "Luyện dịch Việt → Anh")}
          </span>
          <h1 className="text-[22px] font-semibold mt-2">
            {t("Sentence", "Câu")} {exIdx + 1} / {TRANSLATION_EXERCISES.length}
          </h1>
        </div>
        <button
          onClick={handleSwitch}
          className="px-3.5 py-2 rounded-xl border text-[13px] font-medium"
          style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
        >
          {t("Next Sentence →", "Câu tiếp →")}
        </button>
      </div>

      {/* Warm Source Vietnamese Card */}
      <div
        className="luma-card p-6 md:p-7 space-y-4"
        style={{ backgroundColor: "var(--bg-elevated)" }}
      >
        <div className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          {t("Translate this sentence naturally", "Dịch câu sau sang tiếng Anh tự nhiên")}
        </div>
        <p className="text-[21px] md:text-[23px] font-medium leading-relaxed font-vi">
          "{exercise.vi}"
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            onClick={() => setShowHints((h) => !h)}
            className="text-[12.5px] font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1.5"
            style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showHints ? t("Hide Hints", "Ẩn gợi ý") : t("Vocabulary Hints", "Gợi ý từ vựng")}</span>
          </button>
          {showHints &&
            exercise.hints.map((h) => (
              <span
                key={h}
                className="text-[12px] px-2.5 py-1 rounded-full"
                style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-secondary)" }}
              >
                {h}
              </span>
            ))}
        </div>
      </div>

      {/* Translation Editor */}
      <div className="luma-card p-5 space-y-4">
        <textarea
          rows={3}
          value={userText}
          onChange={(e) => setUserText(e.target.value)}
          placeholder={t("Write your English translation here...", "Nhập bản dịch tiếng Anh của bạn tại đây...")}
          className="w-full p-3.5 rounded-xl border outline-none text-[16px] leading-relaxed"
          style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setShowOriginal((s) => !s)}
            className="text-[13px] font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            {showOriginal ? t("Hide original sentence", "Ẩn câu gốc") : t("Show original sentence", "Xem câu gốc bài học")}
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setSubmitted(false);
                setShowMinorPolish(false);
              }}
              className="px-3.5 py-2 rounded-xl text-[13px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              {t("Retry", "Làm lại")}
            </button>
            <button
              onClick={() => setSubmitted(true)}
              className="px-5 py-2.5 rounded-xl text-[13.5px] font-semibold flex items-center gap-2"
              style={{ backgroundColor: "var(--accent-lavender-action)", color: "#FFFFFF" }}
            >
              <Sparkles className="w-4 h-4" />
              <span>{t("Get AI Feedback", "Chấm bài với AI")}</span>
            </button>
          </div>
        </div>

        {showOriginal && (
          <div className="p-3.5 rounded-xl text-[13.5px]" style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}>
            <strong>{t("Original:", "Câu gốc:")}</strong> {exercise.originalEn}
          </div>
        )}
      </div>

      {/* Structured AI Feedback Panel */}
      {submitted && (
        <div className="luma-card p-6 space-y-5">
          {/* Score Header */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl text-center" style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}>
              <div className="text-[22px] font-bold">8.6</div>
              <div className="text-[11px] font-medium">{t("Overall", "Tổng điểm")}</div>
            </div>
            {[
              { label: t("Meaning", "Truyền tải ý"), val: "9.5" },
              { label: t("Grammar", "Ngữ pháp"), val: "8.0" },
              { label: t("Vocabulary", "Từ vựng"), val: "8.5" },
              { label: t("Naturalness", "Độ tự nhiên"), val: "8.5" },
            ].map((sc) => (
              <div key={sc.label} className="p-3 rounded-2xl text-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
                <div className="text-[16px] font-semibold">{sc.val}</div>
                <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>{sc.label}</div>
              </div>
            ))}
          </div>

          {/* Diff Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-2xl border space-y-1.5" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("Your Translation", "Bản dịch của bạn")}
              </div>
              <p className="text-[14.5px] leading-relaxed">
                Artificial intelligence helps{" "}
                <span className="px-1 rounded" style={{ backgroundColor: "var(--status-error-soft)", color: "var(--status-error-text)" }}>
                  business
                </span>{" "}
                improve their{" "}
                <span className="px-1 rounded" style={{ backgroundColor: "var(--status-error-soft)", color: "var(--status-error-text)" }}>
                  working efficiency
                </span>
                .
              </p>
            </div>
            <div className="p-4 rounded-2xl border space-y-1.5" style={{ borderColor: "var(--status-success)", backgroundColor: "var(--status-success-soft)" }}>
              <div className="text-[11.5px] font-semibold" style={{ color: "var(--status-success-text)" }}>
                {t("Suggested Natural Version", "Bản sửa tự nhiên hơn")}
              </div>
              <p className="text-[14.5px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                Artificial intelligence helps{" "}
                <strong style={{ color: "var(--status-success-text)" }}>businesses</strong> improve their{" "}
                <strong style={{ color: "var(--status-success-text)" }}>operational efficiency</strong>.
              </p>
            </div>
          </div>

          {/* Vietnamese Explanation — Progressive Disclosure (Top 3 High-Impact First) */}
          <div className="space-y-3 text-[14px] font-vi">
            <div className="flex items-center justify-between">
              <div className="font-semibold">
                {t("Top 3 High-Impact Improvements", "3 điểm quan trọng nhất nên chỉnh")}
              </div>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full" style={{ backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender-text)" }}>
                {t("Focused feedback", "Góp ý trọng tâm")}
              </span>
            </div>

            <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
              <li>
                <strong>business → businesses:</strong> Khi nói chung về "các doanh nghiệp" (không có mạo từ a/the), dùng danh từ số nhiều <em>businesses</em> sẽ chuẩn ngữ pháp hơn.
              </li>
              <li>
                <strong>working efficiency → operational efficiency:</strong> Người bản ngữ thường dùng cụm <em>operational efficiency</em> khi nói về hiệu quả vận hành của công ty.
              </li>
              <li>
                <strong>helps businesses improve:</strong> Cấu trúc <em>help + O + V (nguyên mẫu)</em> bạn dùng đã rất gọn và tự nhiên, giữ nguyên cách dùng này nhé!
              </li>
            </ul>

            <button
              onClick={() => setShowMinorPolish((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-xl border transition-colors"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
                color: "var(--accent-lavender-text)",
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {showMinorPolish
                  ? t("Hide minor polish suggestions", "Ẩn góp ý tinh chỉnh nhỏ")
                  : t("Show 2 minor polish suggestions", "Xem thêm 2 góp ý tinh chỉnh nhỏ")}
              </span>
            </button>

            {showMinorPolish && (
              <div
                className="p-3.5 rounded-xl space-y-2 text-[13px] border"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
              >
                <div>
                  • <strong>Sắc thái trang trọng hơn:</strong> Trong báo cáo hoặc bài thuyết trình, bạn có thể thay <em>helps</em> bằng <em>enables</em> (cho phép/tạo điều kiện).
                </div>
                <div>
                  • <strong>Tránh lặp sở hữu:</strong> Có thể lược bỏ <em>their</em> trong <em>improve operational efficiency</em> để câu súc tích hơn.
                </div>
              </div>
            )}
          </div>

          {/* Alternative Valid Translations + Save Phrase */}
          <div className="pt-3 border-t space-y-2.5" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="text-[12.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
              {t("Other natural ways to say this", "Các cách diễn đạt tự nhiên khác")}
            </div>
            {exercise.alternatives.map((alt) => (
              <div
                key={alt}
                className="p-3 rounded-xl flex items-center justify-between gap-3 text-[13.5px]"
                style={{ backgroundColor: "var(--bg-canvas)" }}
              >
                <span>{alt}</span>
                <button
                  onClick={() => onSavePhrase("operational efficiency")}
                  className="text-[12px] font-semibold px-2.5 py-1 rounded-lg shrink-0"
                  style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                >
                  + {t("Save phrase", "Lưu cụm")}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SCREEN 8: WRITING PRACTICE & AI FEEDBACK (UX UPGRADE #3)
// ============================================================================
function WritingScreen({ t, showToast }) {
  const [mode, setMode] = useState("paragraph");
  const [text, setText] = useState(
    "In modern workplaces, artificial intelligence can streamline many repetitive tasks. However, I think human empathy is still very important because machines cannot fully understand subtle feelings during teamwork."
  );
  const [showFeedback, setShowFeedback] = useState(false);
  const [compareMode, setCompareMode] = useState("annotated");
  const [showMinorTips, setShowMinorTips] = useState(false);

  const suggestedVocab = ["streamline", "repetitive", "empathy", "collaboration", "sustainable"];
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold">{t("Writing Practice", "Luyện viết tiếng Anh")}</h1>
          <p className="text-[13.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
            {t("Write comfortably with gentle, structured AI coaching.", "Không gian viết tập trung kèm phản hồi AI nhẹ nhàng, dễ hiểu.")}
          </p>
        </div>
        <div className="flex gap-1.5 p-1 rounded-xl" style={{ backgroundColor: "var(--bg-elevated)" }}>
          {["sentence", "paragraph", "summary", "free"].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className="px-3 py-1.5 rounded-lg text-[12.5px] capitalize font-medium"
              style={{
                backgroundColor: mode === m ? "var(--bg-surface)" : "transparent",
                color: mode === m ? "var(--accent-lavender-text)" : "var(--text-secondary)",
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Writing Canvas */}
        <div className={`${showFeedback ? "lg:col-span-7" : "lg:col-span-12 max-w-4xl mx-auto w-full"} luma-card p-6 space-y-5`}>
          <div className="p-4 rounded-2xl space-y-2" style={{ backgroundColor: "var(--accent-lavender-soft)" }}>
            <div className="text-[12px] font-semibold uppercase" style={{ color: "var(--accent-lavender-text)" }}>
              {t("Writing Topic · Target 40–80 words", "Chủ đề viết · Mục tiêu 40–80 từ")}
            </div>
            <p className="text-[15px] font-medium">
              How should humans and AI divide responsibilities in a healthy modern workplace?
            </p>
          </div>

          {/* Interactive Suggested Vocabulary Chips */}
          <div className="space-y-1.5">
            <div className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
              {t("Try incorporating these saved words:", "Thử đưa các từ vựng đã lưu này vào bài:")}
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedVocab.map((w) => {
                const used = text.toLowerCase().includes(w);
                return (
                  <span
                    key={w}
                    className="text-[12.5px] px-3 py-1 rounded-full font-medium flex items-center gap-1 transition-colors"
                    style={{
                      backgroundColor: used ? "var(--status-success-soft)" : "var(--bg-elevated)",
                      color: used ? "var(--status-success-text)" : "var(--text-secondary)",
                    }}
                  >
                    {used && <Check className="w-3 h-3" />}
                    <span>{w}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <textarea
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full p-4 rounded-2xl border outline-none text-[16px] leading-[1.8]"
            style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <span className="text-[13px] font-medium" style={{ color: "var(--text-muted)" }}>
              {wordCount} {t("words", "từ")} · {t("Auto-saved", "Đã tự động lưu")}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => showToast(t("Draft saved to your notebook.", "Đã lưu bản nháp bài viết."))}
                className="px-4 py-2 rounded-xl border text-[13px] font-medium"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
              >
                {t("Save Draft", "Lưu nháp")}
              </button>
              <button
                onClick={() => setShowFeedback(true)}
                className="px-5 py-2.5 rounded-xl text-[13.5px] font-semibold flex items-center gap-2"
                style={{ backgroundColor: "var(--accent-lavender-action)", color: "#FFFFFF" }}
              >
                <Sparkles className="w-4 h-4" />
                <span>{t("Submit for AI Feedback", "Nhận góp ý AI")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right AI Feedback Panel */}
        {showFeedback && (
          <aside className="lg:col-span-5 luma-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">{t("AI Writing Coach", "Góp ý viết từ AI")}</h3>
              <div className="flex gap-1 p-0.5 rounded-lg text-[11.5px]" style={{ backgroundColor: "var(--bg-elevated)" }}>
                <button
                  onClick={() => setCompareMode("annotated")}
                  className="px-2.5 py-1 rounded-md font-medium"
                  style={{
                    backgroundColor: compareMode === "annotated" ? "var(--bg-surface)" : "transparent",
                    color: "var(--text-primary)",
                  }}
                >
                  {t("Tips", "Góp ý")}
                </button>
                <button
                  onClick={() => setCompareMode("improved")}
                  className="px-2.5 py-1 rounded-md font-medium"
                  style={{
                    backgroundColor: compareMode === "improved" ? "var(--bg-surface)" : "transparent",
                    color: "var(--text-primary)",
                  }}
                >
                  {t("Improved", "Bản nâng cấp")}
                </button>
              </div>
            </div>

            {compareMode === "improved" ? (
              <div className="p-4 rounded-2xl text-[14.5px] leading-relaxed space-y-2" style={{ backgroundColor: "var(--status-success-soft)" }}>
                <div className="text-[11.5px] font-semibold" style={{ color: "var(--status-success-text)" }}>
                  {t("Polished Version", "Phiên bản mượt mà hơn")}
                </div>
                <p style={{ color: "var(--text-primary)" }}>
                  In modern workplaces, artificial intelligence can streamline many repetitive tasks. However, human empathy remains <strong>essential</strong> because machines cannot fully interpret <strong>emotional nuances</strong> during <strong>collaboration</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                  {t("Showing top 3 highest-impact improvements first:", "Hiển thị 3 góp ý ảnh hưởng nhất trước:")}
                </div>
                {[
                  {
                    tag: "Naturalness",
                    bg: "var(--accent-lavender-soft)",
                    color: "var(--accent-lavender-text)",
                    title: 'Replace "very important" with "essential" or "indispensable"',
                    desc: "Sử dụng tính từ mạnh hơn giúp câu văn học thuật và tự nhiên hơn.",
                  },
                  {
                    tag: "Vocabulary",
                    bg: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                    title: 'Great use of "streamline" and "repetitive tasks"!',
                    desc: "Bạn kết hợp cụm từ rất chính xác và đúng ngữ cảnh công việc.",
                  },
                  {
                    tag: "Clarity",
                    bg: "var(--accent-warm-soft)",
                    color: "var(--accent-warm-text)",
                    title: 'Consider "emotional nuances" instead of "subtle feelings"',
                    desc: "Cụm từ này diễn đạt sắc nét hơn ý hiểu cảm xúc tinh tế khi làm việc nhóm.",
                  },
                ].map((fb) => (
                  <div key={fb.title} className="p-3.5 rounded-xl border space-y-1.5" style={{ borderColor: "var(--border-subtle)" }}>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: fb.bg, color: fb.color }}>
                      {fb.tag}
                    </span>
                    <div className="text-[13px] font-semibold">{fb.title}</div>
                    <p className="text-[12px] font-vi" style={{ color: "var(--text-secondary)" }}>
                      {fb.desc}
                    </p>
                  </div>
                ))}

                <button
                  onClick={() => setShowMinorTips((prev) => !prev)}
                  className="w-full py-2 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--accent-lavender-text)",
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {showMinorTips
                      ? t("Hide minor polish suggestions", "Ẩn góp ý tinh chỉnh nhỏ")
                      : t("Show 2 minor polish suggestions", "Xem thêm 2 góp ý tinh chỉnh nhỏ")}
                  </span>
                </button>

                {showMinorTips && (
                  <div className="space-y-2.5 pt-1">
                    {[
                      {
                        tag: "Conciseness",
                        title: 'Drop "I think" to sound more confident',
                        desc: 'Trong văn viết quan điểm, lược bỏ "I think" giúp luận điểm chắc chắn và trực diện hơn.',
                      },
                      {
                        tag: "Word Choice",
                        title: 'Use "collaboration" instead of "teamwork"',
                        desc: '"During collaboration" nghe chuyên nghiệp và khớp nhịp với từ "workplaces" ở câu đầu.',
                      },
                    ].map((tip) => (
                      <div
                        key={tip.title}
                        className="p-3 rounded-xl border space-y-1"
                        style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                      >
                        <span className="text-[10px] font-semibold uppercase" style={{ color: "var(--text-muted)" }}>
                          {tip.tag}
                        </span>
                        <div className="text-[13px] font-semibold">{tip.title}</div>
                        <p className="text-[12px] font-vi" style={{ color: "var(--text-secondary)" }}>
                          {tip.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 9: MY PROGRESS (CALM PERSONAL ANALYTICS)
// ============================================================================
function ProgressScreen({ t }) {
  const streakDays = [2, 3, 1, 2, 3, 3, 2, 0, 1, 2, 3, 3, 2, 3, 2, 1, 3, 3, 2, 2, 3];
  const colorScale = [
    "var(--bg-elevated)",
    "var(--brand-primary-soft)",
    "var(--brand-primary)",
    "var(--brand-primary-action)",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold">{t("My Progress", "Tiến độ học tập")}</h1>
        <p className="text-[13.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
          {t("Steady daily steps add up to lasting fluency.", "Những bước nhỏ đều đặn mỗi ngày sẽ tạo nên sự tự tin bền vững.")}
        </p>
      </div>

      {/* Top Row: Streak Calendar + Skill Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 luma-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">{t("Study Rhythm (21 days)", "Nhịp độ học 21 ngày qua")}</h2>
            <span className="text-[12.5px] font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}>
              12d streak
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {streakDays.map((lvl, i) => (
              <div
                key={i}
                className="aspect-square rounded-lg"
                style={{ backgroundColor: colorScale[lvl] }}
                title={`Day ${i + 1}`}
              />
            ))}
          </div>
          <p className="text-[12.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
            {t("You studied 19 out of the last 21 days — wonderfully consistent!", "Bạn đã duy trì học 19/21 ngày gần nhất — rất đáng khen!")}
          </p>
        </div>

        <div className="lg:col-span-7 luma-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">{t("Accuracy & Growth Trends", "Xu hướng cải thiện kỹ năng")}</h2>
            <TrendingUp className="w-4 h-4" style={{ color: "var(--brand-primary-text)" }} />
          </div>
          <div className="space-y-4">
            {[
              { label: t("Listening Accuracy", "Độ chính xác khi nghe"), val: "86% (+7%)", pct: 86, color: "var(--brand-primary)" },
              { label: t("Translation Naturalness", "Độ tự nhiên khi dịch"), val: "8.4 / 10 (+0.9)", pct: 84, color: "var(--accent-lavender)" },
              { label: t("Vocabulary Retention", "Tỷ lệ nhớ từ vựng"), val: "91%", pct: 91, color: "var(--accent-warm)" },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-[13px]">
                  <span className="font-medium">{row.label}</span>
                  <span className="font-semibold" style={{ color: "var(--text-secondary)" }}>{row.val}</span>
                </div>
                <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-elevated)" }}>
                  <div className="h-full rounded-full" style={{ width: `${row.pct}%`, backgroundColor: row.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Personalized Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="luma-card p-6 space-y-3">
          <h3 className="text-[15px] font-semibold">{t("Frequently Missed Words", "Từ hay nghe nhầm")}</h3>
          <div className="flex flex-wrap gap-2">
            {["efficiency", "collaboration", "nuances", "indispensable", "specifically"].map((w) => (
              <span
                key={w}
                className="px-3 py-1.5 rounded-xl text-[13px] font-medium"
                style={{ backgroundColor: "var(--status-error-soft)", color: "var(--status-error-text)" }}
              >
                {w}
              </span>
            ))}
          </div>
        </div>

        <div className="luma-card p-6 space-y-3">
          <h3 className="text-[15px] font-semibold">{t("Gentle Recommendations", "Gợi ý học tập dành cho bạn")}</h3>
          <ul className="space-y-2 text-[13.5px] font-vi" style={{ color: "var(--text-secondary)" }}>
            <li>• Luyện nghe tốc độ 1.0x với các câu có âm nối cuối câu (connected speech).</li>
            <li>• Chú ý danh từ số nhiều không mạo từ khi dịch Việt → Anh (ví dụ: <em>businesses</em>).</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 10: USER SETTINGS & AI CONFIGURATION
// ============================================================================
function SettingsScreen({ t, darkMode, setDarkMode, lang, setLang, showToast }) {
  const [section, setSection] = useState("general");
  const [provider, setProvider] = useState("gemini");
  const [strictness, setStrictness] = useState("balanced");

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <h1 className="text-[22px] font-semibold">{t("Settings", "Cài đặt")}</h1>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <div className="md:col-span-4 luma-card p-2.5 space-y-1">
          {[
            { id: "general", icon: Sliders, label: t("General & Appearance", "Chung & Giao diện") },
            { id: "ai", icon: Cpu, label: t("AI Configuration", "Cấu hình AI") },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium"
                style={{
                  backgroundColor: section === item.id ? "var(--brand-primary-soft)" : "transparent",
                  color: section === item.id ? "var(--brand-primary-text)" : "var(--text-secondary)",
                }}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="md:col-span-8 luma-card p-6 space-y-5">
          {section === "general" ? (
            <>
              <h2 className="text-[16px] font-semibold">{t("Learning Preferences & Theme", "Tùy chỉnh học tập & Giao diện")}</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <div>
                    <div className="text-[14px] font-medium">{t("Dark Mode", "Chế độ nền tối dịu mắt")}</div>
                    <div className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                      {t("Warm deep forest palette for evening study.", "Tông xanh rừng ấm cho buổi tối.")}
                    </div>
                  </div>
                  <button
                    onClick={() => setDarkMode((d) => !d)}
                    className="px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold"
                    style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                  >
                    {darkMode ? t("Dark ON", "Đang bật Tối") : t("Light ON", "Đang bật Sáng")}
                  </button>
                </div>

                <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <div>
                    <div className="text-[14px] font-medium">{t("Interface Language", "Ngôn ngữ giao diện")}</div>
                    <div className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                      English / Tiếng Việt
                    </div>
                  </div>
                  <button
                    onClick={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
                    className="px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold border"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {lang === "vi" ? "Tiếng Việt" : "English"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-[16px] font-semibold">{t("AI Provider & Coaching Style", "Cấu hình AI & Phong cách chấm bài")}</h2>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium">{t("Backend AI Provider", "Nhà cung cấp AI (qua NestJS Backend)")}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["gemini", "openai", "ollama"].map((p) => (
                      <button
                        key={p}
                        onClick={() => setProvider(p)}
                        className="py-2.5 rounded-xl border text-[13px] font-semibold capitalize"
                        style={{
                          backgroundColor: provider === p ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                          borderColor: provider === p ? "var(--brand-primary)" : "var(--border-subtle)",
                          color: provider === p ? "var(--brand-primary-text)" : "var(--text-secondary)",
                        }}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium">{t("Feedback Tone", "Mức độ chi tiết khi góp ý")}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["encouraging", "balanced", "detailed"].map((s) => (
                      <button
                        key={s}
                        onClick={() => setStrictness(s)}
                        className="py-2 rounded-xl border text-[13px] font-medium capitalize"
                        style={{
                          backgroundColor: strictness === s ? "var(--accent-lavender-soft)" : "var(--bg-canvas)",
                          borderColor: strictness === s ? "var(--accent-lavender)" : "var(--border-subtle)",
                          color: strictness === s ? "var(--accent-lavender-text)" : "var(--text-secondary)",
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl text-[12.5px] font-vi" style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                  {t(
                    "API keys are securely stored on your NestJS server and never exposed to the browser.",
                    "API key được lưu an toàn trên máy chủ NestJS của bạn, không bao giờ lộ ra phía trình duyệt."
                  )}
                </div>

                <button
                  onClick={() => showToast(t("AI configuration saved.", "Đã lưu cấu hình AI."))}
                  className="px-5 py-2.5 rounded-xl text-[13.5px] font-semibold"
                  style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                >
                  {t("Save Configuration", "Lưu cấu hình")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}