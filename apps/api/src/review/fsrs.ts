import type { FsrsState, ReviewRating, VocabStatus } from "@prisma/client";

export interface FsrsCardState {
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: FsrsState;
  lastReviewedAt: Date | null;
}

export interface FsrsScheduleResult {
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: FsrsState;
  status: VocabStatus;
  elapsedDays: number;
  scheduledDays: number;
  nextDueAt: Date;
}

const RATING_WEIGHT: Record<ReviewRating, number> = {
  AGAIN: 1,
  HARD: 2,
  GOOD: 3,
  EASY: 4,
};

const INITIAL_STABILITY: Record<ReviewRating, number> = {
  AGAIN: 0.4,
  HARD: 1.2,
  GOOD: 3.0,
  EASY: 7.0,
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function scheduleFsrs(
  card: FsrsCardState,
  rating: ReviewRating,
  now = new Date(),
): FsrsScheduleResult {
  const elapsedDays = card.lastReviewedAt
    ? Math.max(0, (now.getTime() - card.lastReviewedAt.getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const grade = RATING_WEIGHT[rating];
  let difficulty = clamp(card.difficulty - 0.6 * (grade - 3), 1, 10);
  let stability = card.stability;
  const reps = card.reps + 1;
  let lapses = card.lapses;
  let state: FsrsState = card.state;
  let scheduledDays: number;

  if (card.state === "NEW" || card.reps === 0) {
    stability = INITIAL_STABILITY[rating];
    difficulty = clamp(5 - 0.8 * (grade - 3), 1, 10);
    if (rating === "AGAIN") {
      state = "LEARNING";
      scheduledDays = 0.01; // ~15 minutes
    } else if (rating === "HARD") {
      state = "LEARNING";
      scheduledDays = 1;
    } else {
      state = "REVIEW";
      scheduledDays = Math.round(stability);
    }
  } else if (rating === "AGAIN") {
    lapses += 1;
    state = "RELEARNING";
    stability = Math.max(0.5, Number((stability * 0.4).toFixed(2)));
    scheduledDays = 0.01; // ~15 minutes
  } else {
    state = "REVIEW";
    const difficultyFactor = (11 - difficulty) * 0.15;
    const ratingMultiplier =
      rating === "HARD" ? 1.2 : rating === "GOOD" ? 2.0 : 2.8;
    const retrievability = Math.exp(-elapsedDays / Math.max(1, stability));
    const growth = 1 + difficultyFactor * ratingMultiplier * (1.2 - retrievability * 0.4);
    stability = Number(Math.max(1, stability * growth).toFixed(2));
    scheduledDays = Math.max(1, Math.round(stability));
  }

  const nextDueAt = new Date(now.getTime() + scheduledDays * 24 * 60 * 60 * 1000);

  let status: VocabStatus = "LEARNING";
  if (rating !== "AGAIN" && stability >= 14 && reps >= 3) {
    status = "MASTERED";
  } else if (reps === 0) {
    status = "NEW";
  }

  return {
    stability,
    difficulty: Number(difficulty.toFixed(2)),
    reps,
    lapses,
    state,
    status,
    elapsedDays: Number(elapsedDays.toFixed(2)),
    scheduledDays: Number(scheduledDays.toFixed(2)),
    nextDueAt,
  };
}
