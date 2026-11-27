-- CreateEnum
CREATE TYPE "WritingMode" AS ENUM ('SENTENCE_CONSTRUCTION', 'SENTENCE_REWRITING', 'GUIDED_WRITING', 'PARAGRAPH_TRANSLATION', 'LESSON_SUMMARIZATION', 'FREE_WRITING', 'VOCABULARY_WRITING');

-- CreateEnum
CREATE TYPE "MistakeCategory" AS ENUM ('GRAMMAR', 'SPELLING', 'WORD_CHOICE', 'NATURALNESS', 'STRUCTURE');

-- CreateTable
CREATE TABLE "TranslationAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "sentenceId" TEXT NOT NULL,
    "viPrompt" TEXT NOT NULL,
    "expectedEn" TEXT NOT NULL,
    "userTranslation" TEXT NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "semanticScore" INTEGER NOT NULL,
    "grammarScore" INTEGER NOT NULL,
    "vocabularyScore" INTEGER NOT NULL,
    "naturalnessScore" INTEGER NOT NULL,
    "spellingScore" INTEGER NOT NULL,
    "feedbackJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TranslationAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WritingAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT,
    "mode" "WritingMode" NOT NULL,
    "promptText" TEXT NOT NULL,
    "targetVocab" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "userText" TEXT NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "feedbackJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WritingAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningMistake" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT,
    "sourceType" TEXT NOT NULL,
    "category" "MistakeCategory" NOT NULL,
    "originalText" TEXT NOT NULL,
    "correction" TEXT NOT NULL,
    "explanationVi" TEXT NOT NULL,
    "occurrenceCount" INTEGER NOT NULL DEFAULT 1,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearningMistake_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TranslationAttempt_userId_lessonId_idx" ON "TranslationAttempt"("userId", "lessonId");

-- CreateIndex
CREATE INDEX "TranslationAttempt_userId_createdAt_idx" ON "TranslationAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "WritingAttempt_userId_createdAt_idx" ON "WritingAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "LearningMistake_userId_category_idx" ON "LearningMistake"("userId", "category");

-- CreateIndex
CREATE INDEX "LearningMistake_userId_lastSeenAt_idx" ON "LearningMistake"("userId", "lastSeenAt");

-- AddForeignKey
ALTER TABLE "TranslationAttempt" ADD CONSTRAINT "TranslationAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WritingAttempt" ADD CONSTRAINT "WritingAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningMistake" ADD CONSTRAINT "LearningMistake_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
