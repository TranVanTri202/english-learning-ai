import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  CheckListeningDto,
  CheckListeningResultDto,
  CheckListeningWordDto,
  CheckListeningWordResultDto,
  ListeningDifficultyApi,
  ListeningExerciseSetDto,
  ListeningHintDto,
  ListeningHintResultDto,
  ListeningHistoryDto,
  ListeningModeApi,
  RevealListeningWordDto,
  RevealListeningWordResultDto,
} from "@english-learning/contracts";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  evaluateDictation,
  isWordMatch,
  selectBlankIndices,
} from "./listening-engine";

@Injectable()
export class ListeningService {
  constructor(private readonly prisma: PrismaService) {}

  async getExercisesForLesson(
    userId: string,
    lessonId: string,
    mode: ListeningModeApi,
    difficulty: ListeningDifficultyApi,
  ): Promise<ListeningExerciseSetDto> {
    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, OR: [{ userId }, { isPublic: true }] },
      include: {
        transcript: {
          include: {
            sentences: {
              orderBy: { orderIndex: "asc" },
              include: { words: { orderBy: { orderIndex: "asc" } } },
            },
          },
        },
      },
    });

    if (!lesson || !lesson.transcript) {
      throw new NotFoundException("Lesson transcript not found");
    }

    const isSoundCueOnly = (text: string) =>
      text.replace(/\[[^\]]*\]|\([^)]*\)|[♪♫]/g, "").trim().length === 0;

    const filteredRawSentences = lesson.transcript.sentences.filter(
      (s) => !isSoundCueOnly(s.enText),
    );
    const activeSentences =
      filteredRawSentences.length > 0
        ? filteredRawSentences
        : lesson.transcript.sentences;

    const isCueWord = (word: string) =>
      /^[\s]*(\[[^\]]*\]|\([^)]*\)|[♪♫]+)[\s.,!?]*$/u.test(word.trim());

    const sentences = activeSentences.map((sentence) => {
      const strippedWords = sentence.words.filter((w) => !isCueWord(w.word));
      const cleanWords = strippedWords.length > 0 ? strippedWords : sentence.words;

      const blankIndices =
        mode === "FILL_BLANKS"
          ? new Set(selectBlankIndices(cleanWords, difficulty))
          : new Set<number>();

      const tokens = cleanWords.map((w) => {
        const isBlank = mode === "DICTATION" || blankIndices.has(w.orderIndex);
        return {
          wordIndex: w.orderIndex,
          display: isBlank ? null : w.word,
          isBlank,
          startMs: w.startMs,
          endMs: w.endMs,
        };
      });

      const blanks =
        mode === "FILL_BLANKS"
          ? cleanWords
              .filter((w) => blankIndices.has(w.orderIndex))
              .map((w) => ({
                wordIndex: w.orderIndex,
                charLength: Math.max(3, w.normalizedWord.length),
              }))
          : [];

      return {
        sentenceId: sentence.id,
        orderIndex: sentence.orderIndex,
        startMs: sentence.startMs,
        endMs: sentence.endMs,
        viText: sentence.viText,
        tokens,
        blanks,
      };
    });

    return {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      mode,
      difficulty,
      sentences,
    };
  }

  async checkAnswer(
    userId: string,
    dto: CheckListeningDto,
  ): Promise<CheckListeningResultDto> {
    const sentence = await this.prisma.transcriptSentence.findFirst({
      where: {
        id: dto.sentenceId,
        transcript: {
          lessonId: dto.lessonId,
          lesson: { OR: [{ userId }, { isPublic: true }] },
        },
      },
      include: { words: { orderBy: { orderIndex: "asc" } } },
    });

    if (!sentence) {
      throw new NotFoundException("Sentence not found");
    }

    let isCorrect = false;
    let accuracyPercent = 0;
    const blankResults: Record<string, { correct: boolean; expected: string }> = {};

    if (dto.revealed) {
      isCorrect = false;
      accuracyPercent = 0;
      const blankIndices = selectBlankIndices(sentence.words, dto.difficulty);
      for (const idx of blankIndices) {
        const wordObj = sentence.words.find((w) => w.orderIndex === idx);
        if (wordObj) {
          blankResults[String(idx)] = { correct: false, expected: wordObj.word };
        }
      }
    } else if (dto.mode === "FILL_BLANKS") {
      const blankIndices = selectBlankIndices(sentence.words, dto.difficulty);
      const answers = dto.blankAnswers ?? {};
      let correctCount = 0;

      for (const idx of blankIndices) {
        const wordObj = sentence.words.find((w) => w.orderIndex === idx);
        if (!wordObj) continue;
        const userAns = answers[String(idx)] ?? "";
        const ok = isWordMatch(wordObj.word, userAns);
        if (ok) correctCount++;
        blankResults[String(idx)] = { correct: ok, expected: wordObj.word };
      }

      const totalBlanks = blankIndices.length || 1;
      accuracyPercent = Math.round((correctCount / totalBlanks) * 100);
      isCorrect = correctCount === blankIndices.length;
    } else if (dto.mode === "DICTATION") {
      const evalResult = evaluateDictation(sentence.enText, dto.dictationText ?? "");
      isCorrect = evalResult.isCorrect;
      accuracyPercent = evalResult.accuracyPercent;
    } else {
      isCorrect = true;
      accuracyPercent = 100;
    }

    await this.prisma.exerciseAttempt.create({
      data: {
        userId,
        lessonId: dto.lessonId,
        sentenceId: dto.sentenceId,
        mode: dto.mode,
        difficulty: dto.difficulty,
        userAnswers: (dto.blankAnswers ?? { dictationText: dto.dictationText ?? "" }) as Prisma.InputJsonValue,
        isCorrect,
        accuracyPercent,
        hintUsed: dto.hintUsed ?? false,
        revealed: dto.revealed ?? false,
      },
    });

    await this.prisma.lesson.update({
      where: { id: dto.lessonId },
      data: { lastStudiedAt: new Date() },
    });

    return {
      isCorrect,
      accuracyPercent,
      expectedSentence: sentence.enText,
      blankResults,
    };
  }

  async checkWord(
    userId: string,
    dto: CheckListeningWordDto,
  ): Promise<CheckListeningWordResultDto> {
    const wordObj = await this.prisma.transcriptWord.findFirst({
      where: {
        sentenceId: dto.sentenceId,
        orderIndex: dto.wordIndex,
        sentence: {
          transcript: {
            lessonId: dto.lessonId,
            lesson: { OR: [{ userId }, { isPublic: true }] },
          },
        },
      },
      select: { word: true },
    });

    if (!wordObj) {
      throw new NotFoundException("Word not found");
    }

    return {
      correct: isWordMatch(wordObj.word, dto.answer),
    };
  }

  async revealWord(
    userId: string,
    dto: RevealListeningWordDto,
  ): Promise<RevealListeningWordResultDto> {
    const wordObj = await this.prisma.transcriptWord.findFirst({
      where: {
        sentenceId: dto.sentenceId,
        orderIndex: dto.wordIndex,
        sentence: {
          transcript: {
            lessonId: dto.lessonId,
            lesson: { OR: [{ userId }, { isPublic: true }] },
          },
        },
      },
      select: { word: true },
    });

    if (!wordObj) {
      throw new NotFoundException("Word not found");
    }

    return {
      word: wordObj.word,
    };
  }

  async getHint(userId: string, dto: ListeningHintDto): Promise<ListeningHintResultDto> {
    const sentence = await this.prisma.transcriptSentence.findFirst({
      where: {
        id: dto.sentenceId,
        transcript: {
          lessonId: dto.lessonId,
          lesson: { OR: [{ userId }, { isPublic: true }] },
        },
      },
      include: { words: { orderBy: { orderIndex: "asc" } } },
    });

    if (!sentence) {
      throw new NotFoundException("Sentence not found");
    }

    if (dto.wordIndex !== undefined) {
      const target = sentence.words.find((w) => w.orderIndex === dto.wordIndex);
      if (target) {
        const clean = target.normalizedWord || target.word;
        const first = clean.charAt(0);
        return {
          hintText: `${first}${"_".repeat(Math.max(1, clean.length - 1))} (${clean.length})`,
        };
      }
    }

    const firstWord = sentence.words[0]?.word ?? "";
    return {
      hintText: `${firstWord.charAt(0)}... (${sentence.words.length} words)`,
    };
  }

  async getHistory(userId: string, lessonId: string): Promise<ListeningHistoryDto> {
    const attempts = await this.prisma.exerciseAttempt.findMany({
      where: { userId, lessonId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    const totalAttempts = attempts.length;
    const correctAttempts = attempts.filter((a) => a.isCorrect).length;
    const averageAccuracy =
      totalAttempts > 0
        ? Math.round(
            attempts.reduce((sum, a) => sum + a.accuracyPercent, 0) / totalAttempts,
          )
        : 0;

    return {
      totalAttempts,
      correctAttempts,
      averageAccuracy,
      recentAttempts: attempts.map((a) => ({
        id: a.id,
        sentenceId: a.sentenceId,
        mode: a.mode,
        difficulty: a.difficulty,
        isCorrect: a.isCorrect,
        accuracyPercent: a.accuracyPercent,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }
}
