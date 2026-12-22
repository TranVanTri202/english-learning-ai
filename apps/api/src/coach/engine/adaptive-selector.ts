import {
  CEFR_RANK,
  COACH_POLICY_V1,
  type CoachPolicyConfig,
  type CoachSkill,
  type CompetencyTier,
  type LearningBlockType,
  type LessonType,
  type MasteryStatus,
  type SkillLevelValue,
} from "./coach-policy.config";

export interface SelectorCompetencySnapshot {
  code: string;
  skill: CoachSkill;
  tier: CompetencyTier;
  status: MasteryStatus;
  masteryScore: number;
  retentionScore: number;
  orderIndex: number;
  daysSinceLastPracticed: number;
  /**
   * Unmet Learning-Scope prerequisites (ALWAYS enforced — never bypassed even when !hasMicrophone).
   * Voice-only Speaking verification is separated into Verification Scope (Mastery Gate),
   * while Speaking competencies still enforce their own prerequisite chain.
   */
  unmetPrerequisiteCount: number;
  /** How many more distinct novel contexts are needed to confirm PROVISIONAL_MASTERED -> MASTERED */
  remainingContextsForMastered?: number;
}

export interface AdaptiveSelectorInput {
  remedialRequired: boolean;
  remedialCompetencyCodes?: string[];
  relapsedConceptCount: number;
  dueReviewCount: number;
  dueVocabCount: number;
  competencies: SelectorCompetencySnapshot[];
  skillLevels: Record<CoachSkill, SkillLevelValue>;
  skillScores: Record<CoachSkill, number>;
  recentLessonTypes: LessonType[]; // newest first
  recentSkillsPracticed: CoachSkill[]; // last 5 sessions
  consecutiveHighScoreSessions: number;
  hasMicrophone: boolean;
  userRequestedType?: LessonType;
}

export interface AdaptiveRecommendation {
  lessonType: LessonType;
  /** Consistently bounded priority score in [0, 100] */
  priorityScore: number;
  hardConstraintApplied: boolean;
  primarySkill: CoachSkill;
  targetCompetencyCodes: string[];
  blocks: LearningBlockType[];
  reasonCode: string;
  alternatives: Array<{ lessonType: LessonType; priorityScore: number }>;
}

const TIER_WEIGHT: Record<CompetencyTier, number> = {
  CRITICAL: 5,
  CORE: 4,
  SUPPORTING: 3,
  SPECIALIZED: 2,
  OPTIONAL: 1,
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function focusLessonForSkill(skill: CoachSkill): LessonType {
  switch (skill) {
    case "speaking":
      return "SPEAKING_FOCUS";
    case "listening":
      return "LISTENING_FOCUS";
    case "reading":
      return "READING_FOCUS";
    case "writing":
      return "WRITING_WORKSHOP";
    case "grammarVocab":
      return "VOCABULARY_FOCUS";
  }
}

export function buildReusableBlocksForLessonType(
  lessonType: LessonType,
  hasMicrophone: boolean,
): LearningBlockType[] {
  const convBlock: LearningBlockType = hasMicrophone
    ? "VOICE_ROLEPLAY"
    : "TEXT_CONVERSATION";

  switch (lessonType) {
    case "BALANCED":
      return ["CONCEPT_BRIEF", "RECALL_CHOICE", "AUDIO_CLOZE", "GUIDED_TRANSLATION", convBlock];
    case "SPEAKING_FOCUS":
      return ["CONCEPT_BRIEF", "AUDIO_CLOZE", convBlock];
    case "LISTENING_FOCUS":
      return ["CONCEPT_BRIEF", "AUDIO_CLOZE", "RECALL_CHOICE"];
    case "READING_FOCUS":
      return ["CONCEPT_BRIEF", "READING_PASSAGE", "RECALL_CHOICE"];
    case "VOCABULARY_FOCUS":
      return ["CONCEPT_BRIEF", "RECALL_CHOICE", "GUIDED_TRANSLATION"];
    case "GRAMMAR_REPAIR":
      return ["CONCEPT_BRIEF", "RECALL_CHOICE", "GUIDED_TRANSLATION"];
    case "WRITING_WORKSHOP":
      return ["CONCEPT_BRIEF", "GUIDED_TRANSLATION", "WRITING_TASK"];
    case "REVIEW":
      return ["RECALL_CHOICE", "AUDIO_CLOZE", "GUIDED_TRANSLATION"];
    case "CHALLENGE":
      return ["RECALL_CHOICE", "READING_PASSAGE", "GUIDED_TRANSLATION"];
    case "REMEDIAL":
      return ["CONCEPT_BRIEF", "RECALL_CHOICE", "GUIDED_TRANSLATION"];
  }
}

/**
 * Two-stage Adaptive Selector:
 * - STAGE 1 (HARD CONSTRAINTS): Mandatory post-exam REMEDIAL & prerequisite enforcement.
 *   Never overridden by coverage bonuses, user requests, or anti-monotony.
 * - STAGE 2 (PRIORITY SCORING in [0, 100]): Scores eligible candidates, applies anti-monotony,
 *   anti-review-starvation, and rolling 5-session skill coverage bonus.
 */
export function selectNextAdaptiveLesson(
  input: AdaptiveSelectorInput,
  policy: CoachPolicyConfig = COACH_POLICY_V1,
): AdaptiveRecommendation {
  // HARD CONSTRAINT 1: Filter out ALL competencies with unmet Learning-Scope prerequisites.
  // Never bypass prerequisites blindly just because !hasMicrophone;
  // only voice-only Speaking targets are deferred from Voice Verification Scope when !hasMicrophone.
  const eligibleComps = input.competencies.filter(
    (c) =>
      c.unmetPrerequisiteCount === 0 &&
      (input.hasMicrophone || c.skill !== "speaking"),
  );

  const sortCompsDeterministic = (list: SelectorCompetencySnapshot[]) =>
    [...list].sort((a, b) => {
      if (TIER_WEIGHT[b.tier] !== TIER_WEIGHT[a.tier]) {
        return TIER_WEIGHT[b.tier] - TIER_WEIGHT[a.tier];
      }
      if (b.daysSinceLastPracticed !== a.daysSinceLastPracticed) {
        return b.daysSinceLastPracticed - a.daysSinceLastPracticed;
      }
      return a.orderIndex - b.orderIndex;
    });

  // HARD CONSTRAINT 2: Mandatory post-exam REMEDIAL short-circuits Stage 2 completely
  if (input.remedialRequired) {
    const eligibleCodeSet = new Set(eligibleComps.map((c) => c.code));
    const requestedValid = (input.remedialCompetencyCodes ?? []).filter((code) =>
      eligibleCodeSet.has(code),
    );
    const targetCodes =
      requestedValid.length > 0
        ? requestedValid
        : sortCompsDeterministic(eligibleComps.filter((c) => c.status !== "MASTERED"))
            .slice(0, 2)
            .map((c) => c.code);

    const primaryComp = eligibleComps.find((c) => c.code === targetCodes[0]);
    return {
      lessonType: "REMEDIAL",
      priorityScore: 100,
      hardConstraintApplied: true,
      primarySkill: primaryComp?.skill ?? "grammarVocab",
      targetCompetencyCodes: targetCodes,
      blocks: buildReusableBlocksForLessonType("REMEDIAL", input.hasMicrophone),
      reasonCode: "HARD_CONSTRAINT_POST_EXAM_REMEDIAL",
      alternatives: [],
    };
  }

  // STAGE 2: Priority Scoring (bounded strictly to [0, 100])
  const candidates: Array<{
    lessonType: LessonType;
    score: number;
    skill: CoachSkill;
    reasonCode: string;
    targetCodes: string[];
  }> = [];

  // 1. CRITICAL gaps or NEEDS_REVIEW
  const criticalGaps = sortCompsDeterministic(
    eligibleComps.filter(
      (c) =>
        (c.tier === "CRITICAL" && c.status !== "MASTERED") ||
        c.status === "NEEDS_REVIEW",
    ),
  );
  if (criticalGaps.length > 0) {
    const ratio = criticalGaps.length / Math.max(1, eligibleComps.length);
    candidates.push({
      lessonType: "GRAMMAR_REPAIR",
      score: Math.round(policy.selector.criticalGapBase + 10 * ratio),
      skill: criticalGaps[0]!.skill,
      reasonCode: "CRITICAL_OR_NEEDS_REVIEW_GAP",
      targetCodes: criticalGaps.slice(0, 2).map((c) => c.code),
    });
  }

  // 2. Relapsed concept mistakes
  if (input.relapsedConceptCount > 0) {
    const relapsedComps = sortCompsDeterministic(
      eligibleComps.filter((c) => c.status === "RELAPSED"),
    );
    candidates.push({
      lessonType: "GRAMMAR_REPAIR",
      score: policy.selector.relapsedBase + Math.min(14, input.relapsedConceptCount * 4),
      skill: relapsedComps[0]?.skill ?? "grammarVocab",
      reasonCode: "RELAPSED_MISTAKE_REPAIR",
      targetCodes: relapsedComps.slice(0, 2).map((c) => c.code),
    });
  }

  // 3. Review due OR PROVISIONAL_MASTERED / REVIEWING awaiting follow-up contexts (subject to anti-review-starvation guard)
  const provisionalFollowUps = sortCompsDeterministic(
    eligibleComps.filter(
      (c) =>
        (c.status === "PROVISIONAL_MASTERED" || c.status === "REVIEWING") &&
        ((c.remainingContextsForMastered ?? 0) > 0 || c.daysSinceLastPracticed >= 1),
    ),
  );
  const totalDue =
    input.dueReviewCount +
    (input.dueVocabCount >= 5 ? 2 : 0) +
    (provisionalFollowUps.length > 0 ? 1 : 0);
  if (totalDue > 0) {
    const lowRet = sortCompsDeterministic(
      eligibleComps.filter(
        (c) =>
          (c.retentionScore < 55 ||
            c.status === "PROVISIONAL_MASTERED" ||
            c.status === "REVIEWING") &&
          c.status !== "NOT_STARTED",
      ),
    );
    const reviewTargets =
      provisionalFollowUps.length > 0
        ? provisionalFollowUps.slice(0, 3)
        : lowRet.slice(0, 3);
    candidates.push({
      lessonType: "REVIEW",
      score: policy.selector.reviewDueBase + Math.min(16, totalDue * 3),
      skill: reviewTargets[0]?.skill ?? "grammarVocab",
      reasonCode:
        provisionalFollowUps.length > 0
          ? "PROVISIONAL_FOLLOWUP_AND_REVIEW_DUE"
          : "RETENTION_REVIEW_DUE",
      targetCodes: reviewTargets.map((c) => c.code),
    });
  }

  // 4. Weakest skill focus (supports SPEAKING/LISTENING/READING/WRITING/VOCABULARY_FOCUS)
  const assessedSkills = (
    ["grammarVocab", "listening", "reading", "writing", "speaking"] as CoachSkill[]
  ).filter((sk) => {
    if (sk === "speaking" && !input.hasMicrophone) return false;
    return input.skillLevels[sk] !== "UNASSESSED";
  });

  if (assessedSkills.length > 0) {
    const ranks = assessedSkills.map((sk) =>
      CEFR_RANK[input.skillLevels[sk] as Exclude<SkillLevelValue, "UNASSESSED">],
    );
    const avgRank = ranks.reduce((s, r) => s + r, 0) / ranks.length;

    for (const sk of assessedSkills) {
      const rank = CEFR_RANK[input.skillLevels[sk] as Exclude<SkillLevelValue, "UNASSESSED">];
      const levelGap = Math.max(0, avgRank - rank);
      const scoreDeficit = Math.max(0, 70 - (input.skillScores[sk] ?? 70));
      const skillComps = sortCompsDeterministic(
        eligibleComps.filter((c) => c.skill === sk && c.status !== "MASTERED"),
      );
      if (skillComps.length > 0 && (levelGap > 0 || scoreDeficit > 0)) {
        candidates.push({
          lessonType: focusLessonForSkill(sk),
          score: Math.round(
            policy.selector.weakSkillBase +
              Math.min(18, levelGap * 10 + scoreDeficit * 0.25),
          ),
          skill: sk,
          reasonCode: `WEAK_SKILL_${sk.toUpperCase()}`,
          targetCodes: skillComps.slice(0, 2).map((c) => c.code),
        });
      }
    }
  }

  // 5. Standard BALANCED lesson baseline
  const nextCore = sortCompsDeterministic(
    eligibleComps.filter((c) => c.status !== "MASTERED"),
  );
  candidates.push({
    lessonType: "BALANCED",
    score: policy.selector.balancedBase,
    skill: nextCore[0]?.skill ?? "grammarVocab",
    reasonCode: "BALANCED_CORE_PROGRESSION",
    targetCodes: nextCore.slice(0, 2).map((c) => c.code),
  });

  // 6. CHALLENGE (reachable automatically when consecutiveHighScoreSessions >= 3!)
  const unstarted = sortCompsDeterministic(
    eligibleComps.filter((c) => c.status === "NOT_STARTED"),
  );
  if (
    unstarted.length > 0 &&
    (input.consecutiveHighScoreSessions >= 3 || input.userRequestedType === "CHALLENGE")
  ) {
    candidates.push({
      lessonType: "CHALLENGE",
      score:
        input.userRequestedType === "CHALLENGE"
          ? policy.selector.challengeAutoBase + policy.selector.challengeManualBonus
          : policy.selector.challengeAutoBase,
      skill: unstarted[0]!.skill,
      reasonCode: "FAST_TRACK_CHALLENGE",
      targetCodes: unstarted.slice(0, 1).map((c) => c.code),
    });
  }

  const recentWindow = input.recentSkillsPracticed.slice(
    0,
    policy.selector.rollingCoverageWindow,
  );
  const recentSkillSet = new Set(recentWindow);

  const scored = candidates.map((cand) => {
    let adjusted = cand.score;

    // Anti-Review-Starvation: prevent endless REVIEW from starving new competencies/skills
    if (cand.lessonType === "REVIEW") {
      const consecutiveReviews = input.recentLessonTypes
        .slice(0, policy.selector.reviewStarvationConsecutiveLimit)
        .filter((t) => t === "REVIEW").length;
      if (consecutiveReviews >= policy.selector.reviewStarvationConsecutiveLimit) {
        adjusted -= policy.selector.reviewStarvationPenalty;
      }
    } else if (cand.lessonType !== "BALANCED") {
      // Anti-Monotony for focus types
      const consecutiveSame = input.recentLessonTypes
        .slice(0, policy.selector.antiMonotonyConsecutiveLimit)
        .filter((t) => t === cand.lessonType).length;
      if (consecutiveSame >= policy.selector.antiMonotonyConsecutiveLimit) {
        adjusted -= policy.selector.antiMonotonyPenalty;
      }
    }

    // Rolling 5-session skill coverage bonus
    if (
      recentWindow.length >= 3 &&
      !recentSkillSet.has(cand.skill) &&
      (cand.skill !== "speaking" || input.hasMicrophone)
    ) {
      adjusted += policy.selector.rollingCoverageBonus;
    }

    // Explicit user preference bonus (within Stage 2)
    if (input.userRequestedType && cand.lessonType === input.userRequestedType) {
      adjusted += 20;
    }

    return { ...cand, score: clamp(adjusted, 0, 100) };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.lessonType.localeCompare(b.lessonType);
  });

  const winner = scored[0]!;
  const dedupAlts = Array.from(
    new Map(
      scored
        .slice(1)
        .map((c) => [c.lessonType, { lessonType: c.lessonType, priorityScore: c.score }]),
    ).values(),
  ).slice(0, 3);

  return {
    lessonType: winner.lessonType,
    priorityScore: winner.score,
    hardConstraintApplied: false,
    primarySkill: winner.skill,
    targetCompetencyCodes: winner.targetCodes,
    blocks: buildReusableBlocksForLessonType(winner.lessonType, input.hasMicrophone),
    reasonCode: winner.reasonCode,
    alternatives: dedupAlts,
  };
}
