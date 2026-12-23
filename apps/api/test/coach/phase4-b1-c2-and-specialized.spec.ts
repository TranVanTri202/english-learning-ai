import {
  ALL_COACH_ITEMS,
  ALL_CURATED_ITEMS_A1_C2,
  ALL_SPECIALIZED_ASSESSMENT_ITEMS,
  ALL_SPECIALIZED_PRACTICE_ITEMS,
  CURATED_ASSESSMENT_BANK_B1_C2,
  CURATED_COMPETENCIES_A1_A2,
  CURATED_COMPETENCIES_A1_C2,
  CURATED_COMPETENCIES_B1_C2,
  CURATED_CONCEPTS_A1_C2,
  CURATED_CONCEPTS_B1_C2,
  CURATED_PRACTICE_BANK_B1_C2,
  SPECIALIZED_TRACKS,
} from "../../src/coach/curriculum";
import {
  inheritMasteryAcrossCurriculumVersion,
  validateCurriculumDag,
} from "../../src/coach/engine/curriculum-dag";

describe("Phase 4 — B1–C2 Curriculum Expansion & 4 Specialized Tracks", () => {
  it("expands cefr-core v1.1.0 cleanly across all 6 CEFR levels (A1..C2) with 40 concepts & 46 competencies", () => {
    expect(CURATED_CONCEPTS_B1_C2.length).toBe(16);
    expect(CURATED_COMPETENCIES_B1_C2.length).toBe(20);
    expect(CURATED_CONCEPTS_A1_C2.length).toBe(40);
    expect(CURATED_COMPETENCIES_A1_C2.length).toBe(46);

    const levels = new Set(CURATED_COMPETENCIES_A1_C2.map((c) => c.cefrLevel));
    expect(Array.from(levels).sort()).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
  });

  it("validates full A1–C2 DAG with 0 cycles, 0 missing refs, and 0 non-Speaking -> Speaking violations", () => {
    const dag = validateCurriculumDag(
      CURATED_COMPETENCIES_A1_C2,
      CURATED_CONCEPTS_A1_C2,
    );
    expect(dag.cycles).toEqual([]);
    expect(dag.missingPrerequisites).toEqual([]);
    expect(dag.invalidCrossLevelLinks).toEqual([]);
    expect(dag.missingConceptRefs).toEqual([]);
    expect(dag.nonSpeakingDependsOnSpeaking).toEqual([]);
    expect(dag.valid).toBe(true);
    expect(dag.topologicalOrder.length).toBe(CURATED_COMPETENCIES_A1_C2.length);
  });

  it("preserves 100% of A1–A2 learner mastery when upgrading cefr-core v1.0.0 -> v1.1.0", () => {
    const existingA1A2Mastery: Record<string, { score: number; status: string }> = {};
    for (const c of CURATED_COMPETENCIES_A1_A2) {
      existingA1A2Mastery[c.code] = { score: 88, status: "MASTERED" };
    }

    const inherited = inheritMasteryAcrossCurriculumVersion({
      previousMasteryByCode: existingA1A2Mastery,
      nextCurriculumCodes: CURATED_COMPETENCIES_A1_C2.map((c) => c.code),
      createEmptyState: () => ({ score: 0, status: "NOT_STARTED" }),
    });

    expect(inherited.inheritedCodes.length).toBe(CURATED_COMPETENCIES_A1_A2.length);
    expect(inherited.archivedCodes).toEqual([]);
    expect(inherited.newCodes.length).toBe(CURATED_COMPETENCIES_B1_C2.length);
  });

  it("validates all 4 Specialized Tracks (TOEIC, Workplace, Communication, Academic) with valid DAGs", () => {
    expect(SPECIALIZED_TRACKS.map((t) => t.code)).toEqual([
      "spec-toeic",
      "spec-workplace",
      "spec-communication",
      "spec-academic",
    ]);

    for (const track of SPECIALIZED_TRACKS) {
      expect(track.trackType).toBe("SPECIALIZED");
      expect(track.competencies.length).toBeGreaterThanOrEqual(3);
      expect(track.practiceItems.length).toBeGreaterThanOrEqual(3);
      expect(track.assessmentItems.length).toBeGreaterThanOrEqual(3);
      const dag = validateCurriculumDag(track.competencies, track.concepts);
      expect(dag.cycles).toEqual([]);
      expect(dag.missingPrerequisites).toEqual([]);
      expect(dag.missingConceptRefs).toEqual([]);
      expect(dag.valid).toBe(true);
    }
  });

  it("enforces zero overlap between PRACTICE and ASSESSMENT_EXAM banks across A1–C2 and all Specialized Tracks", () => {
    expect(CURATED_PRACTICE_BANK_B1_C2.length).toBe(40);
    expect(CURATED_ASSESSMENT_BANK_B1_C2.length).toBe(20);
    expect(ALL_SPECIALIZED_PRACTICE_ITEMS.length).toBe(12);
    expect(ALL_SPECIALIZED_ASSESSMENT_ITEMS.length).toBe(12);

    const practiceCodes = new Set(
      ALL_COACH_ITEMS.filter((i) => i.bankPool === "PRACTICE").map((i) => i.code),
    );
    const examCodes = new Set(
      ALL_COACH_ITEMS.filter((i) => i.bankPool === "ASSESSMENT_EXAM").map((i) => i.code),
    );
    const practiceHashes = new Set(
      ALL_COACH_ITEMS.filter((i) => i.bankPool === "PRACTICE").map((i) => i.contextHash),
    );
    const examHashes = new Set(
      ALL_COACH_ITEMS.filter((i) => i.bankPool === "ASSESSMENT_EXAM").map((i) => i.contextHash),
    );

    for (const code of examCodes) {
      expect(practiceCodes.has(code)).toBe(false);
    }
    for (const hash of examHashes) {
      expect(practiceHashes.has(hash)).toBe(false);
    }

    // All item codes globally unique
    const allCodes = ALL_COACH_ITEMS.map((i) => i.code);
    expect(new Set(allCodes).size).toBe(allCodes.length);
    expect(ALL_CURATED_ITEMS_A1_C2.length).toBeGreaterThan(400);
  });
});
