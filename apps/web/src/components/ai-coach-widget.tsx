"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AiCoachActionTab } from "@english-learning/contracts";
import {
  ArrowRight,
  Loader2,
  Send,
  X,
} from "lucide-react";

import { apiClient } from "@/lib/api";
import { LumaRobotAvatar } from "./luma-mascot";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggestedTab?: AiCoachActionTab | null;
  suggestedActionLabel?: string | null;
}

export interface ProactiveCoachAlert {
  id: string;
  bubbleText: string;
  message: string;
  suggestedTab?: AiCoachActionTab;
  suggestedActionLabel?: string;
}

interface AiCoachWidgetProps {
  t: (en: string, vi: string) => string;
  uiLanguage: "vi" | "en";
  onNavigate: (tab: AiCoachActionTab) => void;
  proactiveAlert?: ProactiveCoachAlert | null;
}

export function AiCoachWidget({
  t,
  uiLanguage,
  onNavigate,
  proactiveAlert,
}: AiCoachWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [unreadBubble, setUnreadBubble] = useState<string | null>(null);
  const pushedAlertIds = useRef<Set<string>>(new Set());
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        uiLanguage === "vi"
          ? "Chào bạn! Mình là Luma AI Coach. Mình nắm rõ streak, điểm yếu, từ vựng hay quên và toàn bộ chức năng trong app. Bạn muốn hỏi gì nào?"
          : "Hi! I'm Luma AI Coach. I know your streak, weak spots, due words, and every feature in Luma AI. How can I help?",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const welcomeText =
      uiLanguage === "vi"
        ? "Chào bạn! Mình là Luma AI Coach. Mình nắm rõ streak, điểm yếu, từ vựng hay quên và toàn bộ chức năng trong app. Bạn muốn hỏi gì nào?"
        : "Hi! I'm Luma AI Coach. I know your streak, weak spots, due words, and every feature in Luma AI. How can I help?";
    setMessages((prev) =>
      prev.map((m) => (m.id === "welcome" ? { ...m, content: welcomeText } : m)),
    );
  }, [uiLanguage]);

  useEffect(() => {
    if (proactiveAlert && !pushedAlertIds.current.has(proactiveAlert.id)) {
      pushedAlertIds.current.add(proactiveAlert.id);
      setMessages((prev) => [
        ...prev,
        {
          id: proactiveAlert.id,
          role: "assistant",
          content: proactiveAlert.message,
          suggestedTab: proactiveAlert.suggestedTab ?? null,
          suggestedActionLabel: proactiveAlert.suggestedActionLabel ?? null,
        },
      ]);
      if (!open) {
        setUnreadBubble(proactiveAlert.bubbleText);
      }
    }
  }, [proactiveAlert, open]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const quickPrompts = [
    t("What are my biggest weak spots?", "Mình đang yếu gì nhất?"),
    t("What should I review today?", "Hôm nay mình nên ôn gì?"),
    t("Check my streak & progress", "Streak & tiến độ của mình?"),
    t("What features does this app have?", "App có những chức năng nào?"),
  ];

  const sendMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || sending) return;

    const userMsg: ChatEntry = {
      id: `u-${Date.now()}`,
      role: "user",
      content: clean,
    };

    const nextHistory = messages
      .filter((m) => m.id !== "welcome")
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await apiClient.askAiCoach({
        message: clean,
        history: nextHistory,
        uiLanguage,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          suggestedTab: res.suggestedTab ?? null,
          suggestedActionLabel: res.suggestedActionLabel ?? null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : t("Sorry, I could not respond right now.", "Xin lỗi, hiện tại mình chưa phản hồi được."),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-40 flex flex-col items-end">
      {open && (
        <div
          className="mb-3 flex h-[480px] max-h-[calc(100dvh-10rem)] lg:max-h-[76vh] w-[calc(100vw-2rem)] max-w-[390px] sm:w-[390px] flex-col overflow-hidden rounded-3xl border shadow-2xl"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between border-b px-4 py-3"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary-text)",
                }}
              >
                <LumaRobotAvatar className="h-7 w-7" />
              </span>
              <div>
                <div className="text-sm font-bold leading-tight">Luma AI Coach</div>
                <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {t("Knows your stats & app guide", "Hiểu tiến độ & hướng dẫn học")}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl p-1.5 transition hover:opacity-80"
              style={{ color: "var(--text-muted)" }}
              title={t("Close", "Đóng")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto p-4 text-[13px]"
            style={{ backgroundColor: "var(--bg-canvas)" }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className="max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed"
                  style={
                    msg.role === "user"
                      ? {
                          backgroundColor: "var(--brand-primary-action)",
                          color: "#FFFFFF",
                        }
                      : {
                          backgroundColor: "var(--bg-surface)",
                          border: "1px solid var(--border-subtle)",
                          color: "var(--text-primary)",
                        }
                  }
                >
                  {msg.content}
                </div>

                {msg.role === "assistant" && msg.suggestedTab && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(msg.suggestedTab!);
                      setOpen(false);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition hover:opacity-90"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    <span>
                      {msg.suggestedActionLabel ||
                        t("Open section", "Mở mục này")}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{t("Analyzing your progress...", "Đang phân tích dữ liệu của bạn...")}</span>
              </div>
            )}
          </div>

          {/* Quick Suggestion Chips (Wrapped, no horizontal scrollbar) */}
          <div
            className="flex flex-wrap gap-1.5 border-t px-3 py-2.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(q)}
                className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:border-[var(--brand-primary)] disabled:opacity-50"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t px-3 py-2.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("Ask about your progress or app...", "Hỏi về điểm yếu, streak, bài nên ôn...")}
              className="h-9 flex-1 rounded-xl border px-3 text-[13px] outline-none"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white transition disabled:opacity-50"
              style={{ backgroundColor: "var(--brand-primary-action)" }}
              title={t("Send", "Gửi")}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Proactive Bubble Notification */}
      {!open && unreadBubble && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setUnreadBubble(null);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setUnreadBubble(null);
              setOpen(true);
            }
          }}
          className="mb-2 max-w-[230px] cursor-pointer rounded-2xl border px-3 py-2 text-xs font-semibold shadow-md transition hover:scale-[1.02]"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--brand-primary-action)",
            color: "var(--text-primary)",
          }}
        >
          {unreadBubble}
        </div>
      )}

      {/* Compact Floating AI Robot Mascot Button */}
      <button
        type="button"
        onClick={() => {
          setUnreadBubble(null);
          setOpen((v) => !v);
        }}
        className="relative inline-flex h-14 w-14 items-center justify-center rounded-full shadow-lg ring-2 ring-white/80 dark:ring-white/15 transition hover:scale-105 active:scale-95"
        style={{
          background: open
            ? "var(--brand-primary-action)"
            : "linear-gradient(135deg, var(--brand-primary-soft) 0%, rgba(255,255,255,0.92) 100%)",
          color: open ? "#FFFFFF" : "var(--brand-primary-text)",
        }}
        aria-label={t("Open AI Coach", "Mở trợ lý AI Luma")}
        title={t("Luma AI Coach", "Trợ lý AI Luma")}
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <LumaRobotAvatar className="h-10 w-10 drop-shadow-sm" />
            {unreadBubble ? (
              <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-rose-500 text-[9px] font-bold text-white dark:border-zinc-900">
                1
              </span>
            ) : (
              <span
                className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-zinc-900"
                style={{ backgroundColor: "var(--brand-primary)" }}
              />
            )}
          </>
        )}
      </button>
    </div>
  );
}
