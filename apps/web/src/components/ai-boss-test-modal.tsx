"use client";

import { useState } from "react";
import { Award, CheckCircle2, RotateCcw, Sparkles, X, XCircle } from "lucide-react";
import type { CefrLevel } from "@english-learning/contracts";
import { useCoachStore } from "@/stores/coach-store";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";

interface AiBossTestModalProps {
  t: (en: string, vi: string) => string;
  targetLevel: CefrLevel;
  onClose: () => void;
  onPassed?: (newLevel: CefrLevel) => void;
}

interface BossQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explainVi: string;
}

const BOSS_BANKS: Record<CefrLevel, BossQuestion[]> = {
  A1: [
    {
      id: "b-a1-1",
      prompt: "I _____ a student.",
      options: ["am", "is", "are", "be"],
      correctIndex: 0,
      explainVi: "Chủ ngữ 'I' đi với động từ to-be 'am'.",
    },
    {
      id: "b-a1-2",
      prompt: "She _____ coffee every morning.",
      options: ["drink", "drinks", "drinking", "drank"],
      correctIndex: 1,
      explainVi: "Thì hiện tại đơn với ngôi thứ 3 số ít (She) thêm '-s'.",
    },
    {
      id: "b-a1-3",
      prompt: "Choose the opposite of 'expensive':",
      options: ["fast", "cheap", "tall", "loud"],
      correctIndex: 1,
      explainVi: "'expensive' (đắt) trái nghĩa với 'cheap' (rẻ).",
    },
    {
      id: "b-a1-4",
      prompt: "There _____ two books on the desk.",
      options: ["is", "are", "am", "be"],
      correctIndex: 1,
      explainVi: "Danh từ số nhiều 'two books' dùng 'There are'.",
    },
    {
      id: "b-a1-5",
      prompt: "Cách hỏi 'Bạn khỏe không?' tự nhiên:",
      options: ["How are you?", "What are you?", "Who are you?", "Where are you?"],
      correctIndex: 0,
      explainVi: "'How are you?' dùng để hỏi thăm sức khỏe.",
    },
  ],
  A2: [
    {
      id: "b-a2-1",
      prompt: "Yesterday, we _____ to the cinema together.",
      options: ["go", "went", "gone", "going"],
      correctIndex: 1,
      explainVi: "'Yesterday' là dấu hiệu quá khứ đơn → dùng 'went'.",
    },
    {
      id: "b-a2-2",
      prompt: "I would like _____ iced coffee, please.",
      options: ["a", "an", "the", "some of"],
      correctIndex: 1,
      explainVi: "Trước nguyên âm 'i' (iced) dùng mạo từ 'an'.",
    },
    {
      id: "b-a2-3",
      prompt: "This laptop is _____ than my old one.",
      options: ["fast", "more fast", "faster", "fastest"],
      correctIndex: 2,
      explainVi: "So sánh hơn của tính từ ngắn 'fast' là 'faster'.",
    },
    {
      id: "b-a2-4",
      prompt: "What does 'commute' mean?",
      options: ["Đi làm hằng ngày", "Nấu ăn tối", "Mua sắm online", "Tập thể dục"],
      correctIndex: 0,
      explainVi: "'commute' là di chuyển qua lại giữa nhà và nơi làm việc.",
    },
    {
      id: "b-a2-5",
      prompt: "She is looking forward to _____ you soon.",
      options: ["see", "seeing", "saw", "seen"],
      correctIndex: 1,
      explainVi: "Cấu trúc 'look forward to + V-ing'.",
    },
  ],
  B1: [
    {
      id: "b-b1-1",
      prompt: "I _____ in this company for three years.",
      options: ["work", "worked", "have worked", "am working"],
      correctIndex: 2,
      explainVi: "'for three years' diễn tả hành động kéo dài tới hiện tại → Hiện tại hoàn thành.",
    },
    {
      id: "b-b1-2",
      prompt: "If it _____ tomorrow, we will stay at home.",
      options: ["rain", "rains", "rained", "will rain"],
      correctIndex: 1,
      explainVi: "Câu điều kiện loại 1: If + Hiện tại đơn, S + will + V.",
    },
    {
      id: "b-b1-3",
      prompt: "The report must _____ before 5 PM today.",
      options: ["finish", "finished", "be finished", "finishing"],
      correctIndex: 2,
      explainVi: "Câu bị động với động từ khuyết thiếu: must + be + V3/ed.",
    },
    {
      id: "b-b1-4",
      prompt: "Which word is closest in meaning to 'deadline'?",
      options: ["Hạn chót", "Lịch nghỉ phép", "Mức lương", "Hợp đồng"],
      correctIndex: 0,
      explainVi: "'deadline' là hạn chót phải hoàn thành công việc.",
    },
    {
      id: "b-b1-5",
      prompt: "_____ being tired, he still finished his workout.",
      options: ["Although", "Despite", "Because", "However"],
      correctIndex: 1,
      explainVi: "Sau 'Despite' là V-ing hoặc cụm danh từ ('being tired').",
    },
  ],
  B2: [
    {
      id: "b-b2-1",
      prompt: "By the time we arrived at the airport, the flight _____.",
      options: ["already left", "has already left", "had already departed", "was departing"],
      correctIndex: 2,
      explainVi: "Hành động xảy ra trước một mốc quá khứ ('By the time + V2') → Quá khứ hoàn thành.",
    },
    {
      id: "b-b2-2",
      prompt: "If I _____ you, I would negotiate the salary before signing.",
      options: ["am", "was", "were", "had been"],
      correctIndex: 2,
      explainVi: "Câu điều kiện loại 2 giả định trái hiện tại dùng 'were' cho mọi ngôi.",
    },
    {
      id: "b-b2-3",
      prompt: "The new policy aims to _____ operational costs by 20%.",
      options: ["curb", "inflate", "neglect", "postpone"],
      correctIndex: 0,
      explainVi: "'curb costs' (B2/C1) nghĩa là cắt giảm / kiềm chế chi phí.",
    },
    {
      id: "b-b2-4",
      prompt: "Not only _____ the project on time, but she also exceeded expectations.",
      options: ["she finished", "did she finish", "she did finish", "finished she"],
      correctIndex: 1,
      explainVi: "Đảo ngữ với 'Not only' đầu câu: Not only + trợ động từ + S + V.",
    },
    {
      id: "b-b2-5",
      prompt: "I'd rather you _____ anyone about this plan yet.",
      options: ["don't tell", "didn't tell", "won't tell", "not tell"],
      correctIndex: 1,
      explainVi: "Cấu trúc 'would rather + S + V2/ed' khi muốn người khác làm/không làm gì ở hiện tại.",
    },
  ],
  C1: [
    {
      id: "b-c1-1",
      prompt: "Had we known about the delay earlier, we _____ alternative arrangements.",
      options: ["would make", "will have made", "would have made", "made"],
      correctIndex: 2,
      explainVi: "Đảo ngữ điều kiện loại 3: Had + S + V3, S + would have + V3.",
    },
    {
      id: "b-c1-2",
      prompt: "Her argument was so _____ that even the skeptics were convinced.",
      options: ["compelling", "ambiguous", "trivial", "redundant"],
      correctIndex: 0,
      explainVi: "'compelling' (thuyết phục mạnh mẽ) phù hợp với ngữ cảnh.",
    },
    {
      id: "b-c1-3",
      prompt: "The committee recommended that the proposal _____ immediately.",
      options: ["is revised", "be revised", "was revised", "revises"],
      correctIndex: 1,
      explainVi: "Thức giả định (Subjunctive) sau 'recommend that + S + (should) + V nguyên mẫu'.",
    },
    {
      id: "b-c1-4",
      prompt: "Little _____ that the startup would become a global leader within five years.",
      options: ["they knew", "did they know", "they did know", "had they know"],
      correctIndex: 1,
      explainVi: "Đảo ngữ với trạng từ phủ định 'Little' ở đầu câu.",
    },
    {
      id: "b-c1-5",
      prompt: "The findings are largely _____ with previous studies on sleep deprivation.",
      options: ["consistent", "reluctant", "indifferent", "prone"],
      correctIndex: 0,
      explainVi: "'consistent with' = nhất quán / phù hợp với.",
    },
  ],
  C2: [
    {
      id: "b-c2-1",
      prompt: "His remarks were deliberately _____ to avoid committing to either side.",
      options: ["equivocal", "lucid", "forthright", "candid"],
      correctIndex: 0,
      explainVi: "'equivocal' (nước đôi, mập mờ) khớp với 'avoid committing'.",
    },
    {
      id: "b-c2-2",
      prompt: "Scarcely _____ the announcement when the stock price surged.",
      options: ["had they made", "they had made", "did they made", "were they making"],
      correctIndex: 0,
      explainVi: "Cấu trúc đảo ngữ 'Scarcely + had + S + V3 + when + S + V2'.",
    },
    {
      id: "b-c2-3",
      prompt: "The treaty was hailed as a _____ moment in diplomatic history.",
      options: ["watershed", "fleeting", "perfunctory", "lackluster"],
      correctIndex: 0,
      explainVi: "'watershed moment' = bước ngoặt lịch sử.",
    },
    {
      id: "b-c2-4",
      prompt: "Be that as it _____, we cannot overlook the long-term implications.",
      options: ["is", "may", "might be", "will"],
      correctIndex: 1,
      explainVi: "Thành ngữ C2 chuẩn: 'Be that as it may' (Dù vậy đi nữa).",
    },
    {
      id: "b-c2-5",
      prompt: "The author's _____ prose makes even complex philosophy accessible.",
      options: ["pellucid", "opaque", "convoluted", "turgid"],
      correctIndex: 0,
      explainVi: "'pellucid' (trong sáng, dễ hiểu) đối lập với opaque/convoluted.",
    },
  ],
};

export function AiBossTestModal({
  t,
  targetLevel,
  onClose,
  onPassed,
}: AiBossTestModalProps) {
  const completeBossLevelUp = useCoachStore((s) => s.completeBossLevelUp);
  const questions = BOSS_BANKS[targetLevel] ?? BOSS_BANKS.B1;
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const current = questions[qIdx]!;
  const passed = score >= 4;

  const handleChoose = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    const isRight = optIdx === current.correctIndex;
    if (isRight) {
      setScore((s) => s + 1);
      playSuccessSound();
    } else {
      playErrorSound();
    }
  };

  const handleNext = () => {
    if (qIdx < questions.length - 1) {
      setQIdx((i) => i + 1);
      setSelected(null);
    } else {
      const finalPassed = score >= 4;
      setFinished(true);
      if (finalPassed) {
        const upgraded = completeBossLevelUp();
        playSuccessSound("big");
        if (upgraded) {
          onPassed?.(upgraded);
        }
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-4"
        style={{
          backgroundColor: "var(--bg-surface-strong)",
          borderColor: "var(--border-subtle)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl"
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
            >
              <Award className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-[16px] font-extrabold">
                {t(`Mini Boss Test → ${targetLevel}`, `Thi lên hạng ${targetLevel} (Mini Boss)`)}
              </h3>
              <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                {t("Score at least 4/5 to unlock the next CEFR level.", "Đạt tối thiểu 4/5 câu để chính thức mở khóa cấp độ mới.")}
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

        {!finished ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[12px] font-bold" style={{ color: "var(--text-secondary)" }}>
              <span>
                {t("Question", "Câu")} {qIdx + 1} / {questions.length}
              </span>
              <span style={{ color: "var(--brand-primary-text)" }}>
                {t("Score", "Đúng")}: {score}
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.round(((qIdx + 1) / questions.length) * 100)}%`,
                  backgroundColor: "var(--brand-primary)",
                }}
              />
            </div>

            <div
              className="rounded-2xl border p-4 text-[14.5px] font-bold leading-relaxed"
              style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
            >
              {current.prompt}
            </div>

            <div className="space-y-2">
              {current.options.map((opt, idx) => {
                const isChosen = selected === idx;
                const isCorrect = idx === current.correctIndex;
                let borderColor = "var(--border-subtle)";
                let bg = "var(--bg-elevated)";
                if (selected !== null) {
                  if (isCorrect) {
                    borderColor = "#10b981";
                    bg = "rgba(16, 185, 129, 0.14)";
                  } else if (isChosen) {
                    borderColor = "#f43f5e";
                    bg = "rgba(244, 63, 94, 0.14)";
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleChoose(idx)}
                    className="w-full rounded-2xl border px-4 py-3 text-left text-[13.5px] font-semibold transition flex items-center justify-between gap-2"
                    style={{ backgroundColor: bg, borderColor }}
                  >
                    <span>{opt}</span>
                    {selected !== null && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
                    {selected !== null && isChosen && !isCorrect && <XCircle className="h-4 w-4 text-rose-500 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="space-y-3">
                <div
                  className="rounded-xl px-3.5 py-2.5 text-[12.5px] leading-relaxed"
                  style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--text-primary)" }}
                >
                  💡 {current.explainVi}
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-primary w-full rounded-2xl py-2.5 text-[13.5px] font-extrabold"
                >
                  {qIdx < questions.length - 1
                    ? t("Next Question →", "Câu tiếp theo →")
                    : t("See Boss Test Result", "Xem kết quả lên hạng")}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
              {passed ? <Sparkles className="h-7 w-7" /> : <RotateCcw className="h-7 w-7 text-amber-500" />}
            </div>
            <div className="space-y-1">
              <h4 className="text-[18px] font-extrabold">
                {passed
                  ? t(`Congratulations! Upgraded to ${targetLevel}!`, `Chúc mừng! Bạn đã lên hạng ${targetLevel}!`)
                  : t(`Almost there (${score}/5)!`, `Suýt đạt rồi (${score}/5 câu)!`)}
              </h4>
              <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {passed
                  ? t(
                      "Your CEFR level has been synced across all lessons. Keep up the great momentum!",
                      "Trình độ CEFR của bạn đã được đồng bộ lên toàn bộ bài học. Tiếp tục giữ phong độ nhé!",
                    )
                  : t(
                      "You need at least 4/5 to level up. Practice a bit more and challenge the Boss again!",
                      "Cần đạt tối thiểu 4/5 câu để mở khóa hạng mới. Luyện thêm chút nữa rồi thi lại nhé!",
                    )}
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-1">
              {!passed && (
                <button
                  type="button"
                  onClick={() => {
                    setQIdx(0);
                    setScore(0);
                    setSelected(null);
                    setFinished(false);
                  }}
                  className="glass-pill rounded-xl px-4 py-2.5 text-[13px] font-bold"
                >
                  {t("Try Again", "Thi lại ngay")}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="btn-primary rounded-xl px-5 py-2.5 text-[13px] font-extrabold"
              >
                {passed ? t("Continue Learning", "Tiếp tục học") : t("Close", "Đóng")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
