"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  Briefcase,
  Coffee,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Plane,
  Send,
  Sparkles,
  Stethoscope,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Laptop,
} from "lucide-react";
import type { CefrLevel, RoleplayMessageDto } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { speakText, stopSpeech } from "@/lib/speech";

interface SpeakingScreenProps {
  t: (en: string, vi: string) => string;
  defaultLevel?: CefrLevel;
  onToast?: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
}

interface RoleplayScenario {
  id: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  aiRole: string;
  level: CefrLevel;
  openingEn: string;
  openingVi: string;
  starterReplies: string[];
  icon: typeof Coffee;
}

interface ChatBubble {
  id: string;
  role: "user" | "assistant";
  content: string;
  replyVi?: string;
  naturalAlternative?: string | null;
  feedbackVi?: string;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const SCENARIOS: RoleplayScenario[] = [
  {
    id: "coffee-shop",
    titleVi: "Gọi đồ ở quán cà phê",
    titleEn: "Ordering at a Coffee Shop",
    descVi: "Chọn đồ uống, hỏi size, ít đá/ít đường và thanh toán.",
    descEn: "Order drinks, customize ice/sugar, and pay naturally.",
    aiRole: "Friendly barista at a cozy coffee shop",
    level: "A2",
    openingEn: "Hi there! Welcome to Luma Coffee. What can I get started for you today?",
    openingVi: "Xin chào! Chào mừng đến với Luma Coffee. Hôm nay bạn muốn gọi gì ạ?",
    starterReplies: [
      "Hi! Can I have an iced latte, please?",
      "Hello, what's your most popular drink here?",
    ],
    icon: Coffee,
  },
  {
    id: "airport",
    titleVi: "Check-in Sân bay & Du lịch",
    titleEn: "Airport Check-in & Travel",
    descVi: "Làm thủ tục bay, gửi hành lý, hỏi cổng lên máy bay.",
    descEn: "Check in luggage, ask about boarding gates and seats.",
    aiRole: "Helpful airline check-in agent at an international airport",
    level: "A2",
    openingEn: "Good morning! May I see your passport and booking confirmation, please?",
    openingVi: "Chào buổi sáng! Tôi có thể xem hộ chiếu và xác nhận đặt vé của bạn được không?",
    starterReplies: [
      "Sure, here is my passport. Can I get a window seat?",
      "Here you go. I have one bag to check in.",
    ],
    icon: Plane,
  },
  {
    id: "job-interview",
    titleVi: "Phỏng vấn xin việc",
    titleEn: "Job Interview",
    descVi: "Giới thiệu bản thân, nói về kinh nghiệm và điểm mạnh.",
    descEn: "Introduce yourself, share experience and strengths.",
    aiRole: "Warm and professional HR interviewer",
    level: "B1",
    openingEn:
      "Thanks for coming in today! To start off, could you tell me a little bit about yourself?",
    openingVi:
      "Cảm ơn bạn đã đến hôm nay! Để bắt đầu, bạn có thể giới thiệu một chút về bản thân được không?",
    starterReplies: [
      "Thank you for having me. I have three years of experience in my field.",
      "Sure! I'm passionate about building useful products and learning fast.",
    ],
    icon: Briefcase,
  },
  {
    id: "office-standup",
    titleVi: "Họp dự án / Văn phòng",
    titleEn: "Daily Standup & Office",
    descVi: "Báo cáo tiến độ công việc, nêu khó khăn và kế hoạch.",
    descEn: "Share progress updates, blockers, and next steps.",
    aiRole: "Supportive team lead running a daily standup meeting",
    level: "B1",
    openingEn: "Hey! How is your task coming along today? Any blockers we should know about?",
    openingVi: "Chào bạn! Công việc hôm nay tiến triển thế nào rồi? Có vướng mắc gì cần hỗ trợ không?",
    starterReplies: [
      "It's going well! I finished the main feature and I'm testing it now.",
      "I'm almost done, but I need a quick review on the API.",
    ],
    icon: Laptop,
  },
  {
    id: "restaurant",
    titleVi: "Đặt bàn & Gọi món nhà hàng",
    titleEn: "Dining at a Restaurant",
    descVi: "Hỏi món đặc sản, yêu cầu thêm đồ và tính tiền.",
    descEn: "Ask for recommendations, order dishes, and ask for the bill.",
    aiRole: "Polite restaurant server",
    level: "A2",
    openingEn: "Welcome! Do you have a reservation, or is it just a table for one tonight?",
    openingVi: "Chào mừng quý khách! Bạn đã đặt bàn trước chưa, hay đi một mình tối nay ạ?",
    starterReplies: [
      "Hi, a table for two near the window, please.",
      "No reservation. Could we see the menu, please?",
    ],
    icon: UtensilsCrossed,
  },
  {
    id: "pharmacy",
    titleVi: "Khám bệnh & Mua thuốc",
    titleEn: "At the Clinic / Pharmacy",
    descVi: "Mô tả triệu chứng cảm cúm, đau đầu và hỏi liều dùng.",
    descEn: "Describe symptoms and ask about medicine dosage.",
    aiRole: "Caring pharmacist",
    level: "B1",
    openingEn: "Hello! How can I help you today? Are you feeling unwell?",
    openingVi: "Xin chào! Tôi có thể giúp gì cho bạn hôm nay? Bạn đang cảm thấy không khỏe à?",
    starterReplies: [
      "I've had a sore throat and a mild fever since yesterday.",
      "Do you have anything for a headache?",
    ],
    icon: Stethoscope,
  },
];

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export function SpeakingScreen({
  t,
  defaultLevel = "B1",
  onToast,
  onFocusModeChange,
}: SpeakingScreenProps) {
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(
    LEVELS.includes(defaultLevel) ? defaultLevel : "B1",
  );
  const [customTopic, setCustomTopic] = useState("");
  const [activeScenario, setActiveScenario] = useState<{
    title: string;
    aiRole: string;
  } | null>(null);

  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [inputText, setInputText] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [revealedViIds, setRevealedViIds] = useState<Record<string, boolean>>({});
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    onFocusModeChange?.(Boolean(activeScenario));
    return () => onFocusModeChange?.(false);
  }, [activeScenario, onFocusModeChange]);

  useEffect(() => {
    return () => {
      stopSpeech();
      recognitionRef.current?.stop();
    };
  }, []);

  const startScenario = (scenario: RoleplayScenario) => {
    stopSpeech();
    setActiveScenario({
      title: scenario.titleEn,
      aiRole: scenario.aiRole,
    });
    const firstMsg: ChatBubble = {
      id: `ai-init-${Date.now()}`,
      role: "assistant",
      content: scenario.openingEn,
      replyVi: scenario.openingVi,
    };
    setMessages([firstMsg]);
    setSuggestedReplies(scenario.starterReplies);
    setRevealedViIds({});
    setInputText("");
    if (autoSpeak) {
      speakText(scenario.openingEn, 0.96);
    }
  };

  const startCustomScenario = () => {
    const clean = customTopic.trim();
    if (clean.length < 2) return;
    stopSpeech();
    const opening = `Hi! Let's practice "${clean}". Go ahead whenever you're ready!`;
    const openingVi = `Chào bạn! Cùng luyện tình huống "${clean}" nhé. Bạn cứ bắt đầu nói trước đi!`;
    setActiveScenario({
      title: clean,
      aiRole: `Natural English conversation partner for the scenario: ${clean}`,
    });
    setMessages([
      {
        id: `ai-init-${Date.now()}`,
        role: "assistant",
        content: opening,
        replyVi: openingVi,
      },
    ]);
    setSuggestedReplies([
      "Hi! Thanks for talking with me today.",
      "Excuse me, could I ask you something?",
    ]);
    setRevealedViIds({});
    setInputText("");
    if (autoSpeak) {
      speakText(opening, 0.96);
    }
  };

  const turnMutation = useMutation({
    mutationFn: (speechText: string) => {
      if (!activeScenario) throw new Error("No active scenario");
      const history: RoleplayMessageDto[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      return apiClient.roleplayTurn({
        scenarioTitle: activeScenario.title,
        aiRole: activeScenario.aiRole,
        cefrLevel: selectedLevel,
        history,
        userMessage: speechText,
      });
    },
    onSuccess: (res) => {
      setMessages((prev) => {
        const updated = [...prev];
        // Attach coaching feedback to the latest user bubble
        for (let i = updated.length - 1; i >= 0; i--) {
          if (updated[i].role === "user") {
            updated[i] = {
              ...updated[i],
              naturalAlternative: res.naturalAlternative ?? null,
              feedbackVi: res.feedbackVi,
            };
            break;
          }
        }
        updated.push({
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          replyVi: res.replyVi,
        });
        return updated;
      });
      setSuggestedReplies(res.suggestedReplies);
      if (autoSpeak) {
        speakText(res.reply, 0.96);
      }
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not get AI reply.", "Không kết nối được AI lúc này."),
      );
    },
  });

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || turnMutation.isPending) return;
    stopSpeech();
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
      },
    ]);
    setInputText("");
    setSuggestedReplies([]);
    turnMutation.mutate(trimmed);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) {
      onToast?.(
        t(
          "Your browser does not support voice input. Please type instead.",
          "Trình duyệt chưa hỗ trợ thu âm giọng nói (hãy dùng Chrome/Edge hoặc gõ phím nhé).",
        ),
      );
      return;
    }

    stopSpeech();
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInputText(transcript);
      }
    };
    rec.onerror = () => {
      setIsListening(false);
    };
    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  // Scenario Picker View
  if (!activeScenario) {
    return (
      <div className="mx-auto max-w-4xl space-y-5 pb-10">
        <div className="luma-card p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary-text)",
                }}
              >
                <Mic className="h-3.5 w-3.5" />
                {t("AI Speaking Roleplay", "Luyện nói giao tiếp cùng AI")}
              </div>
              <h2 className="mt-2 text-xl font-bold tracking-tight">
                {t("Pick a real-life scenario & start talking", "Chọn tình huống thực tế & bắt đầu trò chuyện")}
              </h2>
              <p className="mt-1 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Speak with your mic or type. AI replies naturally with voice and suggests more native expressions.",
                  "Nói bằng mic hoặc gõ phím. AI sẽ đáp lại bằng giọng đọc tự nhiên và gợi ý cách nói chuẩn bản xứ ngay bên dưới.",
                )}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                {t("Level", "Trình độ")}:
              </span>
              {LEVELS.map((lvl) => {
                const active = selectedLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className="rounded-lg px-2.5 py-1 text-[12px] font-bold border transition-colors"
                    style={{
                      backgroundColor: active
                        ? "var(--brand-primary-action)"
                        : "var(--bg-canvas)",
                      borderColor: active
                        ? "var(--brand-primary-action)"
                        : "var(--border-subtle)",
                      color: active ? "#FFFFFF" : "var(--text-secondary)",
                    }}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Scenario Input */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") startCustomScenario();
              }}
              placeholder={t(
                "Or enter any custom scenario (e.g. Asking for a raise, Renting an apartment)...",
                "Hoặc tự nhập tình huống bất kỳ (vd: Xin tăng lương, Thuê nhà, Trả giá)...",
              )}
              className="flex-1 rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            />
            <button
              type="button"
              disabled={customTopic.trim().length < 2}
              onClick={startCustomScenario}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-45 shrink-0"
              style={{ backgroundColor: "var(--brand-primary-action)" }}
            >
              <Sparkles className="h-4 w-4" />
              <span>{t("Start custom roleplay", "Bắt đầu tình huống này")}</span>
            </button>
          </div>
        </div>

        {/* Preset Scenario Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SCENARIOS.map((sc) => {
            const Icon = sc.icon;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => startScenario(sc)}
                className="luma-card p-4 text-left transition-all hover:scale-[1.01] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {sc.level}
                    </span>
                  </div>
                  <div className="text-[15px] font-bold leading-snug">
                    {t(sc.titleEn, sc.titleVi)}
                  </div>
                  <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {t(sc.descEn, sc.descVi)}
                  </p>
                </div>
                <div
                  className="text-[12px] font-semibold"
                  style={{ color: "var(--brand-primary-text)" }}
                >
                  {t("Start talking →", "Bắt đầu hội thoại →")}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Active Conversation View (full-height chat on mobile, centered card on desktop)
  return (
    <div className="mx-auto max-w-3xl flex flex-col h-[100dvh] lg:h-auto p-2.5 lg:p-0 lg:pb-10 gap-2.5 lg:gap-4">
      {/* Top Session Bar */}
      <div className="luma-card px-3 py-2.5 lg:px-4 lg:py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              recognitionRef.current?.stop();
              setIsListening(false);
              setActiveScenario(null);
            }}
            className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[12px] font-semibold shrink-0"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("Scenarios", "Đổi tình huống")}</span>
          </button>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-bold">{activeScenario.title}</div>
            <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
              CEFR {selectedLevel}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (autoSpeak) stopSpeech();
            setAutoSpeak((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-semibold"
          style={{
            backgroundColor: autoSpeak ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
            borderColor: autoSpeak ? "var(--brand-primary)" : "var(--border-subtle)",
            color: autoSpeak ? "var(--brand-primary-text)" : "var(--text-secondary)",
          }}
        >
          {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span>{autoSpeak ? t("Auto voice: ON", "Tự đọc: Bật") : t("Auto voice: OFF", "Tự đọc: Tắt")}</span>
        </button>
      </div>

      {/* Chat Thread */}
      <div className="luma-card p-3.5 md:p-5 space-y-3.5 flex-1 min-h-0 lg:min-h-[380px] lg:max-h-[58vh] overflow-y-auto">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const showVi = Boolean(revealedViIds[msg.id]);

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"} gap-1.5`}
            >
              <div
                className="max-w-[85%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed"
                style={
                  isUser
                    ? {
                        backgroundColor: "var(--brand-primary-action)",
                        color: "#FFFFFF",
                      }
                    : {
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }
                }
              >
                <div>{msg.content}</div>

                {!isUser && (
                  <div className="mt-2 flex items-center gap-2 pt-1.5 border-t border-black/10 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => speakText(msg.content, 0.96)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-semibold opacity-80 hover:opacity-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{t("Listen", "Nghe lại")}</span>
                    </button>
                    {msg.replyVi && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedViIds((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="inline-flex items-center gap-1 text-[11.5px] font-semibold opacity-80 hover:opacity-100"
                      >
                        <Languages className="h-3.5 w-3.5" />
                        <span>{showVi ? t("Hide VI", "Ẩn dịch") : t("Translate", "Dịch VI")}</span>
                      </button>
                    )}
                  </div>
                )}

                {!isUser && showVi && msg.replyVi && (
                  <div
                    className="mt-1.5 text-[12.5px] italic"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {msg.replyVi}
                  </div>
                )}
              </div>

              {/* Inline Natural Polish under User Message */}
              {isUser && (msg.naturalAlternative || msg.feedbackVi) && (
                <div
                  className="max-w-[85%] rounded-xl border px-3 py-2 text-[12px] space-y-1"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {msg.naturalAlternative && (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="font-semibold"
                          style={{ color: "var(--brand-primary-text)" }}
                        >
                          ✨ {t("More natural", "Cách nói tự nhiên hơn")}:{" "}
                        </span>
                        <span className="font-medium">{msg.naturalAlternative}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(msg.naturalAlternative!, 0.96)
                        }
                        className="shrink-0 opacity-70 hover:opacity-100"
                        title={t("Listen", "Nghe")}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  {msg.feedbackVi && (
                    <div style={{ color: "var(--text-secondary)" }}>{msg.feedbackVi}</div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {turnMutation.isPending && (
          <div
            className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[13px]"
            style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
          >
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t("Thinking...", "AI đang phản hồi...")}</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested Replies */}
      {suggestedReplies.length > 0 && !turnMutation.isPending && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11.5px] font-medium" style={{ color: "var(--text-muted)" }}>
            {t("Suggestions:", "Gợi ý trả lời:")}
          </span>
          {suggestedReplies.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => sendMessage(sug)}
              className="rounded-full border px-3 py-1 text-[12px] font-medium transition hover:opacity-85"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              {sug}
            </button>
          ))}
        </div>
      )}

      {/* Voice + Text Input Bar */}
      <div className="luma-card p-3 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleVoiceInput}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-semibold transition ${
            isListening ? "animate-pulse bg-rose-600 text-white" : ""
          }`}
          style={
            isListening
              ? undefined
              : {
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary-text)",
                }
          }
          title={
            isListening
              ? t("Stop recording", "Dừng ghi âm")
              : t("Speak in English", "Bấm để nói tiếng Anh")
          }
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          value={inputText}
          disabled={turnMutation.isPending}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              sendMessage(inputText);
            }
          }}
          placeholder={
            isListening
              ? t("Listening... speak English now", "Đang nghe... bạn hãy nói tiếng Anh")
              : t("Type or tap the mic to speak...", "Gõ tiếng Anh hoặc bấm nút Mic để nói...")
          }
          className="h-10 flex-1 rounded-xl border px-3.5 text-[14px] outline-none"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-subtle)",
          }}
        />

        <button
          type="button"
          disabled={!inputText.trim() || turnMutation.isPending}
          onClick={() => sendMessage(inputText)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold text-white disabled:opacity-45 shrink-0"
          style={{ backgroundColor: "var(--brand-primary-action)" }}
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">{t("Send", "Gửi")}</span>
        </button>
      </div>
    </div>
  );
}
