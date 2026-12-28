import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { readFile } from "fs/promises";
import { basename } from "path";
import type { AudioChunk } from "../media/ffmpeg.service";
import { PrismaService } from "../prisma/prisma.service";
import { evaluateModelAccess, readAiBudgetPolicy } from "./ai-model-policy";
import { groqVerboseTranscriptionSchema } from "./ai.schemas";

export interface MergedWordTimestamp {
  word: string;
  normalizedWord: string;
  startMs: number | null;
  endMs: number | null;
}

export interface MergedSegment {
  startMs: number | null;
  endMs: number | null;
  text: string;
  words: MergedWordTimestamp[];
}

export interface SttResult {
  provider: string;
  model: string;
  language: string;
  rawText: string;
  segments: MergedSegment[];
  rawPayloads: unknown[];
}

export function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/[^a-z0-9']/g, "");
}

@Injectable()
export class GroqSttService {
  private readonly model = "whisper-large-v3";

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  mergeChunkResponses(
    chunkResults: Array<{ offsetMs: number; data: ReturnType<typeof groqVerboseTranscriptionSchema.parse> }>,
  ): SttResult {
    const segments: MergedSegment[] = [];
    const textParts: string[] = [];
    const rawPayloads: unknown[] = [];
    let detectedLanguage = "en";

    for (const { offsetMs, data } of chunkResults) {
      rawPayloads.push(data);
      if (data.language) detectedLanguage = data.language;
      if (data.text.trim()) textParts.push(data.text.trim());

      const chunkWords: MergedWordTimestamp[] = data.words.map((w) => ({
        word: w.word.trim(),
        normalizedWord: normalizeToken(w.word),
        startMs: Math.round(w.start * 1000) + offsetMs,
        endMs: Math.round(w.end * 1000) + offsetMs,
      }));

      if (data.segments.length > 0) {
        // Sequential cursor across chunkWords prevents adjacent segments from
        // stealing each other's boundary words and yields millisecond-tight edges.
        let globalWordCursor = 0;

        for (const seg of data.segments) {
          const segStartMs = Math.round(seg.start * 1000) + offsetMs;
          const segEndMs = Math.round(seg.end * 1000) + offsetMs;
          const textTokens = seg.text.trim().split(/\s+/).filter(Boolean);

          // Advance cursor past any words clearly before this segment
          while (
            globalWordCursor < chunkWords.length &&
            chunkWords[globalWordCursor]!.endMs !== null &&
            chunkWords[globalWordCursor]!.endMs! < segStartMs - 120
          ) {
            globalWordCursor++;
          }

          const alignedWords: MergedWordTimestamp[] = textTokens.map((token) => {
            const norm = normalizeToken(token);
            let matched: MergedWordTimestamp | undefined;
            const searchLimit = Math.min(chunkWords.length, globalWordCursor + 4);
            for (let j = globalWordCursor; j < searchLimit; j++) {
              const candidate = chunkWords[j]!;
              if (
                candidate.startMs !== null &&
                candidate.startMs <= segEndMs + 300 &&
                candidate.normalizedWord === norm
              ) {
                matched = candidate;
                globalWordCursor = j + 1;
                break;
              }
            }
            return {
              word: token,
              normalizedWord: norm,
              startMs: matched?.startMs ?? null,
              endMs: matched?.endMs ?? null,
            };
          });

          // Split multi-sentence Whisper segments into crisp single sentences using
          // real word-level punctuation (. ? !) and natural speech pauses (>= 500ms).
          const subBuckets: MergedWordTimestamp[][] = [];
          let currentBucket: MergedWordTimestamp[] = [];

          for (let wi = 0; wi < alignedWords.length; wi++) {
            const w = alignedWords[wi]!;
            const prev = currentBucket[currentBucket.length - 1];
            if (
              prev &&
              prev.endMs !== null &&
              w.startMs !== null &&
              w.startMs - prev.endMs >= 500 &&
              currentBucket.length >= 2
            ) {
              subBuckets.push(currentBucket);
              currentBucket = [];
            }
            currentBucket.push(w);
            const isAbbrev = /^(mr|mrs|ms|dr|prof|st|vs|etc)\.$/i.test(w.word);
            if (!isAbbrev && /[.!?]["')\]]*$/.test(w.word)) {
              subBuckets.push(currentBucket);
              currentBucket = [];
            }
          }
          if (currentBucket.length > 0) {
            subBuckets.push(currentBucket);
          }

          for (const bucket of subBuckets) {
            const firstTimed = bucket.find((w) => w.startMs !== null);
            const lastTimed = [...bucket].reverse().find((w) => w.endMs !== null);
            const tightStartMs = firstTimed?.startMs ?? segStartMs;
            const tightEndMs = Math.max(
              tightStartMs + 150,
              lastTimed?.endMs ?? segEndMs,
            );
            segments.push({
              startMs: tightStartMs,
              endMs: tightEndMs,
              text: bucket.map((w) => w.word).join(" ").trim(),
              words: bucket,
            });
          }
        }
      } else if (data.text.trim()) {
        segments.push({
          startMs: chunkWords[0]?.startMs ?? null,
          endMs: chunkWords[chunkWords.length - 1]?.endMs ?? null,
          text: data.text.trim(),
          words:
            chunkWords.length > 0
              ? chunkWords
              : data.text
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((token) => ({
                    word: token,
                    normalizedWord: normalizeToken(token),
                    startMs: null,
                    endMs: null,
                  })),
        });
      }
    }

    // Clamp adjacent segments so a sentence's endMs never bleeds into the next sentence's startMs
    for (let i = 0; i < segments.length - 1; i++) {
      const curr = segments[i]!;
      const next = segments[i + 1]!;
      if (
        curr.startMs !== null &&
        curr.endMs !== null &&
        next.startMs !== null &&
        next.startMs > curr.startMs &&
        curr.endMs > next.startMs
      ) {
        curr.endMs = next.startMs;
      }
    }

    return {
      provider: "groq",
      model: this.model,
      language: detectedLanguage,
      rawText: textParts.join(" "),
      segments,
      rawPayloads,
    };
  }

  async transcribeChunks(
    chunks: AudioChunk[],
    context: { userId: string; lessonId: string },
  ): Promise<SttResult> {
    const apiKey = this.configService.get<string>("GROQ_API_KEY");
    if (!apiKey) {
      throw new ServiceUnavailableException(
        "GROQ_API_KEY is not configured on the server",
      );
    }

    const sttModel =
      this.configService.get<string>("GROQ_WHISPER_MODEL")?.trim() || this.model;
    const sttDecision = evaluateModelAccess({
      provider: "groq",
      model: sttModel,
      isFallback: false,
      policy: readAiBudgetPolicy(this.configService),
    });
    if (!sttDecision.allowed) {
      throw new ServiceUnavailableException(
        `STT model "${sttModel}" blocked by AI budget policy (${sttDecision.reason})`,
      );
    }

    const chunkResults: Array<{
      offsetMs: number;
      data: ReturnType<typeof groqVerboseTranscriptionSchema.parse>;
    }> = [];

    for (const chunk of chunks) {
      const started = Date.now();
      const buffer = await readFile(chunk.filePath);
      const form = new FormData();
      form.append("file", new Blob([buffer], { type: "audio/mpeg" }), basename(chunk.filePath));
      form.append("model", sttModel);
      form.append("response_format", "verbose_json");
      form.append("timestamp_granularities[]", "word");
      form.append("timestamp_granularities[]", "segment");

      const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
      });

      const latencyMs = Date.now() - started;

      if (!response.ok) {
        const errText = await response.text();
        await this.prisma.aIRequestLog.create({
          data: {
            userId: context.userId,
            lessonId: context.lessonId,
            task: "stt_transcription",
            provider: "groq",
            model: sttModel,
            status: "failed",
            latencyMs,
            errorMessage: `HTTP ${response.status}: ${errText.slice(0, 300)}`,
          },
        });
        throw new ServiceUnavailableException(
          `Groq Whisper transcription failed (${response.status})`,
        );
      }

      const rawJson: unknown = await response.json();
      const parsed = groqVerboseTranscriptionSchema.parse(rawJson);

      await this.prisma.aIRequestLog.create({
        data: {
          userId: context.userId,
          lessonId: context.lessonId,
          task: "stt_transcription",
          provider: "groq",
          model: sttModel,
          status: "success",
          latencyMs,
        },
      });

      chunkResults.push({ offsetMs: chunk.offsetMs, data: parsed });
    }

    return this.mergeChunkResponses(chunkResults);
  }
}
