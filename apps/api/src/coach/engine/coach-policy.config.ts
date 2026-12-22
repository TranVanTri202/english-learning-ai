import type { CefrLevel } from "@prisma/client";

export type AssessedCefrLevel = "PRE_A1" | CefrLevel;
export type SkillLevelValue = AssessedCefrLevel | "UNASSESSED";

export type CoachSkill =
  | "listening"
  | "reading"
  | "grammarVocab"
  | "writing"
  | "speaking";

export type CompetencyTier =
  | "CRITICAL"
  | "CORE"
  | "SUPPORTING"
  | "OPTIONAL"
  | "SPECIALIZED";

export type CurriculumTrackType = "CEFR_CORE" | "SPECIALIZED";
export type ItemBankPool = "PRACTICE" | "ASSESSMENT_EXAM";
export type ContentReviewStatus = "ACTIVE" | "FLAGGED" | "REVOKED";

export type QuestionReportStatus =
  | "REPORTED"
  | "UNDER_REVIEW"
  | "CONFIRMED_INVALID"
  | "DISMISSED";

export type GradingStatus = "PENDING_GRADE" | "GRADED" | "FAILED" | "DISPUTED";

export type CoachSessionStatus =
  | "GENERATING"
  | "VALIDATING"
  | "READY"
  | "IN_PROGRESS"
  | "GRADING"
  | "COMPLETED_PENDING_GRADE"
  | "COMPLETED"
  | "FAILED";

export type CefrVerificationStatus =
  | "UNVERIFIED"
  | "PARTIALLY_VERIFIED"
  | "FULLY_VERIFIED";

export type CoachGoalStatus = "ACTIVE" | "ACHIEVED" | "MAINTENANCE" | "PAUSED";

export type EvidenceType =
  | "GUIDED_PRACTICE"
  | "INDEPENDENT_CHECK"
  | "CHALLENGE"
  | "REVIEW_CHECK"
  | "WEEKLY_CHECK"
  | "LEVEL_UP_EXAM"
  | "PLACEMENT";

export type InputMode = "CHOICE" | "TEXT" | "VOICE_STT";

export type MasteryStatus =
  | "NOT_STARTED"
  | "LEARNING"
  | "PROVISIONAL_MASTERED"
  | "REVIEWING"
  | "MASTERED"
  | "RELAPSED"
  | "NEEDS_REVIEW";

export type MistakeLifecycleStatus =
  | "NEW"
  | "LEARNING"
  | "REVIEWING"
  | "MASTERED"
  | "RELAPSED";

export type LessonType =
  | "BALANCED"
  | "SPEAKING_FOCUS"
  | "LISTENING_FOCUS"
  | "READING_FOCUS"
  | "VOCABULARY_FOCUS"
  | "GRAMMAR_REPAIR"
  | "WRITING_WORKSHOP"
  | "REVIEW"
  | "CHALLENGE"
  | "REMEDIAL";

export type LearningBlockType =
  | "CONCEPT_BRIEF"
  | "RECALL_CHOICE"
  | "AUDIO_CLOZE"
  | "READING_PASSAGE"
  | "GUIDED_TRANSLATION"
  | "WRITING_TASK"
  | "VOICE_ROLEPLAY"
  | "TEXT_CONVERSATION"
  | "TEACHING_REEXPLAIN";

export const UNKNOWN_CONCEPT_CODE = "UNKNOWN_CONCEPT";
export const UNCLASSIFIED_CONCEPT_CODE = "UNCLASSIFIED";

export const CEFR_RANK: Record<AssessedCefrLevel, number> = {
  PRE_A1: 0,
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

export const RANK_TO_ASSESSED_CEFR: AssessedCefrLevel[] = [
  "PRE_A1",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
];

export const CEFR_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

/**
 * Eliminates the off-by-one CEFR bug:
 * Curriculum, Mastery Gate, and Level-Up Exam ALWAYS target `learningLevel`.
 */
export function resolveLearningLevel(verifiedLevel: AssessedCefrLevel): CefrLevel {
  const rank = CEFR_RANK[verifiedLevel];
  if (rank >= 6) return "C2";
  const next = RANK_TO_ASSESSED_CEFR[rank + 1];
  return next === "PRE_A1" ? "A1" : next!;
}

/**
 * Resolves goal lifecycle when learner progresses toward or reaches targetLevel.
 * Handles ACTIVE / ACHIEVED / MAINTENANCE / PAUSED cleanly without dead-ending learners.
 */
export function resolveGoalStatus(params: {
  verifiedLevel: AssessedCefrLevel;
  targetLevel: CefrLevel;
  currentStatus: CoachGoalStatus;
  userAction?: "PAUSE" | "RESUME" | "ENTER_MAINTENANCE" | "RAISE_TARGET";
}): {
  goalStatus: CoachGoalStatus;
  learningLevel: CefrLevel;
  reachedTarget: boolean;
  recommendedNextActions: Array<
    "RAISE_TARGET_LEVEL" | "SWITCH_TO_MAINTENANCE" | "START_SPECIALIZED_TRACK" | "CONTINUE_LEARNING"
  >;
} {
  const reachedTarget = CEFR_RANK[params.verifiedLevel] >= CEFR_RANK[params.targetLevel];

  if (params.userAction === "PAUSE") {
    return {
      goalStatus: "PAUSED",
      learningLevel: reachedTarget ? params.targetLevel : resolveLearningLevel(params.verifiedLevel),
      reachedTarget,
      recommendedNextActions: ["CONTINUE_LEARNING"],
    };
  }

  if (params.currentStatus === "PAUSED" && params.userAction !== "RESUME") {
    return {
      goalStatus: "PAUSED",
      learningLevel: reachedTarget ? params.targetLevel : resolveLearningLevel(params.verifiedLevel),
      reachedTarget,
      recommendedNextActions: ["CONTINUE_LEARNING"],
    };
  }

  if (reachedTarget) {
    const nextStatus: CoachGoalStatus =
      params.userAction === "ENTER_MAINTENANCE" || params.currentStatus === "MAINTENANCE"
        ? "MAINTENANCE"
        : "ACHIEVED";
    return {
      goalStatus: nextStatus,
      learningLevel: params.targetLevel,
      reachedTarget: true,
      recommendedNextActions:
        params.targetLevel === "C2"
          ? ["SWITCH_TO_MAINTENANCE", "START_SPECIALIZED_TRACK"]
          : ["RAISE_TARGET_LEVEL", "SWITCH_TO_MAINTENANCE", "START_SPECIALIZED_TRACK"],
    };
  }

  return {
    goalStatus: "ACTIVE",
    learningLevel: resolveLearningLevel(params.verifiedLevel),
    reachedTarget: false,
    recommendedNextActions: ["CONTINUE_LEARNING"],
  };
}

/**
 * Handles learners whose level exceeds the currently seeded curriculum vertical slice (e.g., A1-A2).
 */
export function evaluateCurriculumScope(
  learningLevel: CefrLevel,
  availableCurriculumLevels: CefrLevel[],
): {
  inScope: boolean;
  status: "IN_SCOPE" | "EXCEEDS_AVAILABLE_CURRICULUM";
  recommendedFallback: "COACH_CURRICULUM" | "FREE_STUDY_AND_SPECIALIZED";
} {
  if (availableCurriculumLevels.includes(learningLevel)) {
    return {
      inScope: true,
      status: "IN_SCOPE",
      recommendedFallback: "COACH_CURRICULUM",
    };
  }
  return {
    inScope: false,
    status: "EXCEEDS_AVAILABLE_CURRICULUM",
    recommendedFallback: "FREE_STUDY_AND_SPECIALIZED",
  };
}

export interface CefrRubricSpec {
  level: CefrLevel;
  rubricVersion: string;
  minWritingWords: number;
  maxMajorErrorsForPass: number;
  majorErrorScoreCap: number;
}

export interface CoachPolicyConfig {
  policyVersion: string;
  disclaimerVi: string;
  disclaimerEn: string;
  evidenceWeights: Record<EvidenceType, number>;
  guidedPracticeMasteryCap: number;
  hintFactors: [number, number, number, number];
  attemptFactors: [number, number, number];
  difficultyFactors: { easier: number; matched: number; harder: number };
  repeatContextWindowDays: number;
  maxLexicalOverlapForNewContext: number;
  crossFamilyLexicalOverlapThreshold: number;
  provisionalMasteryScoreThreshold: number;
  provisionalMinIndependentContexts: number;
  challengeProvisionalThreshold: number;
  challengeMinItemsForSinglePass: number;
  masteredMinDelayHours: number;
  masteredMinDistinctContexts: number;
  masteredMinConfidence: number;
  masteredMinScore: number;
  masteredReviewPassScore: number;
  mistakeMasteredMinContexts: number;
  mistakeMasteredMinDelayHours: number;
  skillScoreEmaDecay: number;
  skillScoreWindowSize: number;
  placement: {
    initialTheta: number;
    minClosedItemsPerSkill: number;
    maxClosedItemsPerSkill: number;
    minOpenItemsPerSkill: number;
    maxOpenItemsPerSkill: number;
    closedConfidenceScale: number;
    openConfidenceScale: number;
    earlyStopConfidence: number;
    provisionalConfidenceThreshold: number;
    legacyMigrationConfidence: number;
    calibrationSessionWindow: number;
    calibrationScoreDeltaThreshold: number;
    skillWeights: Record<CoachSkill, number>;
  };
  selector: {
    criticalGapBase: number;
    relapsedBase: number;
    reviewDueBase: number;
    weakSkillBase: number;
    balancedBase: number;
    challengeAutoBase: number;
    challengeManualBonus: number;
    antiMonotonyConsecutiveLimit: number;
    antiMonotonyPenalty: number;
    reviewStarvationConsecutiveLimit: number;
    reviewStarvationPenalty: number;
    rollingCoverageWindow: number;
    rollingCoverageBonus: number;
  };
  teachingLoop: {
    triggerWrongCount: number;
    maxReexplainRounds: number;
    needsReviewRetryHours: number;
  };
  masteryGate: {
    statusWeights: Record<MasteryStatus, number>;
    requiredCriticalMasteredRatio: number;
    requiredCoreWeightedRatio: number;
    minPerSkillMasteryAvg: number;
    minPerSkillConfidenceAvg: number;
  };
  levelUpExam: {
    minOverallScore: number;
    minPerSkillScore: number;
    severeModelDisagreementDelta: number;
    retakeCooldownHours: number;
    excludeItemRecentExams: number;
  };
  rubricsByCefr: Record<CefrLevel, CefrRubricSpec>;
}

export const COACH_POLICY_V1: CoachPolicyConfig = {
  policyVersion: "v1.1.1",
  disclaimerVi:
    "Đánh giá nội bộ tham chiếu khung CEFR — không phải chứng chỉ quốc tế chính thức.",
  disclaimerEn:
    "Internal CEFR-referenced assessment — not an official international certificate.",
  evidenceWeights: {
    GUIDED_PRACTICE: 0.4,
    INDEPENDENT_CHECK: 0.85,
    CHALLENGE: 0.9,
    REVIEW_CHECK: 1.0,
    WEEKLY_CHECK: 1.0,
    LEVEL_UP_EXAM: 1.0,
    PLACEMENT: 0.8,
  },
  guidedPracticeMasteryCap: 70,
  hintFactors: [1.0, 0.8, 0.55, 0.0],
  attemptFactors: [1.0, 0.7, 0.4],
  difficultyFactors: { easier: 0.75, matched: 1.0, harder: 1.15 },
  repeatContextWindowDays: 14,
  maxLexicalOverlapForNewContext: 0.55,
  crossFamilyLexicalOverlapThreshold: 0.75,
  provisionalMasteryScoreThreshold: 80,
  provisionalMinIndependentContexts: 2,
  challengeProvisionalThreshold: 85,
  challengeMinItemsForSinglePass: 3,
  masteredMinDelayHours: 24,
  masteredMinDistinctContexts: 3,
  masteredMinConfidence: 0.7,
  masteredMinScore: 80,
  masteredReviewPassScore: 80,
  mistakeMasteredMinContexts: 3,
  mistakeMasteredMinDelayHours: 24,
  skillScoreEmaDecay: 0.25,
  skillScoreWindowSize: 15,
  placement: {
    initialTheta: 2.5,
    minClosedItemsPerSkill: 4,
    maxClosedItemsPerSkill: 7,
    minOpenItemsPerSkill: 2,
    maxOpenItemsPerSkill: 3,
    closedConfidenceScale: 2.8,
    openConfidenceScale: 1.35,
    earlyStopConfidence: 0.75,
    provisionalConfidenceThreshold: 0.6,
    legacyMigrationConfidence: 0.3,
    calibrationSessionWindow: 3,
    calibrationScoreDeltaThreshold: 25,
    skillWeights: {
      grammarVocab: 0.25,
      listening: 0.2,
      reading: 0.2,
      writing: 0.2,
      speaking: 0.15,
    },
  },
  selector: {
    criticalGapBase: 82,
    relapsedBase: 78,
    reviewDueBase: 72,
    weakSkillBase: 68,
    balancedBase: 62,
    // Strictly above balancedBase (62) so automatic CHALLENGE can actually be selected
    // when learner achieves 3 consecutive high-score sessions and has no urgent gaps
    challengeAutoBase: 70,
    challengeManualBonus: 25,
    antiMonotonyConsecutiveLimit: 2,
    antiMonotonyPenalty: 22,
    reviewStarvationConsecutiveLimit: 2,
    reviewStarvationPenalty: 24,
    rollingCoverageWindow: 5,
    rollingCoverageBonus: 14,
  },
  teachingLoop: {
    triggerWrongCount: 2,
    maxReexplainRounds: 2,
    needsReviewRetryHours: 24,
  },
  masteryGate: {
    // Unified single weighted formula:
    // ONLY MASTERED = 1.0 and PROVISIONAL_MASTERED = 0.5; REVIEWING & all other states = 0.0
    // (never conflates ordinary/overdue REVIEWING with PROVISIONAL_MASTERED).
    statusWeights: {
      NOT_STARTED: 0.0,
      LEARNING: 0.0,
      NEEDS_REVIEW: 0.0,
      RELAPSED: 0.0,
      REVIEWING: 0.0,
      PROVISIONAL_MASTERED: 0.5,
      MASTERED: 1.0,
    },
    requiredCriticalMasteredRatio: 1.0,
    requiredCoreWeightedRatio: 0.85,
    minPerSkillMasteryAvg: 75,
    minPerSkillConfidenceAvg: 0.65,
  },
  levelUpExam: {
    minOverallScore: 80,
    minPerSkillScore: 65,
    severeModelDisagreementDelta: 15,
    retakeCooldownHours: 24,
    excludeItemRecentExams: 2,
  },
  rubricsByCefr: {
    A1: { level: "A1", rubricVersion: "rubric-a1-v1", minWritingWords: 15, maxMajorErrorsForPass: 2, majorErrorScoreCap: 72 },
    A2: { level: "A2", rubricVersion: "rubric-a2-v1", minWritingWords: 30, maxMajorErrorsForPass: 2, majorErrorScoreCap: 68 },
    B1: { level: "B1", rubricVersion: "rubric-b1-v1", minWritingWords: 55, maxMajorErrorsForPass: 1, majorErrorScoreCap: 65 },
    B2: { level: "B2", rubricVersion: "rubric-b2-v1", minWritingWords: 85, maxMajorErrorsForPass: 1, majorErrorScoreCap: 62 },
    C1: { level: "C1", rubricVersion: "rubric-c1-v1", minWritingWords: 120, maxMajorErrorsForPass: 1, majorErrorScoreCap: 58 },
    C2: { level: "C2", rubricVersion: "rubric-c2-v1", minWritingWords: 150, maxMajorErrorsForPass: 0, majorErrorScoreCap: 55 },
  },
};
