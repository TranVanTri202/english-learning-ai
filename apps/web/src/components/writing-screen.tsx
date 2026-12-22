"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  PenTool,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import type {
  WritingEvaluationResultDto,
  WritingModeDto,
  WritingPromptsResponseDto,
} from "@english-learning/contracts";

type WritingPromptItem = WritingPromptsResponseDto["prompts"][number];
import { apiClient } from "@/lib/api";
import { playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { useGamificationStore } from "@/stores/gamification-store";
import { useUiStore } from "@/stores/ui-store";

interface WritingScreenProps {
  t: (en: string, vi: string) => string;
  onToast?: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
}

interface WritingLocalStats {
  essaysSubmitted: number;
  totalScore: number;
  totalWords: number;
}

const STATS_KEY = "luma_writing_stats_v1";

function loadStats(): WritingLocalStats {
  if (typeof window === "undefined") {
    return { essaysSubmitted: 0, totalScore: 0, totalWords: 0 };
  }
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return { essaysSubmitted: 0, totalScore: 0, totalWords: 0 };
    const parsed = JSON.parse(raw) as Partial<WritingLocalStats>;
    return {
      essaysSubmitted: parsed.essaysSubmitted ?? 0,
      totalScore: parsed.totalScore ?? 0,
      totalWords: parsed.totalWords ?? 0,
    };
  } catch {
    return { essaysSubmitted: 0, totalScore: 0, totalWords: 0 };
  }
}

function saveStats(stats: WritingLocalStats) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const MODE_META: Record<
  string,
  {
    emoji: string;
    guideVi: string;
    starterEn: string;
    lightBg: string;
    lightBorder: string;
    darkBg: string;
    darkBorder: string;
    accent: string;
  }
> = {
  SENTENCE_CONSTRUCTION: {
    emoji: "🧱",
    guideVi: "Tập đặt 2–3 câu tiếng Anh hoàn chỉnh với các từ vựng bạn đã lưu.",
    starterEn: "Every morning, I spend 15 minutes practicing English because...",
    lightBg: "linear-gradient(135deg, #eef1ff 0%, #f7f8ff 100%)",
    lightBorder: "#c5d0fa",
    darkBg: "linear-gradient(135deg, rgba(58, 72, 168, 0.30) 0%, rgba(24, 28, 44, 0.94) 100%)",
    darkBorder: "rgba(129, 140, 248, 0.32)",
    accent: "#5C5CE6",
  },
  SENTENCE_REWRITING: {
    emoji: "🔄",
    guideVi: "Diễn đạt lại một câu tiếng Anh theo cách nói tự nhiên hơn bằng từ của bạn.",
    starterEn: "In my own words, modern technology is transforming the way we...",
    lightBg: "linear-gradient(135deg, #ebf9f1 0%, #f6fdf9 100%)",
    lightBorder: "#b5e4c9",
    darkBg: "linear-gradient(135deg, rgba(16, 100, 74, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)",
    darkBorder: "rgba(52, 211, 153, 0.32)",
    accent: "#16A34A",
  },
  GUIDED_WRITING: {
    emoji: "🧭",
    guideVi: "Viết đoạn văn 4–6 câu theo dàn ý sẵn: ý chính → ví dụ cá nhân → bài học rút ra.",
    starterEn: "One topic I really care about is... For example, in my daily life...",
    lightBg: "linear-gradient(135deg, #fff8e6 0%, #fffdf5 100%)",
    lightBorder: "#f3d89b",
    darkBg: "linear-gradient(135deg, rgba(132, 86, 20, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)",
    darkBorder: "rgba(251, 191, 36, 0.32)",
    accent: "#D97706",
  },
  PARAGRAPH_TRANSLATION: {
    emoji: "🌐",
    guideVi: "Dịch một đoạn tiếng Việt ngắn sang tiếng Anh tự nhiên, AI chấm & sửa từng lỗi.",
    starterEn: "Practicing listening every day helps me improve my reflexes and...",
    lightBg: "linear-gradient(135deg, #f5edff 0%, #fbf8ff 100%)",
    lightBorder: "#dac2fa",
    darkBg: "linear-gradient(135deg, rgba(94, 52, 148, 0.30) 0%, rgba(24, 28, 44, 0.94) 100%)",
    darkBorder: "rgba(167, 139, 250, 0.32)",
    accent: "#7C3AED",
  },
  LESSON_SUMMARIZATION: {
    emoji: "📝",
    guideVi: "Tóm tắt ý chính của chủ đề bạn vừa học trong 3–5 câu ngắn gọn, súc tích.",
    starterEn: "The main takeaway from this topic is that...",
    lightBg: "linear-gradient(135deg, #fff1f2 0%, #fff8f9 100%)",
    lightBorder: "#fecdd3",
    darkBg: "linear-gradient(135deg, rgba(165, 38, 72, 0.26) 0%, rgba(24, 28, 44, 0.94) 100%)",
    darkBorder: "rgba(251, 113, 133, 0.32)",
    accent: "#E11D48",
  },
  FREE_WRITING: {
    emoji: "✍️",
    guideVi: "Viết tự do về bất kỳ chủ đề nào bạn thích hôm nay (nhật ký, email, chia sẻ...).",
    starterEn: "Today was a productive day. One thing I want to share is...",
    lightBg: "linear-gradient(135deg, #ecfeff 0%, #f5feff 100%)",
    lightBorder: "#a5f3fc",
    darkBg: "linear-gradient(135deg, rgba(14, 116, 144, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)",
    darkBorder: "rgba(34, 211, 238, 0.32)",
    accent: "#0891B2",
  },
  VOCABULARY_WRITING: {
    emoji: "🧩",
    guideVi: "Viết đoạn ngắn kết hợp các từ vựng bạn đang học để nhớ sâu theo ngữ cảnh.",
    starterEn: "Recently, I learned some useful words. Here is how I use them: ",
    lightBg: "linear-gradient(135deg, #fefce8 0%, #fefdf5 100%)",
    lightBorder: "#fde047",
    darkBg: "linear-gradient(135deg, rgba(133, 77, 14, 0.28) 0%, rgba(24, 28, 44, 0.94) 100%)",
    darkBorder: "rgba(250, 204, 21, 0.32)",
    accent: "#CA8A04",
  },
};

export function WritingScreen({ t, onToast, onFocusModeChange }: WritingScreenProps) {
  const darkMode = useUiStore((s) => s.darkMode);
  const { recordCorrect, recordWrong } = useGamificationStore();

  const [selectedPrompt, setSelectedPrompt] = useState<WritingPromptItem | null>(null);
  const [draft, setDraft] = useState("");
  const [evaluation, setEvaluation] = useState<WritingEvaluationResultDto | null>(null);
  const [stats, setStats] = useState<WritingLocalStats>({
    essaysSubmitted: 0,
    totalScore: 0,
    totalWords: 0,
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setStats(loadStats());
  }, []);

  useEffect(() => {
    onFocusModeChange?.(Boolean(selectedPrompt));
    return () => onFocusModeChange?.(false);
  }, [selectedPrompt, onFocusModeChange]);

  const promptsQuery = useQuery({
    queryKey: ["writing-prompts"],
    queryFn: () => apiClient.getWritingPrompts(),
  });

  const evaluateMutation = useMutation({
    mutationFn: () => {
      if (!selectedPrompt) throw new Error("No prompt selected");
      return apiClient.evaluateWriting({
        mode: selectedPrompt.mode as WritingModeDto,
        promptText: selectedPrompt.promptText,
        userText: draft.trim(),
        targetVocab: selectedPrompt.targetVocab,
      });
    },
    onSuccess: (res) => {
      setEvaluation(res);
      if (res.overallScore >= 60) {
        playSuccessSound(res.overallScore >= 80 ? "big" : "normal");
        recordCorrect({ baseXp: res.overallScore >= 80 ? 20 : 12 });
      } else {
        recordWrong();
      }
      const words = countWords(draft);
      setStats((prev) => {
        const next: WritingLocalStats = {
          essaysSubmitted: prev.essaysSubmitted + 1,
          totalScore: prev.totalScore + res.overallScore,
          totalWords: prev.totalWords + words,
        };
        saveStats(next);
        return next;
      });
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not evaluate writing right now", "AI tạm thời bận, bạn thử nộp lại sau nhé!"),
      );
    },
  });

  const prompts = promptsQuery.data?.prompts ?? [];
  const avgScore =
    stats.essaysSubmitted > 0 ? Math.round(stats.totalScore / stats.essaysSubmitted) : 0;

  const wordCount = useMemo(() => countWords(draft), [draft]);

  const openPrompt = (prompt: WritingPromptItem) => {
    setSelectedPrompt(prompt);
    setDraft("");
    setEvaluation(null);
    setCopied(false);
  };

  // =========================================================================
  // VIEW 2: INTERACTIVE WRITING STUDIO ROOM
  // =========================================================================
  if (selectedPrompt) {
    const targetWords = 60;
    const wordPct = Math.min(100, Math.round((wordCount / targetWords) * 100));

    return (
      <div className="mx-auto max-w-[960px] space-y-5 px-4 pt-4 pb-12 lg:px-0 lg:pt-1 page-enter">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedPrompt(null);
              setEvaluation(null);
            }}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition hover:opacity-85"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("Writing Topics", "Chủ đề Luyện viết")}</span>
          </button>

          <span
            className="rounded-full px-3 py-1 text-[11.5px] font-extrabold"
            style={{
              backgroundColor: "var(--brand-primary-soft)",
              color: "var(--brand-primary-text)",
            }}
          >
            {wordCount} {t("words", "từ")}
          </span>
        </div>

        {/* Prompt Card */}
        <div className="luma-card p-5 sm:p-6 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider" style={{ color: "var(--brand-primary)" }}>
                <span>{(MODE_META[selectedPrompt.mode] ?? MODE_META.FREE_WRITING!).emoji}</span>
                <span>{t(selectedPrompt.titleEn, selectedPrompt.titleVi)}</span>
              </div>
              <h1 className="text-[17px] sm:text-[19px] font-extrabold leading-snug">
                {selectedPrompt.promptText}
              </h1>
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                🇻🇳 {(MODE_META[selectedPrompt.mode] ?? MODE_META.FREE_WRITING!).guideVi}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                const starter = (MODE_META[selectedPrompt.mode] ?? MODE_META.FREE_WRITING!).starterEn;
                setDraft((prev) => (prev.trim() ? prev : starter));
              }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold"
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--brand-primary)" }} />
              <span>{t("Insert starter sentence", "💡 Gợi ý câu mở đầu")}</span>
            </button>
          </div>

          {selectedPrompt.targetVocab.length > 0 && (
            <div className="pt-2 border-t space-y-1.5" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="text-[11.5px] font-bold" style={{ color: "var(--text-muted)" }}>
                {t("Suggested vocabulary (tap to insert):", "Từ vựng gợi ý (chạm để chèn vào bài):")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedPrompt.targetVocab.map((word) => {
                  const used = draft.toLowerCase().includes(word.toLowerCase());
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() => setDraft((prev) => (prev ? `${prev.trimEnd()} ${word} ` : `${word} `))}
                      className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold border transition ${
                        used
                          ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-700 dark:text-emerald-300"
                          : ""
                      }`}
                      style={
                        used
                          ? undefined
                          : {
                              backgroundColor: "var(--bg-elevated)",
                              borderColor: "var(--border-subtle)",
                              color: "var(--text-primary)",
                            }
                      }
                    >
                      {used ? "✓ " : "+ "}
                      {word}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Writing Editor */}
        <div className="luma-card p-4 sm:p-6 space-y-3.5">
          <textarea
            rows={7}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t(
              "Write your English paragraph here (aim for 40–100 words)...",
              "Viết đoạn văn tiếng Anh của bạn tại đây (khuyến khích 40–100 từ)...",
            )}
            className="w-full rounded-2xl border p-4 text-[15px] leading-relaxed font-medium outline-none focus:border-[var(--brand-primary)] resize-y"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-[160px] max-w-xs">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--bg-elevated)" }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${wordPct}%`,
                    backgroundColor: wordCount >= 30 ? "#10B981" : "var(--brand-primary)",
                  }}
                />
              </div>
              <span className="text-[11.5px] font-bold shrink-0" style={{ color: "var(--text-muted)" }}>
                {wordCount}/{targetWords} {t("words", "từ")}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {draft.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft("");
                    setEvaluation(null);
                  }}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t("Clear", "Viết lại")}</span>
                </button>
              )}
              <button
                type="button"
                disabled={wordCount < 5 || evaluateMutation.isPending}
                onClick={() => evaluateMutation.mutate()}
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-extrabold shadow-sm disabled:opacity-50"
              >
                {evaluateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>
                  {evaluateMutation.isPending
                    ? t("AI is grading...", "AI đang chấm bài...")
                    : evaluation
                      ? t("Re-grade After Editing", "Chấm lại sau khi sửa")
                      : t("Submit for AI Grading", "Chấm bài & Sửa lỗi")}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* AI Evaluation Result */}
        {evaluation && (
          <div className="luma-card p-5 sm:p-6 space-y-5 page-enter">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl text-[18px] font-black text-white shadow-sm"
                  style={{
                    backgroundColor:
                      evaluation.overallScore >= 80
                        ? "#10B981"
                        : evaluation.overallScore >= 60
                          ? "#F59E0B"
                          : "#EF4444",
                  }}
                >
                  {evaluation.overallScore}
                </div>
                <div>
                  <div className="text-[15.5px] font-extrabold">
                    {evaluation.overallScore >= 80
                      ? t("Excellent writing! 🎉", "Bài viết rất tốt! 🎉")
                      : evaluation.overallScore >= 60
                        ? t("Good effort! Keep polishing", "Khá ổn! Xem gợi ý để tự nhiên hơn nhé")
                        : t("Nice start! Review the fixes below", "Khởi đầu tốt! Xem các lỗi sửa bên dưới")}
                  </div>
                  <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                    {evaluation.feedbackVi}
                  </p>
                </div>
              </div>
            </div>

            {/* Improved Natural Version */}
            <div
              className="rounded-2xl border p-4 space-y-2"
              style={{
                backgroundColor: darkMode ? "rgba(16, 185, 129, 0.12)" : "#ECFDF5",
                borderColor: darkMode ? "rgba(52, 211, 153, 0.3)" : "#A7F3D0",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                  <span>{t("Natural Improved Version", "Bản viết lại chuẩn tự nhiên")}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakText(evaluation.improvedVersion)}
                    className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10 text-emerald-700 dark:text-emerald-300"
                    title={t("Listen", "Nghe mẫu")}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(evaluation.improvedVersion);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10 text-emerald-700 dark:text-emerald-300"
                    title={t("Copy", "Sao chép")}
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <p className="text-[14px] leading-relaxed font-semibold" style={{ color: "var(--text-primary)" }}>
                {evaluation.improvedVersion}
              </p>
            </div>

            {/* Mistakes Breakdown */}
            {evaluation.mistakes.length > 0 && (
              <div className="space-y-2">
                <div className="text-[13px] font-extrabold">
                  {t("Corrections & Explanations", "Chi tiết lỗi cần sửa")} ({evaluation.mistakes.length})
                </div>
                <div className="space-y-2">
                  {evaluation.mistakes.map((m, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border p-3.5 space-y-1 text-[13px]"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-2 font-bold">
                        <span className="line-through text-rose-500">{m.originalText}</span>
                        <span>→</span>
                        <span className="text-emerald-600 dark:text-emerald-300">{m.correction}</span>
                      </div>
                      <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                        {m.explanationVi}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: SMART WRITING HUB (PANDA STUDIO)
  // =========================================================================
  return (
    <div className="space-y-4 sm:space-y-5 pb-10 page-enter">
      {/* ROW 1: HERO BANNER + PROGRESS CARD */}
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
              <PenTool className="h-3.5 w-3.5" />
              <span>{t("SMART WRITING STUDIO", "LUYỆN VIẾT THÔNG MINH")}</span>
            </span>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <h1 className="text-[20px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
                  {t(
                    "Write Paragraphs & Emails with Instant AI Coaching",
                    "Luyện viết đoạn văn & Email có AI sửa lỗi chi tiết",
                  )}
                </h1>
                <p className="text-[12.5px] sm:text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {t(
                    "Practice daily journals, opinion paragraphs, and work emails — get instant scores, corrections, and natural rewrites.",
                    "Viết nhật ký, đoạn quan điểm hay email công việc — AI chấm điểm, chỉ rõ từng lỗi sai và viết lại bản tự nhiên như người bản xứ.",
                  )}
                </p>
              </div>
              <img
                src="/illustrations/panda/panda-study.png"
                alt="Luma Panda Writing"
                className="sm:hidden h-24 w-24 shrink-0 object-contain drop-shadow-sm select-none pointer-events-none"
              />
            </div>

            {prompts[0] && (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => openPrompt(prompts[0]!)}
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-bold shadow-sm transition hover:opacity-95"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>{t("Start Writing Now", "Bắt đầu viết ngay")}</span>
                </button>
              </div>
            )}
          </div>

          <div className="hidden sm:flex relative shrink-0 items-end justify-end self-end -mb-3 -mr-1 select-none pointer-events-none">
            <img
              src="/illustrations/panda/panda-study.png"
              alt="Luma Panda Writing"
              className="h-40 w-40 lg:h-44 lg:w-44 object-contain drop-shadow-md"
            />
          </div>
        </section>

        {/* Writing Progress Card */}
        <section className="luma-card lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
              <BarChart3 className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
              <span>{t("Writing Progress", "Tiến độ luyện viết")}</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-[13.5px]">
                  <span className="text-[16px] font-extrabold">{stats.essaysSubmitted}/5</span>{" "}
                  <span style={{ color: "var(--text-secondary)" }}>
                    {t("weekly essays", "bài viết tuần này")}
                  </span>
                </div>
                <span className="text-[13px] font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                  {Math.min(100, Math.round((stats.essaysSubmitted / 5) * 100))}%
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--bg-elevated)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.round((stats.essaysSubmitted / 5) * 100))}%`,
                    backgroundColor: "var(--brand-primary)",
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="rounded-xl p-2.5 text-center border bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{stats.essaysSubmitted}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Essays", "Bài viết")}
              </div>
            </div>

            <div className="rounded-xl p-2.5 text-center border bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold text-indigo-700 dark:text-indigo-300">
                <FileText className="h-4 w-4" />
                <span>{stats.totalWords}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Words", "Tổng từ")}
              </div>
            </div>

            <div className="rounded-xl p-2.5 text-center border bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/25">
              <div className="inline-flex items-center justify-center gap-1 text-[15px] font-extrabold text-amber-700 dark:text-amber-300">
                <Award className="h-4 w-4" />
                <span>{avgScore > 0 ? avgScore : "—"}</span>
              </div>
              <div className="text-[11px] mt-1 font-medium" style={{ color: "var(--text-secondary)" }}>
                {t("Avg Score", "Điểm TB")}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* WRITING PROMPTS GRID */}
      {promptsQuery.isLoading ? (
        <div className="luma-card p-10 flex items-center justify-center gap-2 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{t("Loading writing topics...", "Đang tải chủ đề luyện viết...")}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {prompts.map((prompt, idx) => {
            const meta = MODE_META[prompt.mode] ?? MODE_META.FREE_WRITING!;
            const isOrphanLast = idx === prompts.length - 1 && prompts.length % 3 === 1;
            return (
              <div
                key={prompt.mode}
                onClick={() => openPrompt(prompt)}
                className={`rounded-[20px] border-[1.5px] p-4 sm:p-5 flex flex-col justify-between gap-3.5 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  isOrphanLast ? "sm:col-span-2 lg:col-span-3" : ""
                }`}
                style={{
                  background: darkMode ? meta.darkBg : meta.lightBg,
                  borderColor: darkMode ? meta.darkBorder : meta.lightBorder,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[20px]">{meta.emoji}</span>
                    <span
                      className="rounded-md px-2 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap"
                      style={{ backgroundColor: `${meta.accent}20`, color: meta.accent }}
                    >
                      {t("AI Graded", "AI chấm bài")}
                    </span>
                  </div>
                  <h3 className="text-[16px] font-extrabold leading-snug">
                    {t(prompt.titleEn, prompt.titleVi)}
                  </h3>
                  <p className="text-[12.5px] leading-relaxed line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                    {meta.guideVi}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openPrompt(prompt);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-bold text-white shadow-xs transition hover:brightness-105"
                  style={{ backgroundColor: meta.accent }}
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>{t("Write now", "Viết bài ngay")}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
