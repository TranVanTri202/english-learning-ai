import { PrismaClient, type Prisma } from "@prisma/client";
import {
  ALL_CURATED_ITEMS_A1_C2,
  COACH_CURRICULUM_FULL_META,
  CURATED_COMPETENCIES_A1_C2,
  CURATED_CONCEPTS_A1_C2,
  SPECIALIZED_TRACKS,
} from "../src/coach/curriculum";
import { validateCurriculumDag } from "../src/coach/engine/curriculum-dag";
import { COACH_AI_TASK_CONFIGS_SEED } from "./seed-coach-a1-a2";

export async function seedCoachFull(prisma: PrismaClient) {
  const dag = validateCurriculumDag(
    CURATED_COMPETENCIES_A1_C2,
    CURATED_CONCEPTS_A1_C2,
  );
  if (!dag.valid) {
    throw new Error(
      `Invalid A1-C2 Curriculum DAG: cycles=${dag.cycles.length} missingPrereqs=${dag.missingPrerequisites.length} missingConcepts=${dag.missingConceptRefs.length}`,
    );
  }

  // 1. Upsert cefr-core v1.1.0 (full A1-C2)
  const coreCurriculum = await prisma.coachCurriculum.upsert({
    where: {
      code_version: {
        code: COACH_CURRICULUM_FULL_META.code,
        version: COACH_CURRICULUM_FULL_META.version,
      },
    },
    create: COACH_CURRICULUM_FULL_META,
    update: {
      titleEn: COACH_CURRICULUM_FULL_META.titleEn,
      titleVi: COACH_CURRICULUM_FULL_META.titleVi,
      descriptionVi: COACH_CURRICULUM_FULL_META.descriptionVi,
      isActive: true,
    },
  });

  const conceptIdByCode = new Map<string, string>();
  const allConcepts = [
    ...CURATED_CONCEPTS_A1_C2,
    ...SPECIALIZED_TRACKS.flatMap((t) => t.concepts),
  ];

  for (const c of allConcepts) {
    const row = await prisma.coachConcept.upsert({
      where: { code: c.code },
      create: {
        code: c.code,
        cefrLevel: c.cefrLevel,
        domain: c.domain,
        isPreA1Bridge: c.isPreA1Bridge,
        titleEn: c.titleEn,
        titleVi: c.titleVi,
        explanationVi: c.explanationVi,
        commonMistakesJson: c.commonMistakes as unknown as Prisma.InputJsonValue,
        examplesJson: c.examples as unknown as Prisma.InputJsonValue,
        contentVersion: c.contentVersion,
      },
      update: {
        titleEn: c.titleEn,
        titleVi: c.titleVi,
        explanationVi: c.explanationVi,
        contentVersion: c.contentVersion,
      },
    });
    conceptIdByCode.set(c.code, row.id);
  }

  const upsertCurriculumTree = async (
    curriculumId: string,
    competencies: typeof CURATED_COMPETENCIES_A1_C2,
    items: typeof ALL_CURATED_ITEMS_A1_C2,
  ) => {
    const compIdByCode = new Map<string, string>();
    for (const comp of competencies) {
      const row = await prisma.coachCompetency.upsert({
        where: {
          curriculumId_code: { curriculumId, code: comp.code },
        },
        create: {
          curriculumId,
          code: comp.code,
          cefrLevel: comp.cefrLevel,
          skill: comp.skill,
          tier: comp.tier,
          canDoEn: comp.canDoEn,
          canDoVi: comp.canDoVi,
          teachingNotesVi: comp.teachingNotesVi,
          realWorldScenariosJson:
            comp.realWorldScenariosVi as unknown as Prisma.InputJsonValue,
          orderIndex: comp.orderIndex,
          contentVersion: comp.contentVersion,
        },
        update: {
          canDoEn: comp.canDoEn,
          canDoVi: comp.canDoVi,
          orderIndex: comp.orderIndex,
          contentVersion: comp.contentVersion,
        },
      });
      compIdByCode.set(comp.code, row.id);

      for (const link of comp.conceptCodes) {
        const conceptId = conceptIdByCode.get(link.code);
        if (!conceptId) continue;
        await prisma.coachCompetencyConcept.upsert({
          where: {
            competencyId_conceptId: { competencyId: row.id, conceptId },
          },
          create: { competencyId: row.id, conceptId, weight: link.weight },
          update: { weight: link.weight },
        });
      }
    }

    for (const comp of competencies) {
      const compId = compIdByCode.get(comp.code);
      if (!compId) continue;
      for (const prereqCode of comp.prerequisiteCodes) {
        const prereqId = compIdByCode.get(prereqCode);
        if (!prereqId) continue;
        await prisma.coachCompetencyPrerequisite.upsert({
          where: {
            competencyId_prerequisiteId: {
              competencyId: compId,
              prerequisiteId: prereqId,
            },
          },
          create: { competencyId: compId, prerequisiteId: prereqId },
          update: {},
        });
      }
    }

    for (const item of items) {
      await prisma.coachAssessmentItem.upsert({
        where: { code: item.code },
        create: {
          code: item.code,
          bankPool: item.bankPool,
          competencyCode: item.competencyCode,
          competencyId: compIdByCode.get(item.competencyCode) ?? null,
          conceptCodes: item.conceptCodes,
          cefrLevel: item.cefrLevel,
          skill: item.skill,
          difficultyScore: item.difficultyScore,
          blockType: item.blockType,
          itemFamily: item.itemFamily,
          contextCategory: item.contextCategory,
          contextHash: item.contextHash,
          isCurated: true,
          contentVersion: item.contentVersion,
          rubricVersion: item.rubricVersion ?? null,
          payloadJson: item.payload as unknown as Prisma.InputJsonValue,
        },
        update: {
          competencyId: compIdByCode.get(item.competencyCode) ?? null,
          contentVersion: item.contentVersion,
          payloadJson: item.payload as unknown as Prisma.InputJsonValue,
        },
      });
    }
  };

  await upsertCurriculumTree(
    coreCurriculum.id,
    CURATED_COMPETENCIES_A1_C2,
    ALL_CURATED_ITEMS_A1_C2,
  );

  for (const track of SPECIALIZED_TRACKS) {
    const trackRow = await prisma.coachCurriculum.upsert({
      where: { code_version: { code: track.code, version: track.version } },
      create: {
        code: track.code,
        version: track.version,
        trackType: "SPECIALIZED",
        titleEn: track.titleEn,
        titleVi: track.titleVi,
        descriptionVi: track.descriptionVi,
        isActive: true,
      },
      update: {
        titleEn: track.titleEn,
        titleVi: track.titleVi,
        descriptionVi: track.descriptionVi,
        isActive: true,
      },
    });
    await upsertCurriculumTree(
      trackRow.id,
      track.competencies,
      [...track.practiceItems, ...track.assessmentItems],
    );
  }

  for (const cfg of COACH_AI_TASK_CONFIGS_SEED) {
    await prisma.aITaskConfig.upsert({
      where: { task: cfg.task },
      create: {
        task: cfg.task,
        provider: cfg.provider,
        primaryModel: cfg.primaryModel,
        fallbackModels: [...cfg.fallbackModels],
        systemPrompt: cfg.systemPrompt,
        promptVersion: cfg.promptVersion,
        temperature: cfg.temperature,
        maxOutputTokens: cfg.maxOutputTokens,
        timeoutMs: cfg.timeoutMs,
        retryCount: cfg.retryCount,
        allowPaidFallback: false,
        enabled: cfg.enabled,
      },
      update: { allowPaidFallback: false },
    });
  }

  return {
    coreCurriculumVersion: COACH_CURRICULUM_FULL_META.version,
    coreConcepts: CURATED_CONCEPTS_A1_C2.length,
    coreCompetencies: CURATED_COMPETENCIES_A1_C2.length,
    coreItems: ALL_CURATED_ITEMS_A1_C2.length,
    specializedTracks: SPECIALIZED_TRACKS.length,
  };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedCoachFull(prisma)
    .then((summary) => console.log("Luma Coach FULL (A1-C2 + 4 Specialized Tracks) seed completed:", summary))
    .catch((err) => {
      console.error("Coach full seed failed:", err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
