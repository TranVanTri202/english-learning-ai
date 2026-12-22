-- CreateEnum
CREATE TYPE "CoachAssessedLevel" AS ENUM ('PRE_A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2');

-- CreateEnum
CREATE TYPE "CoachMode" AS ENUM ('GUIDED', 'FREE');

-- CreateEnum
CREATE TYPE "CoachGoalStatus" AS ENUM ('ACTIVE', 'ACHIEVED', 'MAINTENANCE', 'PAUSED');

-- CreateEnum
CREATE TYPE "CoachVerificationStatus" AS ENUM ('UNVERIFIED', 'PARTIALLY_VERIFIED', 'FULLY_VERIFIED');

-- CreateEnum
CREATE TYPE "CoachSkill" AS ENUM ('listening', 'reading', 'grammarVocab', 'writing', 'speaking');

-- CreateEnum
CREATE TYPE "CoachCurriculumTrackType" AS ENUM ('CEFR_CORE', 'SPECIALIZED');

-- CreateEnum
CREATE TYPE "CoachConceptDomain" AS ENUM ('GRAMMAR', 'VOCAB_FUNCTION', 'PRAGMATICS', 'DISCOURSE');

-- CreateEnum
CREATE TYPE "CoachCompetencyTier" AS ENUM ('CRITICAL', 'CORE', 'SUPPORTING', 'OPTIONAL', 'SPECIALIZED');

-- CreateEnum
CREATE TYPE "CoachContentReviewStatus" AS ENUM ('ACTIVE', 'FLAGGED', 'REVOKED');

-- CreateEnum
CREATE TYPE "CoachItemBankPool" AS ENUM ('PRACTICE', 'ASSESSMENT_EXAM');

-- CreateEnum
CREATE TYPE "CoachMasteryStatus" AS ENUM ('NOT_STARTED', 'LEARNING', 'PROVISIONAL_MASTERED', 'REVIEWING', 'MASTERED', 'RELAPSED', 'NEEDS_REVIEW');

-- CreateEnum
CREATE TYPE "CoachMistakeStatus" AS ENUM ('NEW', 'LEARNING', 'REVIEWING', 'MASTERED', 'RELAPSED');

-- CreateEnum
CREATE TYPE "CoachReviewTargetType" AS ENUM ('COMPETENCY', 'CONCEPT_MISTAKE');

-- CreateEnum
CREATE TYPE "CoachLessonType" AS ENUM ('BALANCED', 'SPEAKING_FOCUS', 'LISTENING_FOCUS', 'READING_FOCUS', 'VOCABULARY_FOCUS', 'GRAMMAR_REPAIR', 'WRITING_WORKSHOP', 'REVIEW', 'CHALLENGE', 'REMEDIAL');

-- CreateEnum
CREATE TYPE "CoachSessionStatus" AS ENUM ('GENERATING', 'VALIDATING', 'READY', 'IN_PROGRESS', 'GRADING', 'COMPLETED_PENDING_GRADE', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "CoachExamType" AS ENUM ('PLACEMENT', 'CHALLENGE', 'WEEKLY_CHECK', 'LEVEL_UP', 'SUPPLEMENTAL_SPEAKING');

-- CreateEnum
CREATE TYPE "CoachExamStatus" AS ENUM ('GENERATING', 'IN_PROGRESS', 'GRADING', 'COMPLETED_PENDING_GRADE', 'COMPLETED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "CoachEvidenceType" AS ENUM ('GUIDED_PRACTICE', 'INDEPENDENT_CHECK', 'CHALLENGE', 'REVIEW_CHECK', 'WEEKLY_CHECK', 'LEVEL_UP_EXAM', 'PLACEMENT');

-- CreateEnum
CREATE TYPE "CoachInputMode" AS ENUM ('CHOICE', 'TEXT', 'VOICE_STT');

-- CreateEnum
CREATE TYPE "CoachGradingStatus" AS ENUM ('PENDING_GRADE', 'GRADED', 'FAILED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "CoachQuestionReportStatus" AS ENUM ('REPORTED', 'UNDER_REVIEW', 'CONFIRMED_INVALID', 'DISMISSED');

-- AlterTable
ALTER TABLE "AIRequestLog" ADD COLUMN     "estimatedCostUsd" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "CoachCurriculum" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "trackType" "CoachCurriculumTrackType" NOT NULL DEFAULT 'CEFR_CORE',
    "titleEn" TEXT NOT NULL,
    "titleVi" TEXT NOT NULL,
    "descriptionVi" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachCurriculum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachConcept" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "cefrLevel" "CefrLevel" NOT NULL,
    "domain" "CoachConceptDomain" NOT NULL,
    "isPreA1Bridge" BOOLEAN NOT NULL DEFAULT false,
    "titleEn" TEXT NOT NULL,
    "titleVi" TEXT NOT NULL,
    "explanationVi" TEXT NOT NULL,
    "commonMistakesJson" JSONB NOT NULL DEFAULT '[]',
    "examplesJson" JSONB NOT NULL DEFAULT '[]',
    "contentVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "reviewStatus" "CoachContentReviewStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachConcept_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachCompetency" (
    "id" TEXT NOT NULL,
    "curriculumId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "cefrLevel" "CefrLevel" NOT NULL,
    "skill" "CoachSkill" NOT NULL,
    "tier" "CoachCompetencyTier" NOT NULL,
    "canDoEn" TEXT NOT NULL,
    "canDoVi" TEXT NOT NULL,
    "teachingNotesVi" TEXT,
    "realWorldScenariosJson" JSONB NOT NULL DEFAULT '[]',
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "contentVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "reviewStatus" "CoachContentReviewStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachCompetency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachCompetencyConcept" (
    "id" TEXT NOT NULL,
    "competencyId" TEXT NOT NULL,
    "conceptId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 1.0,

    CONSTRAINT "CoachCompetencyConcept_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachCompetencyPrerequisite" (
    "id" TEXT NOT NULL,
    "competencyId" TEXT NOT NULL,
    "prerequisiteId" TEXT NOT NULL,

    CONSTRAINT "CoachCompetencyPrerequisite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mode" "CoachMode" NOT NULL DEFAULT 'GUIDED',
    "goal" TEXT NOT NULL DEFAULT 'general',
    "goalStatus" "CoachGoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "hasMicrophone" BOOLEAN NOT NULL DEFAULT true,
    "assessedLevel" "CoachAssessedLevel" NOT NULL DEFAULT 'PRE_A1',
    "verifiedLevel" "CoachAssessedLevel" NOT NULL DEFAULT 'PRE_A1',
    "learningLevel" "CefrLevel" NOT NULL DEFAULT 'A1',
    "targetLevel" "CefrLevel" NOT NULL DEFAULT 'A2',
    "verificationStatus" "CoachVerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "curriculumCode" TEXT NOT NULL DEFAULT 'cefr-core',
    "curriculumVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "policyVersion" TEXT NOT NULL DEFAULT 'v1.1.1',
    "skillProfilesJson" JSONB NOT NULL DEFAULT '{}',
    "tutorMemoryJson" JSONB NOT NULL DEFAULT '{}',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachUserMastery" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "competencyCode" TEXT NOT NULL,
    "lastCurriculumVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "status" "CoachMasteryStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "masteryScore" INTEGER NOT NULL DEFAULT 0,
    "assessmentConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "independentEvidenceWeightSum" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "passedContextsJson" JSONB NOT NULL DEFAULT '[]',
    "seenContextsJson" JSONB NOT NULL DEFAULT '[]',
    "remainingContextsForMastered" INTEGER NOT NULL DEFAULT 3,
    "lastAssessedAt" TIMESTAMP(3),
    "provisionalAt" TIMESTAMP(3),
    "masteredAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachUserMastery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachMasteryEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "competencyCode" TEXT NOT NULL,
    "attemptLogId" TEXT,
    "eventType" TEXT NOT NULL,
    "policyVersion" TEXT NOT NULL,
    "curriculumVersion" TEXT NOT NULL,
    "beforeStateJson" JSONB,
    "afterStateJson" JSONB NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoachMasteryEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachConceptMistake" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "conceptCode" TEXT NOT NULL,
    "conceptId" TEXT,
    "status" "CoachMistakeStatus" NOT NULL DEFAULT 'NEW',
    "occurrences" INTEGER NOT NULL DEFAULT 1,
    "passedContextsJson" JSONB NOT NULL DEFAULT '[]',
    "firstReviewPassAt" TIMESTAMP(3),
    "lastWrongSample" TEXT,
    "explanationVi" TEXT,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachConceptMistake_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachReviewSchedule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetType" "CoachReviewTargetType" NOT NULL,
    "targetKey" TEXT NOT NULL,
    "stability" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "reps" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "state" "FsrsState" NOT NULL DEFAULT 'NEW',
    "lastReviewedAt" TIMESTAMP(3),
    "nextDueAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachReviewSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "lessonType" "CoachLessonType" NOT NULL,
    "status" "CoachSessionStatus" NOT NULL DEFAULT 'GENERATING',
    "primarySkill" "CoachSkill" NOT NULL,
    "targetCompetencyCodes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "blocksJson" JSONB NOT NULL DEFAULT '[]',
    "progressJson" JSONB NOT NULL DEFAULT '{}',
    "serverHintCountsJson" JSONB NOT NULL DEFAULT '{}',
    "pendingGradeCount" INTEGER NOT NULL DEFAULT 0,
    "contentVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "promptVersion" TEXT,
    "generatorModel" TEXT,
    "curriculumVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "policyVersion" TEXT NOT NULL DEFAULT 'v1.1.1',
    "version" INTEGER NOT NULL DEFAULT 1,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachAssessmentItem" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "bankPool" "CoachItemBankPool" NOT NULL,
    "competencyCode" TEXT NOT NULL,
    "competencyId" TEXT,
    "conceptCodes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cefrLevel" "CefrLevel" NOT NULL,
    "skill" "CoachSkill" NOT NULL,
    "difficultyScore" DOUBLE PRECISION NOT NULL,
    "blockType" TEXT NOT NULL,
    "itemFamily" TEXT NOT NULL,
    "contextCategory" TEXT NOT NULL,
    "contextHash" TEXT NOT NULL,
    "isCurated" BOOLEAN NOT NULL DEFAULT false,
    "contentVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "reviewStatus" "CoachContentReviewStatus" NOT NULL DEFAULT 'ACTIVE',
    "rubricVersion" TEXT,
    "payloadJson" JSONB NOT NULL,
    "reportCount" INTEGER NOT NULL DEFAULT 0,
    "lastReportStatus" "CoachQuestionReportStatus",
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachAssessmentItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachExam" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "examType" "CoachExamType" NOT NULL,
    "targetLevel" "CefrLevel" NOT NULL,
    "status" "CoachExamStatus" NOT NULL DEFAULT 'GENERATING',
    "blueprintVersion" TEXT NOT NULL,
    "rubricVersion" TEXT NOT NULL,
    "policyVersion" TEXT NOT NULL DEFAULT 'v1.1.1',
    "curriculumVersion" TEXT NOT NULL DEFAULT 'v1.0.0',
    "hasMicrophone" BOOLEAN NOT NULL DEFAULT true,
    "itemsJson" JSONB NOT NULL DEFAULT '[]',
    "answersJson" JSONB NOT NULL DEFAULT '{}',
    "skillResultsJson" JSONB NOT NULL DEFAULT '{}',
    "overallScore" INTEGER,
    "passed" BOOLEAN,
    "verificationStatus" "CoachVerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "remedialRequired" BOOLEAN NOT NULL DEFAULT false,
    "remedialCompetencyCodes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cooldownUntil" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachExam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachAttemptLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT,
    "examId" TEXT,
    "assessmentItemId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "itemKey" TEXT NOT NULL,
    "competencyCode" TEXT NOT NULL,
    "skill" "CoachSkill" NOT NULL,
    "evidenceType" "CoachEvidenceType" NOT NULL,
    "inputMode" "CoachInputMode" NOT NULL,
    "gradingStatus" "CoachGradingStatus" NOT NULL DEFAULT 'PENDING_GRADE',
    "gradingConfidence" DOUBLE PRECISION,
    "reportStatus" "CoachQuestionReportStatus",
    "reportReason" TEXT,
    "reportedAt" TIMESTAMP(3),
    "reviewedByUserId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rawScore" INTEGER,
    "effectiveScore" INTEGER,
    "serverHintsUsed" INTEGER NOT NULL DEFAULT 0,
    "serverAttemptNo" INTEGER NOT NULL DEFAULT 1,
    "itemDifficultyLevel" "CoachAssessedLevel" NOT NULL,
    "competencyLevel" "CoachAssessedLevel" NOT NULL,
    "contextSignatureJson" JSONB NOT NULL,
    "answerPayloadJson" JSONB NOT NULL,
    "rubricVersion" TEXT,
    "graderModel" TEXT,
    "feedbackJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachAttemptLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CoachCurriculum_trackType_isActive_idx" ON "CoachCurriculum"("trackType", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "CoachCurriculum_code_version_key" ON "CoachCurriculum"("code", "version");

-- CreateIndex
CREATE UNIQUE INDEX "CoachConcept_code_key" ON "CoachConcept"("code");

-- CreateIndex
CREATE INDEX "CoachConcept_cefrLevel_domain_idx" ON "CoachConcept"("cefrLevel", "domain");

-- CreateIndex
CREATE INDEX "CoachConcept_reviewStatus_idx" ON "CoachConcept"("reviewStatus");

-- CreateIndex
CREATE INDEX "CoachCompetency_code_idx" ON "CoachCompetency"("code");

-- CreateIndex
CREATE INDEX "CoachCompetency_cefrLevel_skill_tier_idx" ON "CoachCompetency"("cefrLevel", "skill", "tier");

-- CreateIndex
CREATE UNIQUE INDEX "CoachCompetency_curriculumId_code_key" ON "CoachCompetency"("curriculumId", "code");

-- CreateIndex
CREATE INDEX "CoachCompetencyConcept_conceptId_idx" ON "CoachCompetencyConcept"("conceptId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachCompetencyConcept_competencyId_conceptId_key" ON "CoachCompetencyConcept"("competencyId", "conceptId");

-- CreateIndex
CREATE INDEX "CoachCompetencyPrerequisite_prerequisiteId_idx" ON "CoachCompetencyPrerequisite"("prerequisiteId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachCompetencyPrerequisite_competencyId_prerequisiteId_key" ON "CoachCompetencyPrerequisite"("competencyId", "prerequisiteId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachProfile_userId_key" ON "CoachProfile"("userId");

-- CreateIndex
CREATE INDEX "CoachProfile_mode_goalStatus_idx" ON "CoachProfile"("mode", "goalStatus");

-- CreateIndex
CREATE INDEX "CoachUserMastery_userId_status_idx" ON "CoachUserMastery"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CoachUserMastery_userId_competencyCode_key" ON "CoachUserMastery"("userId", "competencyCode");

-- CreateIndex
CREATE INDEX "CoachMasteryEvent_userId_competencyCode_createdAt_idx" ON "CoachMasteryEvent"("userId", "competencyCode", "createdAt");

-- CreateIndex
CREATE INDEX "CoachMasteryEvent_attemptLogId_idx" ON "CoachMasteryEvent"("attemptLogId");

-- CreateIndex
CREATE INDEX "CoachConceptMistake_userId_status_idx" ON "CoachConceptMistake"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CoachConceptMistake_userId_conceptCode_key" ON "CoachConceptMistake"("userId", "conceptCode");

-- CreateIndex
CREATE INDEX "CoachReviewSchedule_userId_nextDueAt_idx" ON "CoachReviewSchedule"("userId", "nextDueAt");

-- CreateIndex
CREATE UNIQUE INDEX "CoachReviewSchedule_userId_targetType_targetKey_key" ON "CoachReviewSchedule"("userId", "targetType", "targetKey");

-- CreateIndex
CREATE UNIQUE INDEX "CoachSession_idempotencyKey_key" ON "CoachSession"("idempotencyKey");

-- CreateIndex
CREATE INDEX "CoachSession_userId_status_createdAt_idx" ON "CoachSession"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "CoachSession_userId_completedAt_idx" ON "CoachSession"("userId", "completedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CoachAssessmentItem_code_key" ON "CoachAssessmentItem"("code");

-- CreateIndex
CREATE UNIQUE INDEX "CoachAssessmentItem_contextHash_key" ON "CoachAssessmentItem"("contextHash");

-- CreateIndex
CREATE INDEX "CoachAssessmentItem_bankPool_cefrLevel_skill_isCurated_isAc_idx" ON "CoachAssessmentItem"("bankPool", "cefrLevel", "skill", "isCurated", "isActive");

-- CreateIndex
CREATE INDEX "CoachAssessmentItem_competencyCode_bankPool_isActive_idx" ON "CoachAssessmentItem"("competencyCode", "bankPool", "isActive");

-- CreateIndex
CREATE INDEX "CoachAssessmentItem_reviewStatus_idx" ON "CoachAssessmentItem"("reviewStatus");

-- CreateIndex
CREATE UNIQUE INDEX "CoachExam_idempotencyKey_key" ON "CoachExam"("idempotencyKey");

-- CreateIndex
CREATE INDEX "CoachExam_userId_examType_createdAt_idx" ON "CoachExam"("userId", "examType", "createdAt");

-- CreateIndex
CREATE INDEX "CoachExam_userId_status_idx" ON "CoachExam"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CoachAttemptLog_idempotencyKey_key" ON "CoachAttemptLog"("idempotencyKey");

-- CreateIndex
CREATE INDEX "CoachAttemptLog_userId_competencyCode_createdAt_idx" ON "CoachAttemptLog"("userId", "competencyCode", "createdAt");

-- CreateIndex
CREATE INDEX "CoachAttemptLog_examId_idx" ON "CoachAttemptLog"("examId");

-- CreateIndex
CREATE INDEX "CoachAttemptLog_gradingStatus_idx" ON "CoachAttemptLog"("gradingStatus");

-- CreateIndex
CREATE INDEX "CoachAttemptLog_reportStatus_idx" ON "CoachAttemptLog"("reportStatus");

-- CreateIndex
CREATE UNIQUE INDEX "CoachAttemptLog_sessionId_itemKey_serverAttemptNo_key" ON "CoachAttemptLog"("sessionId", "itemKey", "serverAttemptNo");

-- CreateIndex
CREATE INDEX "AIRequestLog_userId_createdAt_idx" ON "AIRequestLog"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "CoachCompetency" ADD CONSTRAINT "CoachCompetency_curriculumId_fkey" FOREIGN KEY ("curriculumId") REFERENCES "CoachCurriculum"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachCompetencyConcept" ADD CONSTRAINT "CoachCompetencyConcept_competencyId_fkey" FOREIGN KEY ("competencyId") REFERENCES "CoachCompetency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachCompetencyConcept" ADD CONSTRAINT "CoachCompetencyConcept_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "CoachConcept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachCompetencyPrerequisite" ADD CONSTRAINT "CoachCompetencyPrerequisite_competencyId_fkey" FOREIGN KEY ("competencyId") REFERENCES "CoachCompetency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachCompetencyPrerequisite" ADD CONSTRAINT "CoachCompetencyPrerequisite_prerequisiteId_fkey" FOREIGN KEY ("prerequisiteId") REFERENCES "CoachCompetency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachProfile" ADD CONSTRAINT "CoachProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachUserMastery" ADD CONSTRAINT "CoachUserMastery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachMasteryEvent" ADD CONSTRAINT "CoachMasteryEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachMasteryEvent" ADD CONSTRAINT "CoachMasteryEvent_attemptLogId_fkey" FOREIGN KEY ("attemptLogId") REFERENCES "CoachAttemptLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachConceptMistake" ADD CONSTRAINT "CoachConceptMistake_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachConceptMistake" ADD CONSTRAINT "CoachConceptMistake_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "CoachConcept"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachReviewSchedule" ADD CONSTRAINT "CoachReviewSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachSession" ADD CONSTRAINT "CoachSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAssessmentItem" ADD CONSTRAINT "CoachAssessmentItem_competencyId_fkey" FOREIGN KEY ("competencyId") REFERENCES "CoachCompetency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachExam" ADD CONSTRAINT "CoachExam_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAttemptLog" ADD CONSTRAINT "CoachAttemptLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAttemptLog" ADD CONSTRAINT "CoachAttemptLog_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "CoachSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAttemptLog" ADD CONSTRAINT "CoachAttemptLog_examId_fkey" FOREIGN KEY ("examId") REFERENCES "CoachExam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAttemptLog" ADD CONSTRAINT "CoachAttemptLog_assessmentItemId_fkey" FOREIGN KEY ("assessmentItemId") REFERENCES "CoachAssessmentItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

