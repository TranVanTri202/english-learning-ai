import { ConflictException, Injectable } from "@nestjs/common";
import type {
  CoachAttemptLog,
  CoachUserMastery,
  Prisma,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ALL_COACH_CONCEPTS } from "./curriculum";
import {
  COACH_POLICY_V1,
  type AssessedCefrLevel,
  type CoachSkill,
  type EvidenceType,
  type GradingStatus,
  type InputMode,
  type MasteryStatus,
  type QuestionReportStatus,
} from "./engine/coach-policy.config";
import {
  applyMasteryEvidence,
  createInitialMasteryState,
  normalizeConceptCode,
  recomputeCompetencyMastery,
  transitionConceptMistake,
  type CompetencyMasteryState,
  type ConceptMistakeState,
  type ContextSignature,
  type MasteryAttemptEvidence,
} from "./engine/mastery-engine";
import { scheduleCoachReview } from "./engine/teaching-loop-and-validator";

const KNOWN_CONCEPT_CODES = new Set(ALL_COACH_CONCEPTS.map((c) => c.code));

function parseContextSignatures(raw: unknown): ContextSignature[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object",
    )
    .map((item) => ({
      itemFamily:
        typeof item.itemFamily === "string" ? item.itemFamily : "general",
      contextCategory:
        typeof item.contextCategory === "string"
          ? item.contextCategory
          : "general",
      lexemes: Array.isArray(item.lexemes)
        ? item.lexemes.filter((w): w is string => typeof w === "string")
        : [],
      contextHash:
        typeof item.contextHash === "string" ? item.contextHash : "hash",
      seenAt:
        typeof item.seenAt === "string" || item.seenAt instanceof Date
          ? new Date(item.seenAt as string | Date)
          : new Date(0),
    }));
}

export function dbRowToMasteryState(
  row: CoachUserMastery | null,
  competencyCode: string,
): CompetencyMasteryState {
  if (!row) {
    return createInitialMasteryState(competencyCode);
  }
  return {
    competencyId: row.competencyCode,
    masteryScore: row.masteryScore,
    assessmentConfidence: row.assessmentConfidence,
    status: row.status as MasteryStatus,
    independentEvidenceWeightSum: row.independentEvidenceWeightSum,
    passedContexts: parseContextSignatures(row.passedContextsJson),
    seenContexts: parseContextSignatures(row.seenContextsJson),
    remainingContextsForMastered: row.remainingContextsForMastered,
    lastAssessedAt: row.lastAssessedAt,
    provisionalAt: row.provisionalAt,
    masteredAt: row.masteredAt,
  };
}

export function attemptRowToEvidence(
  row: CoachAttemptLog,
): MasteryAttemptEvidence {
  const sigRaw =
    row.contextSignatureJson && typeof row.contextSignatureJson === "object"
      ? (row.contextSignatureJson as Record<string, unknown>)
      : {};
  return {
    attemptId: row.id,
    competencyId: row.competencyCode,
    skill: row.skill as CoachSkill,
    evidenceType: row.evidenceType as EvidenceType,
    inputMode: row.inputMode as InputMode,
    gradingStatus: row.gradingStatus as GradingStatus,
    gradingConfidence: row.gradingConfidence ?? undefined,
    reportStatus: (row.reportStatus as QuestionReportStatus | null) ?? null,
    rawScore: row.rawScore ?? 0,
    hintsUsed: row.serverHintsUsed,
    attemptNo: row.serverAttemptNo,
    itemDifficultyLevel: row.itemDifficultyLevel as AssessedCefrLevel,
    competencyLevel: row.competencyLevel as AssessedCefrLevel,
    contextSignature: {
      itemFamily:
        typeof sigRaw.itemFamily === "string" ? sigRaw.itemFamily : "general",
      contextCategory:
        typeof sigRaw.contextCategory === "string"
          ? sigRaw.contextCategory
          : "general",
      lexemes: Array.isArray(sigRaw.lexemes)
        ? sigRaw.lexemes.filter((w): w is string => typeof w === "string")
        : [],
      contextHash:
        typeof sigRaw.contextHash === "string" ? sigRaw.contextHash : row.itemKey,
      seenAt: row.createdAt,
    },
    createdAt: row.createdAt,
  };
}

@Injectable()
export class CoachMasteryPersistenceService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Atomically apply a graded attempt to CoachUserMastery (optimistic lock on version),
   * append immutable CoachMasteryEvent, update CoachConceptMistake, and schedule FSRS review.
   */
  async persistGradedAttemptEffects(params: {
    userId: string;
    attemptLog: CoachAttemptLog;
    conceptIds: string[];
    explanationVi: string;
    learnerAnswerText: string;
    curriculumVersion: string;
    now?: Date;
  }): Promise<{
    masteryStatus: MasteryStatus;
    masteryScore: number;
    effectiveScore: number;
  }> {
    const now = params.now ?? new Date();
    const evidence = attemptRowToEvidence(params.attemptLog);

    return this.prisma.$transaction(async (tx) => {
      const existingMastery = await tx.coachUserMastery.findUnique({
        where: {
          userId_competencyCode: {
            userId: params.userId,
            competencyCode: params.attemptLog.competencyCode,
          },
        },
      });

      const beforeState = dbRowToMasteryState(
        existingMastery,
        params.attemptLog.competencyCode,
      );
      const update = applyMasteryEvidence(beforeState, evidence, COACH_POLICY_V1);

      if (!existingMastery) {
        await tx.coachUserMastery.create({
          data: {
            userId: params.userId,
            competencyCode: params.attemptLog.competencyCode,
            lastCurriculumVersion: params.curriculumVersion,
            status: update.nextState.status,
            masteryScore: update.nextState.masteryScore,
            assessmentConfidence: update.nextState.assessmentConfidence,
            independentEvidenceWeightSum:
              update.nextState.independentEvidenceWeightSum,
            passedContextsJson:
              update.nextState.passedContexts as unknown as Prisma.InputJsonValue,
            seenContextsJson:
              update.nextState.seenContexts as unknown as Prisma.InputJsonValue,
            remainingContextsForMastered:
              update.nextState.remainingContextsForMastered,
            lastAssessedAt: update.nextState.lastAssessedAt,
            provisionalAt: update.nextState.provisionalAt,
            masteredAt: update.nextState.masteredAt,
            version: 1,
          },
        });
      } else {
        const res = await tx.coachUserMastery.updateMany({
          where: {
            id: existingMastery.id,
            version: existingMastery.version,
          },
          data: {
            lastCurriculumVersion: params.curriculumVersion,
            status: update.nextState.status,
            masteryScore: update.nextState.masteryScore,
            assessmentConfidence: update.nextState.assessmentConfidence,
            independentEvidenceWeightSum:
              update.nextState.independentEvidenceWeightSum,
            passedContextsJson:
              update.nextState.passedContexts as unknown as Prisma.InputJsonValue,
            seenContextsJson:
              update.nextState.seenContexts as unknown as Prisma.InputJsonValue,
            remainingContextsForMastered:
              update.nextState.remainingContextsForMastered,
            lastAssessedAt: update.nextState.lastAssessedAt,
            provisionalAt: update.nextState.provisionalAt,
            masteredAt: update.nextState.masteredAt,
            version: { increment: 1 },
          },
        });
        if (res.count === 0) {
          throw new ConflictException(
            "Concurrent mastery update detected; please retry.",
          );
        }
      }

      await tx.coachMasteryEvent.create({
        data: {
          userId: params.userId,
          competencyCode: params.attemptLog.competencyCode,
          attemptLogId: params.attemptLog.id,
          eventType:
            update.evidenceCategory === "IGNORED" ||
            update.evidenceCategory === "SOLUTION_VIEWED"
              ? "ATTEMPT_SKIPPED"
              : "ATTEMPT_GRADED",
          policyVersion: COACH_POLICY_V1.policyVersion,
          curriculumVersion: params.curriculumVersion,
          beforeStateJson: beforeState as unknown as Prisma.InputJsonValue,
          afterStateJson: update.nextState as unknown as Prisma.InputJsonValue,
          reason: update.evidenceCategory,
        },
      });

      // Update FSRS spaced-repetition schedule for this competency
      const existingSchedule = await tx.coachReviewSchedule.findUnique({
        where: {
          userId_targetType_targetKey: {
            userId: params.userId,
            targetType: "COMPETENCY",
            targetKey: params.attemptLog.competencyCode,
          },
        },
      });

      const nextCard = scheduleCoachReview(
        {
          stability: existingSchedule?.stability ?? 0,
          difficulty: existingSchedule?.difficulty ?? 5,
          reps: existingSchedule?.reps ?? 0,
          lapses: existingSchedule?.lapses ?? 0,
          state: existingSchedule?.state ?? "NEW",
          lastReviewedAt: existingSchedule?.lastReviewedAt ?? null,
        },
        {
          effectiveScore: update.effectiveScore,
          hintsUsed: params.attemptLog.serverHintsUsed,
          attemptNo: params.attemptLog.serverAttemptNo,
        },
        "COMPETENCY",
        now,
      );

      await tx.coachReviewSchedule.upsert({
        where: {
          userId_targetType_targetKey: {
            userId: params.userId,
            targetType: "COMPETENCY",
            targetKey: params.attemptLog.competencyCode,
          },
        },
        create: {
          userId: params.userId,
          targetType: "COMPETENCY",
          targetKey: params.attemptLog.competencyCode,
          stability: nextCard.stability,
          difficulty: nextCard.difficulty,
          reps: nextCard.reps,
          lapses: nextCard.lapses,
          state: nextCard.state,
          lastReviewedAt: now,
          nextDueAt: nextCard.nextDueAt,
        },
        update: {
          stability: nextCard.stability,
          difficulty: nextCard.difficulty,
          reps: nextCard.reps,
          lapses: nextCard.lapses,
          state: nextCard.state,
          lastReviewedAt: now,
          nextDueAt: nextCard.nextDueAt,
        },
      });

      // Update CoachConceptMistake for detected concepts:
      // - On WRONG attempt: create or increment mistake record (even for MCQ!)
      // - On RIGHT attempt: ONLY update EXISTING mistakes so they transition -> MASTERED (breaks RELAPSED deadlock!)
      const passedAttempt = update.effectiveScore >= 65;
      for (const rawCode of params.conceptIds) {
        const conceptCode = normalizeConceptCode(rawCode, KNOWN_CONCEPT_CODES);
        const existingMistake = await tx.coachConceptMistake.findUnique({
          where: {
            userId_conceptCode: {
              userId: params.userId,
              conceptCode,
            },
          },
        });

        if (passedAttempt && !existingMistake) {
          continue;
        }

        const curMistake: ConceptMistakeState | null = existingMistake
          ? {
              conceptCode: existingMistake.conceptCode,
              status: existingMistake.status,
              occurrences: existingMistake.occurrences,
              passedContexts: parseContextSignatures(
                existingMistake.passedContextsJson,
              ),
              firstReviewPassAt: existingMistake.firstReviewPassAt,
              lastSeenAt: existingMistake.lastSeenAt,
            }
          : null;

        const nextMistake = transitionConceptMistake(
          curMistake,
          {
            conceptCode,
            isCorrect: passedAttempt,
            isIndependent: params.attemptLog.serverHintsUsed === 0,
            inTeachingLoop: params.attemptLog.serverAttemptNo > 1,
            contextSignature: evidence.contextSignature,
            now,
          },
          COACH_POLICY_V1,
        );

        const cleanExplanation = (() => {
          const raw = params.explanationVi.trim();
          if (raw.length <= 2400) return raw;
          const cut = raw.slice(0, 2400);
          const lastDot = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"));
          return lastDot > 200 ? cut.slice(0, lastDot + 1) : cut;
        })();

        await tx.coachConceptMistake.upsert({
          where: {
            userId_conceptCode: {
              userId: params.userId,
              conceptCode,
            },
          },
          create: {
            userId: params.userId,
            conceptCode,
            status: nextMistake.status,
            occurrences: nextMistake.occurrences,
            passedContextsJson:
              nextMistake.passedContexts as unknown as Prisma.InputJsonValue,
            firstReviewPassAt: nextMistake.firstReviewPassAt,
            lastWrongSample: passedAttempt
              ? null
              : params.learnerAnswerText.slice(0, 600),
            explanationVi: cleanExplanation,
            lastSeenAt: now,
          },
          update: {
            status: nextMistake.status,
            occurrences: nextMistake.occurrences,
            passedContextsJson:
              nextMistake.passedContexts as unknown as Prisma.InputJsonValue,
            firstReviewPassAt: nextMistake.firstReviewPassAt,
            lastWrongSample: passedAttempt
              ? existingMistake?.lastWrongSample ?? null
              : params.learnerAnswerText.slice(0, 600),
            explanationVi: passedAttempt
              ? existingMistake?.explanationVi || cleanExplanation
              : cleanExplanation,
            lastSeenAt: now,
            version: { increment: 1 },
          },
        });
      }

      return {
        masteryStatus: update.nextState.status,
        masteryScore: update.nextState.masteryScore,
        effectiveScore: update.effectiveScore,
      };
    });
  }

  /**
   * Recompute CoachUserMastery from scratch using all valid CoachAttemptLog rows
   * (e.g. after an admin confirms a reported question is CONFIRMED_INVALID).
   */
  async recomputeCompetencyFromHistory(params: {
    userId: string;
    competencyCode: string;
    triggerAttemptLogId: string;
    reason: string;
    curriculumVersion: string;
  }): Promise<CompetencyMasteryState> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.coachUserMastery.findUnique({
        where: {
          userId_competencyCode: {
            userId: params.userId,
            competencyCode: params.competencyCode,
          },
        },
      });
      const beforeState = dbRowToMasteryState(existing, params.competencyCode);

      const history = await tx.coachAttemptLog.findMany({
        where: {
          userId: params.userId,
          competencyCode: params.competencyCode,
        },
        orderBy: { createdAt: "asc" },
      });

      const evidences = history.map(attemptRowToEvidence);
      const recomputed = recomputeCompetencyMastery(
        params.competencyCode,
        evidences,
        COACH_POLICY_V1,
      );

      await tx.coachUserMastery.upsert({
        where: {
          userId_competencyCode: {
            userId: params.userId,
            competencyCode: params.competencyCode,
          },
        },
        create: {
          userId: params.userId,
          competencyCode: params.competencyCode,
          lastCurriculumVersion: params.curriculumVersion,
          status: recomputed.status,
          masteryScore: recomputed.masteryScore,
          assessmentConfidence: recomputed.assessmentConfidence,
          independentEvidenceWeightSum: recomputed.independentEvidenceWeightSum,
          passedContextsJson:
            recomputed.passedContexts as unknown as Prisma.InputJsonValue,
          seenContextsJson:
            recomputed.seenContexts as unknown as Prisma.InputJsonValue,
          remainingContextsForMastered: recomputed.remainingContextsForMastered,
          lastAssessedAt: recomputed.lastAssessedAt,
          provisionalAt: recomputed.provisionalAt,
          masteredAt: recomputed.masteredAt,
        },
        update: {
          status: recomputed.status,
          masteryScore: recomputed.masteryScore,
          assessmentConfidence: recomputed.assessmentConfidence,
          independentEvidenceWeightSum: recomputed.independentEvidenceWeightSum,
          passedContextsJson:
            recomputed.passedContexts as unknown as Prisma.InputJsonValue,
          seenContextsJson:
            recomputed.seenContexts as unknown as Prisma.InputJsonValue,
          remainingContextsForMastered: recomputed.remainingContextsForMastered,
          lastAssessedAt: recomputed.lastAssessedAt,
          provisionalAt: recomputed.provisionalAt,
          masteredAt: recomputed.masteredAt,
          version: { increment: 1 },
        },
      });

      await tx.coachMasteryEvent.create({
        data: {
          userId: params.userId,
          competencyCode: params.competencyCode,
          attemptLogId: params.triggerAttemptLogId,
          eventType: "RECOMPUTED_AFTER_INVALID_ITEM",
          policyVersion: COACH_POLICY_V1.policyVersion,
          curriculumVersion: params.curriculumVersion,
          beforeStateJson: beforeState as unknown as Prisma.InputJsonValue,
          afterStateJson: recomputed as unknown as Prisma.InputJsonValue,
          reason: params.reason,
        },
      });

      return recomputed;
    });
  }
}
