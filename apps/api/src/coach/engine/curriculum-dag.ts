import type { CefrLevel } from "@prisma/client";
import {
  CEFR_RANK,
  type CoachSkill,
  type CompetencyTier,
  type CurriculumTrackType,
} from "./coach-policy.config";

export interface CurriculumConceptDef {
  code: string;
  cefrLevel: CefrLevel;
  domain: "GRAMMAR" | "VOCAB_FUNCTION" | "PRAGMATICS" | "DISCOURSE";
  titleVi: string;
  titleEn: string;
}

export interface CurriculumCompetencyDef {
  code: string;
  curriculumVersion: string;
  trackType: CurriculumTrackType;
  cefrLevel: CefrLevel;
  skill: CoachSkill;
  tier: CompetencyTier;
  canDoEn: string;
  canDoVi: string;
  /** Many-to-many link to atomic concepts */
  conceptCodes: Array<{ code: string; weight: number }>;
  /** Prerequisite competency codes (must form a valid DAG) */
  prerequisiteCodes: string[];
  orderIndex: number;
}

export interface DagValidationResult {
  valid: boolean;
  topologicalOrder: string[];
  cycles: string[][];
  missingPrerequisites: Array<{ competency: string; missingPrerequisite: string }>;
  invalidCrossLevelLinks: Array<{
    competency: string;
    competencyLevel: CefrLevel;
    prerequisite: string;
    prerequisiteLevel: CefrLevel;
  }>;
  missingConceptRefs: Array<{ competency: string; missingConcept: string }>;
  /**
   * Non-speaking competencies should NEVER hard-depend on voice-only speaking competencies
   * so learners without a microphone keep full Learning Scope without blindly bypassing prerequisites.
   */
  nonSpeakingDependsOnSpeaking: Array<{ competency: string; speakingPrerequisite: string }>;
}

/**
 * Validates a CEFR Curriculum Framework before seeding or publishing:
 * 1. Detects missing prerequisite references
 * 2. Detects invalid cross-level dependencies (prerequisite must be <= competency CEFR level)
 * 3. Detects missing Concept references in N-N Competency-Concept map
 * 4. Runs Kahn's algorithm to guarantee an acyclic prerequisite DAG
 */
export function validateCurriculumDag(
  competencies: CurriculumCompetencyDef[],
  concepts?: CurriculumConceptDef[],
): DagValidationResult {
  const byCode = new Map<string, CurriculumCompetencyDef>();
  for (const c of competencies) {
    byCode.set(c.code, c);
  }

  const conceptSet = concepts ? new Set(concepts.map((c) => c.code)) : null;
  const missingPrerequisites: DagValidationResult["missingPrerequisites"] = [];
  const invalidCrossLevelLinks: DagValidationResult["invalidCrossLevelLinks"] = [];
  const missingConceptRefs: DagValidationResult["missingConceptRefs"] = [];
  const nonSpeakingDependsOnSpeaking: DagValidationResult["nonSpeakingDependsOnSpeaking"] = [];

  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  for (const comp of competencies) {
    inDegree.set(comp.code, 0);
    adjacency.set(comp.code, []);
  }

  for (const comp of competencies) {
    if (conceptSet) {
      for (const link of comp.conceptCodes) {
        if (!conceptSet.has(link.code)) {
          missingConceptRefs.push({ competency: comp.code, missingConcept: link.code });
        }
      }
    }

    for (const prereqCode of comp.prerequisiteCodes) {
      const prereq = byCode.get(prereqCode);
      if (!prereq) {
        missingPrerequisites.push({ competency: comp.code, missingPrerequisite: prereqCode });
        continue;
      }

      if (CEFR_RANK[prereq.cefrLevel] > CEFR_RANK[comp.cefrLevel]) {
        invalidCrossLevelLinks.push({
          competency: comp.code,
          competencyLevel: comp.cefrLevel,
          prerequisite: prereq.code,
          prerequisiteLevel: prereq.cefrLevel,
        });
      }

      if (comp.skill !== "speaking" && prereq.skill === "speaking") {
        nonSpeakingDependsOnSpeaking.push({
          competency: comp.code,
          speakingPrerequisite: prereq.code,
        });
      }

      adjacency.get(prereq.code)!.push(comp.code);
      inDegree.set(comp.code, (inDegree.get(comp.code) ?? 0) + 1);
    }
  }

  // Kahn's topological sort
  const queue: string[] = [];
  for (const [code, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(code);
  }
  queue.sort();

  const topologicalOrder: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    topologicalOrder.push(current);
    for (const dependent of adjacency.get(current) ?? []) {
      const nextDeg = (inDegree.get(dependent) ?? 1) - 1;
      inDegree.set(dependent, nextDeg);
      if (nextDeg === 0) {
        queue.push(dependent);
      }
    }
  }

  const cycles: string[][] = [];
  if (topologicalOrder.length < competencies.length) {
    const remaining = competencies
      .map((c) => c.code)
      .filter((code) => !topologicalOrder.includes(code));
    cycles.push(remaining);
  }

  const valid =
    cycles.length === 0 &&
    missingPrerequisites.length === 0 &&
    invalidCrossLevelLinks.length === 0 &&
    missingConceptRefs.length === 0 &&
    nonSpeakingDependsOnSpeaking.length === 0;

  return {
    valid,
    topologicalOrder,
    cycles,
    missingPrerequisites,
    invalidCrossLevelLinks,
    missingConceptRefs,
    nonSpeakingDependsOnSpeaking,
  };
}

/**
 * Unified Mastery Inheritance Policy across Curriculum Versions (keyed by canonical `competencyCode`):
 * - Exact matching `code` in minor update (e.g. v1.0 -> v1.1): inherits prior Mastery state intact.
 * - New `code` or breaking revision (`*-v2`): starts at NOT_STARTED (never fabricates mastery).
 * - Removed `code`: preserved in archivedCodes for historical audit without blocking new gate.
 */
export function inheritMasteryAcrossCurriculumVersion<TState>(params: {
  previousMasteryByCode: Record<string, TState>;
  nextCurriculumCodes: string[];
  createEmptyState: (competencyCode: string) => TState;
}): {
  activeMasteryByCode: Record<string, TState>;
  inheritedCodes: string[];
  newCodes: string[];
  archivedCodes: string[];
} {
  const nextSet = new Set(params.nextCurriculumCodes);
  const activeMasteryByCode: Record<string, TState> = {};
  const inheritedCodes: string[] = [];
  const newCodes: string[] = [];
  const archivedCodes: string[] = [];

  for (const code of params.nextCurriculumCodes) {
    if (Object.prototype.hasOwnProperty.call(params.previousMasteryByCode, code)) {
      activeMasteryByCode[code] = params.previousMasteryByCode[code]!;
      inheritedCodes.push(code);
    } else {
      activeMasteryByCode[code] = params.createEmptyState(code);
      newCodes.push(code);
    }
  }

  for (const prevCode of Object.keys(params.previousMasteryByCode)) {
    if (!nextSet.has(prevCode)) {
      archivedCodes.push(prevCode);
    }
  }

  return { activeMasteryByCode, inheritedCodes, newCodes, archivedCodes };
}
