import { BadRequestException, Injectable } from "@nestjs/common";
import { execFile } from "child_process";
import { join } from "path";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export interface MediaProbeResult {
  durationSeconds: number;
  hasAudio: boolean;
  hasVideo: boolean;
  formatName: string;
}

export interface AudioChunk {
  filePath: string;
  offsetMs: number;
}

@Injectable()
export class FfmpegService {
  buildNormalizeArgs(inputPath: string, outputPath: string): string[] {
    return [
      "-y",
      "-i",
      inputPath,
      "-vn",
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "64k",
      outputPath,
    ];
  }

  buildChunkArgs(
    inputPath: string,
    outputPath: string,
    startSeconds: number,
    durationSeconds: number,
  ): string[] {
    return [
      "-y",
      "-ss",
      String(startSeconds),
      "-t",
      String(durationSeconds),
      "-i",
      inputPath,
      "-c",
      "copy",
      outputPath,
    ];
  }

  async probe(filePath: string): Promise<MediaProbeResult> {
    try {
      const { stdout } = await execFileAsync("ffprobe", [
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        filePath,
      ]);

      const parsed = JSON.parse(stdout) as {
        format?: { duration?: string; format_name?: string };
        streams?: Array<{ codec_type?: string }>;
      };

      const streams = parsed.streams ?? [];
      const hasAudio = streams.some((s) => s.codec_type === "audio");
      const hasVideo = streams.some((s) => s.codec_type === "video");
      const durationSeconds = Math.round(Number(parsed.format?.duration ?? "0"));

      if (!hasAudio) {
        throw new BadRequestException("Media file does not contain an audio stream");
      }

      return {
        durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : 0,
        hasAudio,
        hasVideo,
        formatName: parsed.format?.format_name ?? "unknown",
      };
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException("Unable to inspect media file with FFprobe");
    }
  }

  async extractAndNormalizeAudio(inputPath: string, outputPath: string): Promise<void> {
    const args = this.buildNormalizeArgs(inputPath, outputPath);
    await execFileAsync("ffmpeg", args, { maxBuffer: 10 * 1024 * 1024 });
  }

  async splitAudioChunks(
    audioPath: string,
    outputDir: string,
    totalDurationSeconds: number,
    chunkDurationSeconds = 600,
  ): Promise<AudioChunk[]> {
    if (totalDurationSeconds <= chunkDurationSeconds || totalDurationSeconds <= 0) {
      return [{ filePath: audioPath, offsetMs: 0 }];
    }

    const chunks: AudioChunk[] = [];
    let index = 0;
    for (let start = 0; start < totalDurationSeconds; start += chunkDurationSeconds) {
      const chunkPath = join(outputDir, `chunk_${index}.mp3`);
      const args = this.buildChunkArgs(audioPath, chunkPath, start, chunkDurationSeconds);
      await execFileAsync("ffmpeg", args, { maxBuffer: 10 * 1024 * 1024 });
      chunks.push({
        filePath: chunkPath,
        offsetMs: start * 1000,
      });
      index++;
    }

    return chunks;
  }
}
