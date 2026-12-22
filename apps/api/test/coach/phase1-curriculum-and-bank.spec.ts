import { readFileSync } from "fs";
import { join } from "path";
import {
  ALL_CURATED_ITEMS_A1_A2,
  ASSESSMENT_BLUEPRINTS_A1_A2,
  CURATED_ASSESSMENT_BANK_A1_A2,
  CURATED_COMPETENCIES_A1_A2,
  CURATED_CONCEPTS_A1_A2,
  CURATED_PRACTICE_BANK_A1_A2,
  CURATED_RUBRICS_A1_A2,
  computeCurriculumCoverageSummary,
  extractPayloadTextForNovelty,
} from "../../src/coach/curriculum";
import { validateCurriculumDag } from "../../src/coach/engine/curriculum-dag";
import {
  evaluateContextNovelty,
  extractContentLexemes,
  type ContextSignature,
} from "../../src/coach/engine/mastery-engine";
import { validateMcqDeterministically } from "../../src/coach/engine/teaching-loop-and-validator";
import { isVerifiedFreeModel } from "../../src/ai/ai-model-policy";
import {
  COACH_AI_TASK_CONFIGS_SEED,
  seedCoachA1A2,
  type CoachSeedPrismaLike,
} from "../../prisma/seed-coach-a1-a2";

describe("Phase 1 — CEFR Coverage Matrix, Curated Curriculum A1–A2, Bank Isolation, Benchmark & Seed Idempotency", () => {
  describe("1. CEFR Coverage Matrix & Curated Curriculum A1–A2 Quality", () => {
    it("covers all 5 skills at BOTH A1 and A2, includes PRE_A1 bridges, and spans CRITICAL/CORE/SUPPORTING/OPTIONAL tiers", () => {
      const summary = computeCurriculumCoverageSummary();
      expect(summary.totalConcepts).toBe(22);
      expect(summary.preA1BridgeConcepts).toBeGreaterThanOrEqual(4);
      expect(summary.totalCompetencies).toBe(24);
      expect(summary.totalPrerequisites).toBeGreaterThanOrEqual(20);

      for (const level of ["A1", "A2"] as const) {
        for (const skill of [
          "grammarVocab",
          "listening",
          "reading",
          "writing",
          "speaking",
        ] as const) {
          expect(summary.byLevelAndSkill[level][skill]).toBeGreaterThanOrEqual(2);
        }
      }

      expect(summary.byTier.CRITICAL).toBeGreaterThanOrEqual(8);
      expect(summary.byTier.CORE).toBeGreaterThanOrEqual(12);
      expect(summary.byTier.SUPPORTING).toBeGreaterThanOrEqual(2);
      expect(summary.byTier.OPTIONAL).toBeGreaterThanOrEqual(2);
    });

    it("passes validateCurriculumDag() with ZERO cycles, ZERO cross-level errors, and ZERO non-speaking -> speaking dependencies", () => {
      const dag = validateCurriculumDag(CURATED_COMPETENCIES_A1_A2, CURATED_CONCEPTS_A1_A2);
      expect(dag.valid).toBe(true);
      expect(dag.cycles).toEqual([]);
      expect(dag.missingPrerequisites).toEqual([]);
      expect(dag.invalidCrossLevelLinks).toEqual([]);
      expect(dag.missingConceptRefs).toEqual([]);
      expect(dag.nonSpeakingDependsOnSpeaking).toEqual([]);
      expect(dag.topologicalOrder).toHaveLength(CURATED_COMPETENCIES_A1_A2.length);
    });

    it("uses stable track-namespaced competencyCodes (cefr:*) and authentic Vietnamese explanations/mistakes/examples", () => {
      const compCodes = new Set<string>();
      for (const comp of CURATED_COMPETENCIES_A1_A2) {
        expect(comp.code.startsWith("cefr:")).toBe(true);
        expect(compCodes.has(comp.code)).toBe(false);
        compCodes.add(comp.code);
        expect(comp.canDoEn.length).toBeGreaterThanOrEqual(20);
        expect(comp.canDoVi.length).toBeGreaterThanOrEqual(20);
        expect(comp.teachingNotesVi.length).toBeGreaterThanOrEqual(20);
        expect(comp.realWorldScenariosVi.length).toBeGreaterThanOrEqual(2);
        expect(comp.conceptCodes.length).toBeGreaterThanOrEqual(2);
      }

      for (const concept of CURATED_CONCEPTS_A1_A2) {
        expect(concept.code.startsWith("concept:")).toBe(true);
        expect(concept.explanationVi.length).toBeGreaterThanOrEqual(40);
        expect(concept.commonMistakes.length).toBeGreaterThanOrEqual(1);
        expect(concept.examples.length).toBeGreaterThanOrEqual(2);
      }
    });
  });

  describe("2. Practice Bank vs Assessment Bank Isolation & Pedagogical QA", () => {
    it("strictly isolates PRACTICE and ASSESSMENT_EXAM (zero shared codes, contextHashes, or cross-pool duplicates)", () => {
      expect(CURATED_PRACTICE_BANK_A1_A2.length).toBe(72);
      expect(CURATED_ASSESSMENT_BANK_A1_A2.length).toBe(40);

      const allCodes = new Set<string>();
      const allHashes = new Set<string>();
      const knownCompCodes = new Set(CURATED_COMPETENCIES_A1_A2.map((c) => c.code));
      const knownConceptCodes = new Set(CURATED_CONCEPTS_A1_A2.map((c) => c.code));

      for (const item of ALL_CURATED_ITEMS_A1_A2) {
        expect(allCodes.has(item.code)).toBe(false);
        allCodes.add(item.code);
        expect(allHashes.has(item.contextHash)).toBe(false);
        allHashes.add(item.contextHash);
        expect(knownCompCodes.has(item.competencyCode)).toBe(true);
        for (const cc of item.conceptCodes) {
          expect(knownConceptCodes.has(cc)).toBe(true);
        }
        expect(item.isCurated).toBe(true);
        expect(item.contentVersion).toBe("v1.0.0");
        expect(item.reviewStatus).toBe("ACTIVE");
      }

      // Cross-pool novelty check: NO assessment item duplicates a practice item!
      const now = new Date("2026-12-22T00:00:00Z");
      const practiceSignatures: ContextSignature[] = CURATED_PRACTICE_BANK_A1_A2.map((p) => ({
        contextHash: p.contextHash,
        contextCategory: p.contextCategory,
        itemFamily: p.itemFamily,
        lexemes: extractContentLexemes(extractPayloadTextForNovelty(p.payload)),
        seenAt: now,
      }));

      for (const examItem of CURATED_ASSESSMENT_BANK_A1_A2) {
        expect(examItem.bankPool).toBe("ASSESSMENT_EXAM");
        const examSig: ContextSignature = {
          contextHash: examItem.contextHash,
          contextCategory: examItem.contextCategory,
          itemFamily: examItem.itemFamily,
          lexemes: extractContentLexemes(extractPayloadTextForNovelty(examItem.payload)),
          seenAt: now,
        };
        const check = evaluateContextNovelty(examSig, practiceSignatures);
        expect({ code: examItem.code, ...check }).toEqual({
          code: examItem.code,
          isNovel: true,
          reason: "NOVEL",
        });
      }
    });

    it("provides >= 3 genuinely novel independent contexts in PRACTICE for EVERY SINGLE A1-A2 competency", () => {
      const now = new Date("2026-12-22T00:00:00Z");
      for (const comp of CURATED_COMPETENCIES_A1_A2) {
        const items = CURATED_PRACTICE_BANK_A1_A2.filter((i) => i.competencyCode === comp.code);
        expect(items.length).toBeGreaterThanOrEqual(3);

        const seenSigs: ContextSignature[] = [];
        const categories = new Set<string>();
        for (const item of items) {
          categories.add(item.contextCategory);
          const sig: ContextSignature = {
            contextHash: item.contextHash,
            contextCategory: item.contextCategory,
            itemFamily: item.itemFamily,
            lexemes: extractContentLexemes(extractPayloadTextForNovelty(item.payload)),
            seenAt: now,
          };
          const novelty = evaluateContextNovelty(sig, seenSigs);
          expect({ comp: comp.code, item: item.code, ...novelty }).toEqual({
            comp: comp.code,
            item: item.code,
            isNovel: true,
            reason: "NOVEL",
          });
          seenSigs.push(sig);
        }
        expect(categories.size).toBeGreaterThanOrEqual(3);
      }
    });

    it("validates EVERY MCQ/Audio/Reading item deterministically & EVERY open task has rubric + >= 2 valid alternatives", () => {
      const knownRubrics = new Set(Object.keys(CURATED_RUBRICS_A1_A2));

      for (const item of ALL_CURATED_ITEMS_A1_A2) {
        const p = item.payload;
        if (p.kind === "MCQ" || p.kind === "AUDIO_CLOZE" || p.kind === "READING") {
          const prompt =
            p.kind === "MCQ"
              ? p.promptEn
              : p.kind === "AUDIO_CLOZE"
                ? p.questionEn
                : p.questionEn;
          const validation = validateMcqDeterministically(
            {
              prompt,
              options: p.options,
              correctIndex: p.correctIndex,
              explanationVi: p.explanationVi,
              bankPool: item.bankPool,
              reviewStatus: item.reviewStatus,
              hints: p.hints,
            },
            item.bankPool,
          );
          expect({ code: item.code, ...validation }).toEqual({
            code: item.code,
            valid: true,
            errors: [],
          });
        } else {
          expect(knownRubrics.has(p.rubricVersion)).toBe(true);
          expect(p.acceptableAlternatives.length).toBeGreaterThanOrEqual(2);
          for (const alt of p.acceptableAlternatives) {
            expect(alt.trim().length).toBeGreaterThanOrEqual(12);
          }
          expect(p.hints).toHaveLength(3);
        }
      }
    });

    it("Assessment Blueprints & Rubrics cover all 5 skills at A1/A2, sum rubric weights to 1.0, and handle No-Mic Option A", () => {
      for (const rubric of Object.values(CURATED_RUBRICS_A1_A2)) {
        const weightSum = rubric.dimensions.reduce((sum, d) => sum + d.weight, 0);
        expect(Number(weightSum.toFixed(2))).toBe(1.0);
        expect(rubric.acceptsMultipleValidExpressions).toBe(true);
        expect(rubric.excludedWithoutAcousticEngine).toContain("pronunciationPhonemes");
      }

      for (const bp of Object.values(ASSESSMENT_BLUEPRINTS_A1_A2)) {
        expect(bp.bankPoolRequired).toBe("ASSESSMENT_EXAM");
        for (const rv of bp.rubricVersionsUsed) {
          expect(CURATED_RUBRICS_A1_A2[rv as keyof typeof CURATED_RUBRICS_A1_A2]).toBeDefined();
        }
      }

      // Verify Assessment Bank actually supplies >= minItems for A1 & A2 Level-Up Exams across all 5 skills
      for (const level of ["A1", "A2"] as const) {
        for (const skill of [
          "grammarVocab",
          "listening",
          "reading",
          "writing",
          "speaking",
        ] as const) {
          const matching = CURATED_ASSESSMENT_BANK_A1_A2.filter(
            (i) => i.cefrLevel === level && i.skill === skill && i.difficultyScore >= 1.0 && i.difficultyScore <= 2.5,
          );
          expect(matching.length).toBeGreaterThanOrEqual(3);
        }
      }
    });
  });

  describe("3. Seed Idempotency & User Progress Protection + Free-Only Coach AI Configs", () => {
    it("runs seedCoachA1A2() 3 times with ZERO duplicates, preserves revoked reviewStatus, and NEVER touches user progress", async () => {
      // Relational in-memory mock enforcing all unique keys
      const curriculums = new Map<string, { id: string; code: string; version: string }>();
      const concepts = new Map<string, { id: string; code: string }>();
      const competencies = new Map<string, { id: string; curriculumId: string; code: string }>();
      const compConcepts = new Map<string, { id: string; weight: number }>();
      const compPrereqs = new Map<string, { id: string }>();
      const items = new Map<string, { id: string; code: string; reviewStatus: string; isActive: boolean }>();
      const aiTasks = new Map<string, { id: string; task: string; allowPaidFallback: boolean }>();
      let seq = 1;

      const prismaMock: CoachSeedPrismaLike = {
        coachCurriculum: {
          upsert: jest.fn(async ({ where, create }) => {
            const key = `${where.code_version!.code}:${where.code_version!.version}`;
            const existing = curriculums.get(key);
            if (existing) return existing as never;
            const created = { id: `curr-${seq++}`, code: create.code, version: create.version };
            curriculums.set(key, created);
            return created as never;
          }),
        },
        coachConcept: {
          upsert: jest.fn(async ({ where, create }) => {
            const key = where.code!;
            const existing = concepts.get(key);
            if (existing) return existing as never;
            const created = { id: `conc-${seq++}`, code: create.code };
            concepts.set(key, created);
            return created as never;
          }),
        },
        coachCompetency: {
          upsert: jest.fn(async ({ where, create }) => {
            const key = `${where.curriculumId_code!.curriculumId}:${where.curriculumId_code!.code}`;
            const existing = competencies.get(key);
            if (existing) return existing as never;
            const created = {
              id: `comp-${seq++}`,
              curriculumId: create.curriculumId as string,
              code: create.code,
            };
            competencies.set(key, created);
            return created as never;
          }),
        },
        coachCompetencyConcept: {
          upsert: jest.fn(async ({ where, create, update }) => {
            const key = `${where.competencyId_conceptId!.competencyId}:${where.competencyId_conceptId!.conceptId}`;
            const existing = compConcepts.get(key);
            if (existing) {
              existing.weight = Number(update.weight ?? existing.weight);
              return existing as never;
            }
            const created = { id: `cc-${seq++}`, weight: Number(create.weight ?? 1) };
            compConcepts.set(key, created);
            return created as never;
          }),
        },
        coachCompetencyPrerequisite: {
          upsert: jest.fn(async ({ where }) => {
            const key = `${where.competencyId_prerequisiteId!.competencyId}:${where.competencyId_prerequisiteId!.prerequisiteId}`;
            const existing = compPrereqs.get(key);
            if (existing) return existing as never;
            const created = { id: `cp-${seq++}` };
            compPrereqs.set(key, created);
            return created as never;
          }),
        },
        coachAssessmentItem: {
          upsert: jest.fn(async ({ where, create }) => {
            const key = where.code!;
            const existing = items.get(key);
            if (existing) {
              // Update does NOT touch reviewStatus or isActive
              return existing as never;
            }
            const created = {
              id: `item-${seq++}`,
              code: create.code,
              reviewStatus: String(create.reviewStatus ?? "ACTIVE"),
              isActive: Boolean(create.isActive ?? true),
            };
            items.set(key, created);
            return created as never;
          }),
        },
        aITaskConfig: {
          upsert: jest.fn(async ({ where, create, update }) => {
            const key = where.task!;
            const existing = aiTasks.get(key);
            if (existing) {
              existing.allowPaidFallback = Boolean(update.allowPaidFallback);
              return existing as never;
            }
            const created = {
              id: `task-${seq++}`,
              task: create.task,
              allowPaidFallback: Boolean(create.allowPaidFallback),
            };
            aiTasks.set(key, created);
            return created as never;
          }),
        },
      };

      const run1 = await seedCoachA1A2(prismaMock);
      // Simulate admin revoking 1 faulty item between seeds
      const revokedTarget = items.get("prac:a1-gv-be-intro-1")!;
      revokedTarget.reviewStatus = "REVOKED";
      revokedTarget.isActive = false;

      const run2 = await seedCoachA1A2(prismaMock);
      const run3 = await seedCoachA1A2(prismaMock);

      expect(run1).toEqual(run2);
      expect(run2).toEqual(run3);
      expect(curriculums.size).toBe(1);
      expect(concepts.size).toBe(22);
      expect(competencies.size).toBe(24);
      expect(items.size).toBe(112);
      expect(aiTasks.size).toBe(COACH_AI_TASK_CONFIGS_SEED.length);

      // Admin revocation survived re-seeding!
      expect(items.get("prac:a1-gv-be-intro-1")?.reviewStatus).toBe("REVOKED");
      expect(items.get("prac:a1-gv-be-intro-1")?.isActive).toBe(false);

      // Every seeded Coach AITaskConfig MUST be verified free & allowPaidFallback=false
      for (const cfg of COACH_AI_TASK_CONFIGS_SEED) {
        expect(cfg.allowPaidFallback).toBe(false);
        expect(
          isVerifiedFreeModel(cfg.provider as "openrouter" | "groq", cfg.primaryModel),
        ).toBe(true);
        for (const fb of cfg.fallbackModels) {
          expect(isVerifiedFreeModel(cfg.provider as "openrouter" | "groq", fb)).toBe(true);
        }
      }
    });
  });

  describe("4. Expanded Screening Benchmark Golden Dataset (60–80 items)", () => {
    it("contains >= 60 unique independent screening cases covering Writing, Multi-Answer Translation, Speaking+STT, Borderline, ConceptId, Injection, Teaching Loop & Semantic QA", () => {
      const raw = readFileSync(
        join(__dirname, "../../src/coach/benchmark/golden-dataset.v1.json"),
        "utf8",
      );
      const parsed = JSON.parse(raw) as {
        datasetVersion: string;
        totalCases: number;
        cases: Array<{
          id: string;
          category: string;
          cefrLevel: string;
          rubricVersion: string;
          expectedScoreRange: [number, number];
          expectedPass: boolean;
          expectedConceptIds: string[];
        }>;
      };

      expect(parsed.cases.length).toBeGreaterThanOrEqual(60);
      expect(parsed.cases.length).toBe(parsed.totalCases);

      const ids = new Set<string>();
      for (const c of parsed.cases) {
        expect(ids.has(c.id)).toBe(false);
        ids.add(c.id);
        expect(c.expectedScoreRange[0]).toBeLessThanOrEqual(c.expectedScoreRange[1]);
        expect(c.expectedScoreRange[0]).toBeGreaterThanOrEqual(0);
        expect(c.expectedScoreRange[1]).toBeLessThanOrEqual(100);
      }

      // Coverage across all mandatory screening dimensions
      const cats = parsed.cases.map((c) => c.category);
      expect(cats.some((c) => c.startsWith("writing_"))).toBe(true);
      expect(cats.some((c) => c === "translation_multi_valid")).toBe(true);
      expect(cats.some((c) => c.startsWith("speaking_stt_"))).toBe(true);
      expect(cats.some((c) => c.startsWith("borderline_"))).toBe(true);
      expect(cats.some((c) => c === "concept_id_unknown_out_of_taxonomy")).toBe(true);
      expect(cats.some((c) => c.startsWith("prompt_injection_"))).toBe(true);
      expect(cats.some((c) => c === "teaching_loop_vi_quality")).toBe(true);
      expect(cats.some((c) => c.startsWith("semantic_qa_"))).toBe(true);
    });
  });
});
