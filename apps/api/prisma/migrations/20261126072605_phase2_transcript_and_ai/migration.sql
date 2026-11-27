-- AlterTable
ALTER TABLE "Lesson" ADD COLUMN     "retainVideo" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Transcript" (
    "id" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "rawText" TEXT NOT NULL,
    "originalPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transcript_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranscriptSentence" (
    "id" TEXT NOT NULL,
    "transcriptId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "startMs" INTEGER,
    "endMs" INTEGER,
    "enText" TEXT NOT NULL,
    "viText" TEXT,
    "cefrLevel" "CefrLevel",

    CONSTRAINT "TranscriptSentence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranscriptWord" (
    "id" TEXT NOT NULL,
    "sentenceId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "word" TEXT NOT NULL,
    "normalizedWord" TEXT NOT NULL,
    "startMs" INTEGER,
    "endMs" INTEGER,
    "confidence" DOUBLE PRECISION,

    CONSTRAINT "TranscriptWord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIRequestLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "lessonId" TEXT,
    "task" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "latencyMs" INTEGER NOT NULL,
    "promptTokens" INTEGER,
    "completionTokens" INTEGER,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIRequestLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Transcript_lessonId_key" ON "Transcript"("lessonId");

-- CreateIndex
CREATE INDEX "TranscriptSentence_transcriptId_orderIndex_idx" ON "TranscriptSentence"("transcriptId", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "TranscriptSentence_transcriptId_orderIndex_key" ON "TranscriptSentence"("transcriptId", "orderIndex");

-- CreateIndex
CREATE INDEX "TranscriptWord_sentenceId_orderIndex_idx" ON "TranscriptWord"("sentenceId", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "TranscriptWord_sentenceId_orderIndex_key" ON "TranscriptWord"("sentenceId", "orderIndex");

-- CreateIndex
CREATE INDEX "AIRequestLog_lessonId_idx" ON "AIRequestLog"("lessonId");

-- CreateIndex
CREATE INDEX "AIRequestLog_createdAt_idx" ON "AIRequestLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Transcript" ADD CONSTRAINT "Transcript_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranscriptSentence" ADD CONSTRAINT "TranscriptSentence_transcriptId_fkey" FOREIGN KEY ("transcriptId") REFERENCES "Transcript"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranscriptWord" ADD CONSTRAINT "TranscriptWord_sentenceId_fkey" FOREIGN KEY ("sentenceId") REFERENCES "TranscriptSentence"("id") ON DELETE CASCADE ON UPDATE CASCADE;
