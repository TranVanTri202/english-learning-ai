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
  private readonly model = "whisper-large-v3-turbo";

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
        for (const seg of data.segments) {
          const segStartMs = Math.round(seg.start * 1000) + offsetMs;
          const segEndMs = Math.round(seg.end * 1000) + offsetMs;
          const segWords = chunkWords.filter(
            (w) =>
              w.startMs !== null &&
              w.startMs >= segStartMs - 100 &&
              (w.endMs ?? w.startMs) <= segEndMs + 250,
          );

          const textTokens = seg.text.trim().split(/\s+/).filter(Boolean);
          let alignedWords: MergedWordTimestamp[];
          if (segWords.length === textTokens.length && segWords.length > 0) {
            alignedWords = segWords;
          } else {
            // Preserve every word from seg.text so words are never dropped when
            // Whisper word timestamps slightly exceed segment boundaries.
            let cursor = 0;
            alignedWords = textTokens.map((token) => {
              const norm = normalizeToken(token);
              let matched: MergedWordTimestamp | undefined;
              for (let j = cursor; j < Math.min(segWords.length, cursor + 3); j++) {
                if (segWords[j] && segWords[j]!.normalizedWord === norm) {
                  matched = segWords[j];
                  cursor = j + 1;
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
          }

          segments.push({
            startMs: segStartMs,
            endMs: segEndMs,
            text: seg.text.trim(),
            words: alignedWords,
          });
        }
      } else if (data.text.trim()) {
        segments.push({
          startMs: null,
          endMs: null,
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
