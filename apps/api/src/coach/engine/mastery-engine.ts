import {
  CEFR_RANK,
  COACH_POLICY_V1,
  UNKNOWN_CONCEPT_CODE,
  UNCLASSIFIED_CONCEPT_CODE,
  type AssessedCefrLevel,
  type CoachPolicyConfig,
  type CoachSkill,
  type CompetencyTier,
  type EvidenceType,
  type GradingStatus,
  type InputMode,
  type MasteryStatus,
  type MistakeLifecycleStatus,
  type QuestionReportStatus,
} from "./coach-policy.config";

export interface ContextSignature {
  contextHash: string;
  contextCategory: string;
  itemFamily: string;
  /** Content words (lowercased, stopwords stripped) to prevent trivial rewording gaming */
  lexemes: string[];
  seenAt: Date;
}

export interface MasteryAttemptEvidence {
  attemptId: string;
  competencyId: string;
  skill: CoachSkill;
  evidenceType: EvidenceType;
  inputMode: InputMode;
  /** Server-verified grading status; ONLY "GRADED" affects mastery */
  gradingStatus: GradingStatus;
  /** Confidence in the grader itself (1.0 for deterministic MCQ, 0..1 for AI rubric) */
  gradingConfidence?: number;
  /** Question report workflow status; ONLY "CONFIRMED_INVALID" invalidates evidence */
  reportStatus?: QuestionReportStatus | null;
  rawScore: number; // 0..100
  /** Server-tracked hints used (never trusted blindly from client) */
  hintsUsed: number;
  attemptNo: number;
  itemDifficultyLevel: AssessedCefrLevel;
  competencyLevel: AssessedCefrLevel;
  contextSignature: ContextSignature;
  createdAt: Date;
}

export interface CompetencyMasteryState {
  /** Canonical stable competency key (`competencyCode`, e.g. `comp:a1-present-simple`) across minor curriculum versions */
  competencyId: string;
  masteryScore: number; // 0..100
  /** Assessment confidence (0.00..1.00): ONLY from valid, independent, non-repeated evidence */
  assessmentConfidence: number;
  status: MasteryStatus;
  independentEvidenceWeightSum: number;
  passedContexts: ContextSignature[];
  seenContexts: ContextSignature[];
  lastAssessedAt: Date | null;
  provisionalAt: Date | null;
  masteredAt: Date | null;
  /** How many more distinct novel contexts are needed to confirm MASTERED */
  remainingContextsForMastered: number;
}

export interface MasteryUpdateResult {
  nextState: CompetencyMasteryState;
  effectiveScore: number;
  evidenceCategory:
    | "IGNORED"
    | "SOLUTION_VIEWED"
    | "GUIDED_SUPPORTED"
    | "INDEPENDENT"
    | "RETENTION_CONFIRMATION";
  isNovelContext: boolean;
  repeatBlockedPositiveGain: boolean;
  statusChanged: boolean;
}

const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "to", "of", "in",
  "on", "at", "for", "with", "and", "or", "but", "it", "this", "that",
  "i", "you", "he", "she", "we", "they", "my", "your", "his", "her",
]);

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function extractContentLexemes(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  return Array.from(new Set(words));
}

export function computeLexicalOverlap(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Multi-feature context novelty check (consistent across contextHash, itemFamily & lexicalOverlap):
 * 1. Same contextHash within repeatContextWindowDays (14d) -> NOT novel (RECENT_HASH)
 * 2. Same itemFamily AND lexicalOverlap >= 0.55 -> NOT novel (SAME_FAMILY_HIGH_OVERLAP)
 * 3. Different itemFamily BUT lexicalOverlap >= 0.75 -> NOT novel (CROSS_FAMILY_NEAR_DUPLICATE)
 */
export function evaluateContextNovelty(
  incoming: ContextSignature,
  priorContexts: ContextSignature[],
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): {
  isNovel: boolean;
  reason: "NOVEL" | "RECENT_HASH" | "SAME_FAMILY_HIGH_OVERLAP" | "CROSS_FAMILY_NEAR_DUPLICATE";
} {
  const windowMs = policy.repeatContextWindowDays * 24 * 60 * 60 * 1000;

  for (const prev of priorContexts) {
    const ageMs = Math.abs(incoming.seenAt.getTime() - prev.seenAt.getTime());
    if (prev.contextHash === incoming.contextHash && ageMs <= windowMs) {
      return { isNovel: false, reason: "RECENT_HASH" };
    }
    const overlap = computeLexicalOverlap(incoming.lexemes, prev.lexemes);
    if (
      prev.itemFamily === incoming.itemFamily &&
      overlap >= policy.maxLexicalOverlapForNewContext
    ) {
      return { isNovel: false, reason: "SAME_FAMILY_HIGH_OVERLAP" };
    }
    if (overlap >= policy.crossFamilyLexicalOverlapThreshold) {
      return { isNovel: false, reason: "CROSS_FAMILY_NEAR_DUPLICATE" };
    }
  }

  return { isNovel: true, reason: "NOVEL" };
}

export function computeEffectiveScore(
  evidence: Pick<
    MasteryAttemptEvidence,
    "rawScore" | "hintsUsed" | "attemptNo" | "itemDifficultyLevel" | "competencyLevel"
  >,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): number {
  const hintIdx = clamp(Math.floor(evidence.hintsUsed), 0, 3);
  const hintFactor = policy.hintFactors[hintIdx]!;

  const attemptIdx = clamp(Math.floor(evidence.attemptNo) - 1, 0, 2);
  const attemptFactor = policy.attemptFactors[attemptIdx]!;

  const delta = CEFR_RANK[evidence.itemDifficultyLevel] - CEFR_RANK[evidence.competencyLevel];
  const diffFactor =
    delta <= -1
      ? policy.difficultyFactors.easier
      : delta >= 1
        ? policy.difficultyFactors.harder
        : policy.difficultyFactors.matched;

  return clamp(Math.round(evidence.rawScore * hintFactor * attemptFactor * diffFactor), 0, 100);
}

/**
 * Assessment Confidence (0.00..1.00):
 * Measures how certain we are about the mastery estimate (NOT how high mastery is!).
 * Computed strictly from valid, independent, non-repeated evidence.
 */
export function computeAssessmentConfidence(params: {
  independentEvidenceWeightSum: number;
  distinctContextsCount: number;
  lastAssessedAt: Date | null;
  now: Date;
}): number {
  if (params.independentEvidenceWeightSum <= 0 || !params.lastAssessedAt) {
    return 0;
  }
  const volumeScore = 1 - Math.exp(-params.independentEvidenceWeightSum / 3.0);
  const contextDiversity = Math.min(1.0, params.distinctContextsCount / 3.0);
  const daysSinceLast = Math.max(
    0,
    (params.now.getTime() - params.lastAssessedAt.getTime()) / (1000 * 60 * 60 * 24),
  );
  const recencyFactor = Math.exp(-daysSinceLast / 45.0);

  return clamp(
    Number((0.55 * volumeScore + 0.3 * contextDiversity + 0.15 * recencyFactor).toFixed(2)),
    0,
    1,
  );
}

/**
 * Custom FSRS-inspired retention estimate (explicitly separate from masteryScore,
 * and NOT used as a hard CEFR level-up gate until calibrated with real learner data).
 */
export function computeRetentionScore(stability: number, elapsedDays: number): number {
  if (!Number.isFinite(stability) || stability <= 0) return 0;
  const safeElapsed = Number.isFinite(elapsedDays) ? Math.max(0, elapsedDays) : 0;
  const retrievability = Math.exp(-safeElapsed / Math.max(1, stability));
  return clamp(Math.round(retrievability * 100), 0, 100);
}

export function createInitialMasteryState(
  competencyId: string,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): CompetencyMasteryState {
  return {
    competencyId,
    masteryScore: 0,
    assessmentConfidence: 0,
    status: "NOT_STARTED",
    independentEvidenceWeightSum: 0,
    passedContexts: [],
    seenContexts: [],
    lastAssessedAt: null,
    provisionalAt: null,
    masteredAt: null,
    remainingContextsForMastered: policy.masteredMinDistinctContexts,
  };
}

/**
 * Checks whether an attempt is eligible to affect Mastery.
 * NEVER counts ungraded (PENDING_GRADE / FAILED), DISPUTED, or CONFIRMED_INVALID attempts.
 * Note: REPORTED or UNDER_REVIEW attempts remain counted until actually CONFIRMED_INVALID (anti-abuse).
 */
export function isAttemptEligibleForMastery(evidence: MasteryAttemptEvidence): boolean {
  if (evidence.gradingStatus !== "GRADED") return false;
  if (evidence.reportStatus === "CONFIRMED_INVALID") return false;
  if (typeof evidence.gradingConfidence === "number" && evidence.gradingConfidence < 0.5) {
    return false;
  }
  return true;
}

export function applyMasteryEvidence(
  prev: CompetencyMasteryState,
  evidence: MasteryAttemptEvidence,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): MasteryUpdateResult {
  if (!isAttemptEligibleForMastery(evidence)) {
    return {
      nextState: prev,
      effectiveScore: 0,
      evidenceCategory: "IGNORED",
      isNovelContext: false,
      repeatBlockedPositiveGain: false,
      statusChanged: false,
    };
  }

  const novelty = evaluateContextNovelty(evidence.contextSignature, prev.seenContexts, policy);

  // SOLUTION VIEWED INVARIANT (hintsUsed >= 3):
  // Viewing the full solution SKIPS mastery update completely (neither penalizes like a wrong answer
  // nor boosts mastery/confidence). We still record the context in seenContexts so the learner cannot
  // immediately replay the revealed answer as a "novel" context.
  if (evidence.hintsUsed >= 3) {
    const nextSeenContexts = novelty.isNovel
      ? [...prev.seenContexts, evidence.contextSignature]
      : prev.seenContexts;
    return {
      nextState: {
        ...prev,
        seenContexts: nextSeenContexts,
      },
      effectiveScore: 0,
      evidenceCategory: "SOLUTION_VIEWED",
      isNovelContext: novelty.isNovel,
      repeatBlockedPositiveGain: false,
      statusChanged: false,
    };
  }

  const effectiveScore = computeEffectiveScore(evidence, policy);
  const isGuided =
    evidence.evidenceType === "GUIDED_PRACTICE" ||
    evidence.hintsUsed > 0 ||
    evidence.attemptNo > 1;
  const isRetentionCheck =
    !isGuided &&
    (evidence.evidenceType === "REVIEW_CHECK" ||
      evidence.evidenceType === "WEEKLY_CHECK" ||
      evidence.evidenceType === "LEVEL_UP_EXAM");
  const isIndependent = !isGuided;

  const evidenceCategory: MasteryUpdateResult["evidenceCategory"] = isGuided
    ? "GUIDED_SUPPORTED"
    : isRetentionCheck
      ? "RETENTION_CONFIRMATION"
      : "INDEPENDENT";

  const isRepeated = !novelty.isNovel;

  // ANTI-FARMING INVARIANT:
  // Repeated questions NEVER increase masteryScore and NEVER increase assessmentConfidence!
  // They can only decrease masteryScore if the learner suddenly fails (< 60).
  let repeatBlockedPositiveGain = false;
  let masteryScore = prev.masteryScore;
  const baseWeight = policy.evidenceWeights[evidence.evidenceType];

  if (isRepeated && effectiveScore >= prev.masteryScore) {
    repeatBlockedPositiveGain = true;
    masteryScore = prev.masteryScore;
  } else {
    const alpha = clamp(0.35 * baseWeight, 0.05, 0.45);
    const isInitial = prev.status === "NOT_STARTED" && prev.seenContexts.length === 0;
    const rawNext = isInitial
      ? effectiveScore
      : prev.masteryScore * (1 - alpha) + effectiveScore * alpha;

    masteryScore = isGuided
      ? clamp(
          Math.round(Math.min(rawNext, Math.max(prev.masteryScore, policy.guidedPracticeMasteryCap))),
          0,
          100,
        )
      : clamp(Math.round(rawNext), 0, 100);
  }

  const nextSeenContexts = novelty.isNovel
    ? [...prev.seenContexts, evidence.contextSignature]
    : prev.seenContexts;

  const nextPassedContexts = [...prev.passedContexts];
  if (isIndependent && novelty.isNovel && effectiveScore >= 75) {
    nextPassedContexts.push(evidence.contextSignature);
  }

  // CONFIDENCE INVARIANT:
  // Guided practice and repeated questions NEVER increase assessmentConfidence!
  const weightDelta = isIndependent && novelty.isNovel ? baseWeight : 0;
  const nextWeightSum = Number((prev.independentEvidenceWeightSum + weightDelta).toFixed(3));
  const lastAssessedAt =
    isIndependent && novelty.isNovel ? evidence.createdAt : prev.lastAssessedAt;

  const nextConfidence = computeAssessmentConfidence({
    independentEvidenceWeightSum: nextWeightSum,
    distinctContextsCount: nextPassedContexts.length,
    lastAssessedAt,
    now: evidence.createdAt,
  });

  // 7-State Machine Transitions
  let nextStatus: MasteryStatus = prev.status;
  let provisionalAt = prev.provisionalAt;
  let masteredAt = prev.masteredAt;

  const hoursSinceProvisional = provisionalAt
    ? (evidence.createdAt.getTime() - provisionalAt.getTime()) / (1000 * 60 * 60)
    : 0;

  if (prev.status === "NOT_STARTED") {
    if (
      evidence.evidenceType === "CHALLENGE" &&
      isIndependent &&
      novelty.isNovel &&
      effectiveScore >= policy.challengeProvisionalThreshold
    ) {
      nextStatus = "PROVISIONAL_MASTERED";
      provisionalAt = evidence.createdAt;
    } else if (
      evidence.evidenceType === "PLACEMENT" &&
      isIndependent &&
      novelty.isNovel &&
      effectiveScore >= 85
    ) {
      nextStatus = "PROVISIONAL_MASTERED";
      provisionalAt = evidence.createdAt;
    } else {
      nextStatus = "LEARNING";
    }
  } else if (
    prev.status === "LEARNING" ||
    prev.status === "NEEDS_REVIEW" ||
    prev.status === "RELAPSED"
  ) {
    if (
      isIndependent &&
      novelty.isNovel &&
      masteryScore >= policy.provisionalMasteryScoreThreshold &&
      nextPassedContexts.length >= policy.provisionalMinIndependentContexts
    ) {
      nextStatus = "PROVISIONAL_MASTERED";
      provisionalAt = evidence.createdAt;
    } else {
      nextStatus = "LEARNING";
    }
  } else if (prev.status === "PROVISIONAL_MASTERED" || prev.status === "REVIEWING") {
    if (isIndependent && effectiveScore < 60) {
      nextStatus = "RELAPSED";
      masteredAt = null;
    } else if (
      isRetentionCheck &&
      novelty.isNovel &&
      effectiveScore >= policy.masteredReviewPassScore &&
      masteryScore >= policy.masteredMinScore &&
      hoursSinceProvisional >= policy.masteredMinDelayHours &&
      nextPassedContexts.length >= policy.masteredMinDistinctContexts &&
      nextConfidence >= policy.masteredMinConfidence
    ) {
      nextStatus = "MASTERED";
      masteredAt = evidence.createdAt;
    } else if (hoursSinceProvisional >= policy.masteredMinDelayHours) {
      nextStatus = "REVIEWING";
    }
  } else if (prev.status === "MASTERED") {
    if (isIndependent && effectiveScore < 60) {
      nextStatus = "RELAPSED";
      masteredAt = null;
    }
  }

  const remainingContextsForMastered = Math.max(
    0,
    policy.masteredMinDistinctContexts - nextPassedContexts.length,
  );

  return {
    nextState: {
      competencyId: prev.competencyId,
      masteryScore,
      assessmentConfidence: nextConfidence,
      status: nextStatus,
      independentEvidenceWeightSum: nextWeightSum,
      passedContexts: nextPassedContexts,
      seenContexts: nextSeenContexts,
      lastAssessedAt,
      provisionalAt,
      masteredAt,
      remainingContextsForMastered,
    },
    effectiveScore,
    evidenceCategory,
    isNovelContext: novelty.isNovel,
    repeatBlockedPositiveGain,
    statusChanged: nextStatus !== prev.status,
  };
}

/**
 * Multi-question Challenge evaluator:
 * Each distinct question in a Challenge contributes independent evidence,
 * and produces an explicit followUpPlan to schedule missing independent contexts
 * + delayed retention check (>= 24h) until >= 3 distinct contexts and MASTERED are reached.
 */
export function evaluateChallengeAttemptBatch(
  prev: CompetencyMasteryState,
  items: MasteryAttemptEvidence[],
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): {
  nextState: CompetencyMasteryState;
  averageScore: number;
  passedChallenge: boolean;
  needsFollowUpContexts: number;
  followUpPlan: {
    requiredAdditionalContexts: number;
    earliestCheckDelayHours: number;
    scheduledEvidenceType: "REVIEW_CHECK" | "INDEPENDENT_CHECK";
  };
} {
  let state = prev;
  const scores: number[] = [];
  for (const item of items) {
    const res = applyMasteryEvidence(state, item, policy);
    state = res.nextState;
    if (res.evidenceCategory !== "IGNORED" && res.evidenceCategory !== "SOLUTION_VIEWED") {
      scores.push(res.effectiveScore);
    }
  }
  const averageScore =
    scores.length > 0
      ? Math.round(scores.reduce((s, x) => s + x, 0) / scores.length)
      : 0;
  const passedChallenge =
    scores.length >= policy.challengeMinItemsForSinglePass &&
    averageScore >= policy.challengeProvisionalThreshold;

  if (passedChallenge && state.status === "LEARNING") {
    state = {
      ...state,
      status: "PROVISIONAL_MASTERED",
      provisionalAt: items[items.length - 1]?.createdAt ?? new Date(),
    };
  }

  const needsFollowUpContexts = Math.max(
    1, // Always requires at least 1 delayed retention check (>= 24h) even if 3 contexts passed today
    state.remainingContextsForMastered,
  );

  return {
    nextState: state,
    averageScore,
    passedChallenge,
    needsFollowUpContexts,
    followUpPlan: {
      requiredAdditionalContexts: needsFollowUpContexts,
      earliestCheckDelayHours:
        state.remainingContextsForMastered > 0
          ? policy.masteredMinDelayHours
          : Math.max(48, policy.masteredMinDelayHours),
      scheduledEvidenceType:
        state.status === "PROVISIONAL_MASTERED" ? "REVIEW_CHECK" : "INDEPENDENT_CHECK",
    },
  };
}

/**
 * Replays eligible attempts chronologically from scratch.
 * Only attempts whose reportStatus === "CONFIRMED_INVALID" (or ungraded/disputed) are excluded.
 */
export function recomputeCompetencyMastery(
  competencyId: string,
  allAttempts: MasteryAttemptEvidence[],
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): CompetencyMasteryState {
  const validOrdered = [...allAttempts]
    .filter(isAttemptEligibleForMastery)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  let state = createInitialMasteryState(competencyId, policy);
  for (const attempt of validOrdered) {
    state = applyMasteryEvidence(state, attempt, policy).nextState;
  }
  return state;
}

/**
 * Recomputes skill score deterministically over the most recent `skillScoreWindowSize` (15)
 * eligible attempts using EMA (`decay = 0.25`), strictly separating Voice Speaking from Text.
 */
export function computeWindowedSkillScore(params: {
  skill: CoachSkill;
  attempts: Array<{
    targetSkill: CoachSkill;
    inputMode: InputMode;
    effectiveScore: number;
    gradingStatus: GradingStatus;
    reportStatus?: QuestionReportStatus | null;
    createdAt: Date;
  }>;
  policy?: CoachPolicyConfig;
}): number {
  const policy = params.policy ?? COACH_POLICY_V1;
  const relevant = params.attempts
    .filter((a) => a.gradingStatus === "GRADED" && a.reportStatus !== "CONFIRMED_INVALID")
    .filter((a) => {
      // Text conversation NEVER contributes to Voice Speaking
      if (params.skill === "speaking") {
        return a.targetSkill === "speaking" && a.inputMode === "VOICE_STT";
      }
      if (params.skill === "writing") {
        return (
          a.targetSkill === "writing" ||
          (a.targetSkill === "speaking" && a.inputMode === "TEXT")
        );
      }
      return a.targetSkill === params.skill;
    })
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(-policy.skillScoreWindowSize);

  if (relevant.length === 0) return 0;

  let ema = relevant[0]!.effectiveScore;
  for (let i = 1; i < relevant.length; i++) {
    const a = relevant[i]!;
    const decay =
      a.targetSkill === "speaking" && a.inputMode === "TEXT"
        ? policy.skillScoreEmaDecay * 0.5
        : policy.skillScoreEmaDecay;
    ema = ema * (1 - decay) + a.effectiveScore * decay;
  }
  return clamp(Math.round(ema), 0, 100);
}

/**
 * Question report workflow transition (anti-abuse: user report NEVER invalidates immediately).
 */
export function transitionQuestionReport(
  current: QuestionReportStatus | null,
  action: "USER_REPORT" | "START_REVIEW" | "ADMIN_CONFIRM_INVALID" | "ADMIN_DISMISS",
): { nextStatus: QuestionReportStatus; mustRecomputeAffectedLearners: boolean } {
  switch (action) {
    case "USER_REPORT":
      return {
        nextStatus: current === "CONFIRMED_INVALID" ? "CONFIRMED_INVALID" : "REPORTED",
        mustRecomputeAffectedLearners: false,
      };
    case "START_REVIEW":
      return { nextStatus: "UNDER_REVIEW", mustRecomputeAffectedLearners: false };
    case "ADMIN_CONFIRM_INVALID":
      return { nextStatus: "CONFIRMED_INVALID", mustRecomputeAffectedLearners: true };
    case "ADMIN_DISMISS":
      return { nextStatus: "DISMISSED", mustRecomputeAffectedLearners: false };
  }
}

/**
 * 5-State Mistake Lifecycle by conceptId (supports UNKNOWN_CONCEPT / UNCLASSIFIED).
 */
export interface ConceptMistakeState {
  conceptCode: string;
  status: MistakeLifecycleStatus;
  occurrences: number;
  passedContexts: ContextSignature[];
  firstReviewPassAt: Date | null;
  lastSeenAt: Date;
}

export function normalizeConceptCode(
  proposedCode: string | null | undefined,
  knownConceptCodes: Set<string>,
): string {
  const clean = proposedCode?.trim();
  if (!clean) return UNCLASSIFIED_CONCEPT_CODE;
  if (knownConceptCodes.has(clean)) return clean;
  return UNKNOWN_CONCEPT_CODE;
}

export function transitionConceptMistake(
  prev: ConceptMistakeState | null,
  params: {
    conceptCode: string;
    isCorrect: boolean;
    isIndependent: boolean;
    inTeachingLoop: boolean;
    contextSignature: ContextSignature;
    now: Date;
  },
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): ConceptMistakeState {
  if (!params.isCorrect) {
    if (!prev) {
      return {
        conceptCode: params.conceptCode,
        status: "NEW",
        occurrences: 1,
        passedContexts: [],
        firstReviewPassAt: null,
        lastSeenAt: params.now,
      };
    }
    const nextStatus: MistakeLifecycleStatus =
      prev.status === "MASTERED" || prev.status === "REVIEWING"
        ? "RELAPSED"
        : params.inTeachingLoop
          ? "LEARNING"
          : prev.status;

    return {
      ...prev,
      status: nextStatus,
      occurrences: prev.occurrences + 1,
      passedContexts: nextStatus === "RELAPSED" ? [] : prev.passedContexts,
      firstReviewPassAt: nextStatus === "RELAPSED" ? null : prev.firstReviewPassAt,
      lastSeenAt: params.now,
    };
  }

  if (!prev) {
    return {
      conceptCode: params.conceptCode,
      status: "MASTERED",
      occurrences: 0,
      passedContexts: [params.contextSignature],
      firstReviewPassAt: params.now,
      lastSeenAt: params.now,
    };
  }

  if (!params.isIndependent) {
    return {
      ...prev,
      status: prev.status === "NEW" || prev.status === "RELAPSED" ? "LEARNING" : prev.status,
      lastSeenAt: params.now,
    };
  }

  const novelty = evaluateContextNovelty(params.contextSignature, prev.passedContexts, policy);
  const nextPassed = novelty.isNovel
    ? [...prev.passedContexts, params.contextSignature]
    : prev.passedContexts;
  const firstReviewPassAt = prev.firstReviewPassAt ?? params.now;
  const hoursElapsed = (params.now.getTime() - firstReviewPassAt.getTime()) / (1000 * 60 * 60);

  const nextStatus: MistakeLifecycleStatus =
    nextPassed.length >= policy.mistakeMasteredMinContexts &&
    hoursElapsed >= policy.mistakeMasteredMinDelayHours
      ? "MASTERED"
      : "REVIEWING";

  return {
    ...prev,
    status: nextStatus,
    passedContexts: nextPassed,
    firstReviewPassAt,
    lastSeenAt: params.now,
  };
}

/**
 * Single Unified Mastery Gate Formula (separates Learning Scope vs Verification Scope):
 * - Status weights: MASTERED = 1.0, PROVISIONAL_MASTERED = 0.5, REVIEWING & all others = 0.0
 * - CRITICAL competencies MUST be 100% MASTERED (1.0)
 * - CORE weighted ratio MUST be >= 0.85
 * - Option A No-Mic: Speaking competencies are separated from Voice Verification Scope
 *   (tracked in pendingVoiceCompetencyIds so user gets PARTIALLY_VERIFIED and can verify Speaking later).
 */
export interface MasteryGateInput {
  competencies: Array<{
    competencyId: string;
    skill: CoachSkill;
    tier: CompetencyTier;
    mastery: CompetencyMasteryState;
  }>;
  criticalRelapsedMistakeCount: number;
  hasMicrophone: boolean;
}

export interface MasteryGateDecision {
  unlocked: boolean;
  eligibleVerificationStatus: "FULLY_VERIFIED" | "PARTIALLY_VERIFIED";
  criticalMasteredRatio: number;
  coreWeightedRatio: number;
  /** Voice-only Speaking competencies deferred when hasMicrophone=false (Verification Scope) */
  pendingVoiceCompetencyIds: string[];
  blockingReasons: string[];
}

export function evaluateMasteryGate(
  input: MasteryGateInput,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): MasteryGateDecision {
  const blockingReasons: string[] = [];
  const pendingVoiceCompetencyIds = !input.hasMicrophone
    ? input.competencies
        .filter((c) => c.skill === "speaking" && c.mastery.status !== "MASTERED")
        .map((c) => c.competencyId)
    : [];

  const activeComps = input.competencies.filter(
    (c) => input.hasMicrophone || c.skill !== "speaking",
  );

  const criticalItems = activeComps.filter((c) => c.tier === "CRITICAL");
  const coreItems = activeComps.filter((c) => c.tier === "CORE");

  const criticalMastered = criticalItems.filter((c) => c.mastery.status === "MASTERED").length;
  const criticalMasteredRatio =
    criticalItems.length > 0 ? criticalMastered / criticalItems.length : 1;

  if (criticalMasteredRatio < policy.masteryGate.requiredCriticalMasteredRatio) {
    blockingReasons.push(
      `CRITICAL competencies mastered ${Math.round(criticalMasteredRatio * 100)}% < 100% (PROVISIONAL_MASTERED does not satisfy CRITICAL).`,
    );
  }

  const coreWeightedSum = coreItems.reduce(
    (sum, c) => sum + policy.masteryGate.statusWeights[c.mastery.status],
    0,
  );
  const coreWeightedRatio = coreItems.length > 0 ? coreWeightedSum / coreItems.length : 1;

  if (coreWeightedRatio < policy.masteryGate.requiredCoreWeightedRatio) {
    blockingReasons.push(
      `CORE weighted mastery ${Math.round(coreWeightedRatio * 100)}% < ${Math.round(policy.masteryGate.requiredCoreWeightedRatio * 100)}% (MASTERED=1.0, PROVISIONAL=0.5).`,
    );
  }

  if (input.criticalRelapsedMistakeCount > 0) {
    blockingReasons.push(
      `${input.criticalRelapsedMistakeCount} CRITICAL concept mistake(s) currently RELAPSED.`,
    );
  }

  const bySkill = new Map<CoachSkill, CompetencyMasteryState[]>();
  for (const c of activeComps) {
    if (c.tier !== "CRITICAL" && c.tier !== "CORE") continue;
    const list = bySkill.get(c.skill) ?? [];
    list.push(c.mastery);
    bySkill.set(c.skill, list);
  }

  for (const [skill, states] of bySkill.entries()) {
    const avgMastery = states.reduce((s, st) => s + st.masteryScore, 0) / states.length;
    const avgConf = states.reduce((s, st) => s + st.assessmentConfidence, 0) / states.length;
    if (avgMastery < policy.masteryGate.minPerSkillMasteryAvg) {
      blockingReasons.push(
        `Skill "${skill}" average mastery ${Math.round(avgMastery)}% < ${policy.masteryGate.minPerSkillMasteryAvg}%.`,
      );
    }
    if (avgConf < policy.masteryGate.minPerSkillConfidenceAvg) {
      blockingReasons.push(
        `Skill "${skill}" assessment confidence ${avgConf.toFixed(2)} < ${policy.masteryGate.minPerSkillConfidenceAvg}.`,
      );
    }
  }

  return {
    unlocked: blockingReasons.length === 0,
    eligibleVerificationStatus: input.hasMicrophone ? "FULLY_VERIFIED" : "PARTIALLY_VERIFIED",
    criticalMasteredRatio: Number(criticalMasteredRatio.toFixed(2)),
    coreWeightedRatio: Number(coreWeightedRatio.toFixed(2)),
    pendingVoiceCompetencyIds,
    blockingReasons,
  };
}
