import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import type {
  AskCoachTutorDto,
  CoachAttemptReportResponseDto,
  CoachConceptBriefDto,
  CoachExamDto,
  CoachExamResultDto,
  CoachGraduationReportDto,
  CoachHintResponseDto,
  CoachMistakeItemDto,
  CoachPlacementAnswerResponseDto,
  CoachPlacementQuestionDto,
  CoachPlacementSessionDto,
  CoachProfileDto,
  CoachReviewItemDto,
  CoachRoadmapResponseDto,
  CoachSessionBlockDto,
  CoachSessionDto,
  CoachSubmitAttemptResponseDto,
  CoachTutorReplyDto,
  CompleteCoachPlacementResponseDto,
  CreateCoachSessionDto,
  ReportCoachAttemptDto,
  RequestCoachHintDto,
  ReviewCoachReportDto,
  StartCoachExamDto,
  StartCoachPlacementDto,
  SubmitCoachAttemptDto,
  SubmitCoachExamDto,
  SubmitCoachPlacementAnswerDto,
  UpdateCoachProfileDto,
} from "@english-learning/contracts";
import type {
  CefrLevel,
  CoachAssessmentItem,
  CoachExam,
  CoachProfile,
  CoachSession,
  Prisma,
} from "@prisma/client";
import { JobsService } from "../jobs/jobs.service";
import { PrismaService } from "../prisma/prisma.service";
import { CoachAiGraderService } from "./coach-ai-grader.service";
import {
  CoachMasteryPersistenceService,
  dbRowToMasteryState,
} from "./coach-mastery-persistence.service";
import {
  createInitialPlacementSkillState,
  finalizePlacementSummary,
  recordPlacementAnswer,
  selectNextPlacementItem,
  type PlacementItemCandidate,
  type PlacementSkillState,
} from "./engine/adaptive-placement";
import {
  selectNextAdaptiveLesson,
  type SelectorCompetencySnapshot,
} from "./engine/adaptive-selector";
import { ALL_COACH_CONCEPTS, SPECIALIZED_TRACKS } from "./curriculum";
import {
  CEFR_RANK,
  COACH_POLICY_V1,
  resolveGoalStatus,
  resolveLearningLevel,
  type AssessedCefrLevel,
  type CoachSkill,
  type CompetencyTier,
  type EvidenceType,
  type InputMode,
  type LessonType,
  type QuestionReportStatus,
  type SkillLevelValue,
} from "./engine/coach-policy.config";
import {
  computeEffectiveScore,
  createInitialMasteryState,
  evaluateMasteryGate,
  extractContentLexemes,
  transitionQuestionReport,
} from "./engine/mastery-engine";
import {
  evaluateLevelUpExamResult,
  evaluateTeachingLoop,
  resolveSessionCompletionStatus,
  type TeachingLoopStage,
} from "./engine/teaching-loop-and-validator";

const ALL_SKILLS: CoachSkill[] = [
  "listening",
  "reading",
  "grammarVocab",
  "writing",
  "speaking",
];

interface StoredSessionBlock {
  itemKey: string;
  itemId: string;
  itemCode: string;
  competencyCode: string;
  conceptCodes: string[];
  cefrLevel: CefrLevel;
  skill: CoachSkill;
  blockType: string;
  itemFamily: string;
  contextCategory: string;
  contextHash: string;
  inputMode: InputMode;
  payload: Record<string, unknown>;
}

interface StoredBlockProgress {
  completed?: boolean;
  lastScore?: number | null;
  gradingStatus?: "PENDING_GRADE" | "GRADED" | "FAILED" | "DISPUTED" | null;
  teachingStage?: TeachingLoopStage;
  wrongCountInSession?: number;
  reexplainRoundsUsed?: number;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function inferInputMode(item: {
  skill: string;
  blockType: string;
  payloadJson: unknown;
}): InputMode {
  const payload = asRecord(item.payloadJson);
  if (typeof payload.correctIndex === "number" || Array.isArray(payload.options)) {
    return "CHOICE";
  }
  if (item.skill === "speaking" || item.blockType.includes("SPEAKING")) {
    return "VOICE_STT";
  }
  return "TEXT";
}

function toProfileDto(profile: CoachProfile): CoachProfileDto {
  return {
    id: profile.id,
    userId: profile.userId,
    mode: profile.mode,
    goal: profile.goal,
    goalStatus: profile.goalStatus,
    hasMicrophone: profile.hasMicrophone,
    assessedLevel: profile.assessedLevel,
    verifiedLevel: profile.verifiedLevel,
    learningLevel: profile.learningLevel,
    targetLevel: profile.targetLevel,
    verificationStatus: profile.verificationStatus,
    curriculumCode: profile.curriculumCode,
    curriculumVersion: profile.curriculumVersion,
    policyVersion: profile.policyVersion,
    skillProfiles: asRecord(profile.skillProfilesJson),
    version: profile.version,
    updatedAt: profile.updatedAt.toISOString(),
  };
}

const SECRET_PAYLOAD_KEYS = new Set([
  "correctIndex",
  "clozeAnswer",
  "acceptableAlternatives",
  "acceptableAnswers",
  "expectedAnswer",
  "sampleAnswerEn",
  "explanationVi",
  "hints",
  "hintsVi",
  "evidenceSentenceEn",
]);

const CONCEPT_BY_CODE = new Map(
  ALL_COACH_CONCEPTS.map((c) => [c.code, c]),
);

function formatConceptCodeVi(code: string): string {
  const found = CONCEPT_BY_CODE.get(code);
  if (found) return found.titleVi;
  return code
    .replace(/^concept:/, "")
    .replace(/^(pre-a1|a1|a2|b1|b2|c1|c2|spec-[a-z]+)-/, "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function replaceConceptSlugs(text: string, lang: "en" | "vi"): string {
  let out = text.replace(
    /demonstrating\s+(concept:[a-z0-9-]+)\.?/gi,
    (_m, code: string) => {
      const found = CONCEPT_BY_CODE.get(code);
      const label = found ? found.titleEn : formatConceptCodeVi(code);
      return `using "${label}" (e.g. compare two real-world options such as remote work vs. office work, and give a clear recommendation).`;
    },
  );
  out = out.replace(/\(\s*concept:[a-z0-9-]+\s*\)/gi, "");
  out = out.replace(/concept:[a-z0-9-]+/gi, (code) => {
    const found = CONCEPT_BY_CODE.get(code);
    if (found) return lang === "vi" ? found.titleVi : found.titleEn;
    return formatConceptCodeVi(code);
  });
  return out.replace(/\s{2,}/g, " ").trim();
}

function getPromptFingerprint(payloadJson: unknown): string {
  const p = asRecord(payloadJson);
  const raw =
    (typeof p.audioScriptEn === "string" && p.audioScriptEn) ||
    (typeof p.passageEn === "string" && p.passageEn) ||
    (typeof p.questionEn === "string" && p.questionEn) ||
    (typeof p.question === "string" && p.question) ||
    (typeof p.promptEn === "string" && p.promptEn) ||
    (typeof p.aiOpeningEn === "string" && p.aiOpeningEn) ||
    (typeof p.viPrompt === "string" && p.viPrompt) ||
    "";
  return stripDebugPrefix(raw).toLowerCase().replace(/\s+/g, " ").trim();
}

function stripDebugPrefix(text: string): string {
  return text
    .replace(
      /^\[(?:A1|A2|B1|B2|C1|C2|SPEC-[A-Z-]+)[^\]]*(?:Practice|Exam)[^\]]*\]\s*/i,
      "",
    )
    .trim();
}

function sanitizeClientPayload(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (SECRET_PAYLOAD_KEYS.has(k)) continue;
    if (
      typeof v === "string" &&
      (k === "promptEn" ||
        k === "questionEn" ||
        k === "question" ||
        k === "aiOpeningEn")
    ) {
      out[k] = replaceConceptSlugs(stripDebugPrefix(v), "en");
    } else if (typeof v === "string" && (k === "promptVi" || k === "viPrompt")) {
      out[k] = replaceConceptSlugs(v, "vi");
    } else {
      out[k] = v;
    }
  }
  return out;
}

function toQuestionDto(
  item: CoachAssessmentItem,
  itemKey: string,
): CoachPlacementQuestionDto {
  return {
    itemKey,
    itemCode: item.code,
    skill: item.skill as CoachSkill,
    cefrLevel: item.cefrLevel,
    difficultyScore: item.difficultyScore,
    blockType: item.blockType,
    inputMode: inferInputMode(item),
    payload: sanitizeClientPayload(asRecord(item.payloadJson)),
  };
}

function toSessionDto(session: CoachSession): CoachSessionDto {
  const rawBlocks = Array.isArray(session.blocksJson)
    ? (session.blocksJson as unknown as StoredSessionBlock[])
    : [];
  const progressObj = asRecord(session.progressJson);
  const conceptBrief =
    progressObj._conceptBrief && typeof progressObj._conceptBrief === "object"
      ? (progressObj._conceptBrief as CoachConceptBriefDto)
      : null;
  const progressMap = progressObj as Record<string, StoredBlockProgress>;
  const hintMap = asRecord(session.serverHintCountsJson) as Record<string, number>;

  const blocks: CoachSessionBlockDto[] = rawBlocks.map((b) => {
    const p = progressMap[b.itemKey] ?? {};
    return {
      itemKey: b.itemKey,
      itemId: b.itemId,
      itemCode: b.itemCode,
      competencyCode: b.competencyCode,
      conceptCodes: b.conceptCodes,
      cefrLevel: b.cefrLevel,
      skill: b.skill,
      blockType: b.blockType,
      itemFamily: b.itemFamily,
      contextCategory: b.contextCategory,
      inputMode: b.inputMode,
      payload: sanitizeClientPayload(b.payload),
      serverHintsUsed: Number(hintMap[b.itemKey] ?? 0),
      completed: Boolean(p.completed),
      lastScore: typeof p.lastScore === "number" ? p.lastScore : null,
      gradingStatus: p.gradingStatus ?? null,
    };
  });

  return {
    id: session.id,
    idempotencyKey: session.idempotencyKey,
    lessonType: session.lessonType,
    status: session.status,
    primarySkill: session.primarySkill as CoachSkill,
    targetCompetencyCodes: session.targetCompetencyCodes,
    pendingGradeCount: session.pendingGradeCount,
    conceptBrief,
    blocks,
    version: session.version,
    completedAt: session.completedAt ? session.completedAt.toISOString() : null,
    createdAt: session.createdAt.toISOString(),
  };
}

@Injectable()
export class CoachService {
  private readonly logger = new Logger(CoachService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiGrader: CoachAiGraderService,
    private readonly masteryPersistence: CoachMasteryPersistenceService,
    private readonly jobsService: JobsService,
  ) {}

  // ==========================================================================
  // 1. PROFILE
  // ==========================================================================

  private async ensureProfile(userId: string): Promise<CoachProfile> {
    const existing = await this.prisma.coachProfile.findUnique({
      where: { userId },
    });
    if (existing) return existing;

    return this.prisma.coachProfile.create({
      data: {
        userId,
        mode: "FREE",
        goal: "general",
        goalStatus: "ACTIVE",
        hasMicrophone: true,
        assessedLevel: "PRE_A1",
        verifiedLevel: "PRE_A1",
        learningLevel: "A1",
        targetLevel: "A2",
        verificationStatus: "UNVERIFIED",
        curriculumCode: "cefr-core",
        curriculumVersion: "v1.0.0",
        policyVersion: COACH_POLICY_V1.policyVersion,
      },
    });
  }

  async getProfile(userId: string): Promise<CoachProfileDto> {
    const profile = await this.ensureProfile(userId);
    return toProfileDto(profile);
  }

  async updateProfile(
    userId: string,
    dto: UpdateCoachProfileDto,
  ): Promise<CoachProfileDto> {
    const existing = await this.ensureProfile(userId);
    if (
      dto.expectedVersion !== undefined &&
      dto.expectedVersion !== existing.version
    ) {
      throw new ConflictException(
        `CoachProfile version mismatch (expected ${dto.expectedVersion}, actual ${existing.version})`,
      );
    }

    const nextTarget = dto.targetLevel ?? existing.targetLevel;
    const nextGoalStatus =
      dto.goalStatus ??
      resolveGoalStatus({
        verifiedLevel: existing.verifiedLevel as AssessedCefrLevel,
        targetLevel: nextTarget,
        currentStatus: existing.goalStatus,
      }).goalStatus;

    const updated = await this.prisma.coachProfile.update({
      where: { userId },
      data: {
        mode: dto.mode ?? existing.mode,
        goal: dto.goal ?? existing.goal,
        goalStatus: nextGoalStatus,
        hasMicrophone: dto.hasMicrophone ?? existing.hasMicrophone,
        targetLevel: nextTarget,
        curriculumCode: dto.curriculumCode ?? existing.curriculumCode,
        version: { increment: 1 },
      },
    });
    return toProfileDto(updated);
  }

  // ==========================================================================
  // 2. ROADMAP & MASTERY GATE
  // ==========================================================================

  async getRoadmap(
    userId: string,
    curriculumCodeOverride?: string,
  ): Promise<CoachRoadmapResponseDto> {
    const profile = await this.ensureProfile(userId);
    const targetCurriculumCode = curriculumCodeOverride || profile.curriculumCode;
    const curriculum = await this.prisma.coachCurriculum.findFirst({
      where: { code: targetCurriculumCode, isActive: true },
      orderBy: { createdAt: "desc" },
      include: {
        competencies: {
          where: { reviewStatus: "ACTIVE" },
          orderBy: [{ cefrLevel: "asc" }, { orderIndex: "asc" }],
          include: {
            concepts: { include: { concept: { select: { code: true } } } },
            prerequisites: {
              include: { prerequisite: { select: { code: true } } },
            },
          },
        },
      },
    });

    if (!curriculum) {
      throw new NotFoundException("Active Coach curriculum not found. Run Coach seed first.");
    }

    const [masteries, dueReviewCount, activeMistakeCount, criticalRelapsedMistakeCount] =
      await Promise.all([
        this.prisma.coachUserMastery.findMany({ where: { userId } }),
        this.prisma.coachReviewSchedule.count({
          where: { userId, nextDueAt: { lte: new Date() } },
        }),
        this.prisma.coachConceptMistake.count({
          where: { userId, status: { in: ["NEW", "LEARNING", "REVIEWING", "RELAPSED"] } },
        }),
        this.prisma.coachConceptMistake.count({
          where: { userId, status: "RELAPSED" },
        }),
      ]);

    const masteryByCode = new Map(masteries.map((m) => [m.competencyCode, m]));

    const levelCompetencies =
      curriculum.trackType === "SPECIALIZED"
        ? curriculum.competencies
        : curriculum.competencies.filter(
            (c) => c.cefrLevel === profile.learningLevel,
          );

    const isSpecializedTrack = curriculum.trackType === "SPECIALIZED";
    const gateDecision = isSpecializedTrack
      ? (() => {
          const total = levelCompetencies.length;
          const weightedSum = levelCompetencies.reduce((acc, c) => {
            const st = masteryByCode.get(c.code)?.status;
            if (st === "MASTERED") return acc + 1;
            if (st === "PROVISIONAL_MASTERED") return acc + 0.5;
            return acc;
          }, 0);
          const ratio = total > 0 ? weightedSum / total : 0;
          const unlocked = total > 0 && ratio >= 0.8;
          return {
            unlocked,
            coreWeightedRatio: ratio,
            pendingVoiceCompetencyIds: [] as string[],
            blockingReasons: unlocked
              ? []
              : [
                  `Cần đạt tối thiểu 80% năng lực chuyên đề (hiện tại ${Math.round(ratio * 100)}%).`,
                ],
          };
        })()
      : evaluateMasteryGate(
          {
            competencies: levelCompetencies.map((c) => ({
              competencyId: c.code,
              skill: c.skill as CoachSkill,
              tier: c.tier as CompetencyTier,
              mastery: dbRowToMasteryState(masteryByCode.get(c.code) ?? null, c.code),
            })),
            criticalRelapsedMistakeCount,
            hasMicrophone: profile.hasMicrophone,
          },
          COACH_POLICY_V1,
        );

    const criticalComps = levelCompetencies.filter((c) => c.tier === "CRITICAL");
    const criticalMasteredCount = criticalComps.filter(
      (c) => masteryByCode.get(c.code)?.status === "MASTERED",
    ).length;

    const skillScoreTotals = new Map<CoachSkill, { sum: number; count: number }>();
    for (const c of levelCompetencies) {
      const m = masteryByCode.get(c.code);
      const cur = skillScoreTotals.get(c.skill as CoachSkill) ?? { sum: 0, count: 0 };
      cur.sum += m?.masteryScore ?? 0;
      cur.count += 1;
      skillScoreTotals.set(c.skill as CoachSkill, cur);
    }

    let weakestSkill: CoachSkill | null = null;
    let lowestAvg = 101;
    for (const [skill, stats] of skillScoreTotals.entries()) {
      const avg = stats.count ? stats.sum / stats.count : 0;
      if (avg < lowestAvg) {
        lowestAvg = avg;
        weakestSkill = skill;
      }
    }

    const learnerRank = CEFR_RANK[profile.learningLevel as AssessedCefrLevel] ?? 1;
    const compLevelByCode = new Map(
      curriculum.competencies.map((c) => [c.code, c.cefrLevel]),
    );

    const competenciesDto = curriculum.competencies.map((c) => {
      const m = masteryByCode.get(c.code);
      const prereqCodes = c.prerequisites.map((p) => p.prerequisite.code);
      const unlocked =
        Boolean(m && m.status !== "NOT_STARTED") ||
        prereqCodes.every((code) => {
          const prereqLvl = compLevelByCode.get(code);
          if (
            prereqLvl &&
            (CEFR_RANK[prereqLvl as AssessedCefrLevel] ?? 1) < learnerRank
          ) {
            return true;
          }
          const pm = masteryByCode.get(code);
          return (
            pm?.status === "MASTERED" || pm?.status === "PROVISIONAL_MASTERED"
          );
        });
      return {
        code: c.code,
        cefrLevel: c.cefrLevel,
        skill: c.skill as CoachSkill,
        tier: c.tier,
        canDoEn: c.canDoEn,
        canDoVi: c.canDoVi,
        orderIndex: c.orderIndex,
        prerequisiteCodes: prereqCodes,
        conceptCodes: c.concepts.map((cc) => cc.concept.code),
        status: m?.status ?? "NOT_STARTED",
        masteryScore: m?.masteryScore ?? 0,
        assessmentConfidence: m?.assessmentConfidence ?? 0,
        remainingContextsForMastered: m?.remainingContextsForMastered ?? 3,
        unlocked,
      };
    });

    const supportedLevels = Array.from(
      new Set(curriculum.competencies.map((c) => c.cefrLevel)),
    );

    return {
      profile: toProfileDto(profile),
      curriculumCode: curriculum.code,
      curriculumVersion: curriculum.version,
      supportedLevels: supportedLevels.length > 0 ? supportedLevels : ["A1", "A2"],
      masteryGate: {
        level: profile.learningLevel,
        readyForLevelUpExam: gateDecision.unlocked,
        weightedCoveragePct: Math.round(gateDecision.coreWeightedRatio * 100),
        criticalMasteredCount,
        criticalTotalCount: criticalComps.length,
        weakestSkill,
        blockingReasonsVi: gateDecision.blockingReasons,
      },
      dueReviewCount,
      activeMistakeCount,
      pendingVoiceCompetencyCodes: gateDecision.pendingVoiceCompetencyIds,
      competencies: competenciesDto,
    };
  }

  // ==========================================================================
  // 3. ADAPTIVE PLACEMENT (Option A No-Mic Supported)
  // ==========================================================================

  async startPlacement(
    userId: string,
    dto: StartCoachPlacementDto,
  ): Promise<CoachPlacementSessionDto> {
    const profile = await this.ensureProfile(userId);
    const idempotencyKey =
      dto.idempotencyKey ?? `placement:${userId}:${randomUUID()}`;

    const existing = await this.prisma.coachExam.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw new ForbiddenException("Exam does not belong to current user");
      }
      return this.buildPlacementSessionDto(existing);
    }

    await this.prisma.coachProfile.update({
      where: { userId },
      data: {
        hasMicrophone: dto.hasMicrophone,
        targetLevel: dto.targetLevel,
        goal: dto.goal,
        version: { increment: 1 },
      },
    });

    const allProbes = await this.prisma.coachAssessmentItem.findMany({
      where: {
        bankPool: "ASSESSMENT_EXAM",
        reviewStatus: "ACTIVE",
        isActive: true,
        ...(dto.hasMicrophone ? {} : { skill: { not: "speaking" } }),
      },
      orderBy: [{ difficultyScore: "asc" }, { code: "asc" }],
      take: 200,
    });

    if (allProbes.length === 0) {
      throw new NotFoundException("Placement assessment bank is empty");
    }

    // Stratified selection across ALL skills & difficulty tiers (A1..C2) so the adaptive staircase can climb from PRE_A1 to C2
    const stratified: CoachAssessmentItem[] = [];
    for (const skill of ALL_SKILLS) {
      if (!dto.hasMicrophone && skill === "speaking") continue;
      const bySkill = allProbes.filter((p) => p.skill === skill);
      const byLevel = new Map<string, CoachAssessmentItem[]>();
      for (const item of bySkill) {
        const arr = byLevel.get(item.cefrLevel) ?? [];
        arr.push(item);
        byLevel.set(item.cefrLevel, arr);
      }
      // Round-robin across CEFR levels so every level (A1..C2) is represented for adaptive staircase
      let added = 0;
      let round = 0;
      while (added < 12) {
        let progressed = false;
        for (const lvl of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
          const bucket = byLevel.get(lvl);
          if (bucket && bucket[round]) {
            stratified.push(bucket[round]!);
            added += 1;
            progressed = true;
            if (added >= 12) break;
          }
        }
        if (!progressed) break;
        round += 1;
      }
    }

    const candidates = stratified.map((p, idx) => ({
      itemKey: `pl-${idx + 1}`,
      itemCode: p.code,
      skill: p.skill as CoachSkill,
      cefrLevel: p.cefrLevel,
      difficultyScore: p.difficultyScore,
      blockType: p.blockType,
      inputMode: inferInputMode(p),
      payload: asRecord(p.payloadJson),
    }));
    const initialSkillStates: Record<CoachSkill, PlacementSkillState> = {
      listening: createInitialPlacementSkillState("listening", dto.hasMicrophone),
      reading: createInitialPlacementSkillState("reading", dto.hasMicrophone),
      grammarVocab: createInitialPlacementSkillState("grammarVocab", dto.hasMicrophone),
      writing: createInitialPlacementSkillState("writing", dto.hasMicrophone),
      speaking: createInitialPlacementSkillState("speaking", dto.hasMicrophone),
    };

    const exam = await this.prisma.coachExam.create({
      data: {
        userId,
        idempotencyKey,
        examType: "PLACEMENT",
        targetLevel: dto.targetLevel,
        status: "IN_PROGRESS",
        blueprintVersion: "placement-adaptive-v1.0",
        rubricVersion: "cefr-rubric-v1.0",
        policyVersion: COACH_POLICY_V1.policyVersion,
        curriculumVersion: profile.curriculumVersion,
        hasMicrophone: dto.hasMicrophone,
        itemsJson: candidates as unknown as Prisma.InputJsonValue,
        answersJson: {
          answered: {},
          skillStates: initialSkillStates,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    return this.buildPlacementSessionDto(exam);
  }

  async submitPlacementAnswer(
    userId: string,
    examId: string,
    dto: SubmitCoachPlacementAnswerDto,
  ): Promise<CoachPlacementAnswerResponseDto> {
    const exam = await this.prisma.coachExam.findFirst({
      where: { id: examId, userId, examType: "PLACEMENT" },
    });
    if (!exam) {
      throw new NotFoundException("Placement exam not found");
    }
    if (exam.status === "COMPLETED") {
      throw new BadRequestException("Placement exam is already completed");
    }

    const items = (Array.isArray(exam.itemsJson)
      ? exam.itemsJson
      : []) as unknown as CoachPlacementQuestionDto[];
    const item = items.find((i) => i.itemKey === dto.itemKey);
    if (!item) {
      throw new NotFoundException(`Placement item ${dto.itemKey} not found`);
    }

    const stateBlob = asRecord(exam.answersJson);
    const answeredMap = asRecord(stateBlob.answered);
    const skillStates = asRecord(stateBlob.skillStates) as Record<
      string,
      PlacementSkillState
    >;

    // Idempotent check
    const existingAttempt = await this.prisma.coachAttemptLog.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existingAttempt) {
      if (existingAttempt.userId !== userId) {
        throw new ForbiddenException("Attempt does not belong to current user");
      }
      const sessionView = this.buildPlacementSessionDto(exam);
      const st = skillStates[item.skill];
      return {
        examId: exam.id,
        itemKey: item.itemKey,
        score: existingAttempt.rawScore ?? 0,
        passed: (existingAttempt.rawScore ?? 0) >= 65,
        estimatedTheta: st?.theta ?? 1.5,
        answeredCount: sessionView.answeredCount,
        canComplete: sessionView.canComplete,
        nextQuestion: sessionView.nextQuestion,
      };
    }

    let grade: Awaited<ReturnType<CoachAiGraderService["gradeAttempt"]>>;
    try {
      grade = await this.aiGrader.gradeAttempt({
        userId,
        cefrLevel: item.cefrLevel,
        skill: item.skill,
        inputMode: dto.inputMode,
        blockType: item.blockType,
        payload: item.payload,
        answerText: dto.answerText,
        selectedIndex: dto.selectedIndex,
        sttWordCount: dto.sttWordCount,
        audioDurationSec: dto.audioDurationSec,
      });
    } catch (err) {
      this.logger.warn(
        `Placement grading fallback for exam=${exam.id} item=${item.itemKey}: ${err instanceof Error ? err.message : String(err)}`,
      );
      const words = (dto.answerText ?? "")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
      const fallbackScore = words >= 12 ? 72 : words >= 5 ? 58 : 0;
      grade = {
        rawScore: fallbackScore,
        passed: fallbackScore >= 65,
        majorErrorCount: fallbackScore >= 65 ? 0 : 1,
        conceptIds: [],
        explanationVi:
          "Hệ thống AI tạm bận nên đã ghi nhận kết quả ước lượng để không gián đoạn bài đánh giá của bạn.",
        gradingConfidence: 0.65,
        graderModel: "heuristic-fallback",
        rubricVersion: "fallback-v1",
      };
    }

    const prevState =
      skillStates[item.skill] ??
      createInitialPlacementSkillState(item.skill, exam.hasMicrophone);
    const nextSkillState = recordPlacementAnswer(
      prevState,
      {
        item: {
          id: item.itemKey,
          skill: item.skill,
          difficultyScore: item.difficultyScore,
          isCurated: true,
          isOpenEnded: item.inputMode !== "CHOICE",
        },
        rawScore: grade.rawScore,
      },
      COACH_POLICY_V1,
    );

    skillStates[item.skill] = nextSkillState;
    answeredMap[item.itemKey] = {
      score: grade.rawScore,
      passed: grade.passed,
      skill: item.skill,
    };

    const updatedExam = await this.prisma.$transaction(async (tx) => {
      await tx.coachAttemptLog.create({
        data: {
          userId,
          examId: exam.id,
          idempotencyKey: dto.idempotencyKey,
          itemKey: item.itemKey,
          competencyCode: `placement:${item.skill}`,
          skill: item.skill,
          evidenceType: "PLACEMENT",
          inputMode: dto.inputMode,
          gradingStatus: "GRADED",
          gradingConfidence: grade.gradingConfidence,
          rawScore: grade.rawScore,
          effectiveScore: grade.rawScore,
          serverHintsUsed: 0,
          serverAttemptNo: 1,
          itemDifficultyLevel: item.cefrLevel,
          competencyLevel: item.cefrLevel,
          contextSignatureJson: {
            itemFamily: item.blockType,
            contextCategory: "placement",
            lexemes: extractContentLexemes(dto.answerText ?? item.itemCode),
            contextHash: item.itemCode,
            seenAt: new Date().toISOString(),
          } as unknown as Prisma.InputJsonValue,
          answerPayloadJson: {
            answerText: dto.answerText ?? null,
            selectedIndex: dto.selectedIndex ?? null,
          } as unknown as Prisma.InputJsonValue,
          rubricVersion: grade.rubricVersion,
          graderModel: grade.graderModel,
          feedbackJson: {
            explanationVi: grade.explanationVi,
            conceptIds: grade.conceptIds,
          } as unknown as Prisma.InputJsonValue,
        },
      });

      return tx.coachExam.update({
        where: { id: exam.id },
        data: {
          answersJson: {
            answered: answeredMap,
            skillStates,
          } as unknown as Prisma.InputJsonValue,
          version: { increment: 1 },
        },
      });
    });

    const sessionView = this.buildPlacementSessionDto(updatedExam);
    return {
      examId: updatedExam.id,
      itemKey: item.itemKey,
      score: grade.rawScore,
      passed: grade.passed,
      estimatedTheta: nextSkillState.theta,
      answeredCount: sessionView.answeredCount,
      canComplete: sessionView.canComplete,
      nextQuestion: sessionView.nextQuestion,
    };
  }

  async completePlacement(
    userId: string,
    examId: string,
  ): Promise<CompleteCoachPlacementResponseDto> {
    const exam = await this.prisma.coachExam.findFirst({
      where: { id: examId, userId, examType: "PLACEMENT" },
    });
    if (!exam) {
      throw new NotFoundException("Placement exam not found");
    }

    const stateBlob = asRecord(exam.answersJson);
    const skillStates = asRecord(stateBlob.skillStates) as Record<
      string,
      PlacementSkillState
    >;

    const fullStates: Record<CoachSkill, PlacementSkillState> = {
      listening:
        skillStates.listening ??
        createInitialPlacementSkillState("listening", exam.hasMicrophone),
      reading:
        skillStates.reading ??
        createInitialPlacementSkillState("reading", exam.hasMicrophone),
      grammarVocab:
        skillStates.grammarVocab ??
        createInitialPlacementSkillState("grammarVocab", exam.hasMicrophone),
      writing:
        skillStates.writing ??
        createInitialPlacementSkillState("writing", exam.hasMicrophone),
      speaking:
        skillStates.speaking ??
        createInitialPlacementSkillState("speaking", exam.hasMicrophone),
    };
    const skillStateList = Object.values(fullStates);
    const summary = finalizePlacementSummary(
      fullStates,
      ["A1", "A2", "B1", "B2", "C1", "C2"],
      COACH_POLICY_V1,
    );

    const learningLevel = resolveLearningLevel(summary.verifiedLevel);
    const nextTargetLevel: CefrLevel =
      (CEFR_RANK[learningLevel as AssessedCefrLevel] ?? 1) >
      (CEFR_RANK[exam.targetLevel as AssessedCefrLevel] ?? 1)
        ? learningLevel
        : exam.targetLevel;
    const nextGoalStatus = resolveGoalStatus({
      verifiedLevel: summary.verifiedLevel as AssessedCefrLevel,
      targetLevel: nextTargetLevel,
      currentStatus: "ACTIVE",
    }).goalStatus;

    let pendingVoiceCompetencyCodes: string[] = [];
    if (!exam.hasMicrophone) {
      const speakingAtLevel = await this.prisma.coachCurriculum
        .findFirst({
          where: { code: "cefr-core", isActive: true },
          include: {
            competencies: {
              where: {
                reviewStatus: "ACTIVE",
                cefrLevel: learningLevel,
                skill: "speaking",
              },
              orderBy: { orderIndex: "asc" },
              take: 2,
            },
          },
        })
        .catch(() => null);
      pendingVoiceCompetencyCodes =
        speakingAtLevel && speakingAtLevel.competencies.length > 0
          ? speakingAtLevel.competencies.map((c) => c.code)
          : [`cefr:${learningLevel.toLowerCase()}-sp-core`];
    }
    const avgTheta =
      skillStateList.reduce((s, st) => s + st.theta, 0) /
      Math.max(1, skillStateList.length);

    await this.prisma.$transaction(async (tx) => {
      await tx.coachExam.update({
        where: { id: exam.id },
        data: {
          status: "COMPLETED",
          verificationStatus: summary.verificationStatus,
          overallScore: Math.min(100, Math.round(avgTheta * 20)),
          passed: true,
          skillResultsJson: summary.skillLevels as unknown as Prisma.InputJsonValue,
          submittedAt: new Date(),
          version: { increment: 1 },
        },
      });

      await tx.coachProfile.update({
        where: { userId },
        data: {
          assessedLevel: summary.assessedLevel,
          verifiedLevel: summary.verifiedLevel,
          learningLevel,
          targetLevel: nextTargetLevel,
          goalStatus: nextGoalStatus,
          verificationStatus: summary.verificationStatus,
          skillProfilesJson: {
            placementCompleted: true,
            placementCompletedAt: new Date().toISOString(),
            skillLevels: summary.skillLevels,
            skillScores: Object.fromEntries(
              skillStateList.map((s) => [
                s.skill,
                Math.min(100, Math.round(s.theta * 20)),
              ]),
            ),
            pendingVoiceCompetencyCodes,
          } as unknown as Prisma.InputJsonValue,
          version: { increment: 1 },
        },
      });
    });

    return {
      examId: exam.id,
      assessedLevel: summary.assessedLevel,
      verifiedLevel: summary.verifiedLevel,
      learningLevel,
      verificationStatus: summary.verificationStatus,
      pendingVoiceCompetencyCodes,
      skillProfiles: summary.skillLevels as unknown as Record<string, unknown>,
      summaryVi: exam.hasMicrophone
        ? `Đánh giá đầu vào hoàn tất! Trình độ ước lượng: ${summary.assessedLevel}, lộ trình bắt đầu tại ${learningLevel}.`
        : `Đánh giá đầu vào hoàn tất (chế độ không micro — xác thực một phần). Lộ trình bắt đầu tại ${learningLevel}; bạn có thể bổ sung phần Nói bất cứ lúc nào.`,
    };
  }

  private buildPlacementSessionDto(exam: CoachExam): CoachPlacementSessionDto {
    const items = (Array.isArray(exam.itemsJson)
      ? exam.itemsJson
      : []) as unknown as CoachPlacementQuestionDto[];
    const stateBlob = asRecord(exam.answersJson);
    const answeredMap = asRecord(stateBlob.answered);
    const skillStates = asRecord(stateBlob.skillStates) as Record<
      string,
      PlacementSkillState
    >;

    const answeredKeys = new Set(Object.keys(answeredMap));
    const answeredCount = answeredKeys.size;
    // Match COACH_POLICY_V1.placement: 4 closed per skill (grammarVocab/listening/reading) + 2 open per skill (writing/speaking)
    const activeSkills = ALL_SKILLS.filter(
      (sk) => exam.hasMicrophone || sk !== "speaking",
    );
    const minItems = activeSkills.reduce((sum, sk) => {
      const targetForSkill =
        sk === "writing" || sk === "speaking"
          ? COACH_POLICY_V1.placement.minOpenItemsPerSkill
          : COACH_POLICY_V1.placement.minClosedItemsPerSkill;
      const avail = items.filter((i) => i.skill === sk).length;
      return sum + Math.min(targetForSkill, avail);
    }, 0);

    let nextQuestion: CoachPlacementQuestionDto | null = null;
    for (const skill of activeSkills) {
      const st =
        skillStates[skill] ??
        createInitialPlacementSkillState(skill, exam.hasMicrophone);
      const requiredForSkill =
        skill === "writing" || skill === "speaking"
          ? COACH_POLICY_V1.placement.minOpenItemsPerSkill
          : COACH_POLICY_V1.placement.minClosedItemsPerSkill;

      const skillCandidates: PlacementItemCandidate[] = items
        .filter((i) => i.skill === skill && !answeredKeys.has(i.itemKey))
        .map((i) => ({
          id: i.itemKey,
          skill: i.skill,
          difficultyScore: i.difficultyScore,
          isCurated: true,
          isOpenEnded: i.inputMode !== "CHOICE",
        }));

      if (st.responses.length < requiredForSkill && skillCandidates.length > 0) {
        const picked = selectNextPlacementItem(st, skillCandidates);
        if (picked) {
          const rawNext = items.find((i) => i.itemKey === picked.id) ?? null;
          nextQuestion = rawNext
            ? { ...rawNext, payload: sanitizeClientPayload(rawNext.payload) }
            : null;
          if (nextQuestion) break;
        }
      }
    }

    return {
      examId: exam.id,
      status: exam.status,
      hasMicrophone: exam.hasMicrophone,
      answeredCount,
      minimumRequiredItems: minItems,
      nextQuestion,
      canComplete: answeredCount >= minItems || nextQuestion === null,
    };
  }

  // ==========================================================================
  // 4. ADAPTIVE SESSIONS (Server-Trust Hint + Submit + COMPLETED_PENDING_GRADE)
  // ==========================================================================

  async createNextSession(
    userId: string,
    dto: CreateCoachSessionDto = {},
  ): Promise<CoachSessionDto> {
    const profile = await this.ensureProfile(userId);
    const idempotencyKey =
      dto.idempotencyKey ?? `session:${userId}:${randomUUID()}`;

    const existing = await this.prisma.coachSession.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw new ForbiddenException("Session does not belong to current user");
      }
      return toSessionDto(existing);
    }

    const curriculum = await this.prisma.coachCurriculum.findFirst({
      where: { code: profile.curriculumCode, isActive: true },
      orderBy: { createdAt: "desc" },
      include: {
        competencies: {
          where: {
            reviewStatus: "ACTIVE",
          },
          orderBy: { orderIndex: "asc" },
          include: {
            prerequisites: {
              include: { prerequisite: { select: { code: true } } },
            },
          },
        },
      },
    });

    if (!curriculum || curriculum.competencies.length === 0) {
      throw new NotFoundException(
        `No active competencies found for curriculum ${profile.curriculumCode}`,
      );
    }

    const activeCompetencies =
      curriculum.trackType === "SPECIALIZED"
        ? curriculum.competencies
        : curriculum.competencies.filter(
            (c) => c.cefrLevel === profile.learningLevel,
          );
    const scopedCompetencies =
      activeCompetencies.length > 0
        ? activeCompetencies
        : curriculum.competencies;

    const vocabDelegate = (
      this.prisma as unknown as {
        userVocabulary?: { count?: (args: unknown) => Promise<number> };
      }
    ).userVocabulary;

    const [
      masteries,
      recentSessions,
      dueReviewCount,
      dueVocabCount,
      relapsedConceptCount,
      latestFailedExam,
    ] = await Promise.all([
      this.prisma.coachUserMastery.findMany({ where: { userId } }),
      this.prisma.coachSession.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      this.prisma.coachReviewSchedule.count({
        where: { userId, nextDueAt: { lte: new Date() } },
      }),
      vocabDelegate?.count
        ? vocabDelegate
            .count({ where: { userId, nextReviewAt: { lte: new Date() } } })
            .catch(() => 0)
        : Promise.resolve(0),
      this.prisma.coachConceptMistake.count({
        where: { userId, status: "RELAPSED" },
      }),
      this.prisma.coachExam.findFirst({
        where: { userId, examType: "LEVEL_UP", remedialRequired: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const masteryByCode = new Map(masteries.map((m) => [m.competencyCode, m]));
    const learnerRank = CEFR_RANK[profile.learningLevel as AssessedCefrLevel] ?? 1;
    const compLevelByCode = new Map(
      curriculum.competencies.map((c) => [c.code, c.cefrLevel]),
    );
    const nowMs = Date.now();
    const snapshots: SelectorCompetencySnapshot[] = scopedCompetencies.map(
      (c) => {
        const m = masteryByCode.get(c.code);
        const prereqs = c.prerequisites.map((p) => p.prerequisite.code);
        const unmetPrerequisiteCount = prereqs.filter((code) => {
          const prereqLvl = compLevelByCode.get(code);
          if (
            prereqLvl &&
            (CEFR_RANK[prereqLvl as AssessedCefrLevel] ?? 1) < learnerRank
          ) {
            return false;
          }
          const pm = masteryByCode.get(code);
          return (
            pm?.status !== "MASTERED" && pm?.status !== "PROVISIONAL_MASTERED"
          );
        }).length;
        const daysSinceLastPracticed = m?.lastAssessedAt
          ? Math.max(
              0,
              Math.floor(
                (nowMs - m.lastAssessedAt.getTime()) / (24 * 60 * 60 * 1000),
              ),
            )
          : 999;
        return {
          code: c.code,
          skill: c.skill as CoachSkill,
          tier: c.tier as CompetencyTier,
          status: (m?.status ?? "NOT_STARTED") as SelectorCompetencySnapshot["status"],
          masteryScore: m?.masteryScore ?? 0,
          // Properly scaled 0..100 (matches adaptive-selector.ts threshold < 55)
          retentionScore: m ? Math.round(Math.min(1, m.assessmentConfidence) * 100) : 0,
          orderIndex: c.orderIndex,
          daysSinceLastPracticed,
          unmetPrerequisiteCount,
          remainingContextsForMastered: m?.remainingContextsForMastered ?? 3,
        };
      },
    );

    const skillProfiles = asRecord(profile.skillProfilesJson);
    const rawSkillLevels = asRecord(skillProfiles.skillLevels);
    const rawSkillScores = asRecord(skillProfiles.skillScores);

    const skillLevels = Object.fromEntries(
      ALL_SKILLS.map((s) => [
        s,
        (rawSkillLevels[s] as SkillLevelValue | undefined) ?? "UNASSESSED",
      ]),
    ) as Record<CoachSkill, SkillLevelValue>;

    const skillScores = Object.fromEntries(
      ALL_SKILLS.map((s) => [s, Number(rawSkillScores[s] ?? 50)]),
    ) as Record<CoachSkill, number>;

    let consecutiveHighScoreSessions = 0;
    for (const s of recentSessions) {
      if (s.status !== "COMPLETED") break;
      const prog = asRecord(s.progressJson) as Record<string, StoredBlockProgress>;
      const scores = Object.values(prog)
        .map((p) => p?.lastScore)
        .filter((v): v is number => typeof v === "number");
      if (scores.length === 0) break;
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      if (avg >= 90) consecutiveHighScoreSessions += 1;
      else break;
    }

    const rec = selectNextAdaptiveLesson(
      {
        remedialRequired: Boolean(latestFailedExam?.remedialRequired),
        remedialCompetencyCodes: latestFailedExam?.remedialCompetencyCodes ?? [],
        relapsedConceptCount,
        dueReviewCount,
        dueVocabCount,
        competencies: snapshots,
        skillLevels,
        skillScores,
        recentLessonTypes: recentSessions.map((s) => s.lessonType as LessonType),
        recentSkillsPracticed: recentSessions.map(
          (s) => s.primarySkill as CoachSkill,
        ),
        consecutiveHighScoreSessions,
        hasMicrophone: profile.hasMicrophone,
        userRequestedType: dto.preferredLessonType,
      },
      COACH_POLICY_V1,
    );

    const targetCodes = dto.focusCompetencyCode
      ? [dto.focusCompetencyCode]
      : rec.targetCompetencyCodes.length > 0
        ? rec.targetCompetencyCodes
        : [scopedCompetencies[0]!.code];

    // Pull strictly from PRACTICE pool (NEVER ASSESSMENT_EXAM!)
    const practiceItems = await this.prisma.coachAssessmentItem.findMany({
      where: {
        bankPool: "PRACTICE",
        reviewStatus: "ACTIVE",
        isActive: true,
        competencyCode: { in: targetCodes },
      },
      orderBy: [{ isCurated: "desc" }, { difficultyScore: "asc" }],
      take: 24,
    });

    if (practiceItems.length === 0) {
      throw new NotFoundException(
        `No active PRACTICE items found for competencies: ${targetCodes.join(", ")}`,
      );
    }

    // Prioritize unseen contextHash to guarantee anti-exhaustion novelty
    const seenHashes = new Set<string>();
    for (const code of targetCodes) {
      const m = masteryByCode.get(code);
      if (m && Array.isArray(m.seenContextsJson)) {
        for (const ctx of m.seenContextsJson as Array<{ contextHash?: string }>) {
          if (ctx?.contextHash) seenHashes.add(ctx.contextHash);
        }
      }
    }

    const sortedItems = [...practiceItems].sort((a, b) => {
      const aSeen = seenHashes.has(a.contextHash) ? 1 : 0;
      const bSeen = seenHashes.has(b.contextHash) ? 1 : 0;
      return aSeen - bSeen;
    });

    const dedupedItems: typeof sortedItems = [];
    const seenPromptPrints = new Set<string>();
    for (const item of sortedItems) {
      const fp = getPromptFingerprint(item.payloadJson);
      if (fp && seenPromptPrints.has(fp)) continue;
      if (fp) seenPromptPrints.add(fp);
      dedupedItems.push(item);
      if (dedupedItems.length >= 4) break;
    }

    const selectedBlocks: StoredSessionBlock[] = dedupedItems.map((item, idx) => ({
        itemKey: `blk-${idx + 1}`,
        itemId: item.id,
        itemCode: item.code,
        competencyCode: item.competencyCode,
        conceptCodes: item.conceptCodes,
        cefrLevel: item.cefrLevel,
        skill: item.skill as CoachSkill,
        blockType: item.blockType,
        itemFamily: item.itemFamily,
        contextCategory: item.contextCategory,
        contextHash: item.contextHash,
        inputMode: inferInputMode(item),
        payload: asRecord(item.payloadJson),
      }));

    // Build CONCEPT_BRIEF teaching card from CoachConcept + CoachCompetency.teachingNotesVi
    let conceptBrief: CoachConceptBriefDto | null = null;
    const primaryComp = curriculum.competencies.find(
      (c) => c.code === targetCodes[0],
    );
    const primaryConceptCode = selectedBlocks[0]?.conceptCodes[0];
    const conceptDelegate = (
      this.prisma as unknown as {
        coachConcept?: {
          findUnique?: (args: { where: { code: string } }) => Promise<{
            titleVi: string;
            titleEn: string;
            explanationVi: string;
            examplesJson: unknown;
            commonMistakesJson: unknown;
          } | null>;
        };
      }
    ).coachConcept;

    if (primaryConceptCode && conceptDelegate?.findUnique) {
      const conceptRow = await conceptDelegate
        .findUnique({ where: { code: primaryConceptCode } })
        .catch(() => null);
      if (conceptRow) {
        const firstBlock = selectedBlocks[0];
        const notesMatchFirstBlock =
          primaryComp &&
          firstBlock &&
          primaryComp.code === firstBlock.competencyCode &&
          primaryComp.skill === firstBlock.skill;
        conceptBrief = {
          titleVi: conceptRow.titleVi,
          titleEn: conceptRow.titleEn,
          explanationVi: conceptRow.explanationVi,
          teachingNotesVi: notesMatchFirstBlock
            ? (primaryComp?.teachingNotesVi ?? null)
            : null,
          examples: Array.isArray(conceptRow.examplesJson)
            ? (conceptRow.examplesJson as Array<{ en: string; vi: string }>).slice(0, 3)
            : [],
          commonMistakes: Array.isArray(conceptRow.commonMistakesJson)
            ? (
                conceptRow.commonMistakesJson as Array<{
                  wrongEn: string;
                  rightEn: string;
                  whyVi: string;
                }>
              ).slice(0, 2)
            : [],
        };
      }
    }

    const session = await this.prisma.coachSession.create({
      data: {
        userId,
        idempotencyKey,
        lessonType: rec.lessonType,
        status: "IN_PROGRESS",
        primarySkill: dto.preferredSkill ?? rec.primarySkill,
        targetCompetencyCodes: targetCodes,
        blocksJson: selectedBlocks as unknown as Prisma.InputJsonValue,
        progressJson: (conceptBrief
          ? { _conceptBrief: conceptBrief }
          : {}) as unknown as Prisma.InputJsonValue,
        serverHintCountsJson: {} as Prisma.InputJsonValue,
        pendingGradeCount: 0,
        contentVersion: "v1.1.0",
        curriculumVersion: profile.curriculumVersion,
        policyVersion: COACH_POLICY_V1.policyVersion,
      },
    });

    return toSessionDto(session);
  }

  async getActiveSession(userId: string): Promise<CoachSessionDto | null> {
    // Only resume if the learner's MOST RECENT session is still IN_PROGRESS
    // (prevents older abandoned sessions from reappearing after completing a newer lesson).
    const latest = await this.prisma.coachSession.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    if (!latest || latest.status !== "IN_PROGRESS") {
      return null;
    }
    return toSessionDto(latest);
  }

  async getSession(userId: string, sessionId: string): Promise<CoachSessionDto> {
    const session = await this.prisma.coachSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) {
      throw new NotFoundException("Coach session not found");
    }
    return toSessionDto(session);
  }

  /**
   * SERVER-TRUST HINT ENDPOINT:
   * Atomically increments serverHintCountsJson[itemKey] on the server with optimistic lock
   * so client can never spoof hintsUsed=0 to bypass Guided Cap (70) or SOLUTION_VIEWED skip.
   */
  async requestHint(
    userId: string,
    sessionId: string,
    dto: RequestCoachHintDto,
  ): Promise<CoachHintResponseDto> {
    const session = await this.prisma.coachSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) {
      throw new NotFoundException("Coach session not found");
    }

    const blocks = (Array.isArray(session.blocksJson)
      ? session.blocksJson
      : []) as unknown as StoredSessionBlock[];
    const block = blocks.find((b) => b.itemKey === dto.itemKey);
    if (!block) {
      throw new NotFoundException(`Block ${dto.itemKey} not found in session`);
    }

    const hintCounts = {
      ...(asRecord(session.serverHintCountsJson) as Record<string, number>),
    };
    const nextHints = Number(hintCounts[dto.itemKey] ?? 0) + 1;
    hintCounts[dto.itemKey] = nextHints;

    const updated = await this.prisma.coachSession.updateMany({
      where: { id: session.id, version: session.version },
      data: {
        serverHintCountsJson: hintCounts as unknown as Prisma.InputJsonValue,
        version: { increment: 1 },
      },
    });
    if (updated.count === 0) {
      throw new ConflictException("Concurrent session update; please retry hint.");
    }

    const hintTier = Math.min(3, nextHints);
    const rawHints = Array.isArray(block.payload.hints)
      ? block.payload.hints
      : Array.isArray(block.payload.hintsVi)
        ? block.payload.hintsVi
        : [];
    const payloadHints = rawHints.filter(
      (x): x is string => typeof x === "string",
    );
    const sampleAnswer =
      typeof block.payload.sampleAnswerEn === "string"
        ? block.payload.sampleAnswerEn
        : typeof block.payload.expectedAnswer === "string"
          ? block.payload.expectedAnswer
          : null;

    let hintTextVi = payloadHints[hintTier - 1];
    if (!hintTextVi) {
      if (hintTier === 1) {
        hintTextVi =
          "Gợi ý 1: Chú ý thì động từ, chủ ngữ số ít/số nhiều và từ khóa thời gian trong câu.";
      } else if (hintTier === 2) {
        hintTextVi =
          typeof block.payload.explanationVi === "string"
            ? `Gợi ý 2: ${block.payload.explanationVi}`
            : "Gợi ý 2: Giữ cấu trúc câu ngắn gọn theo trật tự Chủ ngữ + Động từ + Tân ngữ.";
      } else {
        hintTextVi = sampleAnswer
          ? `Đáp án mẫu (Gợi ý 3): ${sampleAnswer}`
          : "Gợi ý 3: Bạn đã mở toàn bộ gợi ý — hãy tự viết lại câu hoàn chỉnh để luyện tập.";
      }
    }

    return {
      sessionId: session.id,
      itemKey: dto.itemKey,
      hintTier,
      serverHintsUsed: nextHints,
      hintTextVi: replaceConceptSlugs(hintTextVi, "vi"),
      guidedCapApplied: nextHints >= 1 && nextHints < 3,
      solutionViewed: nextHints >= 3,
    };
  }

  /**
   * Real-time 1-on-1 Tutor Q&A during a session block.
   */
  async askTutor(
    userId: string,
    sessionId: string,
    dto: AskCoachTutorDto,
  ): Promise<CoachTutorReplyDto> {
    const session = await this.prisma.coachSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) {
      throw new NotFoundException("Coach session not found");
    }

    const blocks = (Array.isArray(session.blocksJson)
      ? session.blocksJson
      : []) as unknown as StoredSessionBlock[];
    const block = blocks.find((b) => b.itemKey === dto.itemKey);
    if (!block) {
      throw new NotFoundException(`Block ${dto.itemKey} not found in session`);
    }

    const progressMap = asRecord(session.progressJson) as Record<
      string,
      StoredBlockProgress
    >;
    const alreadyAnswered = Boolean(progressMap[dto.itemKey]?.completed);

    const itemPrompt =
      (typeof block.payload.questionEn === "string" && block.payload.questionEn) ||
      (typeof block.payload.question === "string" && block.payload.question) ||
      (typeof block.payload.viPrompt === "string" && block.payload.viPrompt) ||
      (typeof block.payload.promptEn === "string" && block.payload.promptEn) ||
      (typeof block.payload.aiOpeningEn === "string" && block.payload.aiOpeningEn) ||
      block.itemCode;

    const activeMistakes = await this.prisma.coachConceptMistake.findMany({
      where: { userId },
      take: 5,
    });

    const replyVi = await this.aiGrader.answerTutorQuestion({
      userId,
      cefrLevel: block.cefrLevel,
      skill: block.skill,
      question: dto.question,
      itemPrompt: stripDebugPrefix(itemPrompt),
      explanationVi:
        alreadyAnswered && typeof block.payload.explanationVi === "string"
          ? block.payload.explanationVi
          : undefined,
      alreadyAnswered,
      lastLearnerAnswer: dto.lastAnswerText,
      history: dto.history,
      activeMistakeCodes: activeMistakes
        .filter((m) => m.status !== "MASTERED")
        .map((m) => m.conceptCode),
    });

    return {
      itemKey: dto.itemKey,
      replyVi,
    };
  }

  /**
   * SERVER-TRUST ATTEMPT SUBMISSION:
   * - Deduplicates by idempotencyKey
   * - Computes serverHintsUsed & serverAttemptNo strictly on server
   * - Grades deterministically or via Qualified Free AI ($0)
   * - On AI failure/quota 429: saves PENDING_GRADE + transitions session to COMPLETED_PENDING_GRADE + enqueues pg-boss retry
   */
  async submitAttempt(
    userId: string,
    sessionId: string,
    dto: SubmitCoachAttemptDto,
  ): Promise<CoachSubmitAttemptResponseDto> {
    const session = await this.prisma.coachSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) {
      throw new NotFoundException("Coach session not found");
    }

    // 1. Idempotency check
    const existingAttempt = await this.prisma.coachAttemptLog.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existingAttempt) {
      if (existingAttempt.userId !== userId) {
        throw new ForbiddenException("Attempt does not belong to current user");
      }
      const masteryRow = await this.prisma.coachUserMastery.findUnique({
        where: {
          userId_competencyCode: {
            userId,
            competencyCode: existingAttempt.competencyCode,
          },
        },
      });
      const fb = asRecord(existingAttempt.feedbackJson);
      return {
        attemptId: existingAttempt.id,
        sessionId: session.id,
        sessionStatus: session.status,
        itemKey: existingAttempt.itemKey,
        gradingStatus: existingAttempt.gradingStatus,
        serverHintsUsed: existingAttempt.serverHintsUsed,
        serverAttemptNo: existingAttempt.serverAttemptNo,
        rawScore: existingAttempt.rawScore,
        effectiveScore: existingAttempt.effectiveScore,
        passed:
          existingAttempt.effectiveScore !== null
            ? existingAttempt.effectiveScore >= 65
            : null,
        explanationVi:
          typeof fb.explanationVi === "string"
            ? fb.explanationVi
            : "Đã ghi nhận lần nộp trước đó.",
        conceptIds: Array.isArray(fb.conceptIds)
          ? (fb.conceptIds as string[])
          : [],
        teachingLoopAction: "NONE",
        masteryStatus: masteryRow?.status ?? "NOT_STARTED",
        masteryScore: masteryRow?.masteryScore ?? 0,
        deduplicated: true,
      };
    }

    const blocks = (Array.isArray(session.blocksJson)
      ? session.blocksJson
      : []) as unknown as StoredSessionBlock[];
    const block = blocks.find((b) => b.itemKey === dto.itemKey);
    if (!block) {
      throw new NotFoundException(`Block ${dto.itemKey} not found in session`);
    }

    const hintCounts = asRecord(session.serverHintCountsJson) as Record<
      string,
      number
    >;
    const serverHintsUsed = Number(hintCounts[dto.itemKey] ?? 0);
    const prevAttemptCount = await this.prisma.coachAttemptLog.count({
      where: { sessionId: session.id, itemKey: dto.itemKey },
    });
    const serverAttemptNo = prevAttemptCount + 1;

    const evidenceType: EvidenceType =
      session.lessonType === "REVIEW"
        ? "REVIEW_CHECK"
        : session.lessonType === "CHALLENGE"
          ? "CHALLENGE"
          : serverHintsUsed > 0
            ? "GUIDED_PRACTICE"
            : "INDEPENDENT_CHECK";

    const contextSignature = {
      itemFamily: block.itemFamily,
      contextCategory: block.contextCategory,
      lexemes: extractContentLexemes(`${block.itemCode} ${dto.answerText ?? ""}`),
      contextHash: block.contextHash,
      seenAt: new Date().toISOString(),
    };

    // 2. Attempt grading (gracefully degrade to PENDING_GRADE + pg-boss retry on AI outage)
    let gradeResult: Awaited<ReturnType<CoachAiGraderService["gradeAttempt"]>> | null =
      null;
    let gradingError: string | null = null;

    try {
      gradeResult = await this.aiGrader.gradeAttempt({
        userId,
        cefrLevel: block.cefrLevel,
        skill: block.skill,
        inputMode: dto.inputMode,
        blockType: block.blockType,
        payload: block.payload,
        conceptCodes: block.conceptCodes,
        answerText: dto.answerText,
        selectedIndex: dto.selectedIndex,
        sttWordCount: dto.sttWordCount,
        audioDurationSec: dto.audioDurationSec,
        hasWordTimestamps: dto.hasWordTimestamps,
      });
    } catch (err) {
      gradingError = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Coach AI grading failed for session=${session.id} item=${dto.itemKey}; queuing PENDING_GRADE retry: ${gradingError}`,
      );
    }

    const progressMap: Record<string, StoredBlockProgress> = {
      ...(asRecord(session.progressJson) as Record<string, StoredBlockProgress>),
    };

    // 3A. AI Quota / Provider Failure path -> COMPLETED_PENDING_GRADE + pg-boss retry
    if (!gradeResult) {
      const pendingAttempt = await this.prisma.coachAttemptLog.create({
        data: {
          userId,
          sessionId: session.id,
          assessmentItemId: block.itemId,
          idempotencyKey: dto.idempotencyKey,
          itemKey: dto.itemKey,
          competencyCode: block.competencyCode,
          skill: block.skill,
          evidenceType,
          inputMode: dto.inputMode,
          gradingStatus: "PENDING_GRADE",
          serverHintsUsed,
          serverAttemptNo,
          itemDifficultyLevel: block.cefrLevel,
          competencyLevel: block.cefrLevel,
          contextSignatureJson: contextSignature as unknown as Prisma.InputJsonValue,
          answerPayloadJson: {
            answerText: dto.answerText ?? null,
            selectedIndex: dto.selectedIndex ?? null,
            sttWordCount: dto.sttWordCount ?? null,
            audioDurationSec: dto.audioDurationSec ?? null,
            hasWordTimestamps: dto.hasWordTimestamps ?? false,
          } as unknown as Prisma.InputJsonValue,
          feedbackJson: {
            pendingReason: gradingError ?? "AI provider temporarily unavailable",
          } as unknown as Prisma.InputJsonValue,
        },
      });

      progressMap[dto.itemKey] = {
        ...(progressMap[dto.itemKey] ?? {}),
        completed: true,
        lastScore: null,
        gradingStatus: "PENDING_GRADE",
      };

      const allAnswered = blocks.every((b) => Boolean(progressMap[b.itemKey]?.completed));
      const nextPendingCount = session.pendingGradeCount + 1;
      const statusList = blocks
        .filter((b) => progressMap[b.itemKey]?.gradingStatus)
        .map((b) => progressMap[b.itemKey]!.gradingStatus!);
      const nextSessionStatus = allAnswered
        ? resolveSessionCompletionStatus(statusList).sessionStatus
        : "COMPLETED_PENDING_GRADE";

      await this.prisma.coachSession.update({
        where: { id: session.id },
        data: {
          status: nextSessionStatus,
          pendingGradeCount: nextPendingCount,
          progressJson: progressMap as unknown as Prisma.InputJsonValue,
          version: { increment: 1 },
        },
      });

      await this.jobsService.enqueueCoachGradeRetry({
        attemptLogId: pendingAttempt.id,
        sessionId: session.id,
        userId,
      });

      const masteryRow = await this.prisma.coachUserMastery.findUnique({
        where: {
          userId_competencyCode: {
            userId,
            competencyCode: block.competencyCode,
          },
        },
      });

      return {
        attemptId: pendingAttempt.id,
        sessionId: session.id,
        sessionStatus: nextSessionStatus,
        itemKey: dto.itemKey,
        gradingStatus: "PENDING_GRADE",
        serverHintsUsed,
        serverAttemptNo,
        rawScore: null,
        effectiveScore: null,
        passed: null,
        explanationVi:
          "Bài làm của bạn đã được lưu an toàn. Hệ thống AI đang quá tải tạm thời và sẽ tự động chấm lại ngay trong nền.",
        conceptIds: [],
        teachingLoopAction: "NONE",
        masteryStatus: masteryRow?.status ?? "NOT_STARTED",
        masteryScore: masteryRow?.masteryScore ?? 0,
        deduplicated: false,
      };
    }

    // 3B. Graded path -> compute effective score, Teaching Loop, persist mastery atomically
    const effectiveScore = computeEffectiveScore(
      {
        rawScore: gradeResult.rawScore,
        hintsUsed: serverHintsUsed,
        attemptNo: serverAttemptNo,
        itemDifficultyLevel: block.cefrLevel,
        competencyLevel: block.cefrLevel,
      },
      COACH_POLICY_V1,
    );

    const attemptLog = await this.prisma.coachAttemptLog.create({
      data: {
        userId,
        sessionId: session.id,
        assessmentItemId: block.itemId,
        idempotencyKey: dto.idempotencyKey,
        itemKey: dto.itemKey,
        competencyCode: block.competencyCode,
        skill: block.skill,
        evidenceType,
        inputMode: dto.inputMode,
        gradingStatus: "GRADED",
        gradingConfidence: gradeResult.gradingConfidence,
        rawScore: gradeResult.rawScore,
        effectiveScore,
        serverHintsUsed,
        serverAttemptNo,
        itemDifficultyLevel: block.cefrLevel,
        competencyLevel: block.cefrLevel,
        contextSignatureJson: contextSignature as unknown as Prisma.InputJsonValue,
        answerPayloadJson: {
          answerText: dto.answerText ?? null,
          selectedIndex: dto.selectedIndex ?? null,
        } as unknown as Prisma.InputJsonValue,
        rubricVersion: gradeResult.rubricVersion,
        graderModel: gradeResult.graderModel,
        feedbackJson: {
          explanationVi: gradeResult.explanationVi,
          conceptIds: gradeResult.conceptIds,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    const masteryEffect =
      await this.masteryPersistence.persistGradedAttemptEffects({
        userId,
        attemptLog,
        conceptIds: gradeResult.conceptIds,
        explanationVi: gradeResult.explanationVi,
        learnerAnswerText: dto.answerText ?? String(dto.selectedIndex ?? ""),
        curriculumVersion: session.curriculumVersion,
      });

    // Teaching Loop evaluation (max 2 re-explain rounds -> NEEDS_REVIEW)
    // IMPORTANT: `isAnswerCorrect` uses gradeResult.passed (rawScore >= 65) so a correct retry isn't falsely rejected when hint/attempt weights lower effectiveScore!
    const isAnswerCorrect = gradeResult.passed;
    const prevProg = progressMap[dto.itemKey] ?? {};
    const loopResult = evaluateTeachingLoop(
      {
        conceptCode: block.conceptCodes[0] ?? block.competencyCode,
        wrongCountInSession: prevProg.wrongCountInSession ?? 0,
        reexplainRoundsUsed: prevProg.reexplainRoundsUsed ?? 0,
        stage: prevProg.teachingStage ?? "NONE",
      },
      isAnswerCorrect,
      false,
      COACH_POLICY_V1,
    );

    const itemPromptClean = stripDebugPrefix(
      (typeof block.payload.questionEn === "string" && block.payload.questionEn) ||
        (typeof block.payload.question === "string" && block.payload.question) ||
        (typeof block.payload.viPrompt === "string" && block.payload.viPrompt) ||
        (typeof block.payload.promptEn === "string" && block.payload.promptEn) ||
        block.itemCode,
    );

    const isFirstMcqMiss =
      dto.inputMode === "CHOICE" && !isAnswerCorrect && serverAttemptNo === 1;
    const nonSpoilingFirstMissHint = (() => {
      const rawHints = Array.isArray(block.payload.hintsVi)
        ? block.payload.hintsVi
        : Array.isArray(block.payload.hints)
          ? block.payload.hints
          : [];
      const firstHint = rawHints.find(
        (x): x is string => typeof x === "string" && x.trim().length > 0,
      );
      if (firstHint) {
        return replaceConceptSlugs(
          firstHint.replace(/^Gợi ý\s*\d+\s*:\s*/i, ""),
          "vi",
        );
      }
      return "Chưa chính xác lắm — bạn hãy chú ý thì động từ và cấu trúc ngữ pháp của câu rồi thử chọn lại nhé!";
    })();

    let explanationVi = isFirstMcqMiss
      ? nonSpoilingFirstMissHint
      : replaceConceptSlugs(gradeResult.explanationVi, "vi");
    let teachingLoopAction: "NONE" | "REEXPLAIN_RETRY" | "NEEDS_REVIEW" = "NONE";
    if (
      !isAnswerCorrect &&
      !isFirstMcqMiss &&
      (loopResult.action === "TRIGGER_REEXPLAIN_EASIER" ||
        loopResult.action === "TRIGGER_PREREQUISITE_REEXPLAIN")
    ) {
      teachingLoopAction = "REEXPLAIN_RETRY";
      const selectedOptionText =
        typeof dto.selectedIndex === "number" &&
        Array.isArray(block.payload.options) &&
        typeof block.payload.options[dto.selectedIndex] === "string"
          ? String(block.payload.options[dto.selectedIndex])
          : dto.answerText ?? String(dto.selectedIndex ?? "");
      explanationVi = replaceConceptSlugs(
        await this.aiGrader.generateTeachingLoopReexplanation({
          userId,
          cefrLevel: block.cefrLevel,
          competencyCode: block.competencyCode,
          itemPrompt: itemPromptClean,
          learnerAnswer: selectedOptionText,
          fallbackExplanationVi: gradeResult.explanationVi,
          // Don't spoil the exact answer on the very first miss; reveal on round 2+
          revealAnswer: serverAttemptNo >= 2,
        }),
        "vi",
      );
    } else if (loopResult.markCompetencyNeedsReview) {
      teachingLoopAction = "NEEDS_REVIEW";
    }

    const blockDone = isAnswerCorrect || loopResult.markCompetencyNeedsReview;
    progressMap[dto.itemKey] = {
      completed: blockDone,
      lastScore: isAnswerCorrect ? gradeResult.rawScore : effectiveScore,
      gradingStatus: "GRADED",
      teachingStage: loopResult.nextState.stage,
      wrongCountInSession: loopResult.nextState.wrongCountInSession,
      reexplainRoundsUsed: loopResult.nextState.reexplainRoundsUsed,
    };

    const allCompleted = blocks.every((b) =>
      Boolean(progressMap[b.itemKey]?.completed),
    );
    const statusList = blocks
      .filter((b) => progressMap[b.itemKey]?.gradingStatus)
      .map((b) => progressMap[b.itemKey]!.gradingStatus!);
    const nextSessionStatus = allCompleted
      ? resolveSessionCompletionStatus(statusList).sessionStatus
      : "IN_PROGRESS";

    await this.prisma.coachSession.update({
      where: { id: session.id },
      data: {
        status: nextSessionStatus,
        completedAt:
          nextSessionStatus === "COMPLETED" ? new Date() : session.completedAt,
        progressJson: progressMap as unknown as Prisma.InputJsonValue,
        version: { increment: 1 },
      },
    });

    // Incrementally refresh EMA skill score on CoachProfile so skillScores never freeze
    const profileNow = await this.prisma.coachProfile.findUnique({
      where: { userId },
    });
    if (profileNow) {
      const sp = asRecord(profileNow.skillProfilesJson);
      const curScores = asRecord(sp.skillScores);
      const prevSkillScore = Number(curScores[block.skill] ?? 50);
      const nextSkillScore = Math.round(prevSkillScore * 0.75 + effectiveScore * 0.25);
      await this.prisma.coachProfile.update({
        where: { userId },
        data: {
          skillProfilesJson: {
            ...sp,
            skillScores: {
              ...curScores,
              [block.skill]: Math.min(100, Math.max(0, nextSkillScore)),
            },
          } as unknown as Prisma.InputJsonValue,
        },
      });
    }

    // Clear remedialRequired once learner finishes a REMEDIAL session
    if (session.lessonType === "REMEDIAL" && nextSessionStatus === "COMPLETED") {
      await this.prisma.coachExam.updateMany({
        where: { userId, examType: "LEVEL_UP", remedialRequired: true },
        data: { remedialRequired: false },
      });
    }

    const revealedCorrectIndex =
      (isAnswerCorrect || serverAttemptNo >= 2) &&
      typeof block.payload.correctIndex === "number"
        ? block.payload.correctIndex
        : null;

    return {
      attemptId: attemptLog.id,
      sessionId: session.id,
      sessionStatus: nextSessionStatus,
      itemKey: dto.itemKey,
      gradingStatus: "GRADED",
      serverHintsUsed,
      serverAttemptNo,
      rawScore: gradeResult.rawScore,
      effectiveScore,
      passed: isAnswerCorrect,
      explanationVi,
      conceptIds: gradeResult.conceptIds,
      teachingLoopAction,
      masteryStatus: masteryEffect.masteryStatus,
      masteryScore: masteryEffect.masteryScore,
      correctIndex: revealedCorrectIndex,
      deduplicated: false,
    };
  }

  /**
   * Background worker entry point (subscribed to `coach.grade.retry` pg-boss queue).
   * Retries a PENDING_GRADE attempt, updates mastery transactionally, and resolves
   * session from COMPLETED_PENDING_GRADE -> COMPLETED once pendingGradeCount hits 0.
   */
  async processPendingGradeAttempt(attemptLogId: string): Promise<{
    resolved: boolean;
    sessionStatus: string | null;
  }> {
    const attempt = await this.prisma.coachAttemptLog.findUnique({
      where: { id: attemptLogId },
    });
    if (!attempt || attempt.gradingStatus !== "PENDING_GRADE" || !attempt.sessionId) {
      return { resolved: false, sessionStatus: null };
    }

    const session = await this.prisma.coachSession.findUnique({
      where: { id: attempt.sessionId },
    });
    if (!session) {
      return { resolved: false, sessionStatus: null };
    }

    const blocks = (Array.isArray(session.blocksJson)
      ? session.blocksJson
      : []) as unknown as StoredSessionBlock[];
    const block = blocks.find((b) => b.itemKey === attempt.itemKey);
    if (!block) {
      return { resolved: false, sessionStatus: session.status };
    }

    const ans = asRecord(attempt.answerPayloadJson);
    const grade = await this.aiGrader.gradeAttempt({
      userId: attempt.userId,
      cefrLevel: block.cefrLevel,
      skill: block.skill,
      inputMode: attempt.inputMode as InputMode,
      blockType: block.blockType,
      payload: block.payload,
      answerText:
        typeof ans.answerText === "string" ? ans.answerText : undefined,
      selectedIndex:
        typeof ans.selectedIndex === "number" ? ans.selectedIndex : undefined,
      sttWordCount:
        typeof ans.sttWordCount === "number" ? ans.sttWordCount : undefined,
      audioDurationSec:
        typeof ans.audioDurationSec === "number"
          ? ans.audioDurationSec
          : undefined,
      hasWordTimestamps: Boolean(ans.hasWordTimestamps),
    });

    const effectiveScore = computeEffectiveScore(
      {
        rawScore: grade.rawScore,
        hintsUsed: attempt.serverHintsUsed,
        attemptNo: attempt.serverAttemptNo,
        itemDifficultyLevel: block.cefrLevel,
        competencyLevel: block.cefrLevel,
      },
      COACH_POLICY_V1,
    );

    const updatedAttempt = await this.prisma.coachAttemptLog.update({
      where: { id: attempt.id },
      data: {
        gradingStatus: "GRADED",
        gradingConfidence: grade.gradingConfidence,
        rawScore: grade.rawScore,
        effectiveScore,
        rubricVersion: grade.rubricVersion,
        graderModel: grade.graderModel,
        feedbackJson: {
          explanationVi: grade.explanationVi,
          conceptIds: grade.conceptIds,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    await this.masteryPersistence.persistGradedAttemptEffects({
      userId: attempt.userId,
      attemptLog: updatedAttempt,
      conceptIds: grade.conceptIds,
      explanationVi: grade.explanationVi,
      learnerAnswerText:
        typeof ans.answerText === "string" ? ans.answerText : "",
      curriculumVersion: session.curriculumVersion,
    });

    const progressMap: Record<string, StoredBlockProgress> = {
      ...(asRecord(session.progressJson) as Record<string, StoredBlockProgress>),
    };
    progressMap[attempt.itemKey] = {
      ...(progressMap[attempt.itemKey] ?? {}),
      completed: true,
      lastScore: effectiveScore,
      gradingStatus: "GRADED",
    };

    const nextPendingCount = Math.max(0, session.pendingGradeCount - 1);
    const allCompleted = blocks.every((b) =>
      Boolean(progressMap[b.itemKey]?.completed),
    );
    const statusList = blocks
      .filter((b) => progressMap[b.itemKey]?.gradingStatus)
      .map((b) => progressMap[b.itemKey]!.gradingStatus!);
    const nextSessionStatus =
      nextPendingCount > 0
        ? "COMPLETED_PENDING_GRADE"
        : allCompleted
          ? resolveSessionCompletionStatus(statusList).sessionStatus
          : "IN_PROGRESS";

    await this.prisma.coachSession.update({
      where: { id: session.id },
      data: {
        status: nextSessionStatus,
        pendingGradeCount: nextPendingCount,
        completedAt:
          nextSessionStatus === "COMPLETED" ? new Date() : session.completedAt,
        progressJson: progressMap as unknown as Prisma.InputJsonValue,
        version: { increment: 1 },
      },
    });

    if (session.lessonType === "REMEDIAL" && nextSessionStatus === "COMPLETED") {
      await this.prisma.coachExam.updateMany({
        where: {
          userId: attempt.userId,
          examType: "LEVEL_UP",
          remedialRequired: true,
        },
        data: { remedialRequired: false },
      });
    }

    return { resolved: true, sessionStatus: nextSessionStatus };
  }

  // ==========================================================================
  // 5. EXAMS (Mastery Gate 403 + Strictly Isolated ASSESSMENT_EXAM Bank)
  // ==========================================================================

  async startExam(
    userId: string,
    dto: StartCoachExamDto,
  ): Promise<CoachExamDto> {
    const profile = await this.ensureProfile(userId);
    const hasMic = dto.hasMicrophone ?? profile.hasMicrophone;
    const idempotencyKey =
      dto.idempotencyKey ?? `exam:${dto.examType}:${userId}:${randomUUID()}`;

    const existing = await this.prisma.coachExam.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw new ForbiddenException("Exam does not belong to current user");
      }
      return this.toExamDto(existing);
    }

    // Enforce Mastery Gate (403 Forbidden) before LEVEL_UP exam!
    if (dto.examType === "LEVEL_UP") {
      const roadmap = await this.getRoadmap(userId);
      if (!roadmap.masteryGate.readyForLevelUpExam) {
        throw new ForbiddenException(
          `Mastery Gate chưa mở cho kỳ thi lên cấp ${dto.targetLevel}: ${roadmap.masteryGate.blockingReasonsVi.join("; ") || "Cần hoàn thành đủ năng lực CRITICAL và CORE."}`,
        );
      }

      // Check cooldown from previous failed attempt
      const lastExam = await this.prisma.coachExam.findFirst({
        where: { userId, examType: "LEVEL_UP", targetLevel: dto.targetLevel },
        orderBy: { createdAt: "desc" },
      });
      if (
        lastExam?.cooldownUntil &&
        lastExam.cooldownUntil.getTime() > Date.now()
      ) {
        throw new ForbiddenException(
          `Bạn đang trong thời gian chờ thi lại đến ${lastExam.cooldownUntil.toISOString()}. Hãy hoàn thành bài Remedial trước.`,
        );
      }
    }

    // Avoid repeating Form A item codes on retake
    const previousExams = await this.prisma.coachExam.findMany({
      where: { userId, examType: dto.examType, targetLevel: dto.targetLevel },
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    const usedCodes = new Set<string>();
    for (const prev of previousExams) {
      if (Array.isArray(prev.itemsJson)) {
        for (const it of prev.itemsJson as Array<{ itemCode?: string }>) {
          if (it?.itemCode) usedCodes.add(it.itemCode);
        }
      }
    }

    // STRICTLY pull ONLY from ASSESSMENT_EXAM bankPool (0 PRACTICE items!)
    const examPool = await this.prisma.coachAssessmentItem.findMany({
      where: {
        bankPool: "ASSESSMENT_EXAM",
        reviewStatus: "ACTIVE",
        isActive: true,
        cefrLevel: dto.targetLevel,
        ...(dto.examType === "SUPPLEMENTAL_SPEAKING"
          ? { skill: "speaking" }
          : hasMic
            ? {}
            : { skill: { not: "speaking" } }),
      },
      orderBy: [{ skill: "asc" }, { code: "asc" }],
      take: 80,
    });

    if (examPool.length === 0) {
      throw new NotFoundException(
        `No isolated ASSESSMENT_EXAM items found for ${dto.targetLevel} (${dto.examType})`,
      );
    }

    const freshFirst = [...examPool].sort((a, b) => {
      const aUsed = usedCodes.has(a.code) ? 1 : 0;
      const bUsed = usedCodes.has(b.code) ? 1 : 0;
      return aUsed - bUsed;
    });

    // Balanced multi-skill blueprint allocation:
    // - LEVEL_UP: 15 items (3 per skill across all 5 skills, or 12 without mic)
    // - WEEKLY_CHECK: 10 items (2 per skill)
    // - CHALLENGE: 10 items (2 per skill)
    // - SUPPLEMENTAL_SPEAKING: 4 speaking items
    const perSkillQuota =
      dto.examType === "SUPPLEMENTAL_SPEAKING"
        ? 4
        : dto.examType === "LEVEL_UP"
          ? 3
          : 2;

    const skillsToAllocate: CoachSkill[] =
      dto.examType === "SUPPLEMENTAL_SPEAKING"
        ? ["speaking"]
        : hasMic
          ? ALL_SKILLS
          : ALL_SKILLS.filter((s) => s !== "speaking");

    const pickedPool: CoachAssessmentItem[] = [];
    const pickedIds = new Set<string>();
    const pickedFingerprints = new Set<string>();
    for (const sk of skillsToAllocate) {
      const candidatesForSkill = freshFirst.filter(
        (it) => it.skill === sk && !pickedIds.has(it.id),
      );
      let takenForSkill = 0;
      for (const it of candidatesForSkill) {
        const fp = getPromptFingerprint(it.payloadJson);
        if (fp && pickedFingerprints.has(fp)) continue;
        pickedPool.push(it);
        pickedIds.add(it.id);
        if (fp) pickedFingerprints.add(fp);
        takenForSkill += 1;
        if (takenForSkill >= perSkillQuota) break;
      }
    }

    // Fallback fill if a specialized/higher level has fewer items per skill
    const minTotal =
      dto.examType === "SUPPLEMENTAL_SPEAKING"
        ? 4
        : dto.examType === "LEVEL_UP"
          ? hasMic
            ? 15
            : 12
          : hasMic
            ? 10
            : 8;
    if (pickedPool.length < minTotal) {
      for (const it of freshFirst) {
        if (pickedIds.has(it.id)) continue;
        const fp = getPromptFingerprint(it.payloadJson);
        if (fp && pickedFingerprints.has(fp)) continue;
        pickedPool.push(it);
        pickedIds.add(it.id);
        if (fp) pickedFingerprints.add(fp);
        if (pickedPool.length >= minTotal) break;
      }
    }

    const selectedItems = pickedPool.map((item, idx) => ({
      itemKey: `ex-${idx + 1}`,
      itemCode: item.code,
      skill: item.skill as CoachSkill,
      cefrLevel: item.cefrLevel,
      difficultyScore: item.difficultyScore,
      blockType: item.blockType,
      inputMode: inferInputMode(item),
      payload: asRecord(item.payloadJson),
    }));

    const exam = await this.prisma.coachExam.create({
      data: {
        userId,
        idempotencyKey,
        examType: dto.examType,
        targetLevel: dto.targetLevel,
        status: "IN_PROGRESS",
        blueprintVersion: `${dto.examType.toLowerCase()}-${dto.targetLevel.toLowerCase()}-v1.0`,
        rubricVersion: "cefr-rubric-v1.0",
        policyVersion: COACH_POLICY_V1.policyVersion,
        curriculumVersion: profile.curriculumVersion,
        hasMicrophone: hasMic,
        itemsJson: selectedItems as unknown as Prisma.InputJsonValue,
        answersJson: {} as Prisma.InputJsonValue,
      },
    });

    return this.toExamDto(exam);
  }

  async submitExam(
    userId: string,
    examId: string,
    dto: SubmitCoachExamDto,
  ): Promise<CoachExamResultDto> {
    const exam = await this.prisma.coachExam.findFirst({
      where: { id: examId, userId },
    });
    if (!exam) {
      throw new NotFoundException("Coach exam not found");
    }
    const examLabelViMap: Record<string, string> = {
      LEVEL_UP: "Thi lên cấp",
      WEEKLY_CHECK: "Kiểm tra hàng tuần",
      CHALLENGE: "Thử thách vượt nhanh",
      SUPPLEMENTAL_SPEAKING: "Kiểm tra kỹ năng Nói",
    };
    const examLabelVi = examLabelViMap[exam.examType] ?? exam.examType;

    const profile = await this.ensureProfile(userId);
    // Idempotent return if exam was already submitted (prevents red error on flaky network retry)
    if (exam.status === "COMPLETED") {
      const savedSkillResults = asRecord(exam.skillResultsJson) as Record<
        string,
        number
      >;
      return {
        examId: exam.id,
        examType: exam.examType,
        targetLevel: exam.targetLevel,
        status: "COMPLETED",
        overallScore: exam.overallScore ?? 0,
        passed: Boolean(exam.passed),
        verificationStatus: exam.verificationStatus,
        promotedVerifiedLevel: profile.verifiedLevel as AssessedCefrLevel,
        newLearningLevel: profile.learningLevel,
        remedialRequired: exam.remedialRequired,
        remedialCompetencyCodes: exam.remedialCompetencyCodes,
        skillResults: savedSkillResults,
        summaryVi: exam.passed
          ? `Chúc mừng! Bạn đã vượt qua bài ${examLabelVi} (${exam.targetLevel}) với ${exam.overallScore ?? 0}/100 điểm.`
          : `Bạn đạt ${exam.overallScore ?? 0}/100 điểm (chưa đạt ngưỡng đậu). Hệ thống đã tạo lộ trình ôn tập củng cố cho các kỹ năng yếu.`,
      };
    }

    const items = (Array.isArray(exam.itemsJson)
      ? exam.itemsJson
      : []) as unknown as CoachPlacementQuestionDto[];
    const answerByKey = new Map(dto.answers.map((a) => [a.itemKey, a]));

    const skillBuckets: Record<CoachSkill, number[]> = {
      listening: [],
      reading: [],
      grammarVocab: [],
      writing: [],
      speaking: [],
    };

    // Grade in controlled parallel batches (concurrency = 3) with graceful fallback on AI 429
    const BATCH_SIZE = 3;
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      const slice = items.slice(i, i + BATCH_SIZE);
      const batchScores = await Promise.all(
        slice.map(async (item) => {
          const ans = answerByKey.get(item.itemKey);
          if (!ans) return { skill: item.skill, score: 0 };
          try {
            const grade = await this.aiGrader.gradeAttempt({
              userId,
              cefrLevel: item.cefrLevel,
              skill: item.skill,
              inputMode: ans.inputMode,
              blockType: item.blockType,
              payload: item.payload,
              answerText: ans.answerText,
              selectedIndex: ans.selectedIndex,
              sttWordCount: ans.sttWordCount,
              audioDurationSec: ans.audioDurationSec,
            });
            return { skill: item.skill, score: grade.rawScore };
          } catch (err) {
            this.logger.warn(
              `Exam item grading fallback for exam=${exam.id} item=${item.itemKey}: ${err instanceof Error ? err.message : String(err)}`,
            );
            const words = (ans.answerText ?? "")
              .trim()
              .split(/\s+/)
              .filter(Boolean).length;
            const fallbackScore = words >= 12 ? 72 : words >= 5 ? 58 : 0;
            return { skill: item.skill, score: fallbackScore };
          }
        }),
      );
      for (const r of batchScores) {
        skillBuckets[r.skill].push(r.score);
      }
    }

    const skillScores: Partial<Record<CoachSkill, number>> = {};
    for (const skill of ALL_SKILLS) {
      const arr = skillBuckets[skill];
      if (arr.length > 0) {
        skillScores[skill] = Math.round(
          arr.reduce((s, x) => s + x, 0) / arr.length,
        );
      }
    }

    const scoredValues = Object.values(skillScores);
    const overallScore = scoredValues.length
      ? Math.round(
          scoredValues.reduce((s, x) => s + x, 0) / scoredValues.length,
        )
      : 0;

    const evalResult = evaluateLevelUpExamResult({
      skillScores,
      speakingSkippedNoMic: !exam.hasMicrophone,
      isSupplementalSpeakingOnly: exam.examType === "SUPPLEMENTAL_SPEAKING",
      policy: COACH_POLICY_V1,
    });

    const passed =
      exam.examType === "LEVEL_UP" ? evalResult.passed : overallScore >= 70;
    const promotedVerifiedLevel: AssessedCefrLevel =
      passed && exam.examType === "LEVEL_UP"
        ? exam.targetLevel
        : (profile.verifiedLevel as AssessedCefrLevel);
    const newLearningLevel =
      passed && exam.examType === "LEVEL_UP"
        ? resolveLearningLevel(promotedVerifiedLevel)
        : profile.learningLevel;
    const nextGoalStatus = resolveGoalStatus({
      verifiedLevel: promotedVerifiedLevel,
      targetLevel: profile.targetLevel,
      currentStatus: profile.goalStatus,
    }).goalStatus;

    const remedialRequired = !passed && exam.examType === "LEVEL_UP";
    const cooldownUntil = remedialRequired
      ? new Date(Date.now() + 24 * 60 * 60 * 1000)
      : null;

    // Resolve real competencyCodes for failed skills so REMEDIAL sessions pull real PRACTICE items
    let remedialCompetencyCodes: string[] = [];
    if (remedialRequired && evalResult.failedSkills.length > 0) {
      const activeCur = await this.prisma.coachCurriculum.findFirst({
        where: { code: profile.curriculumCode, isActive: true },
        orderBy: { createdAt: "desc" },
        include: {
          competencies: {
            where: { reviewStatus: "ACTIVE", cefrLevel: exam.targetLevel },
            orderBy: { orderIndex: "asc" },
          },
        },
      });
      if (activeCur) {
        remedialCompetencyCodes = activeCur.competencies
          .filter((c) => evalResult.failedSkills.includes(c.skill as CoachSkill))
          .map((c) => c.code);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.coachExam.update({
        where: { id: exam.id },
        data: {
          status: "COMPLETED",
          overallScore,
          passed,
          verificationStatus: evalResult.verificationStatus,
          remedialRequired,
          remedialCompetencyCodes,
          cooldownUntil,
          skillResultsJson: skillScores as unknown as Prisma.InputJsonValue,
          answersJson: dto.answers as unknown as Prisma.InputJsonValue,
          submittedAt: new Date(),
          version: { increment: 1 },
        },
      });

      if (passed && exam.examType === "LEVEL_UP") {
        await tx.coachProfile.update({
          where: { userId },
          data: {
            verifiedLevel: promotedVerifiedLevel,
            learningLevel: newLearningLevel,
            verificationStatus: evalResult.verificationStatus,
            goalStatus: nextGoalStatus,
            version: { increment: 1 },
          },
        });
      } else if (passed && exam.examType === "SUPPLEMENTAL_SPEAKING") {
        const curSkillProfiles = asRecord(profile.skillProfilesJson);
        await tx.coachProfile.update({
          where: { userId },
          data: {
            hasMicrophone: true,
            verificationStatus: "FULLY_VERIFIED",
            skillProfilesJson: {
              ...curSkillProfiles,
              pendingVoiceCompetencyCodes: [],
            } as unknown as Prisma.InputJsonValue,
            version: { increment: 1 },
          },
        });
      }
    });

    return {
      examId: exam.id,
      examType: exam.examType,
      targetLevel: exam.targetLevel,
      status: "COMPLETED",
      overallScore,
      passed,
      verificationStatus:
        passed && exam.examType === "SUPPLEMENTAL_SPEAKING"
          ? "FULLY_VERIFIED"
          : evalResult.verificationStatus,
      promotedVerifiedLevel,
      newLearningLevel,
      remedialRequired,
      remedialCompetencyCodes,
      skillResults: skillScores as Record<string, number>,
      summaryVi: passed
        ? `Chúc mừng! Bạn đã vượt qua bài ${examLabelVi} (${exam.targetLevel}) với ${overallScore}/100 điểm.`
        : `Bạn đạt ${overallScore}/100 điểm (chưa đạt ngưỡng đậu). Hệ thống đã tạo lộ trình ôn tập củng cố cho các kỹ năng yếu.`,
    };
  }

  private toExamDto(exam: CoachExam): CoachExamDto {
    const rawItems = (Array.isArray(exam.itemsJson)
      ? exam.itemsJson
      : []) as unknown as CoachPlacementQuestionDto[];
    const items = rawItems.map((it) => ({
      ...it,
      payload: sanitizeClientPayload(asRecord(it.payload)),
    }));
    return {
      id: exam.id,
      examType: exam.examType,
      targetLevel: exam.targetLevel,
      status: exam.status,
      blueprintVersion: exam.blueprintVersion,
      rubricVersion: exam.rubricVersion,
      hasMicrophone: exam.hasMicrophone,
      items,
      overallScore: exam.overallScore,
      passed: exam.passed,
      verificationStatus: exam.verificationStatus,
      remedialRequired: exam.remedialRequired,
      remedialCompetencyCodes: exam.remedialCompetencyCodes,
      cooldownUntil: exam.cooldownUntil ? exam.cooldownUntil.toISOString() : null,
      version: exam.version,
      createdAt: exam.createdAt.toISOString(),
    };
  }

  // ==========================================================================
  // 6. 4-STATE QUESTION REPORT WORKFLOW + MASTERY RECOMPUTATION
  // ==========================================================================

  async reportAttempt(
    userId: string,
    attemptId: string,
    dto: ReportCoachAttemptDto,
  ): Promise<CoachAttemptReportResponseDto> {
    const attempt = await this.prisma.coachAttemptLog.findFirst({
      where: { id: attemptId, userId },
    });
    if (!attempt) {
      throw new NotFoundException("Attempt not found");
    }

    const transition = transitionQuestionReport(
      (attempt.reportStatus as QuestionReportStatus | null) ?? null,
      "USER_REPORT",
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.coachAttemptLog.update({
        where: { id: attempt.id },
        data: {
          reportStatus: transition.nextStatus,
          reportReason: dto.reason,
          reportedAt: new Date(),
        },
      });
      if (attempt.assessmentItemId) {
        await tx.coachAssessmentItem.update({
          where: { id: attempt.assessmentItemId },
          data: {
            reportCount: { increment: 1 },
            lastReportStatus: transition.nextStatus,
          },
        });
      }
    });

    return {
      attemptId: attempt.id,
      assessmentItemId: attempt.assessmentItemId,
      reportStatus: transition.nextStatus,
      masteryRecomputed: false,
      recomputedMasteryStatus: null,
      recomputedMasteryScore: null,
    };
  }

  async reviewAttemptReport(
    adminUserId: string,
    attemptId: string,
    dto: ReviewCoachReportDto,
  ): Promise<CoachAttemptReportResponseDto> {
    const attempt = await this.prisma.coachAttemptLog.findUnique({
      where: { id: attemptId },
    });
    if (!attempt) {
      throw new NotFoundException("Attempt not found");
    }

    const action =
      dto.nextStatus === "UNDER_REVIEW"
        ? "START_REVIEW"
        : dto.nextStatus === "CONFIRMED_INVALID"
          ? "ADMIN_CONFIRM_INVALID"
          : "ADMIN_DISMISS";

    const transition = transitionQuestionReport(
      (attempt.reportStatus as QuestionReportStatus | null) ?? null,
      action,
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.coachAttemptLog.update({
        where: { id: attempt.id },
        data: {
          reportStatus: transition.nextStatus,
          reviewedByUserId: adminUserId,
          reviewedAt: new Date(),
        },
      });

      if (attempt.assessmentItemId) {
        await tx.coachAssessmentItem.update({
          where: { id: attempt.assessmentItemId },
          data: {
            lastReportStatus: transition.nextStatus,
            ...(transition.nextStatus === "CONFIRMED_INVALID"
              ? {
                  reviewStatus: dto.revokeItem ? "REVOKED" : "FLAGGED",
                  isActive: dto.revokeItem ? false : undefined,
                }
              : {}),
          },
        });
      }
    });

    let recomputedMasteryStatus: CoachAttemptReportResponseDto["recomputedMasteryStatus"] =
      null;
    let recomputedMasteryScore: number | null = null;

    if (transition.mustRecomputeAffectedLearners) {
      const recomputed =
        await this.masteryPersistence.recomputeCompetencyFromHistory({
          userId: attempt.userId,
          competencyCode: attempt.competencyCode,
          triggerAttemptLogId: attempt.id,
          reason:
            dto.adminNote ??
            `Admin confirmed report invalid for attempt ${attempt.id}`,
          curriculumVersion: "v1.0.0",
        });
      recomputedMasteryStatus = recomputed.status;
      recomputedMasteryScore = recomputed.masteryScore;
    }

    return {
      attemptId: attempt.id,
      assessmentItemId: attempt.assessmentItemId,
      reportStatus: transition.nextStatus,
      masteryRecomputed: transition.mustRecomputeAffectedLearners,
      recomputedMasteryStatus,
      recomputedMasteryScore,
    };
  }

  // ==========================================================================
  // 7. MISTAKES & DUE REVIEWS
  // ==========================================================================

  async listMistakes(userId: string): Promise<CoachMistakeItemDto[]> {
    const rows = await this.prisma.coachConceptMistake.findMany({
      where: { userId },
      orderBy: [{ status: "asc" }, { lastSeenAt: "desc" }],
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      conceptCode: r.conceptCode,
      conceptTitleVi: formatConceptCodeVi(r.conceptCode),
      status: r.status,
      occurrences: r.occurrences,
      lastWrongSample: r.lastWrongSample,
      explanationVi: r.explanationVi
        ? replaceConceptSlugs(r.explanationVi, "vi")
        : null,
      lastSeenAt: r.lastSeenAt.toISOString(),
    }));
  }

  async listDueReviews(userId: string): Promise<CoachReviewItemDto[]> {
    const rows = await this.prisma.coachReviewSchedule.findMany({
      where: { userId, nextDueAt: { lte: new Date() } },
      orderBy: { nextDueAt: "asc" },
      take: 50,
    });
    return rows.map((r) => ({
      id: r.id,
      targetType: r.targetType,
      targetKey: r.targetKey,
      targetTitleVi:
        r.targetType === "CONCEPT_MISTAKE"
          ? formatConceptCodeVi(r.targetKey)
          : r.targetKey
              .replace(/^(cefr|spec):/, "")
              .replace(/-/g, " ")
              .toUpperCase(),
      state: r.state,
      stability: r.stability,
      difficulty: r.difficulty,
      reps: r.reps,
      lapses: r.lapses,
      nextDueAt: r.nextDueAt.toISOString(),
    }));
  }

  // ==========================================================================
  // 8. STAGE GRADUATION REPORT (Phase 4 — B1-C2 & Specialized Tracks)
  // ==========================================================================

  async getGraduationReport(userId: string): Promise<CoachGraduationReportDto> {
    const roadmap = await this.getRoadmap(userId);
    const { profile, competencies } = roadmap;

    const totalCompetencies = competencies.length;
    const masteredCompetencies = competencies.filter(
      (c) => c.status === "MASTERED",
    ).length;
    const provisionalCompetencies = competencies.filter(
      (c) => c.status === "PROVISIONAL_MASTERED",
    ).length;
    const completionPct = totalCompetencies
      ? Math.round(
          ((masteredCompetencies + provisionalCompetencies * 0.5) /
            totalCompetencies) *
            100,
        )
      : 0;

    const buckets = new Map<CoachSkill, { sum: number; count: number }>();
    for (const c of competencies) {
      const cur = buckets.get(c.skill) ?? { sum: 0, count: 0 };
      cur.sum += c.masteryScore;
      cur.count += 1;
      buckets.set(c.skill, cur);
    }

    const skillAverages: Record<string, number> = {};
    let strongestSkill: CoachSkill | null = null;
    let weakestSkill: CoachSkill | null = null;
    let high = -1;
    let low = 101;
    for (const [skill, st] of buckets.entries()) {
      const avg = st.count ? Math.round(st.sum / st.count) : 0;
      skillAverages[skill] = avg;
      if (avg > high) {
        high = avg;
        strongestSkill = skill;
      }
      if (avg < low) {
        low = avg;
        weakestSkill = skill;
      }
    }

    const passedExams = await this.prisma.coachExam.findMany({
      where: { userId, passed: true },
      take: 50,
    });

    const recommendedNextTracks = SPECIALIZED_TRACKS.map((tr) => ({
      code: tr.code,
      titleVi: tr.titleVi,
      titleEn: tr.titleEn,
    }));

    const trackTitleMap: Record<string, string> = {
      "cefr-core": "Tiếng Anh nền tảng (A1–C2)",
      "spec-toeic": "Luyện thi TOEIC",
      "spec-workplace": "Tiếng Anh công sở",
      "spec-communication": "Giao tiếp thực tế",
      "spec-academic": "Học thuật & IELTS",
    };
    const trackLabelVi = trackTitleMap[roadmap.curriculumCode] ?? roadmap.curriculumCode;
    const verificationVi =
      profile.verificationStatus === "FULLY_VERIFIED"
        ? "Đã xác thực đầy đủ"
        : profile.verificationStatus === "PARTIALLY_VERIFIED"
          ? "Xác thực một phần"
          : "Chưa xác thực";

    return {
      userId,
      curriculumCode: roadmap.curriculumCode,
      curriculumVersion: roadmap.curriculumVersion,
      verifiedLevel: profile.verifiedLevel,
      learningLevel: profile.learningLevel,
      targetLevel: profile.targetLevel,
      verificationStatus: profile.verificationStatus,
      goalStatus: profile.goalStatus,
      totalCompetencies,
      masteredCompetencies,
      provisionalCompetencies,
      completionPct,
      skillAverages,
      strongestSkill,
      weakestSkill,
      recentExamsPassed: passedExams.length,
      recommendedNextTracks,
      summaryVi: `Báo cáo chặng ${trackLabelVi}: Hoàn thành ${completionPct}% (${masteredCompetencies}/${totalCompetencies} chủ điểm đã thành thạo). Trình độ đã xác thực: ${profile.verifiedLevel} (${verificationVi}).`,
      generatedAt: new Date().toISOString(),
    };
  }
}
