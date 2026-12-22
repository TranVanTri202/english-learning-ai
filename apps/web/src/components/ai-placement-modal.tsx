"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Sparkles, Target, Volume2, X } from "lucide-react";
import type { CefrLevel } from "@english-learning/contracts";
import {
  useCoachStore,
  type CoachGoal,
  type CoachTabTarget,
} from "@/stores/coach-store";
import { playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";

interface AiPlacementModalProps {
  t: (en: string, vi: string) => string;
  dueReviewCount: number;
  onClose: () => void;
  onComplete?: () => void;
}

interface DiagnosticQuestion {
  id: string;
  skill: CoachTabTarget;
  levelWeight: number;
  prompt: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
}

const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  {
    id: "dq-1",
    skill: "grammar",
    levelWeight: 1,
    prompt: "She _____ to work by bus every morning.",
    options: ["go", "goes", "is going", "went"],
    correctIndex: 1,
  },
  {
    id: "dq-2",
    skill: "grammar",
    levelWeight: 2,
    prompt: "I _____ in Ho Chi Minh City since 2021.",
    options: ["live", "lived", "have lived", "am living"],
    correctIndex: 2,
  },
  {
    id: "dq-3",
    skill: "vocabulary",
    levelWeight: 1,
    prompt: "Which word means 'rất bận rộn / kín lịch'?",
    options: ["hectic", "quiet", "cheap", "polite"],
    correctIndex: 0,
  },
  {
    id: "dq-4",
    skill: "listening",
    levelWeight: 2,
    prompt: "Bấm loa nghe câu ngắn rồi chọn ý đúng nhất:",
    audioText: "Could we reschedule our meeting to Thursday afternoon? I'm fully booked tomorrow.",
    options: [
      "Người nói muốn dời lịch họp sang chiều thứ Năm.",
      "Người nói muốn hủy hẳn cuộc họp tuần này.",
      "Người nói rảnh cả ngày mai để họp.",
    ],
    correctIndex: 0,
  },
  {
    id: "dq-5",
    skill: "reading",
    levelWeight: 2,
    prompt: "'Despite the heavy rain, the outdoor concert continued.' — What happened?",
    options: [
      "The concert was canceled.",
      "The concert still took place even though it rained.",
      "It didn't rain at all.",
    ],
    correctIndex: 1,
  },
  {
    id: "dq-6",
    skill: "translation",
    levelWeight: 2,
    prompt: "Cách nói tự nhiên nhất cho 'Bạn đã ăn trưa chưa?'",
    options: [
      "Did you eat lunch yet?",
      "Have you had lunch yet?",
      "Are you eating lunch yesterday?",
    ],
    correctIndex: 1,
  },
];

const GOALS: Array<{ id: CoachGoal; emoji: string; titleVi: string; descVi: string }> = [
  {
    id: "foundation",
    emoji: "🌱",
    titleVi: "Lấy lại gốc (A1–A2)",
    descVi: "Củng cố từ vựng, 12 thì và phản xạ nói cơ bản.",
  },
  {
    id: "work_speaking",
    emoji: "💼",
    titleVi: "Giao tiếp & Công việc (A2–B2)",
    descVi: "Tập trung gọi Live song ngữ, tình huống thực tế và dịch câu.",
  },
  {
    id: "toeic",
    emoji: "🏆",
    titleVi: "Luyện thi TOEIC (A2–C1)",
    descVi: "Tăng điểm nhanh đủ 7 Part, ngữ pháp & từ vựng TOEIC.",
  },
  {
    id: "reading_tech",
    emoji: "📰",
    titleVi: "Đọc báo & Tài liệu (B1–C1)",
    descVi: "Đọc tin tức hằng ngày, mở rộng từ vựng chuyên ngành.",
  },
];

export function AiPlacementModal({
  t,
  dueReviewCount,
  onClose,
  onComplete,
}: AiPlacementModalProps) {
  const completePlacement = useCoachStore((s) => s.completePlacement);
  const [step, setStep] = useState<"goal" | "quiz" | "result">("goal");
  const [selectedGoal, setSelectedGoal] = useState<CoachGoal>("foundation");
  const [selectedTarget, setSelectedTarget] = useState<CefrLevel>("B2");
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [resultSummary, setResultSummary] = useState<{
    level: CefrLevel;
    weakSkills: CoachTabTarget[];
    correct: number;
  } | null>(null);

  const handleSelectOption = (optIdx: number) => {
    const q = DIAGNOSTIC_QUESTIONS[qIdx];
    if (!q) return;
    const nextAnswers = { ...answers, [q.id]: optIdx };
    setAnswers(nextAnswers);

    if (qIdx < DIAGNOSTIC_QUESTIONS.length - 1) {
      setQIdx((i) => i + 1);
    } else {
      // Compute CEFR level & weak skills deterministically
      let score = 0;
      const wrongSkills: CoachTabTarget[] = [];
      for (const item of DIAGNOSTIC_QUESTIONS) {
        if (nextAnswers[item.id] === item.correctIndex) {
          score += 1;
        } else if (!wrongSkills.includes(item.skill)) {
          wrongSkills.push(item.skill);
        }
      }
      const level: CefrLevel =
        score <= 2 ? "A1" : score <= 3 ? "A2" : score <= 5 ? "B1" : "B2";
      const weakSkills: CoachTabTarget[] =
        wrongSkills.length > 0 ? wrongSkills.slice(0, 2) : ["speaking", "reading"];

      completePlacement({
        goal: selectedGoal,
        assessedLevel: level,
        targetLevel: selectedTarget,
        weakSkills,
        dueReviewCount,
      });
      setResultSummary({ level, weakSkills, correct: score });
      playSuccessSound("big");
      setStep("result");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-5"
        style={{
          backgroundColor: "var(--bg-surface-strong)",
          borderColor: "var(--border-subtle)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/illustrations/panda/panda-study.png"
              alt="Luma Coach"
              className="h-11 w-11 object-contain"
            />
            <div>
              <h3 className="text-[16.5px] font-extrabold leading-tight">
                {step === "goal"
                  ? t("AI 1-on-1 Study Coach Setup", "Thiết lập Gia sư AI Kèm 1-1")
                  : step === "quiz"
                    ? t("Quick 2-Min Skill Check", "Chẩn đoán nhanh điểm yếu (6 câu)")
                    : t("Your Personal AI Roadmap Ready!", "Lộ trình AI dành riêng cho bạn!")}
              </h3>
              <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                {step === "goal"
                  ? t("Tell Luma your goal so it can guide you every day.", "Chọn mục tiêu để Luma theo kèm bạn từng bước mỗi ngày.")
                  : step === "quiz"
                    ? `${t("Question", "Câu")} ${qIdx + 1} / ${DIAGNOSTIC_QUESTIONS.length}`
                    : t("Luma will stay with you on every screen.", "Luma sẽ luôn đồng hành trên màn hình để bạn không lạc lối.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === "goal" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {GOALS.map((g) => {
                const active = selectedGoal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGoal(g.id)}
                    className="rounded-2xl border-[1.5px] p-3.5 text-left space-y-1 transition"
                    style={{
                      backgroundColor: active ? "var(--brand-primary-soft)" : "var(--bg-elevated)",
                      borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                    }}
                  >
                    <div className="text-[14px] font-extrabold">
                      {g.emoji} {g.titleVi}
                    </div>
                    <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {g.descVi}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                {t("Target CEFR Level (your roadmap destination)", "Trình độ mục tiêu đầu ra (đích đến lộ trình)")}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(["A2", "B1", "B2", "C1"] as const).map((lvl) => {
                  const active = selectedTarget === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedTarget(lvl)}
                      className="rounded-xl border py-2 text-[12.5px] font-extrabold transition"
                      style={{
                        backgroundColor: active ? "var(--brand-primary)" : "var(--bg-elevated)",
                        borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                        color: active ? "#FFFFFF" : "var(--text-primary)",
                      }}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep("quiz")}
              className="btn-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-extrabold"
            >
              <span>{t("Start 6-Question Check →", "Làm 6 câu chẩn đoán nhanh →")}</span>
            </button>
          </div>
        )}

        {step === "quiz" && DIAGNOSTIC_QUESTIONS[qIdx] && (
          <div className="space-y-4">
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: "var(--bg-elevated)" }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.round(((qIdx + 1) / DIAGNOSTIC_QUESTIONS.length) * 100)}%`,
                  backgroundColor: "var(--brand-primary)",
                }}
              />
            </div>

            <div
              className="rounded-2xl border p-4 text-[15px] font-extrabold leading-relaxed space-y-3"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div>{DIAGNOSTIC_QUESTIONS[qIdx]!.prompt}</div>
              {DIAGNOSTIC_QUESTIONS[qIdx]!.audioText && (
                <button
                  type="button"
                  onClick={() => speakText(DIAGNOSTIC_QUESTIONS[qIdx]!.audioText!, 0.95)}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-extrabold text-white shadow-xs transition hover:brightness-105"
                  style={{ backgroundColor: "var(--brand-primary-action)" }}
                >
                  <Volume2 className="h-4 w-4" />
                  <span>{t("Play Audio Sentence", "Bấm nghe câu mẫu")}</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              {DIAGNOSTIC_QUESTIONS[qIdx]!.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  className="w-full flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[13.5px] font-bold transition hover:border-[var(--brand-primary)]"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "result" && resultSummary && (
          <div className="space-y-4 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-[13px] font-extrabold text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {t("Estimated Level:", "Trình độ hiện tại:")} {resultSummary.level} ({resultSummary.correct}/6)
              </span>
            </div>

            <div
              className="rounded-2xl border p-4 text-left space-y-2"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center gap-1.5 text-[13px] font-extrabold">
                <Target className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                <span>{t("AI Coach Focus Plan", "Luma đã thiết kế lộ trình 3 chặng cho hôm nay:")}</span>
              </div>
              <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Follow the AI Coach bar at the top of your screen — Luma will guide you step-by-step and level you up automatically.",
                  "Thanh Gia sư AI sẽ luôn đi theo bạn ở đầu mỗi màn hình, nhắc đúng chặng đang học để bạn tiến bộ đều đặn mà không bao giờ lạc lối.",
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onComplete?.();
                onClose();
              }}
              className="btn-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-extrabold"
            >
              <Sparkles className="h-4 w-4" />
              <span>{t("Start Learning with AI Coach", "Bắt đầu học cùng Gia sư AI")}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
