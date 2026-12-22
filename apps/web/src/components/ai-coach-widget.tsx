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
  hidden?: boolean;
  onHide?: () => void;
  forceOpenSignal?: number;
}

export function AiCoachWidget({
  t,
  uiLanguage,
  onNavigate,
  proactiveAlert,
  hidden = false,
  onHide,
  forceOpenSignal = 0,
}: AiCoachWidgetProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ right: number; bottom: number } | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origRight: number;
    origBottom: number;
    moved: boolean;
  } | null>(null);

  const prevSignalRef = useRef(forceOpenSignal);
  useEffect(() => {
    if (forceOpenSignal > prevSignalRef.current) {
      setOpen(true);
    }
    prevSignalRef.current = forceOpenSignal;
  }, [forceOpenSignal]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem("luma_ai_coach_pos");
      if (saved) {
        const parsed = JSON.parse(saved) as { right?: number; bottom?: number };
        if (typeof parsed.right === "number" && typeof parsed.bottom === "number") {
          setPos({ right: parsed.right, bottom: parsed.bottom });
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (open) return;
    const isDesktop = window.innerWidth >= 1024;
    const curRight = pos?.right ?? (isDesktop ? 20 : 16);
    const curBottom = pos?.bottom ?? (isDesktop ? 20 : 80);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origRight: curRight,
      origBottom: curBottom,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 6) {
      d.moved = true;
    }
    if (!d.moved) return;
    const nextRight = Math.max(8, Math.min(window.innerWidth - 68, d.origRight - dx));
    const nextBottom = Math.max(12, Math.min(window.innerHeight - 76, d.origBottom - dy));
    setPos({ right: Math.round(nextRight), bottom: Math.round(nextBottom) });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (d?.moved && pos) {
      try {
        window.localStorage.setItem("luma_ai_coach_pos", JSON.stringify(pos));
      } catch {
        // ignore
      }
      return;
    }
    setUnreadBubble(null);
    setOpen((v) => !v);
  };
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

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === "welcome"
          ? {
              ...m,
              content:
                uiLanguage === "vi"
                  ? "Chào bạn! Mình là Luma AI Coach. Mình nắm rõ streak, điểm yếu, từ vựng hay quên và toàn bộ chức năng trong app. Bạn muốn hỏi gì nào?"
                  : "Hi! I'm Luma AI Coach. I know your streak, weak spots, due words, and every feature in Luma AI. How can I help?",
            }
          : m,
      ),
    );
  }, [uiLanguage]);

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
        window.setTimeout(() => {
          setUnreadBubble((curr) => (curr === proactiveAlert.bubbleText ? null : curr));
        }, 6000);
      }
    }
  }, [proactiveAlert, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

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

  if (hidden && !open) return null;

  return (
    <div
      className={`fixed z-40 flex flex-col items-end ${
        open || !pos ? "bottom-20 right-4 lg:bottom-5 lg:right-5" : ""
      }`}
      style={!open && pos ? { right: pos.right, bottom: pos.bottom } : undefined}
    >
      {open && (
        <div
          role="dialog"
          aria-label="Luma AI Coach"
          className="mb-3 flex h-[460px] max-h-[calc(100dvh-11.5rem)] lg:max-h-[76vh] w-[calc(100vw-2rem)] max-w-[390px] sm:w-[390px] flex-col overflow-hidden rounded-3xl border shadow-2xl"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {/* Header */}
          <div
            className="flex shrink-0 items-center justify-between border-b px-4 py-3"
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
            <div className="flex items-center gap-1">
              {onHide && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onHide();
                  }}
                  className="rounded-xl px-2 py-1 text-[11px] font-semibold transition hover:opacity-80"
                  style={{ color: "var(--text-muted)" }}
                  title={t("Hide floating button", "Ẩn nút nổi (mở lại trong menu Avatar)")}
                >
                  {t("Hide", "Ẩn nút")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl transition hover:opacity-80"
                style={{ color: "var(--text-muted)" }}
                title={t("Close", "Đóng")}
                aria-label={t("Close", "Đóng")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto px-4 pt-5 pb-4 text-[13px]"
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
                  {msg.content.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
                    part.startsWith("**") && part.endsWith("**") ? (
                      <strong key={idx} className="font-bold">
                        {part.slice(2, -2)}
                      </strong>
                    ) : (
                      <span key={idx}>{part}</span>
                    ),
                  )}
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
          className="relative mb-2 max-w-[240px] rounded-2xl border pl-3 pr-7 py-2 text-xs font-semibold shadow-md transition hover:scale-[1.01]"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--brand-primary-action)",
            color: "var(--text-primary)",
          }}
        >
          <div
            role="button"
            tabIndex={0}
            className="cursor-pointer"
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
          >
            {unreadBubble}
          </div>
          <button
            type="button"
            aria-label={t("Dismiss", "Đóng")}
            onClick={(e) => {
              e.stopPropagation();
              setUnreadBubble(null);
            }}
            className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full flex items-center justify-center opacity-60 hover:opacity-100"
            style={{ color: "var(--text-muted)" }}
          >
            ×
          </button>
        </div>
      )}

      {/* Compact Draggable Floating AI Robot Mascot Button + Quick Hide × */}
      <div className="relative group">
        {!open && onHide && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onHide();
            }}
            className="absolute -left-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border bg-white/95 text-slate-600 shadow-sm transition hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            aria-label={t("Hide AI Coach button", "Ẩn nút trợ lý AI")}
            title={t("Hide AI button (reopen from profile menu)", "Ẩn nút AI (mở lại ở menu Avatar)")}
          >
            <X className="h-3 w-3" />
          </button>
        )}
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onClick={(e) => {
            if (open) {
              e.preventDefault();
              setOpen(false);
            }
          }}
          className="relative inline-flex h-12 w-12 sm:h-14 sm:w-14 touch-none select-none cursor-grab active:cursor-grabbing items-center justify-center rounded-full shadow-lg ring-2 ring-white/80 dark:ring-white/15 transition hover:scale-105 active:scale-95"
          style={{
            background: open
              ? "var(--brand-primary-action)"
              : "linear-gradient(135deg, var(--brand-primary-soft) 0%, rgba(255,255,255,0.92) 100%)",
            color: open ? "#FFFFFF" : "var(--brand-primary-text)",
          }}
          aria-label={t("Open AI Coach", "Mở trợ lý AI Luma (kéo để di chuyển)")}
          title={t("Luma AI Coach (drag to move)", "Trợ lý AI Luma (kéo để di chuyển)")}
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
    </div>
  );
}
