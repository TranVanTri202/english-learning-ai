"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Clock,
  Delete,
  Flame,
  Gamepad2,
  Headphones,
  Heart,
  Lightbulb,
  Puzzle,
  RotateCcw,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";

import { LumaAnimatedAvatar, InlineMascotComboBar } from "@/components/luma-mascot-companion";
import { fireConfetti } from "@/lib/confetti";
import { playErrorSound, playSuccessSound, playWordOkSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { useGamificationStore } from "@/stores/gamification-store";

export interface GameVocabWord {
  term: string;
  meaningVi: string;
  ipa?: string | null;
  pos?: string | null;
  cefr?: string | null;
  exampleEn?: string | null;
}

export type VocabGameId = "boss" | "scramble" | "audio" | "match";

interface VocabGameArcadeProps {
  t: (en: string, vi: string) => string;
  title: string;
  words: GameVocabWord[];
  distractorPool: GameVocabWord[];
  savedTermsSet?: Set<string>;
  onWordResult?: (term: string, isCorrect: boolean) => void;
  onSaveWord?: (word: GameVocabWord) => void;
  onExit: () => void;
  strictWords?: boolean;
}

interface GameSummary {
  gameId: VocabGameId;
  won: boolean;
  score: number;
  isNewBest: boolean;
  maxCombo: number;
  correctCount: number;
  wrongCount: number;
  stars?: number;
  missedWords: GameVocabWord[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function dedupeWords(list: GameVocabWord[]): GameVocabWord[] {
  const seen = new Set<string>();
  const out: GameVocabWord[] = [];
  for (const w of list) {
    const k = w.term.trim().toLowerCase();
    if (!k || !w.meaningVi?.trim() || seen.has(k)) continue;
    seen.add(k);
    out.push(w);
  }
  return out;
}

function buildOptions(target: GameVocabWord, pool: GameVocabWord[], count = 4): GameVocabWord[] {
  const distractors = shuffle(
    pool.filter(
      (w) =>
        w.term.toLowerCase() !== target.term.toLowerCase() &&
        w.meaningVi.toLowerCase() !== target.meaningVi.toLowerCase(),
    ),
  ).slice(0, count - 1);
  return shuffle([target, ...distractors]);
}

export function VocabGameArcade({
  t,
  title,
  words,
  distractorPool,
  savedTermsSet,
  onWordResult,
  onSaveWord,
  onExit,
  strictWords = false,
}: VocabGameArcadeProps) {
  const [activeGame, setActiveGame] = useState<VocabGameId | null>(null);
  const [summary, setSummary] = useState<GameSummary | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sessionSeed, setSessionSeed] = useState(0);

  const bestScores = useGamificationStore((s) => s.bestScores);
  const saveBestScore = useGamificationStore((s) => s.saveBestScore);
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);

  const primaryPool = useMemo(() => dedupeWords(words), [words]);
  const fullPool = useMemo(
    () => dedupeWords([...primaryPool, ...distractorPool]),
    [primaryPool, distractorPool],
  );

  // Ensure every game always has enough words (unless strictWords is enabled for a custom deck)
  const playableWords = useMemo(() => {
    if (strictWords || primaryPool.length >= 6) return primaryPool;
    const extra = fullPool.filter(
      (w) => !primaryPool.some((p) => p.term.toLowerCase() === w.term.toLowerCase()),
    );
    return [...primaryPool, ...shuffle(extra).slice(0, Math.max(0, 8 - primaryPool.length))];
  }, [primaryPool, fullPool, strictWords]);

  const finishGame = useCallback(
    (result: Omit<GameSummary, "isNewBest">) => {
      const isNewBest = saveBestScore(`vocab_${result.gameId}`, result.score);
      if (result.won) {
        recordCorrect({
          messageVi: isNewBest
            ? "🏆 Kỷ lục mới! Chiến thắng quá đỉnh!"
            : "🎉 Chiến thắng tuyệt vời!",
          messageEn: isNewBest
            ? "🏆 New Personal Best! Unstoppable!"
            : "🎉 Awesome Victory!",
        });
        fireConfetti("big");
      }
      setSummary({ ...result, isNewBest });
    },
    [saveBestScore, recordCorrect],
  );

  const launchGame = (id: VocabGameId) => {
    setSummary(null);
    setSessionSeed((s) => s + 1);
    setActiveGame(id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  if (playableWords.length < 3) {
    return (
      <div className="luma-card p-8 text-center space-y-4">
        <LumaAnimatedAvatar mood="encourage" className="h-20 w-20 mx-auto" />
        <h3 className="text-lg font-extrabold">
          {t("Need at least 3 words to play!", "Cần ít nhất 3 từ để mở khu trò chơi!")}
        </h3>
        <p className="text-[13px] max-w-md mx-auto" style={{ color: "var(--text-secondary)" }}>
          {t(
            "Save a few more words to your Notebook or choose a topic from the Library to unlock all 3 games.",
            "Hãy lưu thêm vài từ vào Sổ tay hoặc chọn một chủ đề trong Kho từ vựng để chơi trọn bộ 3 game nhé.",
          )}
        </p>
        <button
          type="button"
          onClick={onExit}
          className="btn-accent rounded-xl px-5 py-2.5 text-[13px] font-bold"
        >
          {t("Go back", "Quay lại")}
        </button>
      </div>
    );
  }

  // =========================================================================
  // RESULT / VICTORY SCREEN
  // =========================================================================
  if (summary) {
    const accuracy = Math.round(
      (summary.correctCount / Math.max(1, summary.correctCount + summary.wrongCount)) * 100,
    );
    return (
      <div className="mx-auto max-w-3xl space-y-4 page-enter">
        <div className="luma-card p-6 sm:p-8 text-center space-y-5 relative overflow-hidden">
          <div className="flex justify-center">
            <LumaAnimatedAvatar
              mood={summary.won ? "celebrate" : "encourage"}
              className="h-24 w-24"
              rounded="rounded-3xl"
            />
          </div>

          <div className="space-y-1.5">
            {summary.isNewBest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-[11.5px] font-extrabold text-amber-400 border border-amber-400/40">
                <Trophy className="h-3.5 w-3.5" />
                {t("NEW PERSONAL BEST!", "KỶ LỤC CÁ NHÂN MỚI!")}
              </span>
            )}
            <h2 className="text-2xl font-extrabold tracking-tight">
              {summary.won
                ? t("Victory! You crushed it!", "Chiến thắng! Quá xuất sắc!")
                : t("Nice try! Ready for a rematch?", "Chơi hay lắm! Làm ván phục thù nhé!")}
            </h2>
            {summary.stars !== undefined && (
              <div className="flex items-center justify-center gap-1.5 pt-1">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-7 w-7 transition-transform ${
                      n <= (summary.stars ?? 0)
                        ? "fill-amber-400 text-amber-400 scale-110"
                        : "text-slate-500/40"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="text-2xl font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                {summary.score}
              </div>
              <div className="text-[11px] font-bold mt-0.5" style={{ color: "var(--text-muted)" }}>
                {t("Score", "Điểm số")}
              </div>
            </div>
            <div className="rounded-2xl border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="text-2xl font-extrabold text-orange-500 flex items-center justify-center gap-1">
                <img src="/illustrations/icons/icon-streak.png" alt="" className="h-5 w-5 object-contain shrink-0" />
                {summary.maxCombo}
              </div>
              <div className="text-[11px] font-bold mt-0.5" style={{ color: "var(--text-muted)" }}>
                {t("Max Combo", "Combo cao nhất")}
              </div>
            </div>
            <div className="rounded-2xl border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="text-2xl font-extrabold text-emerald-400">{accuracy}%</div>
              <div className="text-[11px] font-bold mt-0.5" style={{ color: "var(--text-muted)" }}>
                {t("Accuracy", "Chính xác")}
              </div>
            </div>
          </div>

          {summary.missedWords.length > 0 && (
            <div
              className="rounded-2xl border p-4 text-left space-y-2.5"
              style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
            >
              <div className="text-[12.5px] font-extrabold flex items-center gap-1.5" style={{ color: "var(--accent-warm-text)" }}>
                <Sparkles className="h-4 w-4" />
                <span>
                  {t(
                    `Words to review (${summary.missedWords.length}):`,
                    `Từ vừa nhầm cần lưu ý (${summary.missedWords.length}):`,
                  )}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {dedupeWords(summary.missedWords).map((w) => {
                  const isSaved = savedTermsSet?.has(w.term.toLowerCase());
                  return (
                    <div
                      key={w.term}
                      className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12.5px]"
                      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold truncate">{w.term}</div>
                        <div className="text-[11.5px] truncate" style={{ color: "var(--text-secondary)" }}>
                          {w.meaningVi}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakText(w.term)}
                          className="p-1.5 rounded-lg hover:opacity-80"
                          style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        {onSaveWord && !isSaved && (
                          <button
                            type="button"
                            onClick={() => onSaveWord(w)}
                            className="p-1.5 rounded-lg hover:opacity-80"
                            style={{ backgroundColor: "var(--accent-warm-soft)", color: "var(--accent-warm-text)" }}
                            title={t("Save to Notebook", "Lưu vào Sổ tay")}
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => launchGame(summary.gameId)}
              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-[13.5px] font-bold"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t("Play Again", "Chơi lại")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSummary(null);
                setActiveGame(null);
              }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold"
            >
              <img src="/illustrations/icons/icon-game.png" alt="" className="h-5 w-5 object-contain shrink-0" />
              <span>{t("Switch Game", "Đổi trò chơi")}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-xl border px-4 py-2.5 text-[13px] font-semibold"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
            >
              {t("Back to Study", "Quay lại học")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // GAME LAUNCHER (4 ARCADE CARDS)
  // =========================================================================
  if (!activeGame) {
    const games: Array<{
      id: VocabGameId;
      icon: typeof Swords;
      titleVi: string;
      titleEn: string;
      descVi: string;
      descEn: string;
      badgeVi: string;
      badgeEn: string;
      gradient: string;
      accent: string;
    }> = [
      {
        id: "boss",
        icon: Swords,
        titleVi: "Đấu Boss 1v1",
        titleEn: "Vocab Boss Battle",
        descVi: "Trả lời nhanh tung chưởng hạ Boss 100 HP! Combo x3 bắn chí mạng cực đã (hỗ trợ phím 1–4).",
        descEn: "Unleash plasma strikes on the 100 HP Boss! Hit 3x Combo for CRIT bursts (keys 1–4).",
        badgeVi: "⚔️ Hành động",
        badgeEn: "⚔️ Action RPG",
        gradient: "linear-gradient(135deg, rgba(239, 68, 68, 0.16) 0%, rgba(168, 85, 247, 0.16) 100%)",
        accent: "#F43F5E",
      },
      {
        id: "scramble",
        icon: Puzzle,
        titleVi: "Xếp chữ Thần tốc",
        titleEn: "Word Scramble",
        descVi: "Bấm hoặc gõ phím ghép các chữ cái thành từ tiếng Anh chuẩn xác — luyện nhớ chính tả cực sâu!",
        descEn: "Tap tiles or type on your keyboard to build the English word from its meaning — deep spelling mastery!",
        badgeVi: "🧩 Nhớ chính tả",
        badgeEn: "🧩 Spelling",
        gradient: "linear-gradient(135deg, rgba(99, 102, 241, 0.18) 0%, rgba(168, 85, 247, 0.14) 100%)",
        accent: "#6366F1",
      },
      {
        id: "audio",
        icon: Headphones,
        titleVi: "Nghe & Bắt từ",
        titleEn: "Audio Rush",
        descVi: "Chỉ nghe phát âm (không hiện chữ!) và chọn nghĩa thật nhanh để luyện phản xạ tai nghe.",
        descEn: "Listen to the spoken word (no text!) and pick the right meaning fast to train ear-to-meaning reflex.",
        badgeVi: "🎧 Phản xạ nghe",
        badgeEn: "🎧 Listening",
        gradient: "linear-gradient(135deg, rgba(245, 158, 11, 0.18) 0%, rgba(249, 115, 22, 0.14) 100%)",
        accent: "#F59E0B",
      },
      {
        id: "match",
        icon: Zap,
        titleVi: "Ghép đôi 60s",
        titleEn: "60s Word Match",
        descVi: "Nối nhanh 5 cặp Anh – Việt trước khi hết giờ. Mỗi cặp đúng cộng +2 giây và nhân Combo!",
        descEn: "Connect 5 EN–VI pairs fast before time runs out. Every match adds +2s & builds Combo!",
        badgeVi: "⚡ Tốc độ",
        badgeEn: "⚡ Speed",
        gradient: "linear-gradient(135deg, rgba(20, 184, 166, 0.18) 0%, rgba(56, 189, 248, 0.14) 100%)",
        accent: "#14B8A6",
      },
    ];

    const bestCombo = useGamificationStore.getState().bestCombo;

    return (
      <div className="w-full space-y-4 sm:space-y-5 page-enter">
        {/* Upgraded Unified Arcade Hero Banner */}
        <div
          className="luma-card relative overflow-hidden p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border"
          style={{
            background:
              "linear-gradient(135deg, var(--bg-surface-strong) 0%, var(--brand-primary-soft) 100%)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <div
              className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl border shadow-sm"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <img
                src="/illustrations/icons/icon-game.png"
                alt="Arcade"
                className="h-11 w-11 sm:h-12 sm:w-12 object-contain drop-shadow-sm"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: "var(--brand-primary-action)",
                    color: "#ffffff",
                  }}
                >
                  {t("Vocab Arcade", "Đấu trường Từ vựng")}
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold border"
                  style={{
                    backgroundColor: "var(--accent-warm-soft)",
                    borderColor: "var(--accent-warm)",
                    color: "var(--accent-warm-text)",
                  }}
                >
                  <Trophy className="h-3 w-3" />
                  <span>
                    {t("Best Combo", "Kỷ lục Combo")}: x{bestCombo}
                  </span>
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight truncate">{title}</h2>
              <p className="text-[12px] sm:text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  `${playableWords.length} words ready · Results sync directly to your FSRS progress`,
                  `${playableWords.length} từ sẵn sàng · Kết quả tự động đồng bộ vào tiến độ ôn tập`,
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="glass-pill inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold shrink-0 transition hover:opacity-85"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("Normal Study", "Học kiểu thường")}</span>
          </button>
        </div>

        {/* 4 Upgraded Tactile Arcade Game Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {games.map((g) => {
            const Icon = g.icon;
            const best = bestScores[`vocab_${g.id}`] ?? 0;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => launchGame(g.id)}
                className="luma-card luma-card-interactive group relative overflow-hidden p-4 sm:p-5 text-left flex flex-col justify-between gap-4 border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                style={{ background: g.gradient, borderColor: "var(--border-subtle)" }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-md transition-transform duration-200 group-hover:scale-110"
                      style={{ backgroundColor: g.accent }}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {best > 0 && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold border"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-primary)",
                          }}
                        >
                          <Trophy className="h-3 w-3 text-amber-500" />
                          <span>{best}</span>
                        </span>
                      )}
                      <span
                        className="rounded-full px-2.5 py-1 text-[11px] font-extrabold border"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                          color: g.accent,
                        }}
                      >
                        {t(g.badgeEn, g.badgeVi)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[17px] font-extrabold tracking-tight">
                      {t(g.titleEn, g.titleVi)}
                    </h3>
                    <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {t(g.descEn, g.descVi)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold text-white shadow-sm transition-transform group-hover:translate-x-0.5"
                    style={{ backgroundColor: g.accent }}
                  >
                    <span>{t("Play Now", "Chơi ngay")}</span>
                    <span>→</span>
                  </span>
                  <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    {playableWords.length} {t("words", "từ")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Shared top bar while inside any active game
  const renderGameHeader = (gameTitle: string) => (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => setActiveGame(null)}
        className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12.5px] font-bold"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{t("All Games", "Chọn game khác")}</span>
      </button>
      <div className="text-[13.5px] font-extrabold truncate">{gameTitle}</div>
      <button
        type="button"
        onClick={() => setSoundEnabled((v) => !v)}
        className="glass-pill p-2 rounded-xl"
        title={soundEnabled ? t("Mute audio", "Tắt âm thanh") : t("Enable audio", "Bật âm thanh")}
      >
        {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-50" />}
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4 page-enter">
      {activeGame === "boss" && (
        <>
          {renderGameHeader(t("⚔️ Vocab Boss Battle", "⚔️ Đấu Boss 1v1"))}
          <BossBattleGame
            key={sessionSeed}
            t={t}
            words={playableWords}
            fullPool={fullPool}
            soundEnabled={soundEnabled}
            onWordResult={onWordResult}
            onCorrect={recordCorrect}
            onWrong={recordWrong}
            onFinish={finishGame}
          />
        </>
      )}
      {activeGame === "scramble" && (
        <>
          {renderGameHeader(t("🧩 Word Scramble", "🧩 Xếp chữ Thần tốc"))}
          <WordScrambleGame
            key={sessionSeed}
            t={t}
            words={playableWords}
            soundEnabled={soundEnabled}
            onWordResult={onWordResult}
            onCorrect={recordCorrect}
            onWrong={recordWrong}
            onFinish={finishGame}
          />
        </>
      )}
      {activeGame === "audio" && (
        <>
          {renderGameHeader(t("🎧 Audio Rush", "🎧 Nghe & Bắt từ"))}
          <AudioRushGame
            key={sessionSeed}
            t={t}
            words={playableWords}
            fullPool={fullPool}
            soundEnabled={soundEnabled}
            onWordResult={onWordResult}
            onCorrect={recordCorrect}
            onWrong={recordWrong}
            onFinish={finishGame}
          />
        </>
      )}
      {activeGame === "match" && (
        <>
          {renderGameHeader(t("⚡ 60s Word Match", "⚡ Ghép đôi 60s"))}
          <WordMatchSprintGame
            key={sessionSeed}
            t={t}
            words={playableWords}
            soundEnabled={soundEnabled}
            onWordResult={onWordResult}
            onCorrect={recordCorrect}
            onWrong={recordWrong}
            onFinish={finishGame}
          />
        </>
      )}
    </div>
  );
}

// =============================================================================
// GAME 1: ⚔️ BOSS BATTLE 1v1 (HP BARS + CRIT DAMAGE + 3D LUMA VS 3D BOSS)
// =============================================================================
function BossBattleGame({
  t,
  words,
  fullPool,
  soundEnabled,
  onWordResult,
  onCorrect,
  onWrong,
  onFinish,
}: {
  t: (en: string, vi: string) => string;
  words: GameVocabWord[];
  fullPool: GameVocabWord[];
  soundEnabled: boolean;
  onWordResult?: (term: string, isCorrect: boolean) => void;
  onCorrect: ReturnType<typeof useGamificationStore.getState>["recordCorrect"];
  onWrong: ReturnType<typeof useGamificationStore.getState>["recordWrong"];
  onFinish: (r: Omit<GameSummary, "isNewBest">) => void;
}) {
  const [lumaHp, setLumaHp] = useState(100);
  const [bossHp, setBossHp] = useState(100);
  const [queue] = useState(() => shuffle(words));
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [missedWords, setMissedWords] = useState<GameVocabWord[]>([]);
  const [animState, setAnimState] = useState<"idle" | "lumaAttack" | "bossAttack">("idle");
  const [attackKey, setAttackKey] = useState(0);
  const [isCritHit, setIsCritHit] = useState(false);
  const [dmgPopup, setDmgPopup] = useState<{ target: "boss" | "luma"; text: string; key: number } | null>(null);
  const [lockedOption, setLockedOption] = useState<{ term: string; ok: boolean } | null>(null);

  const fullPoolRef = useRef(fullPool);
  fullPoolRef.current = fullPool;

  const currentWord = queue[qIdx % queue.length]!;
  // Freeze options per question index so parent re-renders never re-shuffle choices mid-click!
  const options = useMemo(
    () => buildOptions(currentWord, fullPoolRef.current, 4),
    [currentWord.term, qIdx],
  );

  useEffect(() => {
    if (soundEnabled) speakText(currentWord.term, 0.96);
  }, [currentWord, soundEnabled]);

  const handleChoose = useCallback((opt: GameVocabWord) => {
    if (lockedOption) return;
    const isRight = opt.term.toLowerCase() === currentWord.term.toLowerCase();
    setLockedOption({ term: opt.term, ok: isRight });
    onWordResult?.(currentWord.term, isRight);

    if (isRight) {
      const nextCombo = combo + 1;
      const isCrit = nextCombo >= 3;
      const dmg =
        words.length < 6
          ? Math.ceil(100 / Math.max(1, words.length))
          : isCrit
            ? 24
            : 16;
      const nextBossHp = Math.max(0, bossHp - dmg);
      const pts = isCrit ? 35 : 20;

      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setCorrectCount((c) => c + 1);
      setScore((s) => s + pts);
      setBossHp(nextBossHp);
      setIsCritHit(isCrit);
      setAttackKey((k) => k + 1);
      setAnimState("lumaAttack");
      setDmgPopup({
        target: "boss",
        text: isCrit ? `-${dmg} CRIT! ⚡` : `-${dmg} 💥`,
        key: Date.now(),
      });
      if (soundEnabled) playWordOkSound();
      onCorrect({ baseXp: isCrit ? 15 : 10, silent: true });

      window.setTimeout(() => {
        setAnimState("idle");
        setLockedOption(null);
        if (nextBossHp <= 0) {
          onFinish({
            gameId: "boss",
            won: true,
            score: score + pts + lumaHp,
            maxCombo: Math.max(maxCombo, nextCombo),
            correctCount: correctCount + 1,
            wrongCount,
            stars: lumaHp >= 80 ? 3 : lumaHp >= 45 ? 2 : 1,
            missedWords,
          });
        } else {
          setQIdx((i) => i + 1);
        }
      }, 680);
    } else {
      const dmg = 20;
      const nextLumaHp = Math.max(0, lumaHp - dmg);
      setCombo(0);
      setWrongCount((w) => w + 1);
      setMissedWords((prev) => [...prev, currentWord]);
      setLumaHp(nextLumaHp);
      setIsCritHit(false);
      setAttackKey((k) => k + 1);
      setAnimState("bossAttack");
      setDmgPopup({ target: "luma", text: `-${dmg} HP`, key: Date.now() });
      if (soundEnabled) playErrorSound();
      onWrong({ silent: true });

      window.setTimeout(() => {
        setAnimState("idle");
        setLockedOption(null);
        if (nextLumaHp <= 0) {
          onFinish({
            gameId: "boss",
            won: false,
            score,
            maxCombo,
            correctCount,
            wrongCount: wrongCount + 1,
            stars: 0,
            missedWords: [...missedWords, currentWord],
          });
        } else {
          setQIdx((i) => i + 1);
        }
      }, 780);
    }
  }, [
    lockedOption,
    currentWord,
    onWordResult,
    combo,
    bossHp,
    soundEnabled,
    onCorrect,
    onFinish,
    score,
    lumaHp,
    maxCombo,
    correctCount,
    wrongCount,
    missedWords,
    onWrong,
  ]);

  // Keyboard 1 / 2 / 3 / 4 rapid-fire shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lockedOption) return;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx !== -1 && options[idx]) {
        e.preventDefault();
        handleChoose(options[idx]!);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lockedOption, options, handleChoose]);

  return (
    <div className="space-y-4">
      {/* 3D Colosseum Battle Arena Stage */}
      <div
        className="luma-card relative overflow-hidden p-4 sm:p-6 border shadow-xl"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0.38) 0%, rgba(15, 23, 42, 0.14) 48%, rgba(15, 23, 42, 0.78) 100%), url("/illustrations/arena/arena-bg.jpg")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          borderColor: isCritHit && animState === "lumaAttack" ? "#F59E0B" : "var(--border-subtle)",
        }}
      >
        {/* Full-Arena Flash on Combo x3 ULTRA CRIT */}
        {animState === "lumaAttack" && isCritHit && (
          <div
            key={`flash-${attackKey}`}
            className="luma-arena-flash pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                "radial-gradient(circle at 72% 45%, rgba(250, 204, 21, 0.55), rgba(217, 70, 239, 0.28) 45%, transparent 75%)",
            }}
          />
        )}

        {/* Top Score / Combo Pill (fixed min-h to prevent layout shift) */}
        <div className="relative z-20 flex min-h-[32px] items-center justify-between text-[12px] font-extrabold mb-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/75 text-white backdrop-blur-md border border-white/15 px-3 py-1 tabular-nums shadow">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            {score} {t("pts", "điểm")}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-white shadow-lg transition-opacity duration-200 ${
              combo >= 3
                ? "opacity-100 btn-ai-magic luma-combo-pulse"
                : combo >= 2
                  ? "opacity-100 bg-orange-500 luma-combo-pulse"
                  : "opacity-0 pointer-events-none"
            }`}
          >
            <img src="/illustrations/icons/icon-streak.png" alt="" className="h-4 w-4 object-contain shrink-0" />
            <span>
              Combo x{Math.max(2, combo)} {combo >= 3 ? "· ULTRA CRIT!" : ""}
            </span>
          </span>
        </div>

        {/* Fighters Standing Directly on 3D Arena Floor */}
        <div className="relative z-20 grid grid-cols-2 gap-3 sm:gap-6 items-end pt-1">
          {/* Combo x3 ULTRA CRIT Full-Arena Plasma Beam */}
          {animState === "lumaAttack" && isCritHit && (
            <div
              key={`beam-${attackKey}`}
              className="luma-ultra-beam pointer-events-none absolute top-[44%] left-[25%] right-[22%] z-30 h-8 sm:h-10 rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, rgba(56,189,248,0.85) 0%, rgba(168,85,247,0.95) 38%, rgba(236,72,153,0.98) 72%, #FEF08A 100%)",
                boxShadow:
                  "0 0 28px rgba(56,189,248,0.9), 0 0 55px rgba(217,70,239,0.85), inset 0 0 12px #FFFFFF",
              }}
            >
              <div className="h-2.5 sm:h-3 w-full rounded-full bg-white/90 mt-2.5 sm:mt-3.5 blur-[0.5px]" />
            </div>
          )}

          {/* Normal Flying Energy Projectile (Combo 1-2) */}
          {animState === "lumaAttack" && !isCritHit && (
            <div
              key={`proj-r-${attackKey}`}
              className="luma-projectile-right pointer-events-none absolute top-[44%] z-30 flex items-center"
            >
              <div className="h-6 w-16 rounded-full bg-gradient-to-r from-teal-400/20 via-cyan-400 to-white shadow-lg shadow-cyan-400/90 flex items-center justify-end pr-1.5 text-sm">
                <span>⚡</span>
              </div>
            </div>
          )}

          {/* Boss Counter-Attack Projectile */}
          {animState === "bossAttack" && (
            <div
              key={`proj-l-${attackKey}`}
              className="luma-projectile-left pointer-events-none absolute top-[44%] z-30 flex items-center"
            >
              <div className="h-6 w-16 rounded-full bg-gradient-to-l from-rose-600/20 via-rose-500 to-fuchsia-300 shadow-lg shadow-rose-500/90 flex items-center justify-start pl-1.5 text-sm">
                <span>☄️</span>
              </div>
            </div>
          )}

          {/* Player: 3D Luma Hero Robot */}
          <div className="flex flex-col items-center gap-2 relative">
            {dmgPopup?.target === "luma" && (
              <span
                key={dmgPopup.key}
                className="luma-dmg-float pointer-events-none absolute -top-2 left-1/2 z-40 whitespace-nowrap text-lg sm:text-xl font-black text-rose-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
              >
                {dmgPopup.text}
              </span>
            )}
            {animState === "bossAttack" && (
              <span
                key={`burst-l-${attackKey}`}
                className="luma-impact-burst pointer-events-none absolute top-[38%] left-1/2 z-30 flex h-20 w-20 items-center justify-center rounded-full border-4 border-rose-400 bg-rose-500/30 text-3xl"
              >
                💥
              </span>
            )}
            <div className="relative flex flex-col items-center">
              {combo >= 3 && (
                <div
                  className="pointer-events-none absolute inset-0 rounded-full blur-xl opacity-55 animate-pulse"
                  style={{ background: "radial-gradient(circle, #38BDF8 0%, #A855F7 60%, transparent 100%)" }}
                />
              )}
              <div
                className={
                  animState === "lumaAttack"
                    ? "luma-attack-right"
                    : animState === "bossAttack"
                      ? "luma-hit-knockback"
                      : "luma-fighter-idle"
                }
              >
                <img
                  src="/illustrations/arena/luma-fighter.png"
                  alt="Luma Hero Robot"
                  className="relative z-10 h-24 w-24 sm:h-32 sm:w-32 object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.55)] select-none pointer-events-none"
                />
              </div>
              <div className="h-2.5 w-20 sm:w-24 -mt-1.5 rounded-full bg-black/45 blur-[3px]" />
            </div>

            <div className="w-full max-w-[185px] space-y-1 rounded-xl bg-slate-950/65 backdrop-blur-md border border-white/10 px-2.5 py-1.5">
              <div className="flex justify-between text-[11.5px] font-extrabold text-white">
                <span>Luma</span>
                <span className="text-emerald-400 tabular-nums">{lumaHp}/100</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                  style={{ width: `${lumaHp}%` }}
                />
              </div>
            </div>
          </div>

          {/* Boss: 3D Vocab Dragon-Golem */}
          <div className="flex flex-col items-center gap-2 relative">
            {dmgPopup?.target === "boss" && (
              <span
                key={dmgPopup.key}
                className={`luma-dmg-float pointer-events-none absolute -top-2 left-1/2 z-40 whitespace-nowrap font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
                  isCritHit ? "text-xl sm:text-2xl text-amber-300" : "text-lg sm:text-xl text-cyan-300"
                }`}
              >
                {dmgPopup.text}
              </span>
            )}
            {animState === "lumaAttack" && (
              <>
                <span
                  key={`burst-b-${attackKey}`}
                  className={`luma-impact-burst pointer-events-none absolute top-[38%] left-1/2 z-30 flex items-center justify-center rounded-full border-4 ${
                    isCritHit
                      ? "h-28 w-28 border-amber-300 bg-fuchsia-500/35 text-4xl shadow-[0_0_35px_rgba(250,204,21,0.85)]"
                      : "h-20 w-20 border-cyan-300 bg-cyan-400/25 text-3xl"
                  }`}
                >
                  {isCritHit ? "⚡💥" : "💥"}
                </span>
                {isCritHit && (
                  <span
                    key={`ring-${attackKey}`}
                    className="luma-shockwave-ring pointer-events-none absolute top-[38%] left-1/2 z-30 h-24 w-24 rounded-full border-4 border-amber-300/90"
                  />
                )}
              </>
            )}
            <div className="relative flex flex-col items-center">
              <div
                className={
                  animState === "bossAttack"
                    ? "luma-attack-left"
                    : animState === "lumaAttack"
                      ? "luma-hit-knockback"
                      : "luma-fighter-idle"
                }
                style={{ animationDelay: "0.8s" }}
              >
                <img
                  src="/illustrations/arena/boss-fighter.png"
                  alt="Vocab Boss"
                  className="relative z-10 h-24 w-24 sm:h-32 sm:w-32 object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.6)] select-none pointer-events-none"
                />
              </div>
              <div className="h-2.5 w-20 sm:w-24 -mt-1.5 rounded-full bg-black/50 blur-[3px]" />
            </div>

            <div className="w-full max-w-[185px] space-y-1 rounded-xl bg-slate-950/65 backdrop-blur-md border border-white/10 px-2.5 py-1.5">
              <div className="flex justify-between text-[11.5px] font-extrabold text-white">
                <span>Vocab Boss</span>
                <span className="text-rose-400 tabular-nums">{bossHp}/100</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-500 transition-all duration-300"
                  style={{ width: `${bossHp}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Attack Prompt Card */}
      <div className="luma-card p-5 sm:p-6 space-y-4 text-center">
        <div className="space-y-1">
          <div className="text-[11.5px] font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
            {t("Pick the right meaning to strike!", "Chọn đúng nghĩa để tung đòn đánh!")}
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <span className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {currentWord.term}
            </span>
            <button
              type="button"
              onClick={() => speakText(currentWord.term, 0.96)}
              className="flex h-9 w-9 items-center justify-center rounded-full"
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-[20px] text-[12.5px]" style={{ color: "var(--text-muted)" }}>
            {currentWord.ipa ?? "\u00A0"}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {options.map((opt, idx) => {
            const isPicked = lockedOption?.term === opt.term;
            const isActualCorrect =
              lockedOption && opt.term.toLowerCase() === currentWord.term.toLowerCase();
            return (
              <button
                key={opt.term}
                type="button"
                disabled={Boolean(lockedOption)}
                onClick={() => handleChoose(opt)}
                className={`relative h-[68px] overflow-hidden flex items-center justify-center rounded-2xl border px-10 py-2 text-[13.5px] sm:text-[14px] font-bold leading-snug transition-colors duration-150 ${
                  isPicked && !lockedOption?.ok ? "luma-shake" : ""
                }`}
                style={{
                  backgroundColor: isActualCorrect
                    ? "var(--status-success-soft)"
                    : isPicked && !lockedOption?.ok
                      ? "var(--status-error-soft)"
                      : "var(--bg-elevated)",
                  borderColor: isActualCorrect
                    ? "var(--status-success)"
                    : isPicked && !lockedOption?.ok
                      ? "var(--status-error)"
                      : "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <span
                  className="hidden sm:inline-flex absolute left-3 h-6 w-6 items-center justify-center rounded-lg text-[11px] font-extrabold opacity-65"
                  style={{ backgroundColor: "var(--bg-surface-strong)" }}
                >
                  {idx + 1}
                </span>
                <span className="line-clamp-2">{opt.meaningVi}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// GAME 2: ⚡ WORD MATCH SPRINT (60s TIMER + 5 PAIRS + COMBO +2s BONUS)
// =============================================================================
function WordMatchSprintGame({
  t,
  words,
  soundEnabled,
  onWordResult,
  onCorrect,
  onWrong,
  onFinish,
}: {
  t: (en: string, vi: string) => string;
  words: GameVocabWord[];
  soundEnabled: boolean;
  onWordResult?: (term: string, isCorrect: boolean) => void;
  onCorrect: ReturnType<typeof useGamificationStore.getState>["recordCorrect"];
  onWrong: ReturnType<typeof useGamificationStore.getState>["recordWrong"];
  onFinish: (r: Omit<GameSummary, "isNewBest">) => void;
}) {
  const buildWave = useCallback(() => {
    const picked = shuffle(words).slice(0, Math.min(5, words.length));
    return {
      left: shuffle(picked),
      right: shuffle(picked),
    };
  }, [words]);

  const [timeLeft, setTimeLeft] = useState(60);
  const [timeBonusKey, setTimeBonusKey] = useState(0);
  const [wave, setWave] = useState(() => buildWave());
  const [matched, setMatched] = useState<Set<string>>(() => new Set());
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [missedWords, setMissedWords] = useState<GameVocabWord[]>([]);
  const finishedRef = useRef(false);

  const statsRef = useRef({ score, maxCombo, correctCount, wrongCount, missedWords });
  statsRef.current = { score, maxCombo, correctCount, wrongCount, missedWords };

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (!finishedRef.current) {
            finishedRef.current = true;
            const st = statsRef.current;
            onFinish({
              gameId: "match",
              won: st.score >= 80,
              score: st.score,
              maxCombo: st.maxCombo,
              correctCount: st.correctCount,
              wrongCount: st.wrongCount,
              stars: st.score >= 240 ? 3 : st.score >= 120 ? 2 : st.score >= 50 ? 1 : 0,
              missedWords: st.missedWords,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [onFinish]);

  const tryMatch = (leftTerm: string, rightTerm: string) => {
    const wordObj = wave.left.find((w) => w.term === leftTerm);
    if (leftTerm.toLowerCase() === rightTerm.toLowerCase()) {
      const nextCombo = combo + 1;
      const pts = 15 + Math.min(25, nextCombo * 3);
      const nextMatched = new Set(matched);
      nextMatched.add(leftTerm);

      setMatched(nextMatched);
      setSelectedLeft(null);
      setSelectedRight(null);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setCorrectCount((c) => c + 1);
      setScore((s) => s + pts);
      setTimeLeft((sec) => Math.min(60, sec + 2));
      setTimeBonusKey((k) => k + 1);

      onWordResult?.(leftTerm, true);
      if (soundEnabled) {
        playWordOkSound();
        speakText(leftTerm, 1.02);
      }
      onCorrect({ baseXp: 8, silent: true });

      if (nextMatched.size >= wave.left.length) {
        setScore((s) => s + 20);
        window.setTimeout(() => {
          setMatched(new Set());
          setWave(buildWave());
        }, 320);
      }
    } else {
      setWrongPair({ left: leftTerm, right: rightTerm });
      setCombo(0);
      setWrongCount((w) => w + 1);
      if (wordObj) setMissedWords((prev) => [...prev, wordObj]);
      onWordResult?.(leftTerm, false);
      if (soundEnabled) playErrorSound();
      onWrong({ silent: true });

      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 420);
    }
  };

  const handleSelectLeft = (term: string) => {
    if (matched.has(term) || wrongPair) return;
    setSelectedLeft(term);
    if (selectedRight) tryMatch(term, selectedRight);
  };

  const handleSelectRight = (term: string) => {
    if (matched.has(term) || wrongPair) return;
    setSelectedRight(term);
    if (selectedLeft) tryMatch(selectedLeft, term);
  };

  return (
    <div className="space-y-4">
      {/* Live HUD */}
      <div className="luma-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LumaAnimatedAvatar
            mood={combo >= 3 ? "hyped" : wrongPair ? "encourage" : "happy"}
            className="h-11 w-11"
            rounded="rounded-xl"
          />
          <div>
            <div className="text-[18px] font-extrabold tabular-nums">
              {score} <span className="text-[12px] font-semibold opacity-70">{t("pts", "điểm")}</span>
            </div>
            {combo >= 2 && (
              <div className="inline-flex items-center gap-1 text-[11.5px] font-extrabold text-orange-500">
                <img src="/illustrations/icons/icon-streak.png" alt="" className="h-4 w-4 object-contain shrink-0" />
                Combo x{combo}
              </div>
            )}
          </div>
        </div>

        <div className="relative">
          {timeBonusKey > 0 && (
            <span
              key={timeBonusKey}
              className="luma-dmg-float pointer-events-none absolute -top-3 right-1 z-20 text-[13px] font-black text-emerald-400 drop-shadow"
            >
              +2s
            </span>
          )}
          <div
            className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-[16px] font-black tabular-nums ${
              timeLeft <= 10 ? "bg-rose-500 text-white animate-pulse" : ""
            }`}
            style={
              timeLeft > 10
                ? { backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }
                : undefined
            }
          >
            <img src="/illustrations/icons/icon-clock.png" alt="" className="h-5 w-5 object-contain shrink-0" />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      {/* 2-Column Match Board (Uniform fixed height so rows stay perfectly aligned) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          {wave.left.map((w) => {
            const isDone = matched.has(w.term);
            const isSel = selectedLeft === w.term;
            const isErr = wrongPair?.left === w.term;
            return (
              <button
                key={w.term}
                type="button"
                disabled={isDone}
                onClick={() => handleSelectLeft(w.term)}
                className={`w-full h-[68px] rounded-2xl border px-3.5 py-2 text-left flex flex-col justify-center transition-all duration-200 ${
                  isDone ? "opacity-25 pointer-events-none" : ""
                } ${isErr ? "luma-shake" : ""}`}
                style={{
                  backgroundColor: isErr
                    ? "var(--status-error-soft)"
                    : isSel
                      ? "var(--brand-primary-soft)"
                      : "var(--bg-surface)",
                  borderColor: isErr
                    ? "var(--status-error)"
                    : isSel
                      ? "var(--brand-primary)"
                      : "var(--border-subtle)",
                }}
              >
                <div className="text-[14.5px] font-extrabold truncate leading-tight">{w.term}</div>
                <div className="text-[11px] truncate mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {w.ipa ?? "\u00A0"}
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {wave.right.map((w) => {
            const isDone = matched.has(w.term);
            const isSel = selectedRight === w.term;
            const isErr = wrongPair?.right === w.term;
            return (
              <button
                key={w.term}
                type="button"
                disabled={isDone}
                onClick={() => handleSelectRight(w.term)}
                className={`w-full h-[68px] rounded-2xl border px-3.5 py-2 text-left flex items-center transition-all duration-200 ${
                  isDone ? "opacity-25 pointer-events-none" : ""
                } ${isErr ? "luma-shake" : ""}`}
                style={{
                  backgroundColor: isErr
                    ? "var(--status-error-soft)"
                    : isSel
                      ? "var(--brand-primary-soft)"
                      : "var(--bg-surface)",
                  borderColor: isErr
                    ? "var(--status-error)"
                    : isSel
                      ? "var(--brand-primary)"
                      : "var(--border-subtle)",
                }}
              >
                <span className="text-[13.5px] font-bold leading-snug line-clamp-2">
                  {w.meaningVi}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// GAME 3: 🧩 WORD SCRAMBLE (TACTILE LETTER TILES + KEYBOARD TYPING + HINT!)
// =============================================================================
function WordScrambleGame({
  t,
  words,
  soundEnabled,
  onWordResult,
  onCorrect,
  onWrong,
  onFinish,
}: {
  t: (en: string, vi: string) => string;
  words: GameVocabWord[];
  soundEnabled: boolean;
  onWordResult?: (term: string, isCorrect: boolean) => void;
  onCorrect: ReturnType<typeof useGamificationStore.getState>["recordCorrect"];
  onWrong: ReturnType<typeof useGamificationStore.getState>["recordWrong"];
  onFinish: (r: Omit<GameSummary, "isNewBest">) => void;
}) {
  const totalRounds = Math.min(8, Math.max(1, words.length));
  const [queue] = useState(() => {
    // Prefer single-word or short-phrase terms that are fun to scramble
    const clean = words.filter((w) => w.term.replace(/[^a-zA-Z]/g, "").length >= 3);
    const base = shuffle(clean.length >= 3 ? clean : words);
    const out: GameVocabWord[] = [];
    while (out.length < totalRounds) out.push(...shuffle(base));
    return out.slice(0, totalRounds);
  });

  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [missedWords, setMissedWords] = useState<GameVocabWord[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [status, setStatus] = useState<"playing" | "correct" | "wrong">("playing");

  const currentWord = queue[roundIdx]!;
  // Smart Scramble: single/short words -> letter tiles; long multi-word phrases -> word-block tiles!
  const isPhraseBlockMode = useMemo(() => {
    const parts = currentWord.term.trim().split(/\s+/).filter(Boolean);
    return parts.length >= 3 || (parts.length === 2 && currentWord.term.replace(/[^a-zA-Z]/g, "").length > 11);
  }, [currentWord]);

  const targetLetters = useMemo(() => {
    if (isPhraseBlockMode) {
      return currentWord.term.trim().split(/\s+/).filter(Boolean);
    }
    return currentWord.term.replace(/[^a-zA-Z]/g, "").toLowerCase().split("");
  }, [currentWord, isPhraseBlockMode]);

  const [tiles, setTiles] = useState<Array<{ id: number; ch: string; used: boolean }>>([]);
  const [pickedIds, setPickedIds] = useState<number[]>([]);

  useEffect(() => {
    const raw = targetLetters.map((ch, idx) => ({ id: idx, ch, used: false }));
    let scrambled = shuffle(raw);
    if (scrambled.length > 2 && scrambled.map((x) => x.ch).join("") === targetLetters.join("")) {
      scrambled = [...scrambled.slice(1), scrambled[0]!];
    }
    setTiles(scrambled);
    setPickedIds([]);
    setHintsUsed(0);
    setStatus("playing");
  }, [roundIdx, targetLetters]);

  const advanceRound = useCallback(
    (nextScore: number, nextMaxCombo: number, nextCorrect: number, nextWrong: number, nextMissed: GameVocabWord[]) => {
      if (roundIdx + 1 >= totalRounds) {
        const acc = nextCorrect / Math.max(1, nextCorrect + nextWrong);
        onFinish({
          gameId: "scramble",
          won: acc >= 0.5,
          score: nextScore,
          maxCombo: nextMaxCombo,
          correctCount: nextCorrect,
          wrongCount: nextWrong,
          stars: acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : acc >= 0.5 ? 1 : 0,
          missedWords: nextMissed,
        });
      } else {
        setRoundIdx((i) => i + 1);
      }
    },
    [roundIdx, totalRounds, onFinish],
  );

  const evaluateAttempt = useCallback(
    (nextPickedIds: number[], currentTiles: Array<{ id: number; ch: string; used: boolean }>) => {
      if (nextPickedIds.length !== targetLetters.length) return;
      const built = nextPickedIds
        .map((id) => currentTiles.find((x) => x.id === id)?.ch ?? "")
        .join("");
      const expected = targetLetters.join("");
      const isRight = built === expected;

      if (isRight) {
        const nextCombo = combo + 1;
        const pts = Math.max(10, 30 - hintsUsed * 5 + nextCombo * 3);
        const nextScore = score + pts;
        const nextMax = Math.max(maxCombo, nextCombo);
        const nextCorrect = correctCount + 1;

        setStatus("correct");
        setScore(nextScore);
        setCombo(nextCombo);
        setMaxCombo(nextMax);
        setCorrectCount(nextCorrect);
        onWordResult?.(currentWord.term, true);
        if (soundEnabled) {
          playWordOkSound();
          speakText(currentWord.term, 0.96);
        }
        onCorrect({ baseXp: 12, silent: true });

        window.setTimeout(() => {
          advanceRound(nextScore, nextMax, nextCorrect, wrongCount, missedWords);
        }, 720);
      } else {
        setStatus("wrong");
        setCombo(0);
        setWrongCount((w) => w + 1);
        setMissedWords((prev) => [...prev, currentWord]);
        onWordResult?.(currentWord.term, false);
        if (soundEnabled) playErrorSound();
        onWrong({ silent: true });

        window.setTimeout(() => {
          setTiles((prev) => prev.map((x) => ({ ...x, used: false })));
          setPickedIds([]);
          setStatus("playing");
        }, 520);
      }
    },
    [
      targetLetters,
      combo,
      hintsUsed,
      score,
      maxCombo,
      correctCount,
      wrongCount,
      missedWords,
      currentWord,
      soundEnabled,
      onWordResult,
      onCorrect,
      onWrong,
      advanceRound,
    ],
  );

  const handlePickTile = useCallback(
    (tileId: number) => {
      if (status !== "playing") return;
      const target = tiles.find((x) => x.id === tileId);
      if (!target || target.used) return;
      const nextTiles = tiles.map((x) => (x.id === tileId ? { ...x, used: true } : x));
      const nextPicked = [...pickedIds, tileId];
      setTiles(nextTiles);
      setPickedIds(nextPicked);
      evaluateAttempt(nextPicked, nextTiles);
    },
    [status, tiles, pickedIds, evaluateAttempt],
  );

  const handleRemoveLast = useCallback(() => {
    if (status !== "playing" || pickedIds.length === 0) return;
    const lastId = pickedIds[pickedIds.length - 1]!;
    setPickedIds((prev) => prev.slice(0, -1));
    setTiles((prev) => prev.map((x) => (x.id === lastId ? { ...x, used: false } : x)));
  }, [status, pickedIds]);

  const handleHint = () => {
    if (status !== "playing" || pickedIds.length >= targetLetters.length) return;
    const nextExpectedChar = targetLetters[pickedIds.length]!;
    const matchingTile = tiles.find((x) => !x.used && x.ch === nextExpectedChar);
    if (!matchingTile) return;
    setHintsUsed((h) => h + 1);
    handlePickTile(matchingTile.id);
  };

  // Support direct keyboard typing + Backspace!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (status !== "playing") return;
      if (e.key === "Backspace") {
        e.preventDefault();
        handleRemoveLast();
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        const ch = e.key.toLowerCase();
        const avail = tiles.find((x) => !x.used && x.ch === ch);
        if (avail) {
          e.preventDefault();
          handlePickTile(avail.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, tiles, handlePickTile, handleRemoveLast]);

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="luma-card px-5 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-[13px] font-extrabold">
          <span className="rounded-full px-3 py-1" style={{ backgroundColor: "var(--bg-elevated)" }}>
            {roundIdx + 1} / {totalRounds}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums" style={{ color: "var(--brand-primary-text)" }}>
            <Zap className="h-4 w-4" />
            {score} {t("pts", "điểm")}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1 text-[12px] font-extrabold text-white transition-opacity ${
            combo >= 2 ? "opacity-100 luma-combo-pulse" : "opacity-0 pointer-events-none"
          }`}
        >
          <img src="/illustrations/icons/icon-streak.png" alt="" className="h-4 w-4 object-contain shrink-0" />
          Combo x{Math.max(2, combo)}
        </span>
      </div>

      {/* Main Scramble Board */}
      <div className="luma-card p-6 sm:p-8 space-y-6 text-center">
        <div className="space-y-2">
          <div className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            {t("Build the English word (click tiles or type)", "Ghép từ tiếng Anh (bấm chữ hoặc gõ bàn phím)")}
          </div>
          <div className="text-xl sm:text-2xl font-extrabold leading-snug">
            {currentWord.meaningVi}
          </div>
          <div className="flex items-center justify-center gap-2 min-h-[28px]">
            {currentWord.ipa && (
              <span className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                {currentWord.ipa}
              </span>
            )}
            <button
              type="button"
              onClick={() => speakText(currentWord.term, 0.92)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-bold transition hover:opacity-85"
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{t("Listen", "Nghe gợi ý")}</span>
            </button>
          </div>
        </div>

        {/* Target Letter Slots */}
        <div className={`flex flex-wrap items-center justify-center gap-2 min-h-[56px] ${status === "wrong" ? "luma-shake" : ""}`}>
          {targetLetters.map((_, slotIdx) => {
            const tileId = pickedIds[slotIdx];
            const tile = tileId !== undefined ? tiles.find((x) => x.id === tileId) : null;
            return (
              <button
                key={slotIdx}
                type="button"
                disabled={!tile || status !== "playing"}
                onClick={() => {
                  if (tileId === undefined || status !== "playing") return;
                  setPickedIds((prev) => prev.filter((id) => id !== tileId));
                  setTiles((prev) => prev.map((x) => (x.id === tileId ? { ...x, used: false } : x)));
                }}
                className={`h-12 ${isPhraseBlockMode ? "min-w-[72px] px-3.5 text-[14px]" : "w-11 sm:w-12 text-lg uppercase"} rounded-2xl border-2 font-extrabold flex items-center justify-center transition-all ${
                  tile ? "luma-tile-pop shadow-sm" : ""
                }`}
                style={{
                  backgroundColor:
                    status === "correct"
                      ? "var(--status-success-soft)"
                      : status === "wrong"
                        ? "var(--status-error-soft)"
                        : tile
                          ? "var(--brand-primary-soft)"
                          : "var(--bg-elevated)",
                  borderColor:
                    status === "correct"
                      ? "var(--status-success)"
                      : status === "wrong"
                        ? "var(--status-error)"
                        : tile
                          ? "var(--brand-primary)"
                          : "var(--border-subtle)",
                  color:
                    status === "correct"
                      ? "var(--status-success-text)"
                      : status === "wrong"
                        ? "var(--status-error-text)"
                        : "var(--text-primary)",
                }}
              >
                {tile ? tile.ch : ""}
              </button>
            );
          })}
        </div>

        {/* Scrambled Letter Bank */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              disabled={tile.used || status !== "playing"}
              onClick={() => handlePickTile(tile.id)}
              className={`h-12 ${isPhraseBlockMode ? "min-w-[64px] px-3.5 text-[14px]" : "w-11 sm:w-12 text-lg uppercase"} rounded-2xl border font-extrabold transition-all ${
                tile.used
                  ? "opacity-20 scale-90 pointer-events-none"
                  : "hover:-translate-y-0.5 hover:border-[var(--brand-primary)] active:scale-95 shadow-xs"
              }`}
              style={{
                backgroundColor: "var(--bg-surface-strong)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              {tile.ch}
            </button>
          ))}
        </div>

        {/* Controls: Hint + Backspace + Skip */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={status !== "playing" || pickedIds.length >= targetLetters.length}
            onClick={handleHint}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold transition hover:opacity-85 disabled:opacity-45"
            style={{ color: "var(--accent-warm-text)" }}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span>{t("Hint 1 letter", "Gợi ý 1 chữ")}</span>
          </button>
          <button
            type="button"
            disabled={status !== "playing" || pickedIds.length === 0}
            onClick={handleRemoveLast}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold transition hover:opacity-85 disabled:opacity-45"
          >
            <Delete className="h-3.5 w-3.5" />
            <span>{t("Undo", "Xóa chữ")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// GAME 4: 🎧 AUDIO RUSH (PURE LISTENING REFLEX — NO ENGLISH TEXT SHOWN!)
// =============================================================================
function AudioRushGame({
  t,
  words,
  fullPool,
  soundEnabled,
  onWordResult,
  onCorrect,
  onWrong,
  onFinish,
}: {
  t: (en: string, vi: string) => string;
  words: GameVocabWord[];
  fullPool: GameVocabWord[];
  soundEnabled: boolean;
  onWordResult?: (term: string, isCorrect: boolean) => void;
  onCorrect: ReturnType<typeof useGamificationStore.getState>["recordCorrect"];
  onWrong: ReturnType<typeof useGamificationStore.getState>["recordWrong"];
  onFinish: (r: Omit<GameSummary, "isNewBest">) => void;
}) {
  const totalRounds = Math.min(10, Math.max(1, words.length));
  const [queue] = useState(() => {
    const base = shuffle(words);
    const out: GameVocabWord[] = [];
    while (out.length < totalRounds) out.push(...shuffle(base));
    return out.slice(0, totalRounds);
  });

  const [roundIdx, setRoundIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [missedWords, setMissedWords] = useState<GameVocabWord[]>([]);
  const [locked, setLocked] = useState<{ term: string; ok: boolean } | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);

  const fullPoolRef = useRef(fullPool);
  fullPoolRef.current = fullPool;

  const currentWord = queue[roundIdx]!;
  // Freeze options per round so parent re-renders never re-shuffle choices mid-click!
  const options = useMemo(
    () => buildOptions(currentWord, fullPoolRef.current, 4),
    [currentWord.term, roundIdx],
  );

  const playCurrentAudio = useCallback(
    (rate = 0.96) => {
      setIsReplaying(true);
      speakText(currentWord.term, rate);
      window.setTimeout(() => setIsReplaying(false), 900);
    },
    [currentWord],
  );

  useEffect(() => {
    if (soundEnabled) playCurrentAudio(0.96);
  }, [currentWord, soundEnabled, playCurrentAudio]);

  const handlePick = useCallback(
    (opt: GameVocabWord) => {
      if (locked) return;
      const isRight = opt.term.toLowerCase() === currentWord.term.toLowerCase();
      setLocked({ term: opt.term, ok: isRight });
      onWordResult?.(currentWord.term, isRight);

      if (isRight) {
        const nextCombo = combo + 1;
        const nextScore = score + 25 + nextCombo * 4;
        const nextMax = Math.max(maxCombo, nextCombo);
        const nextCorrect = correctCount + 1;
        setScore(nextScore);
        setCombo(nextCombo);
        setMaxCombo(nextMax);
        setCorrectCount(nextCorrect);
        if (soundEnabled) playWordOkSound();
        onCorrect({ baseXp: 12, silent: true });

        window.setTimeout(() => {
          setLocked(null);
          if (roundIdx + 1 >= totalRounds) {
            onFinish({
              gameId: "audio",
              won: true,
              score: nextScore,
              maxCombo: nextMax,
              correctCount: nextCorrect,
              wrongCount,
              stars: lives === 3 ? 3 : lives === 2 ? 2 : 1,
              missedWords,
            });
          } else {
            setRoundIdx((i) => i + 1);
          }
        }, 700);
      } else {
        const nextLives = lives - 1;
        const nextWrong = wrongCount + 1;
        const nextMissed = [...missedWords, currentWord];
        setLives(nextLives);
        setCombo(0);
        setWrongCount(nextWrong);
        setMissedWords(nextMissed);
        if (soundEnabled) {
          playErrorSound();
          // Replay slowly after error chime so ear + revealed text lock together
          window.setTimeout(() => playCurrentAudio(0.8), 280);
        }
        onWrong({ silent: true });

        window.setTimeout(() => {
          setLocked(null);
          if (nextLives <= 0 || roundIdx + 1 >= totalRounds) {
            onFinish({
              gameId: "audio",
              won: nextLives > 0,
              score,
              maxCombo,
              correctCount,
              wrongCount: nextWrong,
              stars: nextLives === 3 ? 3 : nextLives === 2 ? 2 : nextLives === 1 ? 1 : 0,
              missedWords: nextMissed,
            });
          } else {
            setRoundIdx((i) => i + 1);
          }
        }, 1650);
      }
    },
    [
      locked,
      currentWord,
      onWordResult,
      combo,
      score,
      maxCombo,
      correctCount,
      wrongCount,
      lives,
      missedWords,
      soundEnabled,
      onCorrect,
      onWrong,
      roundIdx,
      totalRounds,
      onFinish,
    ],
  );

  // Keyboard shortcuts: 1-4 to pick, Space/R to replay audio
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked) return;
      if (e.key === " " || e.key.toLowerCase() === "r") {
        e.preventDefault();
        playCurrentAudio(0.95);
        return;
      }
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx !== -1 && options[idx]) {
        e.preventDefault();
        handlePick(options[idx]!);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, options, handlePick, playCurrentAudio]);

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="luma-card px-5 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`h-5 w-5 transition-all ${
                i < lives ? "fill-rose-500 text-rose-500 scale-100" : "text-slate-500/40 scale-75"
              }`}
            />
          ))}
        </div>
        <span className="rounded-full px-3 py-1 text-[12.5px] font-extrabold tabular-nums" style={{ backgroundColor: "var(--bg-elevated)" }}>
          {roundIdx + 1}/{totalRounds} · {score} {t("pts", "điểm")}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1 text-[12px] font-extrabold text-white transition-opacity ${
            combo >= 2 ? "opacity-100 luma-combo-pulse" : "opacity-0 pointer-events-none"
          }`}
        >
          <img src="/illustrations/icons/icon-streak.png" alt="" className="h-4 w-4 object-contain shrink-0" />
          x{Math.max(2, combo)}
        </span>
      </div>

      {/* Audio Pulse Stage */}
      <div
        className="luma-card p-6 sm:p-8 text-center space-y-5"
        style={{
          background:
            "linear-gradient(135deg, var(--bg-surface-strong) 0%, var(--brand-primary-soft) 100%)",
        }}
      >
        <div className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          {t("Listen carefully & pick the matching meaning", "Lắng nghe phát âm & chọn nhanh nghĩa đúng")}
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => playCurrentAudio(0.95)}
            className="btn-accent relative flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition hover:scale-105 active:scale-95"
            title={t("Replay audio (Space)", "Nghe lại (Space)")}
          >
            {isReplaying && (
              <span
                className="luma-speak-halo pointer-events-none absolute inset-0 rounded-full border-4"
                style={{ borderColor: "var(--brand-primary)" }}
              />
            )}
            <Volume2 className="h-9 w-9" />
          </button>

          {/* Animated Equalizer Bars OR Revealed Word after Answer */}
          <div className="min-h-[34px] flex items-center justify-center">
            {locked ? (
              <div className="text-xl font-extrabold tracking-tight" style={{ color: "var(--brand-primary-text)" }}>
                {currentWord.term} {currentWord.ipa ? <span className="text-xs font-semibold opacity-70">{currentWord.ipa}</span> : null}
              </div>
            ) : (
              <div className="flex items-end gap-1.5 h-6">
                {[0, 1, 2, 3, 4].map((b) => (
                  <span
                    key={b}
                    className={`w-1.5 rounded-full ${isReplaying ? "luma-eq-bar h-6" : "h-2.5 opacity-55"}`}
                    style={{
                      backgroundColor: "var(--brand-primary)",
                      animationDelay: `${b * 110}ms`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => playCurrentAudio(0.72)}
            className="glass-pill rounded-full px-3.5 py-1 text-[11.5px] font-bold transition hover:opacity-85"
            style={{ color: "var(--brand-primary-text)" }}
          >
            🐢 {t("Slow 0.7x", "Nghe chậm 0.7x")}
          </button>
        </div>

        {/* 4 Meaning Choices (Uniform height + 1-4 hotkeys) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          {options.map((opt, idx) => {
            const isPicked = locked?.term === opt.term;
            const isActualCorrect =
              locked && opt.term.toLowerCase() === currentWord.term.toLowerCase();
            return (
              <button
                key={opt.term}
                type="button"
                disabled={Boolean(locked)}
                onClick={() => handlePick(opt)}
                className={`relative h-[68px] overflow-hidden flex items-center justify-center rounded-2xl border px-10 py-2 text-[13.5px] sm:text-[14px] font-bold leading-snug transition-colors duration-150 ${
                  isPicked && !locked?.ok ? "luma-shake" : ""
                }`}
                style={{
                  backgroundColor: isActualCorrect
                    ? "var(--status-success-soft)"
                    : isPicked && !locked?.ok
                      ? "var(--status-error-soft)"
                      : "var(--bg-surface-strong)",
                  borderColor: isActualCorrect
                    ? "var(--status-success)"
                    : isPicked && !locked?.ok
                      ? "var(--status-error)"
                      : "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <span
                  className="hidden sm:inline-flex absolute left-3 h-6 w-6 items-center justify-center rounded-lg text-[11px] font-extrabold opacity-65"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  {idx + 1}
                </span>
                <span className="line-clamp-2">{opt.meaningVi}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
