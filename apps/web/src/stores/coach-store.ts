"use client";

import { create } from "zustand";
import type { CefrLevel } from "@english-learning/contracts";

export type StudyMode = "guided" | "free";
export type CoachGoal = "foundation" | "work_speaking" | "toeic" | "reading_tech";
export type CoachTabTarget =
  | "listening"
  | "speaking"
  | "reading"
  | "translation"
  | "grammar"
  | "vocabulary"
  | "review"
  | "toeic";

export interface DailyCoachStep {
  id: string;
  order: 1 | 2 | 3;
  tab: CoachTabTarget;
  titleVi: string;
  titleEn: string;
  reasonVi: string;
  reasonEn: string;
  durationMin: number;
  done: boolean;
}

interface CoachPersistedState {
  mode: StudyMode;
  placementDone: boolean;
  goal: CoachGoal;
  assessedLevel: CefrLevel;
  weakSkills: CoachTabTarget[];
  planDate: string;
  dailySteps: DailyCoachStep[];
  completedDaysCount: number;
}

interface CoachStore extends CoachPersistedState {
  hydrated: boolean;
  hydrate: () => void;
  setMode: (mode: StudyMode) => void;
  completePlacement: (params: {
    goal: CoachGoal;
    assessedLevel: CefrLevel;
    weakSkills: CoachTabTarget[];
    dueReviewCount?: number;
  }) => void;
  ensureTodayPlan: (dueReviewCount: number) => void;
  completeStep: (stepId: string) => void;
  levelUp: () => void;
  resetPlacement: () => void;
}

const STORAGE_KEY = "luma_ai_coach_plan_v1";

function getTodayKey(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

const CEFR_ORDER: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function buildDailySteps(
  goal: CoachGoal,
  weakSkills: CoachTabTarget[],
  dueReviewCount: number,
): DailyCoachStep[] {
  const primaryWeak = weakSkills[0] ?? "grammar";
  const secondaryWeak = weakSkills[1] ?? "reading";

  // Step 1: Warm-up (due FSRS flashcards if any, else core vocabulary or grammar)
  const step1: DailyCoachStep =
    dueReviewCount > 0
      ? {
          id: "step-1",
          order: 1,
          tab: "review",
          titleVi: `Ôn ${dueReviewCount} từ sắp quên (FSRS)`,
          titleEn: `Review ${dueReviewCount} due flashcards`,
          reasonVi: "Khởi động 3 phút giữ trí nhớ dài hạn trước khi học bài mới.",
          reasonEn: "Quick 3-min warm-up to lock in words before you forget them.",
          durationMin: 3,
          done: false,
        }
      : {
          id: "step-1",
          order: 1,
          tab: primaryWeak === "grammar" ? "grammar" : "vocabulary",
          titleVi: primaryWeak === "grammar" ? "Ôn nhanh 1 thì cốt lõi" : "Học 5 từ vựng mới",
          titleEn: primaryWeak === "grammar" ? "Quick core tense drill" : "Learn 5 new words",
          reasonVi: "Khởi động nhẹ giúp não vào nhịp tiếng Anh ngay lập tức.",
          reasonEn: "Light warm-up to get your brain into English mode.",
          durationMin: 4,
          done: false,
        };

  // Step 2: Core focus based on goal & weakest skill
  let step2: DailyCoachStep;
  if (goal === "toeic") {
    step2 = {
      id: "step-2",
      order: 2,
      tab: "toeic",
      titleVi: "Luyện 10 câu TOEIC trọng tâm",
      titleEn: "Practice 10 focused TOEIC items",
      reasonVi: "Bám sát mục tiêu TOEIC của bạn, rèn tốc độ và độ chính xác.",
      reasonEn: "Directly builds speed and accuracy for your TOEIC goal.",
      durationMin: 6,
      done: false,
    };
  } else if (goal === "reading_tech") {
    step2 = {
      id: "step-2",
      order: 2,
      tab: "reading",
      titleVi: "Đọc 1 bài song ngữ / Tin của bạn",
      titleEn: "Read 1 bilingual article or news",
      reasonVi: "Đọc hiểu theo ngữ cảnh, chạm từ lạ lưu thẳng vào sổ tay.",
      reasonEn: "Build reading fluency and save unfamiliar words in context.",
      durationMin: 6,
      done: false,
    };
  } else if (primaryWeak === "grammar") {
    step2 = {
      id: "step-2",
      order: 2,
      tab: "grammar",
      titleVi: "Luyện 10 câu Ngữ pháp & 12 Thì",
      titleEn: "Practice 10 Grammar & Tenses drills",
      reasonVi: "AI phát hiện bạn cần chắc hơn phần chia thì để nói & viết tự tin.",
      reasonEn: "AI spotted tense accuracy as your highest-leverage upgrade.",
      durationMin: 6,
      done: false,
    };
  } else {
    step2 = {
      id: "step-2",
      order: 2,
      tab: secondaryWeak === "listening" ? "listening" : "reading",
      titleVi:
        secondaryWeak === "listening"
          ? "Nghe & chép 5 câu video ngắn"
          : "Đọc 1 bài ngắn theo trình độ",
      titleEn:
        secondaryWeak === "listening"
          ? "Listen & dictate 5 video sentences"
          : "Read 1 graded bilingual story",
      reasonVi: "Nạp đầu vào chuẩn tự nhiên để tăng phản xạ hiểu nhanh.",
      reasonEn: "Natural comprehensible input to speed up comprehension.",
      durationMin: 6,
      done: false,
    };
  }

  // Step 3: Active output (Live Call or Translation)
  const step3: DailyCoachStep =
    goal === "work_speaking" || goal === "foundation"
      ? {
          id: "step-3",
          order: 3,
          tab: "speaking",
          titleVi: "Gọi English Live 3 phút cùng gia sư",
          titleEn: "3-min English Live call with tutor",
          reasonVi: "Thực hành nói thành tiếng ngay để biến kiến thức thành phản xạ thật.",
          reasonEn: "Turn passive knowledge into active speaking reflexes.",
          durationMin: 5,
          done: false,
        }
      : {
          id: "step-3",
          order: 3,
          tab: "translation",
          titleVi: "Luyện dịch 5 câu Việt → Anh",
          titleEn: "Translate 5 Vietnamese → English sentences",
          reasonVi: "Ép não tự đặt câu chuẩn cấu trúc, sửa lỗi diễn đạt ngay lập tức.",
          reasonEn: "Force active sentence construction with instant AI feedback.",
          durationMin: 5,
          done: false,
        };

  return [step1, step2, step3];
}

function persist(state: CoachPersistedState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export const useCoachStore = create<CoachStore>((set, get) => ({
  hydrated: false,
  mode: "guided",
  placementDone: false,
  goal: "foundation",
  assessedLevel: "A2",
  weakSkills: ["grammar", "speaking"],
  planDate: "",
  dailySteps: [],
  completedDaysCount: 0,

  hydrate: () => {
    if (get().hydrated || typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CoachPersistedState>;
        set({
          hydrated: true,
          mode: parsed.mode === "free" ? "free" : "guided",
          placementDone: Boolean(parsed.placementDone),
          goal: parsed.goal ?? "foundation",
          assessedLevel: parsed.assessedLevel ?? "A2",
          weakSkills: Array.isArray(parsed.weakSkills) ? parsed.weakSkills : ["grammar", "speaking"],
          planDate: parsed.planDate ?? "",
          dailySteps: Array.isArray(parsed.dailySteps) ? parsed.dailySteps : [],
          completedDaysCount: typeof parsed.completedDaysCount === "number" ? parsed.completedDaysCount : 0,
        });
        return;
      }
    } catch {
      // ignore
    }
    set({ hydrated: true });
  },

  setMode: (mode) => {
    set({ mode });
    const s = get();
    persist({
      mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate,
      dailySteps: s.dailySteps,
      completedDaysCount: s.completedDaysCount,
    });
  },

  completePlacement: ({ goal, assessedLevel, weakSkills, dueReviewCount = 0 }) => {
    const today = getTodayKey();
    const dailySteps = buildDailySteps(goal, weakSkills, dueReviewCount);
    const next: CoachPersistedState = {
      mode: "guided",
      placementDone: true,
      goal,
      assessedLevel,
      weakSkills,
      planDate: today,
      dailySteps,
      completedDaysCount: get().completedDaysCount,
    };
    set(next);
    persist(next);
  },

  ensureTodayPlan: (dueReviewCount) => {
    const s = get();
    const today = getTodayKey();
    if (s.planDate === today && s.dailySteps.length === 3) return;
    const dailySteps = buildDailySteps(s.goal, s.weakSkills, dueReviewCount);
    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      weakSkills: s.weakSkills,
      planDate: today,
      dailySteps,
      completedDaysCount: s.completedDaysCount,
    };
    set(next);
    persist(next);
  },

  completeStep: (stepId) => {
    const s = get();
    const wasAllDone = s.dailySteps.length > 0 && s.dailySteps.every((st) => st.done);
    const nextSteps = s.dailySteps.map((st) => (st.id === stepId ? { ...st, done: true } : st));
    const isNowAllDone = nextSteps.length > 0 && nextSteps.every((st) => st.done);
    const nextCompletedDays = !wasAllDone && isNowAllDone ? s.completedDaysCount + 1 : s.completedDaysCount;

    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate || getTodayKey(),
      dailySteps: nextSteps,
      completedDaysCount: nextCompletedDays,
    };
    set(next);
    persist(next);
  },

  levelUp: () => {
    const s = get();
    const idx = CEFR_ORDER.indexOf(s.assessedLevel);
    const nextLevel = idx >= 0 && idx < CEFR_ORDER.length - 1 ? CEFR_ORDER[idx + 1]! : s.assessedLevel;
    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: nextLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate,
      dailySteps: s.dailySteps,
      completedDaysCount: s.completedDaysCount,
    };
    set(next);
    persist(next);
  },

  resetPlacement: () => {
    const s = get();
    const next: CoachPersistedState = {
      mode: "guided",
      placementDone: false,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      weakSkills: s.weakSkills,
      planDate: "",
      dailySteps: [],
      completedDaysCount: s.completedDaysCount,
    };
    set(next);
    persist(next);
  },
}));
