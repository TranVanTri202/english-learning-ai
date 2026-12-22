import { create } from "zustand";
import { apiClient } from "@/lib/api";
import { useCoachStore, type CoachTabTarget } from "@/stores/coach-store";

const VALID_COACH_TABS = new Set<CoachTabTarget>([
  "listening",
  "speaking",
  "reading",
  "writing",
  "translation",
  "grammar",
  "vocabulary",
  "review",
  "toeic",
]);

function unlockCurrentCoachTab() {
  if (typeof window === "undefined") return;
  const tab = new URLSearchParams(window.location.search).get("tab");
  if (tab && VALID_COACH_TABS.has(tab as CoachTabTarget)) {
    useCoachStore.getState().markTabActivity(tab as CoachTabTarget);
  }
}
import { fireConfetti } from "@/lib/confetti";
import { useAuthStore } from "@/stores/auth-store";

export type LumaMood =
  | "idle"
  | "happy"
  | "hyped"
  | "celebrate"
  | "encourage"
  | "thinking";

export interface ReactionPopupEvent {
  id: number;
  combo: number;
  mood: LumaMood;
  messageVi: string;
  messageEn: string;
}

function persistGameStatsToDb(stats: {
  bestCombo: number;
  bestScores: Record<string, number>;
}): void {
  if (!useAuthStore.getState().accessToken) return;
  void apiClient.updateMyPreferences({ gameStats: stats }).catch(() => {
    // Ignore transient network errors
  });
}

const HAPPY_LINES_VI = [
  "Chuẩn luôn! Giữ nhịp nhé ✨",
  "Đỉnh quá! Não đang bắt sóng rồi!",
  "Quá mượt! Tiếp tục nào 🚀",
  "Chính xác! Bạn làm rất tốt!",
];
const HAPPY_LINES_EN = [
  "Spot on! Keep the flow going ✨",
  "Awesome! You're locking this in!",
  "Smooth! Keep it rolling 🚀",
  "Nailed it! Sharp memory!",
];

const HYPED_LINES_VI = [
  "CHÁY QUÁ! Đang vào chuỗi bất bại 🔥",
  "Không thể cản nổi! Combo đỉnh thật sự ⚡",
  "Tuyệt đỉnh! Tốc độ phản xạ quá nhanh 🔥",
];
const HYPED_LINES_EN = [
  "ON FIRE! Unstoppable streak 🔥",
  "Crushing it! Insane combo ⚡",
  "Lightning fast reflexes! Keep going 🔥",
];

const ENCOURAGE_LINES_VI = [
  "Không sao, sai 1 lần là nhớ 10 lần! Thử lại nhé 💪",
  "Suýt trúng rồi! Nhìn kỹ đáp án là nhớ ngay thôi 🌟",
  "Cố lên nào, Luma ở đây cổ vũ bạn! 💙",
];
const ENCOURAGE_LINES_EN = [
  "No worries — mistakes build stronger memory! 💪",
  "Almost had it! One quick look and you'll nail it 🌟",
  "Keep going, Luma's cheering for you! 💙",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

let eventCounter = 1;

interface GamificationState {
  hydrated: boolean;
  combo: number;
  bestCombo: number;
  sessionXp: number;
  mood: LumaMood;
  bestScores: Record<string, number>;
  lastEvent: ReactionPopupEvent | null;
  hydrate: () => void;
  syncFromPreference: (
    gameStats?: {
      bestCombo?: number;
      bestScores?: Record<string, number>;
    } | null,
  ) => void;
  recordCorrect: (opts?: {
    baseXp?: number;
    messageVi?: string;
    messageEn?: string;
    silent?: boolean;
  }) => { nextCombo: number };
  recordWrong: (opts?: {
    messageVi?: string;
    messageEn?: string;
    silent?: boolean;
  }) => void;
  saveBestScore: (gameKey: string, score: number) => boolean;
  clearEvent: (id: number) => void;
  resetCombo: () => void;
}

export const useGamificationStore = create<GamificationState>((set, get) => ({
  hydrated: false,
  combo: 0,
  bestCombo: 0,
  sessionXp: 0,
  mood: "idle",
  bestScores: {},
  lastEvent: null,

  hydrate: () => {
    set({ hydrated: true });
  },

  syncFromPreference: (gameStats) => {
    if (!gameStats) {
      set({ hydrated: true });
      return;
    }
    set({
      hydrated: true,
      bestCombo:
        typeof gameStats.bestCombo === "number" && gameStats.bestCombo >= 0
          ? gameStats.bestCombo
          : 0,
      bestScores:
        gameStats.bestScores && typeof gameStats.bestScores === "object"
          ? gameStats.bestScores
          : {},
    });
  },

  recordCorrect: (opts) => {
    unlockCurrentCoachTab();
    const state = get();
    const nextCombo = state.combo + 1;
    const bestCombo = Math.max(state.bestCombo, nextCombo);

    let mood: LumaMood = "happy";
    if (nextCombo === 5 || nextCombo === 10 || nextCombo % 10 === 0) {
      mood = "celebrate";
      fireConfetti(nextCombo >= 10 ? "big" : "normal");
    } else if (nextCombo >= 3) {
      mood = "hyped";
    }

    const messageVi =
      opts?.messageVi ??
      (nextCombo >= 3 ? pick(HYPED_LINES_VI) : pick(HAPPY_LINES_VI));
    const messageEn =
      opts?.messageEn ??
      (nextCombo >= 3 ? pick(HYPED_LINES_EN) : pick(HAPPY_LINES_EN));

    if (bestCombo > state.bestCombo) {
      persistGameStatsToDb({
        bestCombo,
        bestScores: state.bestScores,
      });
    }

    const nextEvent: ReactionPopupEvent | null = opts?.silent
      ? state.lastEvent
      : {
          id: ++eventCounter,
          combo: nextCombo,
          mood,
          messageVi,
          messageEn,
        };

    set({
      combo: nextCombo,
      bestCombo,
      sessionXp: state.sessionXp + (opts?.baseXp ?? 10),
      mood,
      lastEvent: nextEvent,
    });

    return { nextCombo };
  },

  recordWrong: (opts) => {
    unlockCurrentCoachTab();
    const state = get();
    const nextEvent: ReactionPopupEvent | null = opts?.silent
      ? state.lastEvent
      : {
          id: ++eventCounter,
          combo: 0,
          mood: "encourage",
          messageVi: opts?.messageVi ?? pick(ENCOURAGE_LINES_VI),
          messageEn: opts?.messageEn ?? pick(ENCOURAGE_LINES_EN),
        };
    set({
      combo: 0,
      mood: "encourage",
      lastEvent: nextEvent,
    });
  },

  saveBestScore: (gameKey, score) => {
    const state = get();
    const prev = state.bestScores[gameKey] ?? 0;
    if (score > prev) {
      const nextBestScores = { ...state.bestScores, [gameKey]: score };
      persistGameStatsToDb({
        bestCombo: state.bestCombo,
        bestScores: nextBestScores,
      });
      set({ bestScores: nextBestScores });
      return true;
    }
    return false;
  },

  clearEvent: (id) => {
    if (get().lastEvent?.id === id) {
      set({ lastEvent: null, mood: "idle" });
    }
  },

  resetCombo: () => set({ combo: 0, mood: "idle" }),
}));
