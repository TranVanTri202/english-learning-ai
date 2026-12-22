import type { CefrLevel } from "@prisma/client";
import {
  CEFR_RANK,
  COACH_POLICY_V1,
  RANK_TO_ASSESSED_CEFR,
  evaluateCurriculumScope,
  resolveLearningLevel,
  type AssessedCefrLevel,
  type CefrVerificationStatus,
  type CoachPolicyConfig,
  type CoachSkill,
  type SkillLevelValue,
} from "./coach-policy.config";

export interface PlacementItemCandidate {
  id: string;
  skill: CoachSkill;
  difficultyScore: number; // 1.0 (A1) .. 6.0 (C2)
  isCurated: boolean;
  isOpenEnded: boolean;
}

export interface PlacementResponseRecord {
  itemId: string;
  difficultyScore: number;
  rawScore: number;
}

/**
 * Heuristic Adaptive Staircase Placement Engine.
 * Explicitly NOT a calibrated psychometric Rasch/IRT model until empirically calibrated.
 */
export interface PlacementSkillState {
  skill: CoachSkill;
  theta: number;
  confidence: number; // 0.00..1.00 unified scale
  consistencyRatio: number; // 0.00..1.00 monotonic response consistency
  answeredCount: number;
  /** Minimum items required before this skill can exit provisional status */
  minimumRequiredItems: number;
  /** True whenever answeredCount < minimumRequiredItems OR confidence < provisionalConfidenceThreshold */
  isProvisional: boolean;
  correctCount: number;
  responses: PlacementResponseRecord[];
  level: SkillLevelValue;
  stopped: boolean;
  stopReason?: "CONFIDENCE_REACHED" | "MAX_ITEMS" | "POOL_EXHAUSTED" | "NO_MICROPHONE" | "ABANDONED";
}

export interface PlacementSummary {
  assessedLevel: AssessedCefrLevel;
  verifiedLevel: AssessedCefrLevel;
  learningLevel: CefrLevel;
  verificationStatus: CefrVerificationStatus;
  provisionalPlacement: boolean;
  insufficientCoverageSkills: CoachSkill[];
  curriculumScopeStatus: "IN_SCOPE" | "EXCEEDS_AVAILABLE_CURRICULUM";
  partialVerificationNote: string | null;
  skillLevels: Record<
    CoachSkill,
    { level: SkillLevelValue; confidence: number; isProvisional: boolean; answeredCount: number }
  >;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function thetaToAssessedLevel(theta: number): AssessedCefrLevel {
  if (theta < 0.85) return "PRE_A1";
  if (theta < 1.75) return "A1";
  if (theta < 2.75) return "A2";
  if (theta < 3.75) return "B1";
  if (theta < 4.75) return "B2";
  if (theta < 5.65) return "C1";
  return "C2";
}

/**
 * Measures monotonic consistency of responses relative to current theta:
 * - Passed items (rawScore >= 75) at or below theta+0.75 are consistent.
 * - Failed items (rawScore < 50) at or above theta-0.75 are consistent.
 * - Unexpected passes far above theta or unexpected misses far below theta reduce consistency.
 */
export function computeResponseConsistency(
  responses: PlacementResponseRecord[],
  theta: number,
): number {
  if (responses.length === 0) return 0;
  let consistent = 0;
  for (const r of responses) {
    const passed = r.rawScore >= 75;
    const failed = r.rawScore < 50;
    if (passed && r.difficultyScore <= theta + 0.85) {
      consistent += 1;
    } else if (failed && r.difficultyScore >= theta - 0.85) {
      consistent += 1;
    } else if (!passed && !failed && Math.abs(r.difficultyScore - theta) <= 1.0) {
      consistent += 0.8;
    }
  }
  return clamp(Number((consistent / responses.length).toFixed(2)), 0, 1);
}

export function createInitialPlacementSkillState(
  skill: CoachSkill,
  hasMicrophone = true,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): PlacementSkillState {
  const isOpenSkill = skill === "writing" || skill === "speaking";
  const minimumRequiredItems = isOpenSkill
    ? policy.placement.minOpenItemsPerSkill
    : policy.placement.minClosedItemsPerSkill;

  if (skill === "speaking" && !hasMicrophone) {
    // Option A: Never infer unassessed Speaking from other skills
    return {
      skill,
      theta: 0,
      confidence: 0,
      consistencyRatio: 0,
      answeredCount: 0,
      minimumRequiredItems,
      isProvisional: true,
      correctCount: 0,
      responses: [],
      level: "UNASSESSED",
      stopped: true,
      stopReason: "NO_MICROPHONE",
    };
  }
  return {
    skill,
    theta: policy.placement.initialTheta,
    confidence: 0,
    consistencyRatio: 0,
    answeredCount: 0,
    minimumRequiredItems,
    isProvisional: true,
    correctCount: 0,
    responses: [],
    level: "UNASSESSED",
    stopped: false,
  };
}

export function selectNextPlacementItem(
  state: PlacementSkillState,
  pool: PlacementItemCandidate[],
): PlacementItemCandidate | null {
  if (state.stopped) return null;
  const used = new Set(state.responses.map((r) => r.itemId));
  const candidates = pool.filter((item) => item.skill === state.skill && !used.has(item.id));
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const distA = Math.abs(a.difficultyScore - state.theta);
    const distB = Math.abs(b.difficultyScore - state.theta);
    if (Math.abs(distA - distB) <= 0.35 && a.isCurated !== b.isCurated) {
      return a.isCurated ? -1 : 1;
    }
    if (distA !== distB) return distA - distB;
    return a.id.localeCompare(b.id);
  });

  return candidates[0] ?? null;
}

export function recordPlacementAnswer(
  prev: PlacementSkillState,
  params: {
    item: PlacementItemCandidate;
    rawScore: number; // 0..100
  },
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): PlacementSkillState {
  if (prev.stopped) return prev;

  const safeScore = clamp(params.rawScore, 0, 100);
  const nextCount = prev.answeredCount + 1;
  const stepSize = Math.max(0.4, 1.25 / Math.sqrt(nextCount));

  let nextTheta = prev.theta;
  let nextCorrect = prev.correctCount;
  if (safeScore >= 75) {
    nextTheta = clamp(prev.theta + stepSize, 0.5, 6.2);
    nextCorrect += 1;
  } else if (safeScore < 50) {
    nextTheta = clamp(prev.theta - stepSize, 0.5, 6.2);
  }

  const nextResponses: PlacementResponseRecord[] = [
    ...prev.responses,
    {
      itemId: params.item.id,
      difficultyScore: params.item.difficultyScore,
      rawScore: safeScore,
    },
  ];

  const isOpenSkill = prev.skill === "writing" || prev.skill === "speaking";
  const minItems = isOpenSkill
    ? policy.placement.minOpenItemsPerSkill
    : policy.placement.minClosedItemsPerSkill;
  const maxItems = isOpenSkill
    ? policy.placement.maxOpenItemsPerSkill
    : policy.placement.maxClosedItemsPerSkill;
  const confScale = isOpenSkill
    ? policy.placement.openConfidenceScale
    : policy.placement.closedConfidenceScale;

  const consistencyRatio = computeResponseConsistency(nextResponses, nextTheta);
  const sampleCoverage = 1 - Math.exp(-nextCount / confScale);
  const nextConfidence = clamp(
    Number((0.65 * sampleCoverage + 0.35 * consistencyRatio).toFixed(2)),
    0,
    1,
  );

  let stopped = false;
  let stopReason: PlacementSkillState["stopReason"];
  if (nextCount >= maxItems) {
    stopped = true;
    stopReason = "MAX_ITEMS";
  } else if (nextCount >= minItems && nextConfidence >= policy.placement.earlyStopConfidence) {
    stopped = true;
    stopReason = "CONFIDENCE_REACHED";
  }

  // Coverage guard: A skill with answeredCount < minimumRequiredItems (e.g. Writing/Speaking with 1 item)
  // ALWAYS stays provisional even if confidence exceeds 0.60!
  const isProvisional =
    nextCount < minItems || nextConfidence < policy.placement.provisionalConfidenceThreshold;

  return {
    ...prev,
    theta: Number(nextTheta.toFixed(2)),
    confidence: nextConfidence,
    consistencyRatio,
    answeredCount: nextCount,
    minimumRequiredItems: minItems,
    isProvisional,
    correctCount: nextCorrect,
    responses: nextResponses,
    level: thetaToAssessedLevel(nextTheta),
    stopped,
    stopReason,
  };
}

export function finalizePlacementSummary(
  states: Record<CoachSkill, PlacementSkillState>,
  availableCurriculumLevels: CefrLevel[] = ["A1", "A2"],
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): PlacementSummary {
  const skills: CoachSkill[] = [
    "grammarVocab",
    "listening",
    "reading",
    "writing",
    "speaking",
  ];

  const skillLevels = {} as PlacementSummary["skillLevels"];
  let weightTotal = 0;
  let weightedRankSum = 0;
  let minAssessedRank = 6;
  let assessedCount = 0;
  let lowConfidence = false;
  const unassessedSkills: CoachSkill[] = [];
  const insufficientCoverageSkills: CoachSkill[] = [];

  for (const sk of skills) {
    const st = states[sk];
    const isOpen = sk === "writing" || sk === "speaking";
    const requiredMin =
      st.minimumRequiredItems ??
      (isOpen ? policy.placement.minOpenItemsPerSkill : policy.placement.minClosedItemsPerSkill);
    const hasMinItems = st.answeredCount >= requiredMin;
    const skillProvisional =
      st.level === "UNASSESSED" ||
      !hasMinItems ||
      st.confidence < policy.placement.provisionalConfidenceThreshold;

    skillLevels[sk] = {
      level: st.level,
      confidence: st.confidence,
      isProvisional: skillProvisional,
      answeredCount: st.answeredCount,
    };

    if (st.level === "UNASSESSED") {
      unassessedSkills.push(sk);
      continue;
    }

    const rank = CEFR_RANK[st.level];
    const w = policy.placement.skillWeights[sk];
    weightedRankSum += rank * w;
    weightTotal += w;
    minAssessedRank = Math.min(minAssessedRank, rank);
    assessedCount += 1;

    if (!hasMinItems) {
      insufficientCoverageSkills.push(sk);
    }
    if (st.confidence < policy.placement.provisionalConfidenceThreshold) {
      lowConfidence = true;
    }
  }

  if (assessedCount === 0 || weightTotal === 0) {
    return {
      assessedLevel: "PRE_A1",
      verifiedLevel: "PRE_A1",
      learningLevel: "A1",
      verificationStatus: "UNVERIFIED",
      provisionalPlacement: true,
      insufficientCoverageSkills: [],
      curriculumScopeStatus: "IN_SCOPE",
      partialVerificationNote: "Chưa có kỹ năng nào được kiểm tra.",
      skillLevels,
    };
  }

  const weightedAvg = weightedRankSum / weightTotal;
  const guardedRank = Math.min(Math.floor(weightedAvg), minAssessedRank + 1);
  const assessedLevel = RANK_TO_ASSESSED_CEFR[clamp(guardedRank, 0, 6)]!;

  // NEVER confirm verifiedLevel from placementConfidence alone when coverage is insufficient:
  // requires >= 4 assessed skills AND every assessed skill reaching minimumRequiredItems!
  const coverageSufficient = assessedCount >= 4 && insufficientCoverageSkills.length === 0;
  const provisionalPlacement = lowConfidence || !coverageSufficient;
  const verifiedRank = provisionalPlacement ? Math.max(0, guardedRank - 1) : guardedRank;
  const verifiedLevel = RANK_TO_ASSESSED_CEFR[clamp(verifiedRank, 0, 6)]!;
  const learningLevel = resolveLearningLevel(verifiedLevel);
  const scope = evaluateCurriculumScope(learningLevel, availableCurriculumLevels);

  const verificationStatus: CefrVerificationStatus =
    verifiedLevel === "PRE_A1" || !coverageSufficient
      ? "UNVERIFIED"
      : unassessedSkills.length > 0
        ? "PARTIALLY_VERIFIED"
        : "FULLY_VERIFIED";

  const partialVerificationNote =
    unassessedSkills.length > 0
      ? `Chưa đánh giá kỹ năng: ${unassessedSkills.join(", ")} (xác nhận một phần các kỹ năng đã kiểm tra — có thể bổ sung sau không cần học lại).`
      : insufficientCoverageSkills.length > 0
        ? `Chưa đủ số câu tối thiểu ở kỹ năng: ${insufficientCoverageSkills.join(", ")} (kết quả tạm thời provisional).`
        : null;

  return {
    assessedLevel,
    verifiedLevel,
    learningLevel,
    verificationStatus,
    provisionalPlacement,
    insufficientCoverageSkills,
    curriculumScopeStatus: scope.status,
    partialVerificationNote,
    skillLevels,
  };
}

export function buildLegacyCoachMigrationProfile(
  legacyLevel: CefrLevel,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): {
  assessedLevel: AssessedCefrLevel;
  verifiedLevel: AssessedCefrLevel;
  learningLevel: CefrLevel;
  confidence: number;
  inviteAdaptivePlacement: boolean;
  blocking: false;
} {
  const legacyRank = CEFR_RANK[legacyLevel];
  const verifiedLevel: AssessedCefrLevel =
    legacyRank > 1 ? RANK_TO_ASSESSED_CEFR[legacyRank - 1]! : "PRE_A1";
  return {
    assessedLevel: legacyLevel,
    verifiedLevel,
    learningLevel: legacyLevel,
    confidence: policy.placement.legacyMigrationConfidence,
    inviteAdaptivePlacement: true,
    blocking: false,
  };
}

export function calibrateSkillLevelPostPlacement(params: {
  currentSkillLevel: SkillLevelValue;
  independentSessionAvgScore: number;
  calibrationSessionsCompleted: number;
  policy?: CoachPolicyConfig;
}): { adjustedLevel: SkillLevelValue; changed: boolean } {
  const policy = params.policy ?? COACH_POLICY_V1;
  if (
    params.currentSkillLevel === "UNASSESSED" ||
    params.calibrationSessionsCompleted > policy.placement.calibrationSessionWindow
  ) {
    return { adjustedLevel: params.currentSkillLevel, changed: false };
  }

  const rank = CEFR_RANK[params.currentSkillLevel];
  const expectedMidpoint = 70;
  const delta = params.independentSessionAvgScore - expectedMidpoint;

  if (delta >= policy.placement.calibrationScoreDeltaThreshold && rank < 6) {
    return { adjustedLevel: RANK_TO_ASSESSED_CEFR[rank + 1]!, changed: true };
  }
  if (delta <= -policy.placement.calibrationScoreDeltaThreshold && rank > 0) {
    return { adjustedLevel: RANK_TO_ASSESSED_CEFR[rank - 1]!, changed: true };
  }
  return { adjustedLevel: params.currentSkillLevel, changed: false };
}
