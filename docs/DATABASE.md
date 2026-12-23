# Database Design — English Learning AI Platform

## 1. Engine & ORM
- **Database**: PostgreSQL 16
- **ORM**: Prisma (`apps/api/prisma/schema.prisma`)
- **Job Queue**: `pg-boss` (uses dedicated `pgboss` schema in the same PostgreSQL instance)

## 2. Core Entities (Full Target Schema)
- **Identity & Settings**: `User`, `UserPreference`, `RefreshToken`
- **Lessons & Media**: `Lesson`, `MediaAsset`, `ProcessingJob`
- **Transcript**: `Transcript`, `TranscriptSentence`, `TranscriptWord`
- **Listening**: `Exercise`, `ExerciseAttempt`
- **Vocabulary & FSRS**: `VocabularyItem`, `VocabularyContext`, `UserVocabulary`, `VocabularyReview`
- **Translation**: `TranslationExercise`, `TranslationAttempt`
- **Writing**: `WritingExercise`, `WritingAttempt`
- **Progress & Mistakes**: `LearningMistake`, `LearningSession`, `DailyLearningStat`
- **AI Governance**: `AIProviderConfig`, `AITaskConfig`, `AIPromptTemplate`, `AIRequestLog` *(includes `estimatedCostUsd` for `$0` Cost Dashboard telemetry)*
- **Luma Coach v3.1 (14 Models, Policy v1.1.1)**:
  - Curriculum & Content: `CoachCurriculum` (`CEFR_CORE` A1–C2 + `SPECIALIZED` tracks), `CoachConcept`, `CoachCompetency`, `CoachCompetencyConcept`, `CoachCompetencyPrerequisite` (acyclic DAG), `CoachAssessmentItem` (`PRACTICE` vs strictly isolated `ASSESSMENT_EXAM` pool with `reviewStatus` & `reportCount`).
  - Learner State & Audit: `CoachProfile` (SSOT for mode, 5 CEFR variables, `goalStatus`, `verificationStatus`, optimistic lock `version`), `CoachUserMastery` (keyed by canonical `competencyCode`), `CoachMasteryEvent` (immutable audit trail), `CoachConceptMistake` (5-state mistake lifecycle), `CoachReviewSchedule` (FSRS spaced repetition).
  - Execution & Evidence: `CoachSession` (reusable blocks, `serverHintCountsJson`, `pendingGradeCount`, `COMPLETED_PENDING_GRADE`), `CoachExam` (`PLACEMENT`, `CHALLENGE`, `WEEKLY_CHECK`, `LEVEL_UP`, `SUPPLEMENTAL_SPEAKING`), `CoachAttemptLog` (server-trust evidence, `idempotencyKey`, 4-state question report workflow).

## 3. Phase 0 Initial Schema
Phase 0 initializes Prisma with `User`, `UserPreference`, `RefreshToken`, and `SystemSetting` (or core foundation models) so database connectivity, migrations, and health checks are verified early. Subsequent phases expand the schema via incremental Prisma migrations.

## 4. Indexing & Integrity Rules
- Foreign keys with explicit `onDelete` (`Cascade` for user-owned child records, `Restrict`/`SetNull` where audit history is needed).
- Composite indexes on `(userId, createdAt)`, `(userId, status)`, `(userId, nextDueAt)` for fast dashboard and FSRS queries.
- Media binaries are **never** stored in PostgreSQL; only metadata and relative storage paths are stored.
