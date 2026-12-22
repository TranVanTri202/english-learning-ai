"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Captions,
  CheckCircle2,
  Clock,
  Globe,
  GraduationCap,
  Loader2,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  RotateCcw,
  Settings2,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type { CefrLevel, LiveCallModeDto } from "@english-learning/contracts";
import { useLiveCall, type LiveTranscriptTurn } from "@/hooks/use-live-call";
import { useUiStore } from "@/stores/ui-store";
import { VOICE_OPTIONS, useVoiceStore } from "@/stores/voice-store";
import type { NeuralVoice } from "@/lib/speech";

interface LiveCallScreenProps {
  t: (en: string, vi: string) => string;
  initialTopic?: string;
  initialLevel?: CefrLevel;
  onClose: () => void;
  onToast?: (msg: string) => void;
  onSessionSaved?: () => void;
}

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const QUICK_TOPICS = [
  { labelVi: "Trò chuyện tự do", labelEn: "Free talk", value: "Everyday English conversation" },
  { labelVi: "Gọi đồ uống quán cà phê", labelEn: "Ordering coffee", value: "Ordering drinks at a coffee shop" },
  { labelVi: "Giới thiệu bản thân", labelEn: "Self introduction", value: "Introducing yourself to a new friend" },
  { labelVi: "Phỏng vấn xin việc", labelEn: "Job interview", value: "Job interview practice" },
  { labelVi: "Du lịch & Khách sạn", labelEn: "Travel & Hotel", value: "Checking into a hotel and asking for directions" },
];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LiveCallScreen({
  t,
  initialTopic = "Everyday English conversation",
  initialLevel = "A2",
  onClose,
  onToast,
  onSessionSaved,
}: LiveCallScreenProps) {
  const darkMode = useUiStore((s) => s.darkMode);
  const voice = useVoiceStore((s) => s.voice);
  const speechRate = useVoiceStore((s) => s.rate);
  const setVoice = useVoiceStore((s) => s.setVoice);
  const setRate = useVoiceStore((s) => s.setRate);

  const [mode, setMode] = useState<LiveCallModeDto>("bilingual_tutor");
  const [cefrLevel, setCefrLevel] = useState<CefrLevel>(initialLevel);
  const [topic, setTopic] = useState<string>(initialTopic);
  const [silenceMs, setSilenceMs] = useState<number>(800);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Post-call summary snapshot
  const [summaryData, setSummaryData] = useState<{
    durationSeconds: number;
    turns: LiveTranscriptTurn[];
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const live = useLiveCall({
    cefrLevel,
    topic,
    mode,
    enVoice: voice,
    speechRate,
    silenceMs,
    onToast,
    onSaved: onSessionSaved,
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [live.turns, live.liveAssistantDraft]);

  const handleEndCall = async () => {
    const snapshot = {
      durationSeconds: live.elapsedSeconds,
      turns: [...live.turns],
    };
    await live.endCall();
    if (snapshot.turns.some((item) => item.role === "user") || snapshot.durationSeconds >= 5) {
      setSummaryData(snapshot);
    } else {
      onClose();
    }
  };

  // =========================================================================
  // VIEW 3: POST-CALL SUMMARY SCREEN
  // =========================================================================
  if (summaryData && live.callState === "IDLE") {
    const userTurnsCount = summaryData.turns.filter((item) => item.role === "user").length;
    const corrections = summaryData.turns
      .filter((item) => item.role === "assistant" && item.correction)
      .map((item) => item.correction!);

    return (
      <div className="mx-auto max-w-[680px] space-y-5 px-4 pt-5 pb-12 sm:px-0 page-enter">
        <div className="luma-card p-6 sm:p-8 text-center space-y-5">
          <img
            src="/illustrations/panda/panda-star.png"
            alt="Luma Panda"
            className="mx-auto h-24 w-24 object-contain drop-shadow-sm"
          />
          <div className="space-y-1">
            <h2 className="text-[21px] sm:text-[24px] font-extrabold">
              {t("Great Live Call! 🎉", "Hoàn thành cuộc gọi! 🎉")}
            </h2>
            <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
              {userTurnsCount > 0
                ? t(
                    "Your conversation has been saved to Speaking History.",
                    "Toàn bộ nội dung cuộc gọi đã được lưu vào Lịch sử Giao tiếp.",
                  )
                : t("Ready for another round anytime!", "Bạn có thể gọi lại bất cứ lúc nào!")}
            </p>
          </div>

          {/* 3 Pastel Stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border p-3 bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[16px] font-extrabold text-indigo-700 dark:text-indigo-300">
                <Clock className="h-4 w-4" />
                <span>{formatDuration(summaryData.durationSeconds)}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Duration", "Thời lượng")}
              </div>
            </div>

            <div className="rounded-2xl border p-3 bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[16px] font-extrabold text-emerald-700 dark:text-emerald-300">
                <MessageCircle className="h-4 w-4" />
                <span>{userTurnsCount}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Your turns", "Lượt bạn nói")}
              </div>
            </div>

            <div className="rounded-2xl border p-3 bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[16px] font-extrabold text-amber-700 dark:text-amber-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{cefrLevel}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {mode === "bilingual_tutor" ? t("Bilingual", "Song ngữ") : "100% EN"}
              </div>
            </div>
          </div>

          {/* Key Corrections Collected During the Call */}
          {corrections.length > 0 && (
            <div
              className="rounded-2xl border p-4 text-left space-y-2"
              style={{
                backgroundColor: darkMode ? "rgba(245, 158, 11, 0.12)" : "#FFFBEB",
                borderColor: darkMode ? "rgba(251, 191, 36, 0.25)" : "#FDE68A",
              }}
            >
              <div
                className="flex items-center gap-1.5 text-[13px] font-extrabold"
                style={{ color: darkMode ? "#FCD34D" : "#92400E" }}
              >
                <Sparkles className="h-4 w-4" />
                <span>{t("Tips & Corrections to Remember", "Gợi ý sửa lỗi cần nhớ từ cuộc gọi")}</span>
              </div>
              <ul className="space-y-1.5 text-[12.5px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                {corrections.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setSummaryData(null);
                void live.startCall();
              }}
              className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t("Call Again", "Gọi cuộc mới")}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="glass-pill w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-bold"
            >
              <span>{t("Back to Speaking", "Về trang Giao tiếp")}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: PRE-CALL SETUP
  // =========================================================================
  if (live.callState === "IDLE") {
    return (
      <div className="mx-auto max-w-[760px] space-y-5 px-4 pt-4 pb-10 sm:px-0 sm:pt-1 page-enter">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-85"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("Back to Speaking", "Quay lại Giao tiếp")}</span>
          </button>
          <span
            className="rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
            style={{
              backgroundColor: "var(--brand-primary-soft)",
              color: "var(--brand-primary-text)",
            }}
          >
            ⚡ English Live
          </span>
        </div>

        <div className="luma-card p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <img
              src="/illustrations/panda/panda-speaking-chat.png"
              alt="Luma English Live"
              className="h-24 w-24 sm:h-28 sm:w-28 object-contain drop-shadow-sm shrink-0"
            />
            <div className="space-y-1.5">
              <h1 className="text-[20px] sm:text-[24px] font-extrabold tracking-tight">
                {t("English Live Voice Call", "Gọi trực tiếp với gia sư AI")}
              </h1>
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "100% hands-free like a real phone call: just speak naturally, interrupt anytime, no button pressing needed.",
                  "Gọi rảnh tay 100% như gọi điện thoại thật: bạn cứ nói tự nhiên, không cần bấm nút giữ mic, nói chen vào là AI tự dừng lắng nghe.",
                )}
              </p>
            </div>
          </div>

          {/* Teaching Mode Selector */}
          <div className="space-y-2">
            <div className="text-[12.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {t("Tutor Mode", "Chế độ trò chuyện")}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode("bilingual_tutor")}
                className="rounded-2xl border-[1.5px] p-4 text-left space-y-1.5 transition"
                style={{
                  backgroundColor:
                    mode === "bilingual_tutor"
                      ? darkMode
                        ? "rgba(92,92,230,0.18)"
                        : "#F1F0FF"
                      : "var(--bg-surface)",
                  borderColor:
                    mode === "bilingual_tutor" ? "var(--brand-primary)" : "var(--border-subtle)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold">
                    <GraduationCap className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                    <span>{t("Bilingual Tutor (EN + VI)", "Gia sư song ngữ (Anh + Việt)")}</span>
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300">
                    {t("Best for A1–B1", "Khuyên dùng")}
                  </span>
                </div>
                <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {t(
                    "Speak English or ask in Vietnamese. Luma explains & corrects in Vietnamese voice, then models English for you.",
                    "Nói tiếng Anh hoặc hỏi tiếng Việt thoải mái. Luma giải thích bằng giọng Việt rồi đọc mẫu tiếng Anh cho bạn lặp lại.",
                  )}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode("english_only")}
                className="rounded-2xl border-[1.5px] p-4 text-left space-y-1.5 transition"
                style={{
                  backgroundColor:
                    mode === "english_only"
                      ? darkMode
                        ? "rgba(92,92,230,0.18)"
                        : "#F1F0FF"
                      : "var(--bg-surface)",
                  borderColor:
                    mode === "english_only" ? "var(--brand-primary)" : "var(--border-subtle)",
                }}
              >
                <div className="flex items-center gap-1.5 text-[14px] font-extrabold">
                  <Globe className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                  <span>{t("100% English Immersion", "100% Tiếng Anh")}</span>
                </div>
                <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {t(
                    "Full English conversation like talking to a native friend, with optional Vietnamese subtitles on screen.",
                    "Giao tiếp hoàn toàn bằng tiếng Anh như người bản xứ, có phụ đề tiếng Việt & gợi ý sửa lỗi trên màn hình.",
                  )}
                </p>
              </button>
            </div>
          </div>

          {/* Level Picker */}
          <div className="space-y-2">
            <div className="text-[12.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {t("Your Level (CEFR)", "Trình độ của bạn")}
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setCefrLevel(lvl)}
                  className={`rounded-xl border py-2 text-[12.5px] font-extrabold transition ${
                    cefrLevel === lvl ? "btn-primary border-transparent" : ""
                  }`}
                  style={
                    cefrLevel === lvl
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

          {/* Topic Input + Quick Chips */}
          <div className="space-y-2">
            <div className="text-[12.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {t("Topic", "Chủ đề muốn luyện")}
            </div>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t("e.g., Ordering coffee, job interview...", "VD: Gọi đồ uống, phỏng vấn xin việc...")}
              className="w-full rounded-xl border px-3.5 py-2.5 text-[13.5px] font-semibold outline-none focus:border-[var(--brand-primary)]"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((qt) => (
                <button
                  key={qt.value}
                  type="button"
                  onClick={() => setTopic(qt.value)}
                  className="rounded-full border px-3 py-1 text-[11.5px] font-bold transition hover:border-[var(--brand-primary)]"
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

          {live.errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-500/15 dark:border-rose-400/30 px-4 py-2.5 text-[12.5px] font-semibold text-rose-700 dark:text-rose-300">
              {live.errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setSummaryData(null);
              void live.startCall();
            }}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-extrabold shadow-md transition hover:opacity-95"
          >
            <Phone className="h-5 w-5" />
            <span>{t("Start Live Call", "Bắt đầu cuộc gọi ngay")}</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: FULL-SCREEN IMMERSIVE PHONE CALL UI (GEMINI LIVE / FACETIME STYLE)
  // =========================================================================
  const stateMeta =
    live.callState === "LISTENING"
      ? {
          label: t("Listening... just speak", "Đang nghe... cứ nói tự nhiên"),
          ringColor: "#10B981",
          glow: "rgba(16, 185, 129, 0.28)",
        }
      : live.callState === "THINKING"
        ? {
            label: t("Luma is thinking...", "Luma đang suy nghĩ..."),
            ringColor: "#6366F1",
            glow: "rgba(99, 102, 241, 0.30)",
          }
        : live.callState === "SPEAKING"
          ? {
              label: t("Luma is speaking", "Luma đang nói..."),
              ringColor: "#8B5CF6",
              glow: "rgba(139, 92, 246, 0.32)",
            }
          : {
              label: t("Microphone muted", "Đã tắt tiếng micro"),
              ringColor: "#94A3B8",
              glow: "rgba(148, 163, 184, 0.16)",
            };

  const orbScale = 1 + Math.min(0.28, live.micLevel * 0.32);

  return (
    <div
      className="fixed inset-0 z-[65] flex flex-col justify-between overflow-hidden select-none"
      style={{
        background: darkMode
          ? "radial-gradient(circle at 50% 28%, #252b52 0%, #111526 58%, #0a0d18 100%)"
          : "radial-gradient(circle at 50% 25%, #e8e7fc 0%, #f5f4fb 55%, #faf9f5 100%)",
        color: darkMode ? "#F8FAFC" : "#1E2238",
      }}
    >
      {/* TOP PHONE HEADER */}
      <header className="relative flex items-center justify-between px-5 pt-5 pb-2 max-w-[680px] w-full mx-auto">
        <div className="w-10" />
        <div className="text-center">
          <div className="text-[16px] sm:text-[18px] font-extrabold tracking-tight">
            {mode === "bilingual_tutor" ? "Luma · Gia sư AI" : "Luma · English Live"}
          </div>
          <div className="mt-0.5 inline-flex items-center gap-1.5 text-[12.5px] font-bold opacity-80">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{formatDuration(live.elapsedSeconds)}</span>
            <span>·</span>
            <span>{cefrLevel}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSubtitles((s) => !s)}
            className="flex h-9 w-9 items-center justify-center rounded-full transition"
            style={{
              backgroundColor: showSubtitles
                ? "var(--brand-primary)"
                : darkMode
                  ? "rgba(255,255,255,0.1)"
                  : "rgba(0,0,0,0.06)",
              color: showSubtitles ? "#FFFFFF" : "inherit",
            }}
            title={t("Toggle subtitles", "Bật/tắt phụ đề")}
          >
            <Captions className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            className="flex h-9 w-9 items-center justify-center rounded-full transition"
            style={{
              backgroundColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)",
            }}
            title={t("Voice settings", "Cài đặt giọng nói")}
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* FLOATING SETTINGS POPOVER */}
      {showSettings && (
        <div className="mx-auto w-[calc(100%-32px)] max-w-[440px] rounded-2xl border p-4 shadow-xl space-y-3 text-[12.5px] z-20"
          style={{
            backgroundColor: darkMode ? "rgba(20,25,44,0.96)" : "rgba(255,255,255,0.96)",
            borderColor: darkMode ? "rgba(255,255,255,0.12)" : "#e2e0f4",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="font-extrabold">{t("Call Settings", "Cài đặt cuộc gọi")}</span>
            <button type="button" onClick={() => setShowSettings(false)} className="p-1 opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-1">
            <label className="font-bold opacity-80">{t("English Voice", "Giọng tiếng Anh")}</label>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value as NeuralVoice)}
              className="w-full rounded-xl border px-2.5 py-1.5 font-semibold outline-none"
              style={{
                backgroundColor: darkMode ? "#1b2138" : "#f5f4fb",
                borderColor: darkMode ? "rgba(255,255,255,0.12)" : "#dcd9f0",
              }}
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.accent})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold opacity-80">
                {t("Speed", "Tốc độ")}: {speechRate.toFixed(1)}x
              </label>
              <input
                type="range"
                min={0.7}
                max={1.3}
                step={0.1}
                value={speechRate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full accent-[var(--brand-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold opacity-80">
                {t("Pause", "Chờ ngắt câu")}: {silenceMs}ms
              </label>
              <input
                type="range"
                min={500}
                max={1300}
                step={100}
                value={silenceMs}
                onChange={(e) => setSilenceMs(Number(e.target.value))}
                className="w-full accent-[var(--brand-primary)]"
              />
            </div>
          </div>
        </div>
      )}

      {/* CENTER: BREATHING PANDA CALL AVATAR */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-5 min-h-0">
        <button
          type="button"
          onClick={() => {
            if (live.callState === "SPEAKING" || live.callState === "THINKING") {
              live.interruptAi();
            }
          }}
          className="relative flex items-center justify-center h-48 w-48 sm:h-56 sm:w-56 focus:outline-none"
          title={t("Tap to interrupt Luma", "Chạm để ngắt lời Luma")}
        >
          {/* Outer voice wave ripple */}
          <div
            className="absolute inset-0 rounded-full transition-transform duration-100"
            style={{
              backgroundColor: stateMeta.glow,
              transform: `scale(${orbScale})`,
            }}
          />
          {/* Secondary pulse ring when speaking */}
          {live.callState === "SPEAKING" && (
            <div
              className="absolute inset-3 rounded-full animate-ping opacity-25"
              style={{ backgroundColor: stateMeta.ringColor }}
            />
          )}
          {/* Main Panda Circle */}
          <div
            className="relative flex h-36 w-36 sm:h-42 sm:w-42 items-center justify-center rounded-full border-[3.5px] shadow-xl transition-colors"
            style={{
              borderColor: stateMeta.ringColor,
              backgroundColor: darkMode ? "#181d33" : "#FFFFFF",
            }}
          >
            <img
              src="/illustrations/panda/panda-speaking-chat.png"
              alt="Luma"
              className="h-28 w-28 sm:h-34 sm:w-34 object-contain pointer-events-none"
            />
          </div>
        </button>

        {/* Status Pill */}
        <div
          className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-extrabold shadow-xs"
          style={{
            backgroundColor: darkMode ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.85)",
            color: stateMeta.ringColor,
          }}
        >
          {live.callState === "THINKING" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {live.callState === "SPEAKING" && <Volume2 className="h-3.5 w-3.5 animate-pulse" />}
          <span>{stateMeta.label}</span>
        </div>

        {live.errorMsg && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3.5 py-2 text-[12px] font-semibold text-rose-500 dark:text-rose-300 text-center max-w-sm">
            {live.errorMsg}
          </div>
        )}

        {/* FLOATING TRANSLUCENT SUBTITLES */}
        {showSubtitles && (
          <div
            ref={scrollRef}
            className="w-full max-w-[540px] max-h-[26vh] overflow-y-auto px-2 space-y-2.5 select-text"
          >
            {live.turns.slice(-4).map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${turn.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className="max-w-[90%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed space-y-1 backdrop-blur-md"
                  style={
                    turn.role === "user"
                      ? {
                          backgroundColor: "var(--brand-primary)",
                          color: "#FFFFFF",
                        }
                      : {
                          backgroundColor: darkMode
                            ? "rgba(255,255,255,0.09)"
                            : "rgba(255,255,255,0.82)",
                          color: darkMode ? "#F8FAFC" : "#1E2238",
                        }
                  }
                >
                  <div className="font-semibold">{turn.text}</div>
                  {turn.viSubtitle && (
                    <div className="text-[12px] opacity-80">🇻🇳 {turn.viSubtitle}</div>
                  )}
                  {turn.correction && (
                    <div
                      className="rounded-lg px-2 py-1 text-[11.5px] font-semibold"
                      style={{
                        backgroundColor: darkMode ? "rgba(245,158,11,0.2)" : "#FEF3C7",
                        color: darkMode ? "#FCD34D" : "#92400E",
                      }}
                    >
                      ✨ {turn.correction}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {live.liveAssistantDraft && (
              <div className="flex flex-col items-start">
                <div
                  className="max-w-[90%] rounded-2xl px-3.5 py-2 text-[13.5px] font-semibold opacity-80 backdrop-blur-md"
                  style={{
                    backgroundColor: darkMode ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.82)",
                  }}
                >
                  {live.liveAssistantDraft}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM PHONE CALL CONTROLS (2 CLEAN CIRCULAR BUTTONS) */}
      <footer className="pb-8 pt-3 px-6 flex items-center justify-center gap-8">
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={live.toggleMute}
            className="flex h-14 w-14 items-center justify-center rounded-full shadow-md transition active:scale-95"
            style={{
              backgroundColor:
                live.callState === "MUTED"
                  ? "#F59E0B"
                  : darkMode
                    ? "rgba(255,255,255,0.14)"
                    : "rgba(255,255,255,0.92)",
              color: live.callState === "MUTED" ? "#FFFFFF" : darkMode ? "#FFFFFF" : "#1E2238",
            }}
          >
            {live.callState === "MUTED" ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </button>
          <span className="text-[11px] font-bold opacity-75">
            {live.callState === "MUTED" ? t("Unmute", "Bật mic") : t("Mute", "Tắt tiếng")}
          </span>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            disabled={live.isSaving}
            onClick={() => void handleEndCall()}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 hover:bg-rose-600 text-white shadow-lg transition active:scale-95 disabled:opacity-60"
          >
            {live.isSaving ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : (
              <PhoneOff className="h-7 w-7" />
            )}
          </button>
          <span className="text-[11px] font-bold opacity-75">
            {live.isSaving ? t("Saving...", "Đang lưu...") : t("End", "Kết thúc")}
          </span>
        </div>
      </footer>
    </div>
  );
}
