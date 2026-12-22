"use client";

import { create } from "zustand";
import type { CefrLevel } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";

export type StudyMode = "guided" | "free";
export type CoachGoal = "foundation" | "work_speaking" | "toeic" | "reading_tech";
export type CoachTabTarget =
  | "listening"
  | "speaking"
  | "reading"
  | "writing"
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

export interface DailyTheme {
  id: string;
  emoji: string;
  titleVi: string;
  titleEn: string;
  targetWords: string[];
}

export const DAILY_THEMES: DailyTheme[] = [
  {
    id: "cafe-food",
    emoji: "☕",
    titleVi: "Quán cà phê & Gọi món",
    titleEn: "Cafe & Ordering Food",
    targetWords: ["iced", "recommend", "takeaway", "receipt", "specialty"],
  },
  {
    id: "work-meetings",
    emoji: "💼",
    titleVi: "Công việc & Họp nhóm",
    titleEn: "Work & Team Meetings",
    targetWords: ["agenda", "deadline", "reschedule", "feedback", "priority"],
  },
  {
    id: "travel-airport",
    emoji: "✈️",
    titleVi: "Du lịch & Sân bay",
    titleEn: "Travel & Airport",
    targetWords: ["boarding", "itinerary", "luggage", "delay", "reservation"],
  },
  {
    id: "job-interview",
    emoji: "🎯",
    titleVi: "Phỏng vấn & Sự nghiệp",
    titleEn: "Job Interview & Career",
    targetWords: ["strength", "collaborate", "achieve", "challenge", "flexible"],
  },
  {
    id: "health-lifestyle",
    emoji: "🌿",
    titleVi: "Sức khỏe & Thói quen",
    titleEn: "Health & Daily Habits",
    targetWords: ["routine", "energetic", "balanced", "hydrate", "consistent"],
  },
  {
    id: "tech-ai",
    emoji: "💻",
    titleVi: "Công nghệ & Đời sống số",
    titleEn: "Technology & Digital Life",
    targetWords: ["automate", "efficient", "privacy", "interface", "innovative"],
  },
  {
    id: "city-shopping",
    emoji: "🛍️",
    titleVi: "Mua sắm & Đời sống phố thị",
    titleEn: "Shopping & City Life",
    targetWords: ["discount", "exchange", "affordable", "convenient", "quality"],
  },
  {
    id: "weekend-hobbies",
    emoji: "🎨",
    titleVi: "Cuối tuần & Sở thích",
    titleEn: "Weekend & Hobbies",
    targetWords: ["unwind", "hang out", "explore", "memorable", "recharge"],
  },
];

export interface LevelUpRequirement {
  minDays: number;
  minWords: number;
}

export function getLevelUpRequirement(currentLevel: CefrLevel): LevelUpRequirement {
  switch (currentLevel) {
    case "A1":
      return { minDays: 3, minWords: 15 };
    case "A2":
      return { minDays: 5, minWords: 40 };
    case "B1":
      return { minDays: 7, minWords: 80 };
    case "B2":
      return { minDays: 10, minWords: 140 };
    case "C1":
      return { minDays: 14, minWords: 200 };
    default:
      return { minDays: 14, minWords: 200 };
  }
}

export function getDailyThemeForSeed(seed: number): DailyTheme {
  return DAILY_THEMES[Math.abs(seed) % DAILY_THEMES.length]!;
}

export interface CoachPersistedState {
  mode: StudyMode;
  placementDone: boolean;
  goal: CoachGoal;
  assessedLevel: CefrLevel;
  targetLevel: CefrLevel;
  weakSkills: CoachTabTarget[];
  planDate: string;
  dailySteps: DailyCoachStep[];
  completedDaysCount: number;
  bonusSetIndex: number;
  lastLevelUpDate: string;
  unlockedTabsToday: CoachTabTarget[];
}

interface CoachStore extends CoachPersistedState {
  hydrated: boolean;
  hydrate: () => void;
  hydrateFromServer: (raw: Record<string, unknown> | null | undefined) => void;
  setMode: (mode: StudyMode) => void;
  setTargetLevel: (targetLevel: CefrLevel) => void;
  completePlacement: (params: {
    goal: CoachGoal;
    assessedLevel: CefrLevel;
    targetLevel?: CefrLevel;
    weakSkills: CoachTabTarget[];
    dueReviewCount?: number;
    wrongToeicCount?: number;
  }) => void;
  ensureTodayPlan: (dueReviewCount: number, wrongToeicCount?: number) => void;
  markTabActivity: (tab: CoachTabTarget) => void;
  isTabUnlocked: (tab: CoachTabTarget) => boolean;
  completeStep: (stepId: string) => void;
  generateBonusSet: () => void;
  canLevelUpToday: (savedVocabCount?: number) => boolean;
  getDailyTheme: () => DailyTheme;
  getNextLevel: () => CefrLevel | null;
  levelUp: () => CefrLevel | null;
  completeBossLevelUp: () => CefrLevel | null;
  resetPlacement: () => void;
}

const STORAGE_KEY = "luma_ai_coach_plan_v1";

function getTodayKey(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

function getDaySeed(dateKey: string): number {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  return (parts[0]! * 366 + parts[1]! * 31 + parts[2]!) % 997;
}

export const CEFR_ORDER: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function buildDailySteps(
  goal: CoachGoal,
  weakSkills: CoachTabTarget[],
  dueReviewCount: number,
  assessedLevel: CefrLevel = "A2",
  rotationSeed = 0,
  wrongToeicCount = 0,
): DailyCoachStep[] {
  const primaryWeak = weakSkills[0] ?? "grammar";
  const isBonus = rotationSeed >= 1000;
  const seed = rotationSeed % 1000;
  const theme = getDailyThemeForSeed(seed);

  // Step 1: Warm-up
  // Priority 1: Due FSRS words
  // Priority 2: TOEIC Error Bank wrong items
  // Priority 3: Topic-locked Vocab / Grammar warm-up
  const warmupPool: DailyCoachStep[] = [
    {
      id: `step-1-${rotationSeed}`,
      order: 1,
      tab: "vocabulary",
      titleVi: `Nạp 5 từ chủ đề "${theme.titleVi}" (${assessedLevel})`,
      titleEn: `Learn 5 "${theme.titleEn}" words (${assessedLevel})`,
      reasonVi: `Contextual Recycling: Nạp trước 5 từ khóa (${theme.targetWords.slice(0, 3).join(", ")}...) để dùng lại ở Chặng 2 & 3.`,
      reasonEn: `Contextual Recycling: Pre-load key words (${theme.targetWords.slice(0, 3).join(", ")}...) for Steps 2 & 3.`,
      durationMin: 4,
      done: false,
    },
    {
      id: `step-1-${rotationSeed}`,
      order: 1,
      tab: "grammar",
      titleVi: `Ôn nhanh cấu trúc cho "${theme.titleVi}" (${assessedLevel})`,
      titleEn: `Quick grammar for "${theme.titleEn}" (${assessedLevel})`,
      reasonVi: "Chắc cấu trúc câu giúp bạn nói và viết tự tin hơn ngay trong chủ đề hôm nay.",
      reasonEn: "Solid grammar boosts both speaking and writing in today's theme.",
      durationMin: 4,
      done: false,
    },
  ];

  let step1: DailyCoachStep;
  if (!isBonus && dueReviewCount > 0) {
    step1 = {
      id: `step-1-${rotationSeed}`,
      order: 1,
      tab: "review",
      titleVi: `Ôn ${dueReviewCount} từ sắp quên (FSRS)`,
      titleEn: `Review ${dueReviewCount} due flashcards`,
      reasonVi: "Ưu tiên 1: Khởi động 3 phút giữ trí nhớ dài hạn trước khi học bài mới.",
      reasonEn: "Priority 1: Quick 3-min warm-up to lock in words before forgetting.",
      durationMin: 3,
      done: false,
    };
  } else if (!isBonus && wrongToeicCount > 0) {
    step1 = {
      id: `step-1-${rotationSeed}`,
      order: 1,
      tab: "toeic",
      titleVi: `Ôn lại ${Math.min(3, wrongToeicCount)} câu sai (Error Bank)`,
      titleEn: `Fix ${Math.min(3, wrongToeicCount)} Error Bank items`,
      reasonVi: "Ưu tiên 2: Xử lý dứt điểm các câu từng làm sai để không lặp lại lỗi cũ.",
      reasonEn: "Priority 2: Clear past mistakes from your Error Bank first.",
      durationMin: 4,
      done: false,
    };
  } else {
    step1 = warmupPool[(seed + (primaryWeak === "grammar" ? 1 : 0)) % warmupPool.length]!;
  }

  // Step 2: Core Input (rotates daily & on bonus sets)
  const inputPool: DailyCoachStep[] =
    goal === "toeic"
      ? [
          {
            id: `step-2-${rotationSeed}`,
            order: 2,
            tab: "toeic",
            titleVi: `Luyện 10 câu TOEIC trọng tâm (${assessedLevel})`,
            titleEn: `Practice 10 focused TOEIC items (${assessedLevel})`,
            reasonVi: "Bám sát mục tiêu TOEIC của bạn, rèn tốc độ và độ chính xác.",
            reasonEn: "Directly builds speed and accuracy for your TOEIC goal.",
            durationMin: 6,
            done: false,
          },
          {
            id: `step-2-${rotationSeed}`,
            order: 2,
            tab: "listening",
            titleVi: `Nghe & chép 5 câu video (${assessedLevel})`,
            titleEn: `Listen & dictate 5 video lines (${assessedLevel})`,
            reasonVi: "Tăng phản xạ nghe nối âm và bắt từ khóa tự nhiên.",
            reasonEn: "Sharpen real-world listening and keyword recognition.",
            durationMin: 6,
            done: false,
          },
          {
            id: `step-2-${rotationSeed}`,
            order: 2,
            tab: "reading",
            titleVi: `Đọc 1 bài song ngữ (${assessedLevel})`,
            titleEn: `Read 1 bilingual article (${assessedLevel})`,
            reasonVi: "Mở rộng từ vựng theo ngữ cảnh, chạm từ lạ lưu thẳng vào FSRS.",
            reasonEn: "Build reading speed and save unfamiliar words in context.",
            durationMin: 6,
            done: false,
          },
        ]
      : goal === "reading_tech"
        ? [
            {
              id: `step-2-${rotationSeed}`,
              order: 2,
              tab: "reading",
              titleVi: `Đọc 1 bài song ngữ / Tin tức (${assessedLevel})`,
              titleEn: `Read 1 bilingual article / news (${assessedLevel})`,
              reasonVi: "Đọc hiểu theo ngữ cảnh, chạm từ lạ lưu thẳng vào sổ tay.",
              reasonEn: "Build reading fluency and save unfamiliar words in context.",
              durationMin: 6,
              done: false,
            },
            {
              id: `step-2-${rotationSeed}`,
              order: 2,
              tab: "listening",
              titleVi: `Nghe & chép 5 câu video (${assessedLevel})`,
              titleEn: `Listen & dictate 5 video lines (${assessedLevel})`,
              reasonVi: "Kết hợp nghe chủ động giúp nhớ sâu từ vựng chuyên ngành.",
              reasonEn: "Active listening reinforces vocabulary you read.",
              durationMin: 6,
              done: false,
            },
            {
              id: `step-2-${rotationSeed}`,
              order: 2,
              tab: "grammar",
              titleVi: `Luyện 10 câu Ngữ pháp & 12 Thì (${assessedLevel})`,
              titleEn: `Practice 10 Grammar drills (${assessedLevel})`,
              reasonVi: "Củng cố cấu trúc câu dài để đọc tài liệu nhanh và chuẩn xác hơn.",
              reasonEn: "Master complex structures for faster technical reading.",
              durationMin: 6,
              done: false,
            },
          ]
        : [
            {
              id: `step-2-${rotationSeed}`,
              order: 2,
              tab: "listening",
              titleVi: `Nghe & chép 5 câu video ngắn (${assessedLevel})`,
              titleEn: `Listen & dictate 5 video lines (${assessedLevel})`,
              reasonVi: "Nạp đầu vào tự nhiên để tai quen ngữ điệu người bản xứ.",
              reasonEn: "Natural comprehensible input to train your ear.",
              durationMin: 6,
              done: false,
            },
            {
              id: `step-2-${rotationSeed}`,
              order: 2,
              tab: "reading",
              titleVi: `Đọc 1 bài truyện ngắn song ngữ (${assessedLevel})`,
              titleEn: `Read 1 graded bilingual story (${assessedLevel})`,
              reasonVi: "Đọc hiểu nhẹ nhàng theo trình độ, tích lũy cụm từ tự nhiên.",
              reasonEn: "Graded reading to absorb natural collocations.",
              durationMin: 6,
              done: false,
            },
            {
              id: `step-2-${rotationSeed}`,
              order: 2,
              tab: "grammar",
              titleVi: `Luyện 10 câu Ngữ pháp & 12 Thì (${assessedLevel})`,
              titleEn: `Practice 10 Grammar & Tenses drills (${assessedLevel})`,
              reasonVi: "Rèn phản xạ chia thì chuẩn để không bị khựng khi nói và viết.",
              reasonEn: "Build automatic tense accuracy for speaking and writing.",
              durationMin: 6,
              done: false,
            },
          ];

  const step2 = inputPool[seed % inputPool.length]!;

  // Step 3: Active Output (rotates across Speaking, Translation, Writing)
  const outputPool: DailyCoachStep[] = [
    {
      id: `step-3-${rotationSeed}`,
      order: 3,
      tab: "speaking",
      titleVi: `Giao tiếp AI 3 phút (${assessedLevel})`,
      titleEn: `3-min AI Speaking practice (${assessedLevel})`,
      reasonVi: "Thực hành nói thành tiếng ngay để biến kiến thức thành phản xạ thật.",
      reasonEn: "Turn passive knowledge into active speaking reflexes.",
      durationMin: 5,
      done: false,
    },
    {
      id: `step-3-${rotationSeed}`,
      order: 3,
      tab: "translation",
      titleVi: `Luyện dịch 5 câu Việt → Anh (${assessedLevel})`,
      titleEn: `Translate 5 VI → EN sentences (${assessedLevel})`,
      reasonVi: "Ép não tự đặt câu chuẩn cấu trúc, AI sửa lỗi diễn đạt ngay lập tức.",
      reasonEn: "Force active sentence construction with instant AI feedback.",
      durationMin: 5,
      done: false,
    },
    {
      id: `step-3-${rotationSeed}`,
      order: 3,
      tab: "writing",
      titleVi: `Luyện viết 1 đoạn ngắn (${assessedLevel})`,
      titleEn: `Write 1 short paragraph (${assessedLevel})`,
      reasonVi: "Viết tự do có AI chấm điểm, sửa từng lỗi ngữ pháp và viết lại tự nhiên.",
      reasonEn: "Practice writing with instant AI rubric & natural rewrites.",
      durationMin: 5,
      done: false,
    },
  ];

  const outputOffset = goal === "work_speaking" || goal === "foundation" ? 0 : 1;
  const step3 = outputPool[(seed + outputOffset) % outputPool.length]!;

  return [step1, step2, step3];
}

function persist(state: CoachPersistedState, syncServer = true) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
  if (syncServer) {
    void apiClient
      .updateMyPreferences({
        coachStateJson: state as unknown as Record<string, unknown>,
      })
      .catch(() => {
        // ignore transient network/auth errors
      });
  }
}

export const useCoachStore = create<CoachStore>((set, get) => ({
  hydrated: false,
  mode: "guided",
  placementDone: false,
  goal: "foundation",
  assessedLevel: "A2",
  targetLevel: "B2",
  weakSkills: ["grammar", "speaking"],
  planDate: "",
  dailySteps: [],
  completedDaysCount: 0,
  bonusSetIndex: 0,
  lastLevelUpDate: "",
  unlockedTabsToday: [],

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
          targetLevel: parsed.targetLevel ?? "B2",
          weakSkills: Array.isArray(parsed.weakSkills) ? parsed.weakSkills : ["grammar", "speaking"],
          planDate: parsed.planDate ?? "",
          dailySteps: Array.isArray(parsed.dailySteps) ? parsed.dailySteps : [],
          completedDaysCount: typeof parsed.completedDaysCount === "number" ? parsed.completedDaysCount : 0,
          bonusSetIndex: typeof parsed.bonusSetIndex === "number" ? parsed.bonusSetIndex : 0,
          lastLevelUpDate: typeof parsed.lastLevelUpDate === "string" ? parsed.lastLevelUpDate : "",
          unlockedTabsToday: Array.isArray(parsed.unlockedTabsToday) ? parsed.unlockedTabsToday : [],
        });
        return;
      }
    } catch {
      // ignore
    }
    set({ hydrated: true });
  },

  hydrateFromServer: (raw) => {
    if (!raw || typeof raw !== "object") return;
    const parsed = raw as Partial<CoachPersistedState>;
    const current = get();
    // Only overwrite local state if server has placementDone and local doesn't,
    // or if server has a newer/higher completedDaysCount or planDate
    const shouldUseServer =
      (Boolean(parsed.placementDone) && !current.placementDone) ||
      (typeof parsed.completedDaysCount === "number" &&
        parsed.completedDaysCount > current.completedDaysCount) ||
      (typeof parsed.planDate === "string" && parsed.planDate > current.planDate);

    if (!shouldUseServer) return;
    const merged: CoachPersistedState = {
      mode: parsed.mode === "free" ? "free" : "guided",
      placementDone: Boolean(parsed.placementDone),
      goal: parsed.goal ?? current.goal,
      assessedLevel: parsed.assessedLevel ?? current.assessedLevel,
      targetLevel: parsed.targetLevel ?? current.targetLevel,
      weakSkills: Array.isArray(parsed.weakSkills) ? parsed.weakSkills : current.weakSkills,
      planDate: parsed.planDate ?? current.planDate,
      dailySteps: Array.isArray(parsed.dailySteps) ? parsed.dailySteps : current.dailySteps,
      completedDaysCount:
        typeof parsed.completedDaysCount === "number"
          ? parsed.completedDaysCount
          : current.completedDaysCount,
      bonusSetIndex:
        typeof parsed.bonusSetIndex === "number" ? parsed.bonusSetIndex : current.bonusSetIndex,
      lastLevelUpDate:
        typeof parsed.lastLevelUpDate === "string" ? parsed.lastLevelUpDate : current.lastLevelUpDate,
      unlockedTabsToday: Array.isArray(parsed.unlockedTabsToday)
        ? parsed.unlockedTabsToday
        : current.unlockedTabsToday,
    };
    set({ ...merged, hydrated: true });
    persist(merged, false);
  },

  setMode: (mode) => {
    set({ mode });
    const s = get();
    persist({
      mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      targetLevel: s.targetLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate,
      dailySteps: s.dailySteps,
      completedDaysCount: s.completedDaysCount,
      bonusSetIndex: s.bonusSetIndex,
      lastLevelUpDate: s.lastLevelUpDate,
      unlockedTabsToday: s.unlockedTabsToday,
    });
  },

  setTargetLevel: (targetLevel) => {
    set({ targetLevel });
    const s = get();
    persist({
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      targetLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate,
      dailySteps: s.dailySteps,
      completedDaysCount: s.completedDaysCount,
      bonusSetIndex: s.bonusSetIndex,
      lastLevelUpDate: s.lastLevelUpDate,
      unlockedTabsToday: s.unlockedTabsToday,
    });
  },

  completePlacement: ({
    goal,
    assessedLevel,
    targetLevel,
    weakSkills,
    dueReviewCount = 0,
    wrongToeicCount = 0,
  }) => {
    const today = getTodayKey();
    const daySeed = getDaySeed(today);
    const resolvedTarget =
      targetLevel ??
      (CEFR_ORDER.indexOf(assessedLevel) >= CEFR_ORDER.indexOf("B2") ? "C1" : "B2");
    const dailySteps = buildDailySteps(
      goal,
      weakSkills,
      dueReviewCount,
      assessedLevel,
      daySeed,
      wrongToeicCount,
    );
    const next: CoachPersistedState = {
      mode: "guided",
      placementDone: true,
      goal,
      assessedLevel,
      targetLevel: resolvedTarget,
      weakSkills,
      planDate: today,
      dailySteps,
      completedDaysCount: get().completedDaysCount,
      bonusSetIndex: 0,
      lastLevelUpDate: get().lastLevelUpDate,
      unlockedTabsToday: [],
    };
    set(next);
    persist(next);
  },

  ensureTodayPlan: (dueReviewCount, wrongToeicCount = 0) => {
    const s = get();
    const today = getTodayKey();
    if (s.planDate === today && s.dailySteps.length === 3) return;
    const daySeed = getDaySeed(today);
    const dailySteps = buildDailySteps(
      s.goal,
      s.weakSkills,
      dueReviewCount,
      s.assessedLevel,
      daySeed,
      wrongToeicCount,
    );
    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      targetLevel: s.targetLevel,
      weakSkills: s.weakSkills,
      planDate: today,
      dailySteps,
      completedDaysCount: s.completedDaysCount,
      bonusSetIndex: 0,
      lastLevelUpDate: s.lastLevelUpDate,
      unlockedTabsToday: [],
    };
    set(next);
    persist(next, false);
  },

  markTabActivity: (tab) => {
    const s = get();
    if (s.unlockedTabsToday.includes(tab)) return;
    const nextUnlocked = [...s.unlockedTabsToday, tab];
    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      targetLevel: s.targetLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate || getTodayKey(),
      dailySteps: s.dailySteps,
      completedDaysCount: s.completedDaysCount,
      bonusSetIndex: s.bonusSetIndex,
      lastLevelUpDate: s.lastLevelUpDate,
      unlockedTabsToday: nextUnlocked,
    };
    set(next);
    persist(next, false);
  },

  isTabUnlocked: (tab) => {
    return get().unlockedTabsToday.includes(tab);
  },

  completeStep: (stepId) => {
    const s = get();
    const wasAllDone = s.dailySteps.length > 0 && s.dailySteps.every((st) => st.done);
    const nextSteps = s.dailySteps.map((st) => (st.id === stepId ? { ...st, done: true } : st));
    const isNowAllDone = nextSteps.length > 0 && nextSteps.every((st) => st.done);
    const nextCompletedDays =
      !wasAllDone && isNowAllDone && s.bonusSetIndex === 0
        ? s.completedDaysCount + 1
        : s.completedDaysCount;

    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      targetLevel: s.targetLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate || getTodayKey(),
      dailySteps: nextSteps,
      completedDaysCount: nextCompletedDays,
      bonusSetIndex: s.bonusSetIndex,
      lastLevelUpDate: s.lastLevelUpDate,
      unlockedTabsToday: s.unlockedTabsToday,
    };
    set(next);
    persist(next);
  },

  generateBonusSet: () => {
    const s = get();
    const today = getTodayKey();
    const nextBonus = s.bonusSetIndex + 1;
    const rotationSeed = 1000 + getDaySeed(today) + nextBonus;
    const dailySteps = buildDailySteps(s.goal, s.weakSkills, 0, s.assessedLevel, rotationSeed);
    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      targetLevel: s.targetLevel,
      weakSkills: s.weakSkills,
      planDate: today,
      dailySteps,
      completedDaysCount: s.completedDaysCount,
      bonusSetIndex: nextBonus,
      lastLevelUpDate: s.lastLevelUpDate,
      unlockedTabsToday: [],
    };
    set(next);
    persist(next);
  },

  getDailyTheme: () => {
    const s = get();
    const seed = getDaySeed(s.planDate || getTodayKey()) + s.bonusSetIndex;
    return getDailyThemeForSeed(seed);
  },

  canLevelUpToday: (savedVocabCount) => {
    const s = get();
    const idx = CEFR_ORDER.indexOf(s.assessedLevel);
    if (idx < 0 || idx >= CEFR_ORDER.length - 1) return false;
    const allDone = s.dailySteps.length > 0 && s.dailySteps.every((st) => st.done);
    if (!allDone) return false;
    if (s.lastLevelUpDate === getTodayKey()) return false;
    if (typeof savedVocabCount === "number") {
      const req = getLevelUpRequirement(s.assessedLevel);
      if (s.completedDaysCount < req.minDays || savedVocabCount < req.minWords) {
        return false;
      }
    }
    return true;
  },

  getNextLevel: () => {
    const s = get();
    const idx = CEFR_ORDER.indexOf(s.assessedLevel);
    return idx >= 0 && idx < CEFR_ORDER.length - 1 ? CEFR_ORDER[idx + 1]! : null;
  },

  levelUp: () => {
    return get().completeBossLevelUp();
  },

  completeBossLevelUp: () => {
    const s = get();
    if (!get().canLevelUpToday()) return null;
    const idx = CEFR_ORDER.indexOf(s.assessedLevel);
    const nextLevel = CEFR_ORDER[idx + 1]!;
    const today = getTodayKey();
    const next: CoachPersistedState = {
      mode: s.mode,
      placementDone: s.placementDone,
      goal: s.goal,
      assessedLevel: nextLevel,
      targetLevel: s.targetLevel,
      weakSkills: s.weakSkills,
      planDate: s.planDate,
      dailySteps: s.dailySteps,
      completedDaysCount: s.completedDaysCount,
      bonusSetIndex: s.bonusSetIndex,
      lastLevelUpDate: today,
      unlockedTabsToday: s.unlockedTabsToday,
    };
    set(next);
    persist(next);
    void apiClient.updateMyPreferences({ cefrLevel: nextLevel }).catch(() => {});
    return nextLevel;
  },

  resetPlacement: () => {
    const s = get();
    const next: CoachPersistedState = {
      mode: "guided",
      placementDone: false,
      goal: s.goal,
      assessedLevel: s.assessedLevel,
      targetLevel: s.targetLevel,
      weakSkills: s.weakSkills,
      planDate: "",
      dailySteps: [],
      completedDaysCount: s.completedDaysCount,
      bonusSetIndex: 0,
      lastLevelUpDate: s.lastLevelUpDate,
      unlockedTabsToday: [],
    };
    set(next);
    persist(next);
  },
}));
