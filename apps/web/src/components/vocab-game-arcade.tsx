"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Clock,
  Flame,
  Gamepad2,
  Heart,
  Rocket,
  RotateCcw,
  Shield,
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

export type VocabGameId = "boss" | "match" | "meteor";

interface VocabGameArcadeProps {
  t: (en: string, vi: string) => string;
  title: string;
  words: GameVocabWord[];
  distractorPool: GameVocabWord[];
  savedTermsSet?: Set<string>;
  onWordResult?: (term: string, isCorrect: boolean) => void;
  onSaveWord?: (word: GameVocabWord) => void;
  onExit: () => void;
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

  // Ensure every game always has enough words (borrowing seamlessly from track pool for small topics)
  const playableWords = useMemo(() => {
    if (primaryPool.length >= 6) return primaryPool;
    const extra = fullPool.filter(
      (w) => !primaryPool.some((p) => p.term.toLowerCase() === w.term.toLowerCase()),
    );
    return [...primaryPool, ...shuffle(extra).slice(0, Math.max(0, 8 - primaryPool.length))];
  }, [primaryPool, fullPool]);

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
            "Save a few more words to your Notebook or choose a topic from the Library to unlock all 4 games.",
            "Hãy lưu thêm vài từ vào Sổ tay hoặc chọn một chủ đề trong Kho từ vựng để chơi trọn bộ 4 game nhé.",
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
      <div className="mx-auto max-w-2xl space-y-4 page-enter">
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
                <Flame className="h-5 w-5 fill-current" />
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
              <Gamepad2 className="h-4 w-4" />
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
        titleVi: "Đấu Boss Từ vựng 1v1",
        titleEn: "Vocab Boss Battle",
        descVi: "Trả lời nhanh để tung đòn chí mạng hạ Boss 100 HP! Combo càng cao sát thương càng khủng.",
        descEn: "Answer fast to unleash critical hits on the 100 HP Boss! Higher combos deal massive damage.",
        badgeVi: "⚔️ Cực cuốn",
        badgeEn: "⚔️ Action RPG",
        gradient: "linear-gradient(135deg, rgba(239, 68, 68, 0.16) 0%, rgba(168, 85, 247, 0.16) 100%)",
        accent: "#F43F5E",
      },
      {
        id: "match",
        icon: Zap,
        titleVi: "Ghép đôi siêu tốc 60s",
        titleEn: "60s Word Match Sprint",
        descVi: "Nối nhanh 5 cặp Anh – Việt trước khi hết giờ. Mỗi cặp đúng cộng +2 giây và nhân Combo!",
        descEn: "Connect 5 EN–VI pairs fast before the timer runs out. Every match adds +2s & builds Combo!",
        badgeVi: "⚡ Phản xạ",
        badgeEn: "⚡ Speed",
        gradient: "linear-gradient(135deg, rgba(20, 184, 166, 0.18) 0%, rgba(56, 189, 248, 0.14) 100%)",
        accent: "#14B8A6",
      },
      {
        id: "meteor",
        icon: Rocket,
        titleVi: "Thiên thạch Từ vựng",
        titleEn: "Word Meteor Defense",
        descVi: "Phá hủy các thiên thạch tiếng Anh đang rơi xuống trước khi chạm khiên bảo vệ (3 khiên 🛡️)!",
        descEn: "Blast falling English meteors with the right meaning before they breach your 3 shields!",
        badgeVi: "🚀 Arcade Vũ trụ",
        badgeEn: "🚀 Space Arcade",
        gradient: "linear-gradient(135deg, rgba(245, 158, 11, 0.18) 0%, rgba(59, 130, 246, 0.16) 100%)",
        accent: "#F59E0B",
      },
    ];

    return (
      <div className="mx-auto max-w-4xl space-y-5 page-enter">
        {/* Arcade Header Banner with 3D Animated Luma */}
        <div
          className="luma-card p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border"
          style={{
            background:
              "linear-gradient(135deg, var(--brand-primary-soft) 0%, var(--bg-surface) 70%)",
            borderColor: "var(--brand-primary)",
          }}
        >
          <div className="flex items-center gap-4">
            <LumaAnimatedAvatar mood="hyped" className="h-16 w-16 sm:h-20 sm:w-20" rounded="rounded-3xl" />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--brand-primary-text)" }}>
                <Gamepad2 className="h-4 w-4" />
                <span>{t("Luma Vocab Arcade", "Đấu trường Trò chơi Từ vựng")}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">{title}</h2>
              <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  `Playing with ${playableWords.length} words · Results sync right back to your learning progress!`,
                  `Đang chơi với ${playableWords.length} từ · Chơi xong vẫn tự động cập nhật tiến độ & lịch ôn tập!`,
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("Normal Study", "Học kiểu thường")}</span>
          </button>
        </div>

        <InlineMascotComboBar
          t={t}
          extraLabel={t("Pick a mini-game to start your Combo streak!", "Chọn 1 trò chơi bên dưới để phá kỷ lục Combo nào!")}
        />

        {/* 3 Game Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {games.map((g) => {
            const Icon = g.icon;
            const best = bestScores[`vocab_${g.id}`] ?? 0;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => launchGame(g.id)}
                className="luma-card luma-card-interactive group p-5 text-left flex flex-col justify-between gap-4 border transition-all hover:scale-[1.015]"
                style={{ background: g.gradient, borderColor: "var(--border-subtle)" }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md transition-transform group-hover:scale-110"
                      style={{ backgroundColor: g.accent }}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <div className="flex items-center gap-1.5">
                      {best > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-500">
                          <Trophy className="h-3 w-3" />
                          {best}
                        </span>
                      )}
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                        style={{ backgroundColor: "var(--bg-surface)", color: g.accent }}
                      >
                        {t(g.badgeEn, g.badgeVi)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[17px] font-extrabold tracking-tight">
                      {t(g.titleEn, g.titleVi)}
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {t(g.descEn, g.descVi)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t text-[12.5px] font-extrabold" style={{ borderColor: "var(--border-subtle)", color: g.accent }}>
                  <span>{t("Play Now", "Chơi ngay")}</span>
                  <span className="transition-transform group-hover:translate-x-1">→</span>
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
    <div className="mx-auto max-w-3xl space-y-4 page-enter">
      {activeGame === "boss" && (
        <>
          {renderGameHeader(t("⚔️ Vocab Boss Battle", "⚔️ Đấu Boss Từ vựng"))}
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
      {activeGame === "match" && (
        <>
          {renderGameHeader(t("⚡ 60s Word Match", "⚡ Ghép đôi siêu tốc 60s"))}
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
      {activeGame === "meteor" && (
        <>
          {renderGameHeader(t("🚀 Word Meteor Defense", "🚀 Thiên thạch Từ vựng"))}
          <WordMeteorGame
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
  const [dmgPopup, setDmgPopup] = useState<{ target: "boss" | "luma"; text: string; key: number } | null>(null);
  const [lockedOption, setLockedOption] = useState<{ term: string; ok: boolean } | null>(null);

  const currentWord = queue[qIdx % queue.length]!;
  const options = useMemo(() => buildOptions(currentWord, fullPool, 4), [currentWord, fullPool]);

  useEffect(() => {
    if (soundEnabled) speakText(currentWord.term, 0.96);
  }, [currentWord, soundEnabled]);

  const handleChoose = (opt: GameVocabWord) => {
    if (lockedOption) return;
    const isRight = opt.term.toLowerCase() === currentWord.term.toLowerCase();
    setLockedOption({ term: opt.term, ok: isRight });
    onWordResult?.(currentWord.term, isRight);

    if (isRight) {
      const nextCombo = combo + 1;
      const isCrit = nextCombo >= 3;
      const dmg = isCrit ? 24 : 16;
      const nextBossHp = Math.max(0, bossHp - dmg);
      const pts = isCrit ? 35 : 20;

      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setCorrectCount((c) => c + 1);
      setScore((s) => s + pts);
      setBossHp(nextBossHp);
      setAnimState("lumaAttack");
      setDmgPopup({
        target: "boss",
        text: isCrit ? `-${dmg} CRIT! 🔥` : `-${dmg}`,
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
      }, 620);
    } else {
      const dmg = 20;
      const nextLumaHp = Math.max(0, lumaHp - dmg);
      setCombo(0);
      setWrongCount((w) => w + 1);
      setMissedWords((prev) => [...prev, currentWord]);
      setLumaHp(nextLumaHp);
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
  };

  const lumaMood =
    animState === "bossAttack"
      ? "encourage"
      : combo >= 3
        ? "hyped"
        : "happy";

  return (
    <div className="space-y-4">
      {/* Arena Stage */}
      <div
        className="luma-card relative overflow-hidden p-5 sm:p-6 border"
        style={{
          background:
            "radial-gradient(circle at 20% 30%, rgba(20, 184, 166, 0.18), transparent 55%), radial-gradient(circle at 80% 30%, rgba(244, 63, 94, 0.2), transparent 55%), var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        {/* Top Score / Combo Pill */}
        <div className="flex items-center justify-between text-[12px] font-extrabold mb-4">
          <span className="inline-flex items-center gap-1 rounded-full px-3 py-1" style={{ backgroundColor: "var(--bg-elevated)" }}>
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            {score} {t("pts", "điểm")}
          </span>
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1 text-white luma-combo-pulse">
              <Flame className="h-3.5 w-3.5 fill-current" />
              Combo x{combo} {combo >= 3 ? "· CRIT!" : ""}
            </span>
          )}
        </div>

        {/* Fighters Row */}
        <div className="grid grid-cols-2 gap-4 items-center">
          {/* Player: Luma */}
          <div className="flex flex-col items-center gap-2 relative">
            {dmgPopup?.target === "luma" && (
              <span
                key={dmgPopup.key}
                className="luma-dmg-float pointer-events-none absolute -top-2 left-1/2 z-20 whitespace-nowrap text-lg font-black text-rose-500 drop-shadow"
              >
                {dmgPopup.text}
              </span>
            )}
            <div className={animState === "lumaAttack" ? "luma-attack-right" : animState === "bossAttack" ? "luma-shake" : ""}>
              <LumaAnimatedAvatar mood={lumaMood} className="h-20 w-20 sm:h-24 sm:w-24" rounded="rounded-3xl" />
            </div>
            <div className="w-full max-w-[170px] space-y-1">
              <div className="flex justify-between text-[11.5px] font-extrabold">
                <span>Luma</span>
                <span className="text-emerald-400">{lumaHp}/100</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-300"
                  style={{ width: `${lumaHp}%` }}
                />
              </div>
            </div>
          </div>

          {/* Boss: Vocab Dragon */}
          <div className="flex flex-col items-center gap-2 relative">
            {dmgPopup?.target === "boss" && (
              <span
                key={dmgPopup.key}
                className="luma-dmg-float pointer-events-none absolute -top-2 left-1/2 z-20 whitespace-nowrap text-lg font-black text-amber-400 drop-shadow"
              >
                {dmgPopup.text}
              </span>
            )}
            <div
              className={`h-20 w-20 sm:h-24 sm:w-24 overflow-hidden rounded-3xl border-2 border-rose-500/70 shadow-lg ${
                animState === "bossAttack"
                  ? "luma-attack-left"
                  : animState === "lumaAttack"
                    ? "luma-shake brightness-125"
                    : "luma-float"
              }`}
            >
              <img
                src="/illustrations/luma-boss.jpg"
                alt="Vocab Boss"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="w-full max-w-[170px] space-y-1">
              <div className="flex justify-between text-[11.5px] font-extrabold">
                <span>Vocab Boss</span>
                <span className="text-rose-400">{bossHp}/100</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-purple-500 transition-all duration-300"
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
          {currentWord.ipa && (
            <div className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
              {currentWord.ipa}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {options.map((opt) => {
            const isPicked = lockedOption?.term === opt.term;
            const isActualCorrect =
              lockedOption && opt.term.toLowerCase() === currentWord.term.toLowerCase();
            return (
              <button
                key={opt.term}
                type="button"
                disabled={Boolean(lockedOption)}
                onClick={() => handleChoose(opt)}
                className={`rounded-2xl border p-3.5 text-[14px] font-bold transition-all hover:scale-[1.01] ${
                  isPicked && !lockedOption?.ok ? "luma-shake" : ""
                }`}
                style={{
                  backgroundColor: isActualCorrect
                    ? "rgba(16, 185, 129, 0.22)"
                    : isPicked && !lockedOption?.ok
                      ? "rgba(244, 63, 94, 0.22)"
                      : "var(--bg-elevated)",
                  borderColor: isActualCorrect
                    ? "#10B981"
                    : isPicked && !lockedOption?.ok
                      ? "#F43F5E"
                      : "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                {opt.meaningVi}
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
                <Flame className="h-3.5 w-3.5 fill-current" />
                Combo x{combo}
              </div>
            )}
          </div>
        </div>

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
          <Clock className="h-4 w-4" />
          <span>{timeLeft}s</span>
        </div>
      </div>

      {/* 2-Column Match Board */}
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
                className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                  isDone ? "opacity-20 scale-95 pointer-events-none" : "hover:scale-[1.015]"
                } ${isErr ? "luma-shake" : ""}`}
                style={{
                  backgroundColor: isErr
                    ? "rgba(244, 63, 94, 0.2)"
                    : isSel
                      ? "var(--brand-primary-soft)"
                      : "var(--bg-surface)",
                  borderColor: isErr
                    ? "#F43F5E"
                    : isSel
                      ? "var(--brand-primary)"
                      : "var(--border-subtle)",
                }}
              >
                <div className="text-[15px] font-extrabold truncate">{w.term}</div>
                {w.ipa && (
                  <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                    {w.ipa}
                  </div>
                )}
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
                className={`w-full min-h-[62px] rounded-2xl border p-3.5 text-left flex items-center transition-all ${
                  isDone ? "opacity-20 scale-95 pointer-events-none" : "hover:scale-[1.015]"
                } ${isErr ? "luma-shake" : ""}`}
                style={{
                  backgroundColor: isErr
                    ? "rgba(244, 63, 94, 0.2)"
                    : isSel
                      ? "var(--brand-primary-soft)"
                      : "var(--bg-surface)",
                  borderColor: isErr
                    ? "#F43F5E"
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
// GAME 3: 🚀 WORD METEOR DEFENSE (FALLING SPACE METEORS + 3 SHIELDS + LASER!)
// =============================================================================
function WordMeteorGame({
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
  const totalWaves = Math.min(10, Math.max(6, words.length));
  const [queue] = useState(() => {
    const base = shuffle(words);
    const out: GameVocabWord[] = [];
    while (out.length < totalWaves) out.push(...shuffle(base));
    return out.slice(0, totalWaves);
  });

  const [waveIdx, setWaveIdx] = useState(0);
  const [shields, setShields] = useState(3);
  const [fallPct, setFallPct] = useState(0); // 0 -> 100%
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [missedWords, setMissedWords] = useState<GameVocabWord[]>([]);
  const [blastEffect, setBlastEffect] = useState<"hit" | "miss" | null>(null);
  const finishedRef = useRef(false);

  const currentWord = queue[waveIdx]!;
  const options = useMemo(() => buildOptions(currentWord, fullPool, 4), [currentWord, fullPool]);

  const stateRef = useRef({
    waveIdx,
    shields,
    score,
    combo,
    maxCombo,
    correctCount,
    wrongCount,
    missedWords,
    currentWord,
  });
  stateRef.current = {
    waveIdx,
    shields,
    score,
    combo,
    maxCombo,
    correctCount,
    wrongCount,
    missedWords,
    currentWord,
  };

  useEffect(() => {
    if (soundEnabled && currentWord) speakText(currentWord.term, 1.0);
  }, [currentWord, soundEnabled]);

  const advanceOrEnd = useCallback(
    (nextShields: number, nextWave: number, overrides: Partial<typeof stateRef.current>) => {
      if (finishedRef.current) return;
      const st = { ...stateRef.current, ...overrides };
      if (nextShields <= 0 || nextWave >= totalWaves) {
        finishedRef.current = true;
        onFinish({
          gameId: "meteor",
          won: nextShields > 0,
          score: st.score,
          maxCombo: st.maxCombo,
          correctCount: st.correctCount,
          wrongCount: st.wrongCount,
          stars: nextShields === 3 ? 3 : nextShields === 2 ? 2 : nextShields === 1 ? 1 : 0,
          missedWords: st.missedWords,
        });
      } else {
        setWaveIdx(nextWave);
        setFallPct(0);
      }
    },
    [onFinish, totalWaves],
  );

  // Falling meteor loop (accelerates gently each wave)
  useEffect(() => {
    if (blastEffect) return;
    const stepPerTick = 1.15 + waveIdx * 0.14;
    const timer = window.setInterval(() => {
      setFallPct((prev) => {
        const next = prev + stepPerTick;
        if (next >= 100) {
          window.clearInterval(timer);
          const st = stateRef.current;
          const nextShields = st.shields - 1;
          const nextWrong = st.wrongCount + 1;
          const nextMissed = [...st.missedWords, st.currentWord];
          setShields(nextShields);
          setCombo(0);
          setWrongCount(nextWrong);
          setMissedWords(nextMissed);
          setBlastEffect("miss");
          onWordResult?.(st.currentWord.term, false);
          if (soundEnabled) playErrorSound();
          onWrong({ silent: true });

          window.setTimeout(() => {
            setBlastEffect(null);
            advanceOrEnd(nextShields, st.waveIdx + 1, {
              shields: nextShields,
              wrongCount: nextWrong,
              missedWords: nextMissed,
            });
          }, 550);
          return 100;
        }
        return next;
      });
    }, 80);
    return () => window.clearInterval(timer);
  }, [waveIdx, blastEffect, soundEnabled, onWordResult, onWrong, advanceOrEnd]);

  const handleFireLaser = (opt: GameVocabWord) => {
    if (blastEffect || finishedRef.current) return;
    const isRight = opt.term.toLowerCase() === currentWord.term.toLowerCase();
    onWordResult?.(currentWord.term, isRight);

    if (isRight) {
      const speedBonus = Math.round(((100 - fallPct) / 100) * 15);
      const nextCombo = combo + 1;
      const nextScore = score + 20 + speedBonus + nextCombo * 2;
      const nextMax = Math.max(maxCombo, nextCombo);
      const nextCorrect = correctCount + 1;

      setScore(nextScore);
      setCombo(nextCombo);
      setMaxCombo(nextMax);
      setCorrectCount(nextCorrect);
      setBlastEffect("hit");
      if (soundEnabled) playWordOkSound();
      onCorrect({ baseXp: 10, silent: true });

      window.setTimeout(() => {
        setBlastEffect(null);
        advanceOrEnd(shields, waveIdx + 1, {
          score: nextScore,
          maxCombo: nextMax,
          correctCount: nextCorrect,
        });
      }, 360);
    } else {
      const nextShields = shields - 1;
      const nextWrong = wrongCount + 1;
      const nextMissed = [...missedWords, currentWord];
      setShields(nextShields);
      setCombo(0);
      setWrongCount(nextWrong);
      setMissedWords(nextMissed);
      setBlastEffect("miss");
      if (soundEnabled) playErrorSound();
      onWrong({ silent: true });

      window.setTimeout(() => {
        setBlastEffect(null);
        advanceOrEnd(nextShields, waveIdx + 1, {
          shields: nextShields,
          wrongCount: nextWrong,
          missedWords: nextMissed,
        });
      }, 520);
    }
  };

  return (
    <div className="space-y-4">
      {/* Space Arena */}
      <div
        className={`relative h-64 sm:h-72 overflow-hidden rounded-3xl border-2 p-4 flex flex-col justify-between ${
          blastEffect === "miss" ? "luma-shake border-rose-500" : "border-indigo-500/40"
        }`}
        style={{
          background:
            "radial-gradient(ellipse at top, #1e1b4b 0%, #0f172a 60%, #020617 100%)",
        }}
      >
        {/* Top Space HUD */}
        <div className="relative z-10 flex items-center justify-between text-white text-[12px] font-extrabold">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`h-5 w-5 transition-all ${
                  i < shields ? "fill-rose-500 text-rose-500 scale-100" : "text-slate-600 scale-75"
                }`}
              />
            ))}
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1 backdrop-blur">
            Wave {waveIdx + 1}/{totalWaves} · {score} {t("pts", "đ")}
          </span>
          {combo >= 2 ? (
            <span className="rounded-full bg-orange-500 px-2.5 py-0.5 luma-combo-pulse">
              🔥 x{combo}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 opacity-75">
              <Shield className="h-3.5 w-3.5 text-cyan-400" />
              {shields}
            </span>
          )}
        </div>

        {/* Falling Meteor */}
        <div
          className="absolute left-1/2 -translate-x-1/2 transition-all duration-75 z-10"
          style={{ top: `${Math.min(72, 14 + fallPct * 0.58)}%` }}
        >
          <div
            className={`px-5 py-2.5 rounded-full border-2 font-extrabold text-white shadow-[0_0_25px_rgba(245,158,11,0.55)] flex items-center gap-2 whitespace-nowrap ${
              blastEffect === "hit"
                ? "scale-125 bg-emerald-500 border-emerald-200 opacity-0 transition-all duration-300"
                : blastEffect === "miss"
                  ? "bg-rose-600 border-rose-300"
                  : "bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 border-amber-200"
            }`}
          >
            <Rocket className="h-4 w-4 rotate-135" />
            <span className="text-[16px] sm:text-[18px]">{currentWord.term}</span>
          </div>
        </div>

        {/* Bottom Defense Shield Line + Luma Defender */}
        <div className="relative z-10 flex items-center justify-center gap-2 pt-2 border-t border-cyan-400/35">
          <LumaAnimatedAvatar
            mood={blastEffect === "miss" ? "encourage" : combo >= 3 ? "hyped" : "happy"}
            className="h-10 w-10"
            rounded="rounded-xl"
          />
          <span className="text-[11.5px] font-bold text-cyan-300">
            {blastEffect === "hit"
              ? t("💥 DIRECT HIT!", "💥 PHÁ HỦY THÀNH CÔNG!")
              : blastEffect === "miss"
                ? t("🛡️ Shield took damage!", "🛡️ Khiên vừa bị trúng đòn!")
                : t("Tap the matching meaning to fire laser!", "Bấm đúng nghĩa bên dưới để bắn tia laser!")}
          </span>
        </div>
      </div>

      {/* 4 Laser Target Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {options.map((opt) => (
          <button
            key={opt.term}
            type="button"
            disabled={Boolean(blastEffect)}
            onClick={() => handleFireLaser(opt)}
            className="luma-card p-3.5 text-[14px] font-bold text-center transition hover:border-[var(--brand-primary)] hover:scale-[1.01] active:scale-95"
          >
            {opt.meaningVi}
          </button>
        ))}
      </div>
    </div>
  );
}
