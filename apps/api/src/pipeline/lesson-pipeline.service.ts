import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { CefrLevel, Prisma } from "@prisma/client";
import { createHash } from "crypto";
import { mkdir, readFile, rm, stat } from "fs/promises";
import { join } from "path";
import { GroqSttService, normalizeToken } from "../ai/groq-stt.service";
import { OpenRouterLlmService } from "../ai/openrouter-llm.service";
import { FfmpegService } from "../media/ffmpeg.service";
import { UrlSecurityService } from "../media/url-security.service";
import { YouTubeService } from "../media/youtube.service";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";

const VIETNAMESE_CHAR_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi;

function assertEnglishContent(language: string, rawText: string): void {
  const normalizedLang = language.trim().toLowerCase();
  if (normalizedLang && normalizedLang !== "en" && normalizedLang !== "english") {
    throw new Error(
      `Nội dung âm thanh không phải tiếng Anh (phát hiện ngôn ngữ: ${language}). Vui lòng chọn video hoặc audio tiếng Anh.`,
    );
  }

  const trimmed = rawText.trim();
  if (trimmed.length >= 20) {
    const letters = trimmed.replace(/[^a-zA-Z\u00C0-\u1EF9]/g, "");
    const viMatches = trimmed.match(VIETNAMESE_CHAR_REGEX) ?? [];
    if (letters.length > 0 && viMatches.length / letters.length > 0.03) {
      throw new Error(
        "Phát hiện nội dung tiếng Việt (không phải tiếng Anh). Vui lòng nhập video, audio hoặc phụ đề tiếng Anh.",
      );
    }
  }
}

@Injectable()
export class LessonPipelineService {
  private readonly logger = new Logger(LessonPipelineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly storageService: StorageService,
    private readonly urlSecurity: UrlSecurityService,
    private readonly ffmpeg: FfmpegService,
    private readonly youtube: YouTubeService,
    private readonly groqStt: GroqSttService,
    private readonly openRouter: OpenRouterLlmService,
  ) {}

  async processLesson(lessonId: string, jobId: string): Promise<void> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        mediaAssets: true,
        transcript: { include: { sentences: { orderBy: { orderIndex: "asc" } } } },
      },
    });

    if (!lesson) {
      throw new Error(`Lesson ${lessonId} not found`);
    }

    const maxUploadMb = Number(this.configService.get<string>("MAX_UPLOAD_MB") ?? "100");
    const maxBytes = maxUploadMb * 1024 * 1024;
    const maxDuration = Number(
      this.configService.get<string>("MAX_MEDIA_DURATION_SECONDS") ?? "1800",
    );

    const lessonDir = await this.storageService.ensureDir(`lessons/${lesson.id}`);
    const tempDir = join(lessonDir, "tmp");
    await mkdir(tempDir, { recursive: true });

    try {
      await this.prisma.processingJob.update({
        where: { id: jobId },
        data: { status: "ACTIVE", startedAt: new Date(), attempts: { increment: 1 } },
      });

      let normalizedAsset = lesson.mediaAssets.find((a) => a.kind === "NORMALIZED_AUDIO");
      let durationSeconds = lesson.durationSeconds ?? 0;

      // Stage 1 & 2: Download & Extract Audio (skipped for YOUTUBE_EMBED)
      if (lesson.sourceType !== "YOUTUBE_EMBED" && !normalizedAsset) {
        let sourceAsset = lesson.mediaAssets.find((a) => a.kind === "ORIGINAL_VIDEO");
        const sourcePath = sourceAsset
          ? this.storageService.resolveSafePath(sourceAsset.storagePath)
          : join(tempDir, "source.bin");

        if (!sourceAsset && lesson.sourceType === "DIRECT_URL") {
          if (!lesson.sourceUrl) {
            throw new Error("Lesson missing sourceUrl");
          }
          await this.setStage(lesson.id, jobId, "DOWNLOADING", 15);
          const downloaded = this.urlSecurity.isSocialVideoUrl(lesson.sourceUrl)
            ? await this.urlSecurity.downloadSocialVideoWithYtDlp(
                lesson.sourceUrl,
                sourcePath,
                maxBytes,
              )
            : await this.urlSecurity.safeDownloadToFile(
                lesson.sourceUrl,
                sourcePath,
                maxBytes,
              );
          const relPath = `lessons/${lesson.id}/tmp/source.bin`;
          sourceAsset = await this.prisma.mediaAsset.create({
            data: {
              lessonId: lesson.id,
              kind: "ORIGINAL_VIDEO",
              mimeType: downloaded.contentType,
              storagePath: relPath,
              sizeBytes: BigInt(downloaded.sizeBytes),
              retained: lesson.retainVideo,
            },
          });
        } else if (!sourceAsset) {
          throw new Error("No uploaded media file found for lesson");
        }

        await this.setStage(lesson.id, jobId, "EXTRACTING_AUDIO", 35);
        const probe = await this.ffmpeg.probe(sourcePath);
        if (probe.durationSeconds > maxDuration) {
          throw new Error(
            `Media duration (${probe.durationSeconds}s) exceeds maximum allowed (${maxDuration}s)`,
          );
        }
        durationSeconds = probe.durationSeconds;

        const normalizedRelPath = `lessons/${lesson.id}/audio.mp3`;
        const normalizedFullPath = this.storageService.resolveSafePath(normalizedRelPath);
        await this.ffmpeg.extractAndNormalizeAudio(sourcePath, normalizedFullPath);

        const audioStat = await stat(normalizedFullPath);
        const audioBuf = await readFile(normalizedFullPath);
        const sha256 = createHash("sha256").update(audioBuf).digest("hex");

        normalizedAsset = await this.prisma.mediaAsset.create({
          data: {
            lessonId: lesson.id,
            kind: "NORMALIZED_AUDIO",
            mimeType: "audio/mpeg",
            storagePath: normalizedRelPath,
            sizeBytes: BigInt(audioStat.size),
            durationSeconds,
            sha256,
            retained: true,
          },
        });

        await this.prisma.lesson.update({
          where: { id: lesson.id },
          data: { durationSeconds, sourceHash: sha256 },
        });
      }

      // Stage 3: Transcribe (Groq Whisper for audio/video, or YouTube captions / SRT for YOUTUBE_EMBED)
      let transcript = lesson.transcript;
      if (!transcript && lesson.sourceType === "YOUTUBE_EMBED") {
        await this.setStage(lesson.id, jobId, "TRANSCRIBING", 55);
        let segments = lesson.subtitleText?.trim()
          ? this.youtube.parseSrtOrVtt(lesson.subtitleText)
          : lesson.youtubeVideoId
            ? await this.youtube.fetchPublicCaptions(lesson.youtubeVideoId)
            : [];

        if (segments.length === 0) {
          throw new Error("No captions or subtitles found for YouTube video");
        }

        // If YouTube ASR captions lack punctuation (<30% end with . ? !) AND have
        // real word-level millisecond timestamps, ask LLM to group by wordIndex
        // while keeping 100% authentic millisecond timestamps deterministically.
        const punctuatedRatio =
          segments.filter((s) => /[.!?]["')\]]*$/.test(s.text.trim())).length /
          segments.length;
        const flatTimedWords = segments.flatMap((s) => s.words ?? []);
        if (
          punctuatedRatio < 0.3 &&
          flatTimedWords.length >= 10 &&
          this.configService.get<string>("OPENROUTER_API_KEY")
        ) {
          try {
            const batchWordLimit = 140;
            const refined: typeof segments = [];
            for (let offset = 0; offset < flatTimedWords.length; offset += batchWordLimit) {
              const slice = flatTimedWords.slice(offset, offset + batchWordLimit);
              const llmGroups = await this.openRouter.restorePunctuationByWordIndex(
                slice.map((w, idx) => ({ index: idx, word: w.word })),
                { userId: lesson.userId, lessonId: lesson.id },
              );

              let cursor = 0;
              for (const g of llmGroups) {
                const start = Math.max(cursor, Math.min(g.startIndex, slice.length - 1));
                const end = Math.max(start, Math.min(g.endIndex, slice.length - 1));
                if (start > cursor) {
                  const gapWords = slice.slice(cursor, start);
                  refined.push({
                    startMs: gapWords[0]!.startMs,
                    endMs: gapWords[gapWords.length - 1]!.endMs,
                    text: gapWords.map((w) => w.word).join(" "),
                    words: gapWords,
                  });
                }
                const groupWords = slice.slice(start, end + 1);
                if (groupWords.length > 0) {
                  refined.push({
                    startMs: groupWords[0]!.startMs,
                    endMs: Math.max(
                      groupWords[0]!.startMs + 150,
                      groupWords[groupWords.length - 1]!.endMs,
                    ),
                    text: g.text.trim(),
                    words: groupWords,
                  });
                }
                cursor = end + 1;
              }
              if (cursor < slice.length) {
                const tailWords = slice.slice(cursor);
                refined.push({
                  startMs: tailWords[0]!.startMs,
                  endMs: tailWords[tailWords.length - 1]!.endMs,
                  text: tailWords.map((w) => w.word).join(" "),
                  words: tailWords,
                });
              }
            }

            if (refined.length > 0) {
              // Enforce strict 0-overlap across refined sentences
              for (let i = 0; i < refined.length - 1; i++) {
                const curr = refined[i]!;
                const next = refined[i + 1]!;
                if (next.startMs > curr.startMs && curr.endMs > next.startMs) {
                  curr.endMs = next.startMs;
                }
              }
              segments = refined;
            }
          } catch (segErr) {
            this.logger.warn(
              `Word-index punctuation restoration skipped for lesson ${lesson.id}: ${segErr instanceof Error ? segErr.message : String(segErr)}`,
            );
          }
        }

        const rawYoutubeText = segments.map((s) => s.text).join(" ");
        assertEnglishContent("en", rawYoutubeText);

        const totalDuration = Math.ceil((segments[segments.length - 1]?.endMs ?? 0) / 1000);
        await this.prisma.lesson.update({
          where: { id: lesson.id },
          data: { durationSeconds: totalDuration },
        });

        transcript = await this.prisma.transcript.create({
          data: {
            lessonId: lesson.id,
            language: "en",
            provider: lesson.subtitleText?.trim() ? "user_subtitles" : "youtube_captions",
            model: "captions",
            rawText: segments.map((s) => s.text).join(" "),
            sentences: {
              create: segments.map((seg, idx) => ({
                orderIndex: idx,
                startMs: seg.startMs,
                endMs: seg.endMs,
                enText: seg.text,
                words: {
                  create:
                    seg.words && seg.words.length > 0
                      ? seg.words.map((w, wIdx) => ({
                          orderIndex: wIdx,
                          word: w.word,
                          normalizedWord: normalizeToken(w.word),
                          startMs: w.startMs,
                          endMs: w.endMs,
                        }))
                      : seg.text
                          .split(/\s+/)
                          .filter(Boolean)
                          .map((token, wIdx) => ({
                            orderIndex: wIdx,
                            word: token,
                            normalizedWord: normalizeToken(token),
                            startMs: null,
                            endMs: null,
                          })),
                },
              })),
            },
          },
          include: { sentences: { orderBy: { orderIndex: "asc" } } },
        });
      } else if (!transcript && normalizedAsset) {
        await this.setStage(lesson.id, jobId, "TRANSCRIBING", 60);
        const normalizedFullPath = this.storageService.resolveSafePath(
          normalizedAsset.storagePath,
        );
        const chunks = await this.ffmpeg.splitAudioChunks(
          normalizedFullPath,
          tempDir,
          durationSeconds,
        );

        const stt = await this.groqStt.transcribeChunks(chunks, {
          userId: lesson.userId,
          lessonId: lesson.id,
        });

        assertEnglishContent(stt.language, stt.rawText);

        transcript = await this.prisma.transcript.create({
          data: {
            lessonId: lesson.id,
            language: stt.language,
            provider: stt.provider,
            model: stt.model,
            rawText: stt.rawText,
            originalPayload: stt.rawPayloads as unknown as Prisma.InputJsonValue,
            sentences: {
              create: stt.segments.map((seg, idx) => ({
                orderIndex: idx,
                startMs: seg.startMs,
                endMs: seg.endMs,
                enText: seg.text,
                words: {
                  create: seg.words.map((w, wIdx) => ({
                    orderIndex: wIdx,
                    word: w.word,
                    normalizedWord: w.normalizedWord,
                    startMs: w.startMs,
                    endMs: w.endMs,
                  })),
                },
              })),
            },
          },
          include: { sentences: { orderBy: { orderIndex: "asc" } } },
        });
      }

      // Mark lesson READY immediately once transcript exists so user can start practicing without waiting for slow free LLM translation
      await this.prisma.lesson.update({
        where: { id: lesson.id },
        data: { status: "READY", progressPercent: 100, errorMessage: null },
      });

      // Stage 4: Translate & Estimate CEFR via OpenRouter (best-effort, non-blocking)
      const needsTranslation = transcript ? transcript.sentences.some((s) => !s.viText) : false;
      if (transcript && needsTranslation && transcript.sentences.length > 0 && this.configService.get<string>("OPENROUTER_API_KEY")) {
        try {
          const untranslated = transcript.sentences.filter((s) => !s.viText);
          const batchSize = 15;
          let estimatedCefr: CefrLevel | null = null;

          for (let i = 0; i < untranslated.length; i += batchSize) {
            const batch = untranslated.slice(i, i + batchSize);
            try {
              const analysis = await this.openRouter.translateAndAnalyzeLesson(
                batch.map((s) => ({
                  orderIndex: s.orderIndex,
                  enText: s.enText,
                })),
                { userId: lesson.userId, lessonId: lesson.id },
              );
              if (!estimatedCefr && analysis.cefrLevel) {
                estimatedCefr = analysis.cefrLevel as CefrLevel;
              }
              const viMap = new Map(analysis.sentences.map((s) => [s.orderIndex, s]));
              await this.prisma.$transaction(
                batch.map((sentence, idx) => {
                  const match = viMap.get(sentence.orderIndex) ?? analysis.sentences[idx];
                  return this.prisma.transcriptSentence.update({
                    where: { id: sentence.id },
                    data: {
                      viText: match?.viText?.trim() || null,
                      cefrLevel: (match?.cefrLevel as CefrLevel | undefined) ?? null,
                    },
                  });
                }),
              );
            } catch (batchErr) {
              this.logger.warn(
                `Translation batch ${i}-${i + batch.length} failed for lesson ${lesson.id}: ${batchErr instanceof Error ? batchErr.message : String(batchErr)}`,
              );
            }
          }

          if (estimatedCefr) {
            await this.prisma.lesson.update({
              where: { id: lesson.id },
              data: { cefrLevel: lesson.cefrLevel ?? estimatedCefr },
            });
          }
        } catch (err) {
          this.logger.warn(
            `Translation stage skipped for lesson ${lesson.id}: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }

      await this.prisma.processingJob.update({
        where: { id: jobId },
        data: { status: "COMPLETED", stage: "ready", completedAt: new Date() },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Pipeline failed";
      this.logger.error(`Lesson ${lessonId} pipeline failed: ${message}`);

      await this.prisma.lesson.update({
        where: { id: lessonId },
        data: { status: "FAILED", errorMessage: message },
      });

      await this.prisma.processingJob.update({
        where: { id: jobId },
        data: { status: "FAILED", errorMessage: message },
      });
      throw err;
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  }

  private async setStage(
    lessonId: string,
    jobId: string,
    status: "DOWNLOADING" | "EXTRACTING_AUDIO" | "TRANSCRIBING" | "ANALYZING",
    progressPercent: number,
  ): Promise<void> {
    await this.prisma.lesson.update({
      where: { id: lessonId },
      data: { status, progressPercent },
    });
    await this.prisma.processingJob.update({
      where: { id: jobId },
      data: { stage: status.toLowerCase() },
    });
  }
}
