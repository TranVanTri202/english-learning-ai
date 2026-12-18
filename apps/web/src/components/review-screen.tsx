"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Gamepad2,
  HelpCircle,
  Languages,
  Loader2,
  Volume2,
  X,
} from "lucide-react";
import type {
  ReviewRatingApi,
  TranslationEvaluationResultDto,
  WeakTranslationItemDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { useGamificationStore } from "@/stores/gamification-store";
import { VocabGameArcade } from "@/components/vocab-game-arcade";
import { VOCAB_TRACKS } from "@/data/vocab-tracks";

interface ReviewScreenProps {
  t: (en: string, vi: string) => string;
  onToast: (msg: string) => void;
}

function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isVocabAnswerCorrect(
  userInput: string,
  expected: string,
  direction: "en-vi" | "vi-en",
): boolean {
  const userNorm = normalizeAnswer(userInput);
  if (!userNorm) return false;

  if (direction === "vi-en") {
    return userNorm === normalizeAnswer(expected);
  }

  const parts = expected
    .split(/[,;/()]/)
    .map((p) => normalizeAnswer(p))
    .filter((p) => p.length > 0);

  return parts.some(
    (part) =>
      part === userNorm ||
      (userNorm.length >= 2 && (part.includes(userNorm) || userNorm.includes(part))),
  );
}

export function ReviewScreen({ t, onToast }: ReviewScreenProps) {
  const queryClient = useQueryClient();
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);
  const [reviewMode, setReviewMode] = useState<"vocab" | "game" | "translation">("vocab");

  // Vocabulary Flashcard state
  const [flipped, setFlipped] = useState(false);
  const [direction, setDirection] = useState<"en-vi" | "vi-en">("en-vi");
  const [reviewedCount, setReviewedCount] = useState(0);
  const [answerInput, setAnswerInput] = useState("");
  const [checkStatus, setCheckStatus] = useState<"empty" | "correct" | "wrong" | "unknown" | null>(
    null,
  );
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [recommendedRating, setRecommendedRating] = useState<ReviewRatingApi | null>(null);
  const [cramMode, setCramMode] = useState(false);
  const [cramIdx, setCramIdx] = useState(0);
  const answerInputRef = useRef<HTMLInputElement | null>(null);

  // Weak Translation state
  const [weakIdx, setWeakIdx] = useState(0);
  const [retryInput, setRetryInput] = useState("");
  const [retryResult, setRetryResult] = useState<TranslationEvaluationResultDto | null>(null);

  const dueQuery = useQuery({
    queryKey: ["review-due"],
    queryFn: () => apiClient.getDueReviews(),
  });

  const allVocabQuery = useQuery({
    queryKey: ["vocabulary", "all"],
    queryFn: () => apiClient.listVocabulary(),
  });

  const weakTransQuery = useQuery({
    queryKey: ["review-weak-translations"],
    queryFn: () => apiClient.getWeakTranslations(),
  });

  const submitMutation = useMutation({
    mutationFn: ({ id, rating }: { id: string; rating: ReviewRatingApi }) =>
      apiClient.submitReview({ userVocabularyId: id, rating }),
    onSuccess: (res, vars) => {
      if (vars.rating === "GOOD" || vars.rating === "EASY") {
        recordCorrect({ baseXp: vars.rating === "EASY" ? 12 : 10 });
      } else if (vars.rating === "AGAIN") {
        recordWrong();
      }
      setFlipped(false);
      setAnswerInput("");
      setCheckStatus(null);
      setWrongAttempts(0);
      setRecommendedRating(null);
      setReviewedCount((c) => c + 1);
      void queryClient.invalidateQueries({ queryKey: ["review-due"] });
      void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
      onToast(
        t(
          `Scheduled next review in ${res.scheduledDays} day(s)`,
          `Lịch ôn tiếp theo sau ${res.scheduledDays} ngày`,
        ),
      );
    },
  });

  const retryTransMutation = useMutation({
    mutationFn: (item: WeakTranslationItemDto) =>
      item.isPack && item.packId
        ? apiClient.evaluatePackTranslation({
            packId: item.packId,
            itemId: item.sentenceId,
            userTranslation: retryInput,
          })
        : apiClient.evaluateTranslation({
            lessonId: item.lessonId,
            sentenceId: item.sentenceId,
            userTranslation: retryInput,
          }),
    onSuccess: (res) => {
      setRetryResult(res);
      if (res.overallScore >= 50) {
        playSuccessSound();
        recordCorrect({ baseXp: 15 });
        onToast(
          t(
            `Passed (${res.overallScore}/100)! Removed from review queue.`,
            `Đạt ${res.overallScore}/100! Câu này đã qua mức ôn lại.`,
          ),
        );
      } else {
        recordWrong();
      }
      void queryClient.invalidateQueries({ queryKey: ["review-weak-translations"] });
    },
  });

  const cards = dueQuery.data ?? [];
  const allSavedCards = allVocabQuery.data?.items ?? [];
  const isCramActive = cramMode && cards.length === 0 && allSavedCards.length > 0;
  const currentCard = isCramActive ? allSavedCards[cramIdx] : cards[0];
  const gameSourceCards = cards.length > 0 ? cards : allSavedCards;
  const weakItems = weakTransQuery.data ?? [];
  const safeWeakIdx = weakItems.length > 0 ? Math.min(weakIdx, weakItems.length - 1) : 0;
  const currentWeak = weakItems[safeWeakIdx];

  const advanceCramCard = () => {
    setFlipped(false);
    setAnswerInput("");
    setCheckStatus(null);
    if (cramIdx + 1 >= allSavedCards.length) {
      setCramMode(false);
      setCramIdx(0);
      onToast(
        t(
          `Finished free practice (${allSavedCards.length} words)!`,
          `Hoàn thành lượt luyện tập tự do (${allSavedCards.length} từ)!`,
        ),
      );
    } else {
      setCramIdx((i) => i + 1);
    }
  };

  // Auto-focus meaning input when a new unflipped card appears
  useEffect(() => {
    if (reviewMode === "vocab" && currentCard && !flipped) {
      answerInputRef.current?.focus();
    }
  }, [reviewMode, currentCard, flipped]);

  // Keyboard shortcuts for fast Flashcard review: 1-4 = rate when answer is shown
  useEffect(() => {
    if (reviewMode !== "vocab" || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (flipped && isCramActive && (e.key === "Enter" || e.code === "Space")) {
        e.preventDefault();
        advanceCramCard();
        return;
      }
      if (flipped && !isCramActive && !submitMutation.isPending) {
        const ratingMap: Record<string, ReviewRatingApi | undefined> = {
          "1": "AGAIN",
          "2": "HARD",
          "3": "GOOD",
          "4": "EASY",
        };
        const rating = ratingMap[e.key];
        if (rating) {
          e.preventDefault();
          submitMutation.mutate({ id: currentCard.id, rating });
          return;
        }
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" && !flipped) {
        e.preventDefault();
        setCheckStatus("unknown");
        setFlipped(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reviewMode, currentCard, flipped, submitMutation]);

  const frontText = currentCard
    ? direction === "en-vi"
      ? currentCard.term
      : currentCard.viMeaning
    : "";
  const backText = currentCard
    ? direction === "en-vi"
      ? currentCard.viMeaning
      : currentCard.term
    : "";

  const handleCheckAnswer = () => {
    if (!currentCard) return;
    const trimmed = answerInput.trim();
    if (!trimmed) {
      setCheckStatus("empty");
      return;
    }
    const matched = isVocabAnswerCorrect(trimmed, backText, direction);
    if (!matched) {
      playErrorSound();
      setWrongAttempts((c) => c + 1);
      setCheckStatus("wrong");
      return;
    }
    playSuccessSound();
    if (direction === "vi-en") {
      speakText(currentCard.term);
    }
    setCheckStatus("correct");
    setRecommendedRating(wrongAttempts === 0 ? "GOOD" : "HARD");
    setFlipped(true);
  };

  const handleDontKnow = () => {
    playErrorSound();
    setCheckStatus("unknown");
    setRecommendedRating("AGAIN");
    setFlipped(true);
  };

  const showSpeaker = Boolean(currentCard);

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Unified Review Mode Switcher */}
      <div className="luma-card p-2 flex flex-col sm:flex-row gap-1.5">
        <button
          type="button"
          onClick={() => setReviewMode("vocab")}
          className="flex-1 py-2.5 px-4 rounded-xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all"
          style={{
            backgroundColor:
              reviewMode === "vocab" ? "var(--brand-primary-action)" : "transparent",
            color: reviewMode === "vocab" ? "#FFFFFF" : "var(--text-secondary)",
          }}
        >
          <Bookmark className="w-4 h-4" />
          <span>{t("Vocabulary", "Từ vựng")}</span>
          <span
            className="px-2 py-0.5 rounded-full text-[11px] font-bold"
            style={{
              backgroundColor:
                reviewMode === "vocab" ? "rgba(255,255,255,0.22)" : "var(--bg-elevated)",
              color: reviewMode === "vocab" ? "#FFFFFF" : "var(--text-primary)",
            }}
          >
            {cards.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setReviewMode("game")}
          disabled={gameSourceCards.length < 1}
          className="flex-1 py-2.5 px-4 rounded-xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-45"
          style={{
            backgroundColor:
              reviewMode === "game" ? "var(--brand-primary-action)" : "transparent",
            color: reviewMode === "game" ? "#FFFFFF" : "var(--text-secondary)",
          }}
        >
          <Gamepad2 className="w-4 h-4" />
          <span>{t("Play Games", "Ôn bằng game")}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setReviewMode("translation");
            setRetryResult(null);
            setRetryInput("");
          }}
          className="flex-1 py-2.5 px-4 rounded-xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all"
          style={{
            backgroundColor:
              reviewMode === "translation" ? "var(--accent-lavender-action)" : "transparent",
            color: reviewMode === "translation" ? "#FFFFFF" : "var(--text-secondary)",
          }}
        >
          <Languages className="w-4 h-4" />
          <span>{t("Translation < 50", "Câu dịch < 50 điểm")}</span>
          <span
            className="px-2 py-0.5 rounded-full text-[11px] font-bold"
            style={{
              backgroundColor:
                reviewMode === "translation" ? "rgba(255,255,255,0.22)" : "var(--bg-elevated)",
              color: reviewMode === "translation" ? "#FFFFFF" : "var(--text-primary)",
            }}
          >
            {weakItems.length}
          </span>
        </button>
      </div>

      {/* MODE 1B: VOCABULARY REVIEW ARCADE GAMES */}
      {reviewMode === "game" ? (
        <VocabGameArcade
          t={t}
          title={
            cards.length > 0
              ? t("FSRS Due Review Arcade", "Ôn FSRS bằng Trò chơi")
              : t("Free Practice Vocab Arcade", "Luyện tập tự do bằng Trò chơi")
          }
          words={gameSourceCards.map((c) => ({
            term: c.term,
            meaningVi: c.viMeaning,
            ipa: c.ipa,
            pos: c.partOfSpeech,
            cefr: c.cefrLevel,
          }))}
          distractorPool={VOCAB_TRACKS.flatMap((tr) => tr.topics.flatMap((tp) => tp.words))}
          onWordResult={(term, ok) => {
            if (cards.length === 0) return;
            const match = cards.find((c) => c.term.toLowerCase() === term.toLowerCase());
            if (match) {
              void apiClient
                .submitReview({
                  userVocabularyId: match.id,
                  rating: ok ? "GOOD" : "AGAIN",
                })
                .then(() => {
                  void queryClient.invalidateQueries({ queryKey: ["review-due"] });
                  void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
                  void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
                })
                .catch(() => {});
            }
          }}
          onExit={() => setReviewMode("vocab")}
        />
      ) : reviewMode === "vocab" ? (
        dueQuery.isLoading ? (
          <div className="luma-card p-8 text-center text-[14px]">
            {t("Loading due flashcards...", "Đang tải thẻ ôn tập...")}
          </div>
        ) : !currentCard ? (
          <div className="luma-card p-8 text-center space-y-4">
            <CheckCircle2
              className="w-10 h-10 mx-auto"
              style={{ color: "var(--status-success)" }}
            />
            <h2 className="text-xl font-bold">
              {t("All vocabulary caught up!", "Bạn đã ôn xong từ vựng hôm nay!")}
            </h2>
            <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
              {reviewedCount > 0
                ? t(
                    `You reviewed ${reviewedCount} card(s) in this session.`,
                    `Bạn đã ôn ${reviewedCount} thẻ trong phiên này.`,
                  )
                : t(
                    "No vocabulary cards are currently due for FSRS review.",
                    "Hiện chưa có từ vựng nào đến hạn ôn tập FSRS.",
                  )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {allSavedCards.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setCramIdx(0);
                      setFlipped(false);
                      setAnswerInput("");
                      setCheckStatus(null);
                      setCramMode(true);
                    }}
                    className="btn-accent px-4 py-2.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5"
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>
                      {t(
                        `Free Practice (${allSavedCards.length} words)`,
                        `Luyện tập thêm (${allSavedCards.length} từ · không đổi lịch FSRS)`,
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewMode("game")}
                    className="glass-pill px-4 py-2.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5"
                    style={{ color: "var(--brand-primary-text)" }}
                  >
                    <Gamepad2 className="w-4 h-4" />
                    <span>{t("Play Games", "Chơi game ôn từ")}</span>
                  </button>
                </>
              )}
              {weakItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setReviewMode("translation")}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
                  style={{
                    backgroundColor: "var(--accent-lavender-soft)",
                    color: "var(--accent-lavender-text)",
                  }}
                >
                  <Languages className="w-4 h-4" />
                  <span>
                    {t(
                      `Review ${weakItems.length} weak translations`,
                      `Ôn tiếp ${weakItems.length} câu dịch dưới 50đ`,
                    )}
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span style={{ color: "var(--text-secondary)" }}>
                {isCramActive ? (
                  <>
                    <span
                      className="mr-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: "var(--accent-warm-soft)",
                        color: "var(--accent-warm-text)",
                      }}
                    >
                      {t("Free Practice", "Luyện tập tự do")}
                    </span>
                    <strong>
                      {cramIdx + 1}/{allSavedCards.length}
                    </strong>{" "}
                    <span className="hidden sm:inline" style={{ color: "var(--text-muted)" }}>
                      · {t("Does not affect FSRS schedule", "Không làm lệch lịch FSRS")}
                    </span>
                  </>
                ) : (
                  <>
                    {t("Due today", "Cần ôn")}: <strong>{cards.length}</strong> ·{" "}
                    <span className="hidden sm:inline" style={{ color: "var(--text-muted)" }}>
                      {flipped
                        ? t("Press 1-4 to rate", "Nhấn phím 1–4 để phân loại mức nhớ")
                        : t("Type meaning & press Enter", "Nhập nghĩa rồi nhấn Enter để kiểm tra")}
                    </span>
                  </>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                {isCramActive && (
                  <button
                    type="button"
                    onClick={() => {
                      setCramMode(false);
                      setFlipped(false);
                    }}
                    className="glass-pill px-2.5 py-1.5 rounded-xl text-[12px] font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {t("Exit practice", "Dừng luyện")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDirection((d) => (d === "en-vi" ? "vi-en" : "en-vi"));
                    setFlipped(false);
                    setAnswerInput("");
                    setCheckStatus(null);
                    setWrongAttempts(0);
                    setRecommendedRating(null);
                  }}
                  className="px-3 py-1.5 rounded-xl border text-[12px] font-semibold"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  {direction === "en-vi" ? "EN → VI" : "VI → EN"}
                </button>
              </div>
            </div>

            <div className="luma-card p-6 md:p-8 flex flex-col items-center text-center gap-4">
              <div
                className="text-[11px] uppercase tracking-wider font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                {flipped
                  ? t("Answer & Meaning", "Đáp án & Giải nghĩa")
                  : direction === "en-vi"
                    ? t("What does this word mean?", "Từ này có nghĩa là gì?")
                    : t("Write this word in English", "Từ tiếng Anh tương ứng là gì?")}
              </div>

              <div className="space-y-1">
                <div className="text-2xl md:text-3xl font-bold">{frontText}</div>
                {currentCard.partOfSpeech && (
                  <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {currentCard.partOfSpeech}
                  </div>
                )}
              </div>

              {showSpeaker && (direction === "en-vi" || flipped) && (
                <button
                  type="button"
                  onClick={() => speakText(currentCard.term)}
                  className="px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-[12.5px]"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{currentCard.ipa ?? t("Pronounce", "Phát âm")}</span>
                </button>
              )}

              {!flipped ? (
                <div className="w-full max-w-md space-y-3 pt-2">
                  <input
                    ref={answerInputRef}
                    type="text"
                    value={answerInput}
                    onChange={(e) => {
                      setAnswerInput(e.target.value);
                      if (checkStatus === "wrong" || checkStatus === "empty") {
                        setCheckStatus(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCheckAnswer();
                      }
                    }}
                    placeholder={
                      direction === "en-vi"
                        ? t("Type Vietnamese meaning...", "Nhập nghĩa tiếng Việt (ví dụ: làm, tạo ra)...")
                        : t("Type English word...", "Nhập từ tiếng Anh...")
                    }
                    className="w-full px-4 py-3 rounded-2xl border text-[15px] text-center outline-none focus:ring-2"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor:
                        checkStatus === "wrong"
                          ? "var(--status-error-text)"
                          : "var(--border-subtle)",
                    }}
                  />

                  {checkStatus === "wrong" && (
                    <div
                      className="rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold"
                      style={{
                        backgroundColor: "var(--status-error-soft)",
                        borderColor: "var(--status-error-text)",
                        color: "var(--status-error-text)",
                      }}
                    >
                      ✗{" "}
                      {t(
                        `Not quite (attempt ${wrongAttempts}) — try again or tap "Don't know".`,
                        `Chưa đúng (lần ${wrongAttempts}) — thử gõ lại nhé, hoặc bấm "Không biết".`,
                      )}
                    </div>
                  )}
                  {checkStatus === "empty" && (
                    <div
                      className="rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold"
                      style={{
                        backgroundColor: "var(--accent-warm-soft)",
                        borderColor: "var(--accent-warm)",
                        color: "var(--accent-warm-text)",
                      }}
                    >
                      💡{" "}
                      {t(
                        "Type your answer first, or tap 'Don't know'.",
                        "Nhập đáp án trước, hoặc bấm 'Không biết' để xem đáp án nhé.",
                      )}
                    </div>
                  )}
                  {direction === "vi-en" && wrongAttempts > 0 && (
                    <div
                      className="inline-flex items-center gap-2 rounded-xl border px-3 py-1 font-mono text-[12.5px] font-bold tracking-wider"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <span>
                        {currentCard.term.slice(0, 1)}
                        {"•".repeat(Math.max(1, currentCard.term.length - 1))}
                      </span>
                      <span className="text-[11px] font-sans opacity-70">
                        ({currentCard.term.length})
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleDontKnow}
                      className="py-2.5 px-4 rounded-xl border font-semibold text-[13.5px] inline-flex items-center justify-center gap-1.5"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>{t("Don't know", "Không biết")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCheckAnswer}
                      className="py-2.5 px-4 rounded-xl font-semibold text-[13.5px] inline-flex items-center justify-center gap-1.5"
                      style={{
                        backgroundColor: "var(--brand-primary-action)",
                        color: "#FFFFFF",
                      }}
                    >
                      <Check className="w-4 h-4" />
                      <span>{t("Check", "Kiểm tra")}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-md space-y-3 pt-1">
                  {/* Check Result Banner */}
                  {checkStatus === "correct" ? (
                    <div
                      className="px-4 py-2.5 rounded-xl text-[13.5px] font-semibold inline-flex items-center gap-2"
                      style={{
                        backgroundColor: "var(--status-success-soft)",
                        color: "var(--status-success-text)",
                      }}
                    >
                      <Check className="w-4 h-4" />
                      <span>
                        {wrongAttempts === 0
                          ? t("Correct on your first try! 🎉", "Chính xác ngay lần đầu! 🎉")
                          : t(
                              `Correct! (after ${wrongAttempts + 1} attempts)`,
                              `Đúng rồi! (sau ${wrongAttempts + 1} lần thử)`,
                            )}
                      </span>
                    </div>
                  ) : checkStatus === "wrong" ? (
                    <div
                      className="px-4 py-2.5 rounded-xl text-[13px] font-medium space-y-0.5"
                      style={{
                        backgroundColor: "var(--status-error-soft)",
                        color: "var(--status-error-text)",
                      }}
                    >
                      <div className="inline-flex items-center gap-1.5 font-semibold">
                        <X className="w-4 h-4" />
                        <span>{t("Not quite right", "Chưa khớp")}</span>
                      </div>
                      <div className="text-[12px]">
                        {t("You typed:", "Bạn nhập:")} “{answerInput}”
                      </div>
                    </div>
                  ) : (
                    <div
                      className="px-4 py-2 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
                      style={{
                        backgroundColor: "var(--accent-warm-soft)",
                        color: "var(--accent-warm-text)",
                      }}
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>{t("Review the meaning below", "Xem lại đáp án bên dưới nhé")}</span>
                    </div>
                  )}

                  {/* Full Meaning & Context */}
                  <div
                    className="p-4 rounded-2xl space-y-2 text-left"
                    style={{ backgroundColor: "var(--bg-elevated)" }}
                  >
                    <div
                      className="text-lg font-bold text-center"
                      style={{ color: "var(--brand-primary-text)" }}
                    >
                      {backText}
                    </div>
                    <div
                      className="text-[13px] text-center"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {currentCard.enDefinition}
                    </div>
                    {currentCard.contexts[0]?.originalSentence && (
                      <div
                        className="text-[12.5px] italic text-center pt-1"
                        style={{ color: "var(--text-muted)" }}
                      >
                        “{currentCard.contexts[0].originalSentence}”
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {flipped && isCramActive ? (
              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (checkStatus === "correct") recordCorrect({ baseXp: 10 });
                    advanceCramCard();
                  }}
                  className="btn-accent inline-flex items-center gap-2 rounded-xl px-6 py-3 text-[13.5px] font-bold shadow-sm"
                >
                  <span>
                    {cramIdx + 1 >= allSavedCards.length
                      ? t("Finish Practice", "Hoàn thành luyện tập")
                      : t("Next Word", "Từ tiếp theo")}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : flipped && (
              <div className="space-y-1.5">
                <div className="text-[12px] text-center" style={{ color: "var(--text-muted)" }}>
                  {t(
                    "How well did you remember this word?",
                    "Phân loại mức độ nhớ để hệ thống hẹn ngày ôn lại:",
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      {
                        keyHint: "1",
                        rating: "AGAIN" as const,
                        label: t("Again", "Quên"),
                        interval: t("1 min", "1 phút"),
                        bg: "var(--status-error-soft)",
                        fg: "var(--status-error-text)",
                      },
                      {
                        keyHint: "2",
                        rating: "HARD" as const,
                        label: t("Hard", "Khó"),
                        interval: t("12h", "12 giờ"),
                        bg: "var(--accent-warm-soft)",
                        fg: "var(--accent-warm-text)",
                      },
                      {
                        keyHint: "3",
                        rating: "GOOD" as const,
                        label: t("Good", "Tốt"),
                        interval: t("3d", "3 ngày"),
                        bg: "var(--brand-primary-soft)",
                        fg: "var(--brand-primary-text)",
                      },
                      {
                        keyHint: "4",
                        rating: "EASY" as const,
                        label: t("Easy", "Dễ"),
                        interval: t("7d", "7 ngày"),
                        bg: "var(--status-success-soft)",
                        fg: "var(--status-success-text)",
                      },
                    ] as const
                  ).map((btn) => {
                    const isRec = recommendedRating === btn.rating;
                    return (
                      <button
                        key={btn.rating}
                        disabled={submitMutation.isPending}
                        onClick={() =>
                          submitMutation.mutate({ id: currentCard.id, rating: btn.rating })
                        }
                        className={`relative flex flex-col items-center justify-center py-2.5 px-2 rounded-xl font-bold text-[13px] transition disabled:opacity-50 ${
                          isRec
                            ? "ring-2 ring-[var(--brand-primary)] ring-offset-2 ring-offset-[var(--bg-surface)] scale-[1.02]"
                            : ""
                        }`}
                        style={{ backgroundColor: btn.bg, color: btn.fg }}
                      >
                        {isRec && (
                          <span className="absolute -top-2 right-1 rounded-full bg-[var(--brand-primary-action)] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">
                            {t("Best", "Gợi ý")}
                          </span>
                        )}
                        <span className="opacity-75 text-[10.5px]">{btn.keyHint} · {btn.interval}</span>
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )
      ) : weakTransQuery.isLoading ? (
        <div className="luma-card p-8 text-center text-[14px]">
          {t("Loading weak translation sentences...", "Đang tải các câu dịch dưới 50 điểm...")}
        </div>
      ) : !currentWeak ? (
        <div className="luma-card p-8 text-center space-y-3">
          <CheckCircle2
            className="w-10 h-10 mx-auto"
            style={{ color: "var(--status-success)" }}
          />
          <h2 className="text-xl font-bold">
            {t("No weak translations!", "Không có câu dịch nào dưới 50 điểm!")}
          </h2>
          <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
            {t(
              "Any sentence you score below 50 in Translation Practice will appear here so you can retry until you master it.",
              "Mỗi khi bạn luyện dịch mà có câu dưới 50 điểm, câu đó sẽ tự động vào đây để bạn ôn lại cho tới khi đạt.",
            )}
          </p>
        </div>
      ) : (
        <div className="luma-card p-5 md:p-6 space-y-4">
          <div className="flex items-center justify-between text-[12.5px]">
            <span
              className="px-2.5 py-1 rounded-full font-semibold"
              style={{
                backgroundColor: "var(--status-error-soft)",
                color: "var(--status-error-text)",
              }}
            >
              {t("Previous score", "Điểm lần trước")}: {currentWeak.lastScore}/100
            </span>
            <span style={{ color: "var(--text-muted)" }}>
              {t("Sentence", "Câu")} {safeWeakIdx + 1} / {weakItems.length}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
              {t("Translate again into English:", "Dịch lại câu sau sang tiếng Anh:")}
            </div>
            <div className="text-lg font-semibold leading-relaxed">{currentWeak.viPrompt}</div>
          </div>

          {currentWeak.lastUserTranslation && (
            <div
              className="p-3 rounded-xl text-[12.5px]"
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
            >
              <span className="font-semibold">{t("Your last attempt:", "Lần trước bạn viết:")}</span>{" "}
              <span className="italic">“{currentWeak.lastUserTranslation}”</span>
            </div>
          )}

          <textarea
            rows={3}
            value={retryInput}
            onChange={(e) => setRetryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (retryInput.trim() && !retryTransMutation.isPending) {
                  retryTransMutation.mutate(currentWeak);
                }
              }
            }}
            placeholder={t(
              "Write an improved English translation... (Enter to check)",
              "Viết lại câu tiếng Anh tốt hơn... (Nhấn Enter để chấm điểm)",
            )}
            className="w-full p-3.5 rounded-2xl border text-[14.5px] outline-none"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-subtle)",
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              disabled={!retryInput.trim() || retryTransMutation.isPending}
              onClick={() => retryTransMutation.mutate(currentWeak)}
              className="px-5 py-2.5 rounded-xl font-semibold text-[13.5px] inline-flex items-center gap-2 disabled:opacity-50"
              style={{ backgroundColor: "var(--accent-lavender-action)", color: "#FFFFFF" }}
            >
              {retryTransMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t("Check Again", "Chấm lại")}</span>
            </button>

            <button
              disabled={weakItems.length <= 1}
              onClick={() => {
                setWeakIdx((i) => (i + 1) % weakItems.length);
                setRetryInput("");
                setRetryResult(null);
              }}
              className="px-3.5 py-2 rounded-xl border text-[13px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <span>{t("Skip / Next", "Câu khác")}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {retryResult && (
            <div
              className="p-4 rounded-2xl border space-y-2"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="font-bold text-[15px]">
                {t("New score", "Điểm mới")}: {retryResult.overallScore}/100{" "}
                {retryResult.overallScore >= 50 ? "✓" : ""}
              </div>
              <div className="text-[13.5px]">
                <span className="font-semibold">{t("Suggested:", "Câu gợi ý:")}</span>{" "}
                <span style={{ color: "var(--brand-primary-text)" }}>
                  {retryResult.correctedSentence}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
