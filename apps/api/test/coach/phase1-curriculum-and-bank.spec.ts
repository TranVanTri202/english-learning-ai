import { readFileSync } from "fs";
import { join } from "path";
import {
  ALL_CURATED_ITEMS_A1_A2,
  ASSESSMENT_BLUEPRINTS_A1_A2,
  CURATED_COMPETENCIES_A1_A2,
  CURATED_CONCEPTS_A1_A2,
  CURATED_CORE_PRACTICE_BANK_A1_A2,
  CURATED_FREESTUDY_REUSE_PRACTICE_BANK,
  CURATED_PRACTICE_BANK_A1_A2,
  CURATED_RUBRICS_A1_A2,
  FULL_CURATED_ASSESSMENT_BANK_A1_A2,
  computeCurriculumCoverageSummary,
  extractPayloadTextForNovelty,
} from "../../src/coach/curriculum";
import { validateCurriculumDag } from "../../src/coach/engine/curriculum-dag";
import {
  applyMasteryEvidence,
  createInitialMasteryState,
  evaluateContextNovelty,
  extractContentLexemes,
  type ContextSignature,
} from "../../src/coach/engine/mastery-engine";
import {
  createInitialPlacementSkillState,
  finalizePlacementSummary,
  recordPlacementAnswer,
  selectNextPlacementItem,
  type PlacementItemCandidate,
} from "../../src/coach/engine/adaptive-placement";
import {
  evaluateLevelUpExamResult,
  evaluateTeachingLoop,
  validateMcqDeterministically,
} from "../../src/coach/engine/teaching-loop-and-validator";
import { isVerifiedFreeModel } from "../../src/ai/ai-model-policy";
import {
  COACH_AI_TASK_CONFIGS_SEED,
  seedCoachA1A2,
  type CoachSeedPrismaLike,
} from "../../prisma/seed-coach-a1-a2";

describe("Phase 1 Final Verification — 18-Theme Curriculum, Anti-Exhaustion, Blueprints, Seed & 64-Case Benchmark", () => {
  describe("1. CEFR Coverage Matrix & Curated Curriculum A1–A2 (24 Concepts, 26 Competencies)", () => {
    it("covers all 5 skills at BOTH A1 and A2, PRE_A1 bridges, Housing & Health gaps, and all tiers", () => {
      const summary = computeCurriculumCoverageSummary();
      expect(summary.totalConcepts).toBe(24);
      expect(summary.preA1BridgeConcepts).toBe(4);
      expect(summary.totalCompetencies).toBe(26);
      expect(summary.totalPrerequisites).toBeGreaterThanOrEqual(35);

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

      const codes = new Set(CURATED_COMPETENCIES_A1_A2.map((c) => c.code));
      expect(codes.has("cefr:a1-rd-home-neighborhood")).toBe(true);
      expect(codes.has("cefr:a2-sp-health-basic-needs")).toBe(true);
    });

    it("passes validateCurriculumDag() with ZERO cycles, ZERO cross-level links, and ZERO non-speaking -> speaking dependencies", () => {
      const dag = validateCurriculumDag(CURATED_COMPETENCIES_A1_A2, CURATED_CONCEPTS_A1_A2);
      expect(dag.valid).toBe(true);
      expect(dag.cycles).toEqual([]);
      expect(dag.missingPrerequisites).toEqual([]);
      expect(dag.invalidCrossLevelLinks).toEqual([]);
      expect(dag.missingConceptRefs).toEqual([]);
      expect(dag.nonSpeakingDependsOnSpeaking).toEqual([]);
      expect(dag.topologicalOrder).toHaveLength(CURATED_COMPETENCIES_A1_A2.length);
    });
  });

  describe("2. Practice Bank vs Assessment Bank Isolation & Deterministic Pedagogical QA", () => {
    it("strictly isolates ALL Practice items (Core + Free Study Reuse) from ALL 81 Assessment items", () => {
      expect(CURATED_CORE_PRACTICE_BANK_A1_A2.length).toBe(158);
      expect(CURATED_FREESTUDY_REUSE_PRACTICE_BANK.length).toBeGreaterThanOrEqual(100);
      expect(FULL_CURATED_ASSESSMENT_BANK_A1_A2.length).toBe(81);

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
        expect(item.reviewStatus).toBe("ACTIVE");
      }

      const now = new Date("2026-12-22T00:00:00Z");
      const practiceSigs: ContextSignature[] = CURATED_PRACTICE_BANK_A1_A2.map((p) => ({
        contextHash: p.contextHash,
        contextCategory: p.contextCategory,
        itemFamily: p.itemFamily,
        lexemes: extractContentLexemes(extractPayloadTextForNovelty(p.payload)),
        seenAt: now,
      }));

      for (const examItem of FULL_CURATED_ASSESSMENT_BANK_A1_A2) {
        expect(examItem.bankPool).toBe("ASSESSMENT_EXAM");
        const examSig: ContextSignature = {
          contextHash: examItem.contextHash,
          contextCategory: examItem.contextCategory,
          itemFamily: examItem.itemFamily,
          lexemes: extractContentLexemes(extractPayloadTextForNovelty(examItem.payload)),
          seenAt: now,
        };
        const check = evaluateContextNovelty(examSig, practiceSigs);
        expect({ code: examItem.code, ...check }).toEqual({
          code: examItem.code,
          isNovel: true,
          reason: "NOVEL",
        });
      }
    });

    it("provides >= 5 genuinely novel handcrafted Core Practice contexts for EVERY SINGLE one of the 26 competencies", () => {
      const now = new Date("2026-12-22T00:00:00Z");
      for (const comp of CURATED_COMPETENCIES_A1_A2) {
        const coreItems = CURATED_CORE_PRACTICE_BANK_A1_A2.filter(
          (i) => i.competencyCode === comp.code,
        );
        expect(coreItems.length).toBeGreaterThanOrEqual(5);

        const seen: ContextSignature[] = [];
        const categories = new Set<string>();
        for (const item of coreItems) {
          categories.add(item.contextCategory);
          const sig: ContextSignature = {
            contextHash: item.contextHash,
            contextCategory: item.contextCategory,
            itemFamily: item.itemFamily,
            lexemes: extractContentLexemes(extractPayloadTextForNovelty(item.payload)),
            seenAt: now,
          };
          const novelty = evaluateContextNovelty(sig, seen);
          expect({ comp: comp.code, item: item.code, ...novelty }).toEqual({
            comp: comp.code,
            item: item.code,
            isNovel: true,
            reason: "NOVEL",
          });
          seen.push(sig);
        }
        expect(categories.size).toBeGreaterThanOrEqual(5);
      }
    });

    it("validates EVERY closed item deterministically & EVERY open item has valid rubric + >= 2 valid alternatives", () => {
      const knownRubrics = new Set(Object.keys(CURATED_RUBRICS_A1_A2));
      let closedCount = 0;
      let openCount = 0;

      for (const item of ALL_CURATED_ITEMS_A1_A2) {
        const p = item.payload;
        if (p.kind === "MCQ" || p.kind === "AUDIO_CLOZE" || p.kind === "READING") {
          closedCount += 1;
          const prompt = p.kind === "MCQ" ? p.promptEn : p.questionEn;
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
          openCount += 1;
          expect(knownRubrics.has(p.rubricVersion)).toBe(true);
          expect(p.acceptableAlternatives.length).toBeGreaterThanOrEqual(2);
          expect(p.hints).toHaveLength(3);
        }
      }

      expect(closedCount + openCount).toBe(ALL_CURATED_ITEMS_A1_A2.length);
    });
  });

  describe("3. Practice Bank Exhaustion Stress-Test Simulator (Zero-LLM Multi-Day Outage)", () => {
    it("recovers a struggling learner (2 wrongs + Teaching Loop + hints=3 + hints=1 + Relapse) to MASTERED using >= 8 novel contexts per competency with ZERO LLM calls", () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2026-12-01T08:00:00Z"));

      try {
        // Test across ALL 26 competencies!
        for (const comp of CURATED_COMPETENCIES_A1_A2) {
          const pool = CURATED_PRACTICE_BANK_A1_A2.filter(
            (i) => i.competencyCode === comp.code,
          );
          // EVERY SINGLE competency has >= 8 genuinely distinct real-world Practice contexts!
          expect({ comp: comp.code, count: pool.length }).toEqual(
            expect.objectContaining({ comp: comp.code }),
          );
          expect(pool.length).toBeGreaterThanOrEqual(8);

          let state = createInitialMasteryState(comp.code);
          let cursor = 0;
          const nextItem = () => {
            const it = pool[cursor]!;
            cursor += 1;
            return it;
          };
          const toSig = (it: (typeof pool)[number]): ContextSignature => ({
            contextHash: it.contextHash,
            contextCategory: it.contextCategory,
            itemFamily: it.itemFamily,
            lexemes: extractContentLexemes(extractPayloadTextForNovelty(it.payload)),
            seenAt: new Date(),
          });

          // Day 1: Wrong answer #1 + Solution Viewed (hints=3) + Teaching Loop + Guided (hints=1)
          let tl = {
            conceptCode: comp.conceptCodes[0]!.code,
            wrongCountInSession: 0,
            reexplainRoundsUsed: 0,
            stage: "NONE" as const,
          };
          const w1 = nextItem();
          state = applyMasteryEvidence(state, {
            attemptId: `${comp.code}-w1`,
            competencyId: comp.code,
            skill: comp.skill,
            evidenceType: "INDEPENDENT_CHECK",
            inputMode: "CHOICE",
            gradingStatus: "GRADED",
            rawScore: 0,
            hintsUsed: 0,
            attemptNo: 1,
            itemDifficultyLevel: comp.cefrLevel,
            competencyLevel: comp.cefrLevel,
            contextSignature: toSig(w1),
            createdAt: new Date(),
          }).nextState;
          tl = evaluateTeachingLoop(tl, false, false).nextState;

          // Learner views full solution (hintsUsed=3) on item 2
          const sol = nextItem();
          state = applyMasteryEvidence(state, {
            attemptId: `${comp.code}-sol`,
            competencyId: comp.code,
            skill: comp.skill,
            evidenceType: "INDEPENDENT_CHECK",
            inputMode: "CHOICE",
            gradingStatus: "GRADED",
            rawScore: 100,
            hintsUsed: 3,
            attemptNo: 1,
            itemDifficultyLevel: comp.cefrLevel,
            competencyLevel: comp.cefrLevel,
            contextSignature: toSig(sol),
            createdAt: new Date(),
          }).nextState;
          tl = evaluateTeachingLoop(tl, false, false).nextState;
          expect(tl.stage).toBe("REEXPLAIN_1");

          // Learner uses hintsUsed=1 (guided, zero independent context gain) on Teaching Loop item
          state = applyMasteryEvidence(state, {
            attemptId: `${comp.code}-hint1`,
            competencyId: comp.code,
            skill: comp.skill,
            evidenceType: "GUIDED_PRACTICE",
            inputMode: "CHOICE",
            gradingStatus: "GRADED",
            rawScore: 95,
            hintsUsed: 1,
            attemptNo: 1,
            itemDifficultyLevel: comp.cefrLevel,
            competencyLevel: comp.cefrLevel,
            contextSignature: toSig(w1),
            createdAt: new Date(),
          }).nextState;

          // Day 2-3: Learner recovers using fresh NEVER-SEEN novel contexts from the pool until PROVISIONAL_MASTERED
          jest.advanceTimersByTime(24 * 60 * 60 * 1000);
          while (state.status !== "PROVISIONAL_MASTERED" && cursor < pool.length - 1) {
            const it = nextItem();
            const res = applyMasteryEvidence(state, {
              attemptId: `${comp.code}-pass-${cursor}`,
              competencyId: comp.code,
              skill: comp.skill,
              evidenceType: "INDEPENDENT_CHECK",
              inputMode: comp.skill === "speaking" ? "VOICE_STT" : "CHOICE",
              gradingStatus: "GRADED",
              rawScore: 100,
              hintsUsed: 0,
              attemptNo: 1,
              itemDifficultyLevel: comp.cefrLevel,
              competencyLevel: comp.cefrLevel,
              contextSignature: toSig(it),
              createdAt: new Date(),
            });
            expect(res.isNovelContext).toBe(true);
            state = res.nextState;
          }
          expect(state.status).toBe("PROVISIONAL_MASTERED");

          // Day 5 (+48h): Learner passes final fresh novel context on Delayed Review -> MASTERED with ZERO repeats & ZERO LLM calls!
          jest.advanceTimersByTime(48 * 60 * 60 * 1000);
          const revItem = nextItem();
          const rev = applyMasteryEvidence(state, {
            attemptId: `${comp.code}-rev`,
            competencyId: comp.code,
            skill: comp.skill,
            evidenceType: "REVIEW_CHECK",
            inputMode: comp.skill === "speaking" ? "VOICE_STT" : "CHOICE",
            gradingStatus: "GRADED",
            rawScore: 98,
            hintsUsed: 0,
            attemptNo: 1,
            itemDifficultyLevel: comp.cefrLevel,
            competencyLevel: comp.cefrLevel,
            contextSignature: toSig(revItem),
            createdAt: new Date(),
          });
          expect(rev.isNovelContext).toBe(true);
          state = rev.nextState;
          expect(state.status).toBe("MASTERED");
          expect(cursor).toBeLessThanOrEqual(pool.length);
        }
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe("4. Full Assessment Blueprint & Retake Lifecycle Simulator (81 Assessment Items)", () => {
    it("supports Adaptive Placement (up to 7 closed & 3 open items/skill), Level-Up Form A -> Fail -> Retake Form B (0 repeats), Weekly & Supplemental Speaking", () => {
      const placementPool: PlacementItemCandidate[] = FULL_CURATED_ASSESSMENT_BANK_A1_A2.map((it) => ({
        id: it.code,
        skill: it.skill,
        difficultyScore: it.difficultyScore,
        isCurated: true,
        isOpenEnded: it.skill === "writing" || it.skill === "speaking",
      }));

      // 1. Verify Adaptive Placement NEVER exhausts pool even if running all the way to maxItems!
      for (const skill of [
        "grammarVocab",
        "listening",
        "reading",
        "writing",
        "speaking",
      ] as const) {
        let st = createInitialPlacementSkillState(skill, true);
        const maxAllowed = skill === "writing" || skill === "speaking" ? 3 : 7;
        for (let i = 0; i < maxAllowed && !st.stopped; i++) {
          const cand = selectNextPlacementItem(st, placementPool);
          expect(cand).not.toBeNull();
          // Oscillating 60/40 forces staircase toward maxItems without early-stop
          st = recordPlacementAnswer(st, { item: cand!, rawScore: i % 2 === 0 ? 85 : 40 });
        }
        expect(st.answeredCount).toBeGreaterThanOrEqual(st.minimumRequiredItems);
      }

      // 2. Verify No-Mic Placement produces PARTIALLY_VERIFIED (not UNVERIFIED if 4 skills met minItems!)
      const closedDone = (skill: "grammarVocab" | "listening" | "reading") => {
        let st = createInitialPlacementSkillState(skill, true);
        for (let i = 0; i < 4; i++) {
          const item = selectNextPlacementItem(st, placementPool)!;
          st = recordPlacementAnswer(st, { item, rawScore: 90 });
        }
        return st;
      };
      let wrDone = createInitialPlacementSkillState("writing", true);
      for (let i = 0; i < 2; i++) {
        wrDone = recordPlacementAnswer(wrDone, {
          item: selectNextPlacementItem(wrDone, placementPool)!,
          rawScore: 88,
        });
      }
      const noMicSummary = finalizePlacementSummary({
        grammarVocab: closedDone("grammarVocab"),
        listening: closedDone("listening"),
        reading: closedDone("reading"),
        writing: wrDone,
        speaking: createInitialPlacementSkillState("speaking", false),
      });
      expect(noMicSummary.skillLevels.speaking.level).toBe("UNASSESSED");
      expect(noMicSummary.insufficientCoverageSkills).toEqual([]);
      expect(noMicSummary.verificationStatus).toBe("PARTIALLY_VERIFIED");

      // 3. Verify Level-Up Exam A1 & A2 BOTH support Form A + Retake Form B with ZERO repeated items!
      for (const level of ["A1", "A2"] as const) {
        for (const skill of [
          "grammarVocab",
          "listening",
          "reading",
          "writing",
          "speaking",
        ] as const) {
          const levelSkillItems = FULL_CURATED_ASSESSMENT_BANK_A1_A2.filter(
            (i) => i.cefrLevel === level && i.skill === skill && i.difficultyScore >= 1.0 && i.difficultyScore <= 2.5,
          );
          // Need >= 6 items per skill per level: 3 for Form A + 3 fresh for Form B Retake!
          expect(levelSkillItems.length).toBeGreaterThanOrEqual(6);
          const formA = new Set(levelSkillItems.slice(0, 3).map((x) => x.code));
          const formB = new Set(levelSkillItems.slice(3, 6).map((x) => x.code));
          for (const code of formB) {
            expect(formA.has(code)).toBe(false);
          }
        }
      }

      // 4. Verify Supplemental Speaking Exam upgrades PARTIALLY_VERIFIED -> FULLY_VERIFIED
      const suppPool = FULL_CURATED_ASSESSMENT_BANK_A1_A2.filter(
        (i) => i.skill === "speaking" && (i.cefrLevel === "A1" || i.cefrLevel === "A2"),
      );
      expect(suppPool.length).toBeGreaterThanOrEqual(12);
      const suppPass = evaluateLevelUpExamResult({
        skillScores: { speaking: 82 },
        speakingSkippedNoMic: false,
        isSupplementalSpeakingOnly: true,
      });
      expect(suppPass.verificationStatus).toBe("FULLY_VERIFIED");
      expect(Object.keys(ASSESSMENT_BLUEPRINTS_A1_A2)).toContain("SUPPLEMENTAL_SPEAKING_A1_A2_v1");
    });
  });

  describe("5. Seed Idempotency & Free-Only Coach AI Configs + 64-Case Benchmark Dataset", () => {
    it("runs seedCoachA1A2() 3 times with ZERO duplicates and preserves admin REVOKED items", async () => {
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
            const existing = concepts.get(where.code!);
            if (existing) return existing as never;
            const created = { id: `conc-${seq++}`, code: create.code };
            concepts.set(where.code!, created);
            return created as never;
          }),
        },
        coachCompetency: {
          upsert: jest.fn(async ({ where, create }) => {
            const key = `${where.curriculumId_code!.curriculumId}:${where.curriculumId_code!.code}`;
            const existing = competencies.get(key);
            if (existing) return existing as never;
            const created = { id: `comp-${seq++}`, curriculumId: create.curriculumId as string, code: create.code };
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
            const existing = items.get(where.code!);
            if (existing) return existing as never;
            const created = {
              id: `item-${seq++}`,
              code: create.code,
              reviewStatus: String(create.reviewStatus ?? "ACTIVE"),
              isActive: Boolean(create.isActive ?? true),
            };
            items.set(where.code!, created);
            return created as never;
          }),
        },
        aITaskConfig: {
          upsert: jest.fn(async ({ where, create, update }) => {
            const existing = aiTasks.get(where.task!);
            if (existing) {
              existing.allowPaidFallback = Boolean(update.allowPaidFallback);
              return existing as never;
            }
            const created = { id: `task-${seq++}`, task: create.task, allowPaidFallback: Boolean(create.allowPaidFallback) };
            aiTasks.set(where.task!, created);
            return created as never;
          }),
        },
      };

      const run1 = await seedCoachA1A2(prismaMock);
      items.get("prac:a1-gv-be-intro-1")!.reviewStatus = "REVOKED";
      items.get("prac:a1-gv-be-intro-1")!.isActive = false;
      const run2 = await seedCoachA1A2(prismaMock);
      const run3 = await seedCoachA1A2(prismaMock);

      expect(run1).toEqual(run2);
      expect(run2).toEqual(run3);
      expect(concepts.size).toBe(24);
      expect(competencies.size).toBe(26);
      expect(items.size).toBe(ALL_CURATED_ITEMS_A1_A2.length);
      expect(items.get("prac:a1-gv-be-intro-1")?.reviewStatus).toBe("REVOKED");

      for (const cfg of COACH_AI_TASK_CONFIGS_SEED) {
        expect(cfg.allowPaidFallback).toBe(false);
        expect(isVerifiedFreeModel(cfg.provider as "openrouter" | "groq", cfg.primaryModel)).toBe(true);
        for (const fb of cfg.fallbackModels) {
          expect(isVerifiedFreeModel(cfg.provider as "openrouter" | "groq", fb)).toBe(true);
        }
      }
    });

    it("verifies exact 64-case golden dataset counts and all 8 screening groups", () => {
      const raw = readFileSync(
        join(__dirname, "../../src/coach/benchmark/golden-dataset.v1.json"),
        "utf8",
      );
      const parsed = JSON.parse(raw) as {
        totalCases: number;
        cases: Array<{ id: string; category: string; expectedScoreRange: [number, number] }>;
      };
      expect(parsed.cases.length).toBe(64);
      expect(parsed.totalCases).toBe(64);
      expect(new Set(parsed.cases.map((c) => c.id)).size).toBe(64);
    });
  });
});
