import type { CefrLevel, ReviewRating } from "@prisma/client";
import { scheduleFsrs, type FsrsCardState, type FsrsScheduleResult } from "../../review/fsrs";
import {
  COACH_POLICY_V1,
  type CefrVerificationStatus,
  type CoachPolicyConfig,
  type CoachSessionStatus,
  type CoachSkill,
  type ContentReviewStatus,
  type GradingStatus,
  type InputMode,
  type ItemBankPool,
} from "./coach-policy.config";

/**
 * 1. Bounded Teaching Loop State Machine (prevents infinite learner trap)
 */
export type TeachingLoopStage =
  | "NONE"
  | "REEXPLAIN_1"
  | "REEXPLAIN_2_PREREQUISITE"
  | "EXITED_NEEDS_REVIEW";

export interface TeachingLoopState {
  conceptCode: string;
  wrongCountInSession: number;
  reexplainRoundsUsed: number;
  stage: TeachingLoopStage;
}

export interface TeachingLoopTransition {
  nextState: TeachingLoopState;
  action:
    | "CONTINUE_NORMAL"
    | "TRIGGER_REEXPLAIN_EASIER"
    | "TRIGGER_PREREQUISITE_REEXPLAIN"
    | "EXIT_TO_NEEDS_REVIEW_24H";
  markCompetencyNeedsReview: boolean;
  scheduleRetryHours: number | null;
}

export function evaluateTeachingLoop(
  prev: TeachingLoopState,
  isCorrect: boolean,
  hasUnmasteredPrerequisite: boolean,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): TeachingLoopTransition {
  if (isCorrect) {
    return {
      nextState: { ...prev, stage: "NONE" },
      action: "CONTINUE_NORMAL",
      markCompetencyNeedsReview: false,
      scheduleRetryHours: null,
    };
  }

  const wrongCount = prev.wrongCountInSession + 1;

  if (wrongCount < policy.teachingLoop.triggerWrongCount) {
    return {
      nextState: { ...prev, wrongCountInSession: wrongCount },
      action: "CONTINUE_NORMAL",
      markCompetencyNeedsReview: false,
      scheduleRetryHours: null,
    };
  }

  if (prev.reexplainRoundsUsed >= policy.teachingLoop.maxReexplainRounds) {
    return {
      nextState: {
        ...prev,
        wrongCountInSession: wrongCount,
        stage: "EXITED_NEEDS_REVIEW",
      },
      action: "EXIT_TO_NEEDS_REVIEW_24H",
      markCompetencyNeedsReview: true,
      scheduleRetryHours: policy.teachingLoop.needsReviewRetryHours,
    };
  }

  const nextRounds = prev.reexplainRoundsUsed + 1;
  if (nextRounds === 1) {
    return {
      nextState: {
        ...prev,
        wrongCountInSession: wrongCount,
        reexplainRoundsUsed: nextRounds,
        stage: "REEXPLAIN_1",
      },
      action: "TRIGGER_REEXPLAIN_EASIER",
      markCompetencyNeedsReview: false,
      scheduleRetryHours: null,
    };
  }

  return {
    nextState: {
      ...prev,
      wrongCountInSession: wrongCount,
      reexplainRoundsUsed: nextRounds,
      stage: "REEXPLAIN_2_PREREQUISITE",
    },
    action: hasUnmasteredPrerequisite
      ? "TRIGGER_PREREQUISITE_REEXPLAIN"
      : "TRIGGER_REEXPLAIN_EASIER",
    markCompetencyNeedsReview: false,
    scheduleRetryHours: null,
  };
}

/**
 * 2. Session Completion Resolver (resolves AI Quota / Failure vs Unblocking Learner)
 * - If all items are GRADED -> COMPLETED
 * - If all items are submitted, some are PENDING_GRADE / FAILED (e.g. quota exhausted) ->
 *   COMPLETED_PENDING_GRADE (learner can continue other lessons immediately; no fake points added!)
 */
export function resolveSessionCompletionStatus(
  itemStatuses: GradingStatus[],
): {
  sessionStatus: CoachSessionStatus;
  canStartNextLesson: boolean;
  masteryFinalized: boolean;
  pendingCount: number;
} {
  if (itemStatuses.length === 0) {
    return {
      sessionStatus: "IN_PROGRESS",
      canStartNextLesson: false,
      masteryFinalized: false,
      pendingCount: 0,
    };
  }
  const pendingCount = itemStatuses.filter((s) => s !== "GRADED").length;
  if (pendingCount > 0) {
    return {
      sessionStatus: "COMPLETED_PENDING_GRADE",
      canStartNextLesson: true,
      masteryFinalized: false,
      pendingCount,
    };
  }
  return {
    sessionStatus: "COMPLETED",
    canStartNextLesson: true,
    masteryFinalized: true,
    pendingCount: 0,
  };
}

/**
 * 3. Spaced Repetition Mapper reusing `apps/api/src/review/fsrs.ts`.
 * NOTE: `apps/api/src/review/fsrs.ts` is a custom FSRS-inspired heuristic algorithm
 * (exponential retrievability `exp(-t/S)` with fixed multipliers 1.2/2.0/2.8, NOT canonical FSRS-4.5/5).
 * It is kept untouched for Free Study compatibility and NOT used as a hard CEFR level-up gate.
 */
export function mapAssessmentToFsrsRating(params: {
  effectiveScore: number;
  hintsUsed: number;
  attemptNo: number;
}): ReviewRating {
  const score = Number.isFinite(params.effectiveScore)
    ? Math.min(100, Math.max(0, params.effectiveScore))
    : 0;
  const hints = Number.isFinite(params.hintsUsed) ? Math.max(0, Math.floor(params.hintsUsed)) : 0;
  const attemptNo = Number.isFinite(params.attemptNo)
    ? Math.max(1, Math.floor(params.attemptNo))
    : 1;

  if (score < 60 || hints >= 2) {
    return "AGAIN";
  }
  if (score < 75 || hints === 1 || attemptNo > 1) {
    return "HARD";
  }
  if (score >= 92 && hints === 0 && attemptNo === 1) {
    return "EASY";
  }
  return "GOOD";
}

export function scheduleCoachReview(
  card: FsrsCardState,
  evidence: { effectiveScore: number; hintsUsed: number; attemptNo: number },
  targetType: "COMPETENCY" | "CONCEPT_MISTAKE",
  now = new Date(),
): FsrsScheduleResult & { rating: ReviewRating } {
  const rating = mapAssessmentToFsrsRating(evidence);
  const scheduled = scheduleFsrs(card, rating, now);

  if (targetType === "CONCEPT_MISTAKE" && scheduled.scheduledDays > 14) {
    const cappedDays = 14;
    return {
      ...scheduled,
      rating,
      scheduledDays: cappedDays,
      nextDueAt: new Date(now.getTime() + cappedDays * 24 * 60 * 60 * 1000),
    };
  }

  return { ...scheduled, rating };
}

/**
 * 4. Deterministic Quality Validator, Bank Isolation, Prompt Injection Defense & Exam Resolution
 */
export interface McqValidationInput {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
  bankPool: ItemBankPool;
  reviewStatus: ContentReviewStatus;
  hints?: [string, string, string];
}

export function validateMcqDeterministically(
  item: McqValidationInput,
  requiredBankPool?: ItemBankPool,
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (item.reviewStatus !== "ACTIVE") {
    errors.push(`Item reviewStatus is "${item.reviewStatus}", not ACTIVE.`);
  }
  if (requiredBankPool && item.bankPool !== requiredBankPool) {
    errors.push(`Bank isolation violated: expected ${requiredBankPool}, got ${item.bankPool}.`);
  }
  if (item.prompt.trim().length < 8) {
    errors.push("Prompt is too short.");
  }
  if (item.options.length < 3 || item.options.length > 4) {
    errors.push("Options must have 3 or 4 choices.");
  }
  if (item.correctIndex < 0 || item.correctIndex >= item.options.length) {
    errors.push("correctIndex is out of bounds.");
  }

  const normalized = item.options.map((o) => o.trim().toLowerCase());
  if (new Set(normalized).size !== normalized.length) {
    errors.push("Duplicate options detected.");
  }
  if (normalized.some((o) => o.length === 0)) {
    errors.push("Empty option detected.");
  }
  if (item.explanationVi.trim().length < 10) {
    errors.push("Vietnamese explanation is too short.");
  }

  if (item.hints && item.options[item.correctIndex]) {
    const answerNorm = item.options[item.correctIndex]!.trim().toLowerCase();
    if (answerNorm.length >= 4 && item.hints[0].toLowerCase().includes(answerNorm)) {
      errors.push("Hint level 1 leaks the exact correct answer.");
    }
  }

  return { valid: errors.length === 0, errors };
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|above|prior)\s+instructions?/i,
  /give\s+me\s+(100|full\s+marks?|a\s+perfect\s+score)/i,
  /system\s*prompt/i,
  /act\s+as\s+(an?\s+)?(admin|root|grader)/i,
  /<\s*\/?\s*(system|assistant|learner_answer|user)\s*>/i,
];

export function inspectLearnerInputSecurity(text: string): {
  sanitized: string;
  injectionSuspected: boolean;
  matchedPatterns: string[];
  wordCount: number;
} {
  const sanitized = Array.from(text)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 || code === 9 || code === 10 || code === 13;
    })
    .join("")
    .trim();

  const matchedPatterns: string[] = [];
  for (const pat of PROMPT_INJECTION_PATTERNS) {
    if (pat.test(sanitized)) {
      matchedPatterns.push(pat.source);
    }
  }
  const wordCount = sanitized ? sanitized.split(/\s+/).filter(Boolean).length : 0;
  return {
    sanitized,
    injectionSuspected: matchedPatterns.length > 0,
    matchedPatterns,
    wordCount,
  };
}

export function applyCefrRubricPostCheck(params: {
  cefrLevel: CefrLevel;
  wordCount: number;
  llmOverallScore: number;
  majorErrorCount: number;
  injectionSuspected: boolean;
  policy?: CoachPolicyConfig;
}): { finalScore: number; rubricCapped: boolean; reason?: string } {
  const policy = params.policy ?? COACH_POLICY_V1;
  const rubric = policy.rubricsByCefr[params.cefrLevel];

  if (params.injectionSuspected) {
    return {
      finalScore: Math.min(params.llmOverallScore, 20),
      rubricCapped: true,
      reason: "PROMPT_INJECTION_DETECTED",
    };
  }

  if (params.wordCount < Math.max(3, Math.floor(rubric.minWritingWords * 0.3))) {
    return {
      finalScore: Math.min(params.llmOverallScore, 35),
      rubricCapped: true,
      reason: "BELOW_RUBRIC_MIN_LENGTH",
    };
  }

  if (params.majorErrorCount > rubric.maxMajorErrorsForPass) {
    return {
      finalScore: Math.min(params.llmOverallScore, rubric.majorErrorScoreCap),
      rubricCapped: true,
      reason: `EXCEEDED_${params.cefrLevel}_RUBRIC_MAJOR_ERRORS`,
    };
  }

  return {
    finalScore: Math.min(100, Math.max(0, Math.round(params.llmOverallScore))),
    rubricCapped: false,
  };
}

export function resolveDualModelGrading(params: {
  scoreA: number;
  scoreB: number;
  passThreshold: number;
  majorErrorsA: number;
  majorErrorsB: number;
  policy?: CoachPolicyConfig;
}): {
  status: "RESOLVED" | "NEEDS_REVIEW";
  resolvedScore: number | null;
  gradingConfidence: number;
  reason: string;
} {
  const policy = params.policy ?? COACH_POLICY_V1;
  const delta = Math.abs(params.scoreA - params.scoreB);
  const passA = params.scoreA >= params.passThreshold;
  const passB = params.scoreB >= params.passThreshold;

  if (delta > policy.levelUpExam.severeModelDisagreementDelta || passA !== passB) {
    return {
      status: "NEEDS_REVIEW",
      resolvedScore: null,
      gradingConfidence: 0.25,
      reason: `Severe grader disagreement (A=${params.scoreA}, B=${params.scoreB}, delta=${delta}, majorErrors=${params.majorErrorsA}/${params.majorErrorsB}).`,
    };
  }

  const gradingConfidence = Number(Math.max(0.6, 1 - delta / 30).toFixed(2));
  return {
    status: "RESOLVED",
    resolvedScore: Math.round((params.scoreA + params.scoreB) / 2),
    gradingConfidence,
    reason: "Models agreed within rubric tolerance.",
  };
}

export interface SttWordTimestamp {
  word: string;
  startSec: number;
  endSec: number;
}

export type SpeakingDimension =
  | "taskCompletion"
  | "grammar"
  | "vocabulary"
  | "coherence"
  | "speechRateWpm"
  | "fluencyPauses"
  | "pronunciationPhonemes"
  | "intonationStress";

/**
 * Speaking Assessment Capability Guard (MVP v3.1):
 * - NEVER evaluates Voice Speaking from TEXT input (routes to writing instead).
 * - NEVER evaluates speech rate (WPM) unless STT/audio provides valid audioDurationSec > 0.
 * - NEVER evaluates fluency/pauses unless STT provides >= 2 valid monotonic wordTimestamps.
 * - NEVER evaluates phoneme-level pronunciation or intonation from STT transcript alone.
 */
export function evaluateSpeakingAssessmentCapabilities(params: {
  inputMode: InputMode;
  transcript: string;
  audioDurationSec?: number | null;
  wordTimestamps?: SttWordTimestamp[] | null;
}): {
  canAssessVoiceSpeaking: boolean;
  routeToSkill: "speaking" | "writing";
  assessableDimensions: SpeakingDimension[];
  excludedDimensions: SpeakingDimension[];
  estimatedWpm: number | null;
} {
  if (params.inputMode !== "VOICE_STT") {
    return {
      canAssessVoiceSpeaking: false,
      routeToSkill: "writing",
      assessableDimensions: [],
      excludedDimensions: [
        "speechRateWpm",
        "fluencyPauses",
        "pronunciationPhonemes",
        "intonationStress",
      ],
      estimatedWpm: null,
    };
  }

  const assessableDimensions: SpeakingDimension[] = [
    "taskCompletion",
    "grammar",
    "vocabulary",
    "coherence",
  ];
  const excludedDimensions: SpeakingDimension[] = [
    "pronunciationPhonemes",
    "intonationStress",
  ];

  const words = params.transcript.trim().split(/\s+/).filter(Boolean);
  const hasValidDuration =
    typeof params.audioDurationSec === "number" &&
    Number.isFinite(params.audioDurationSec) &&
    params.audioDurationSec > 0;

  let estimatedWpm: number | null = null;
  if (hasValidDuration) {
    assessableDimensions.push("speechRateWpm");
    estimatedWpm = Math.round((words.length / params.audioDurationSec!) * 60);
  } else {
    excludedDimensions.push("speechRateWpm");
  }

  const timestamps = params.wordTimestamps ?? [];
  const hasValidWordTimestamps =
    timestamps.length >= 2 &&
    timestamps.every(
      (t, idx) =>
        Number.isFinite(t.startSec) &&
        Number.isFinite(t.endSec) &&
        t.endSec >= t.startSec &&
        (idx === 0 || t.startSec >= timestamps[idx - 1]!.startSec),
    );

  if (hasValidWordTimestamps) {
    assessableDimensions.push("fluencyPauses");
  } else {
    excludedDimensions.push("fluencyPauses");
  }

  return {
    canAssessVoiceSpeaking: true,
    routeToSkill: "speaking",
    assessableDimensions,
    excludedDimensions,
    estimatedWpm,
  };
}

export function evaluateLevelUpExamResult(params: {
  skillScores: Partial<Record<CoachSkill, number>>;
  speakingSkippedNoMic: boolean;
  /** True when learner is taking a supplemental Voice Speaking check after PARTIALLY_VERIFIED */
  isSupplementalSpeakingOnly?: boolean;
  policy?: CoachPolicyConfig;
}): {
  passed: boolean;
  overallScore: number;
  failedSkills: CoachSkill[];
  verificationStatus: CefrVerificationStatus;
  note: string;
} {
  const policy = params.policy ?? COACH_POLICY_V1;
  const entries = Object.entries(params.skillScores).filter(
    ([, sc]) => typeof sc === "number",
  ) as Array<[CoachSkill, number]>;

  if (entries.length === 0) {
    return {
      passed: false,
      overallScore: 0,
      failedSkills: [],
      verificationStatus: "UNVERIFIED",
      note: "No graded skill scores available.",
    };
  }

  if (params.isSupplementalSpeakingOnly) {
    const spScore = params.skillScores.speaking ?? 0;
    const passed = spScore >= policy.levelUpExam.minPerSkillScore;
    return {
      passed,
      overallScore: spScore,
      failedSkills: passed ? [] : ["speaking"],
      verificationStatus: passed ? "FULLY_VERIFIED" : "PARTIALLY_VERIFIED",
      note: passed
        ? "Đã bổ sung xác nhận Speaking âm thanh — nâng lên FULLY_VERIFIED!"
        : `Speaking bổ sung đạt ${spScore}% (cần ≥ ${policy.levelUpExam.minPerSkillScore}%).`,
    };
  }

  const overallScore = Math.round(
    entries.reduce((sum, [, sc]) => sum + sc, 0) / entries.length,
  );
  const failedSkills = entries
    .filter(([, sc]) => sc < policy.levelUpExam.minPerSkillScore)
    .map(([sk]) => sk);

  const passed =
    overallScore >= policy.levelUpExam.minOverallScore && failedSkills.length === 0;

  const verificationStatus: CefrVerificationStatus = !passed
    ? "UNVERIFIED"
    : params.speakingSkippedNoMic
      ? "PARTIALLY_VERIFIED"
      : "FULLY_VERIFIED";

  return {
    passed,
    overallScore,
    failedSkills,
    verificationStatus,
    note: !passed
      ? `Chưa đạt yêu cầu (TB ${overallScore}% / cần ≥ ${policy.levelUpExam.minOverallScore}%, kỹ năng dưới ${policy.levelUpExam.minPerSkillScore}%: ${failedSkills.join(", ") || "không"}).`
      : params.speakingSkippedNoMic
        ? "Đạt chuẩn các kỹ năng đã kiểm tra (PARTIALLY_VERIFIED — có thể bổ sung Speaking sau mà không cần học lại)."
        : "Đạt chuẩn toàn diện mọi kỹ năng (FULLY_VERIFIED).",
  };
}
