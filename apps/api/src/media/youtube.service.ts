import { BadRequestException, Injectable } from "@nestjs/common";

export interface CaptionSegment {
  startMs: number;
  endMs: number;
  text: string;
}

function parseTimestampToMs(raw: string): number {
  // Supports HH:MM:SS.mmm, HH:MM:SS,mmm, or MM:SS.mmm
  const normalized = raw.trim().replace(",", ".");
  const parts = normalized.split(":");
  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  if (parts.length === 3) {
    hours = Number(parts[0]);
    minutes = Number(parts[1]);
    seconds = Number(parts[2]);
  } else if (parts.length === 2) {
    minutes = Number(parts[0]);
    seconds = Number(parts[1]);
  }
  return Math.round(((hours * 3600 + minutes * 60 + seconds) || 0) * 1000);
}

@Injectable()
export class YouTubeService {
  extractVideoId(rawUrl: string): string {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new BadRequestException("Invalid YouTube URL");
    }

    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let videoId = "";

    if (host === "youtu.be") {
      videoId = parsed.pathname.slice(1).split("/")[0] ?? "";
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v") ?? "";
      } else if (
        parsed.pathname.startsWith("/shorts/") ||
        parsed.pathname.startsWith("/embed/")
      ) {
        videoId = parsed.pathname.split("/")[2] ?? "";
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      throw new BadRequestException("Could not extract a valid 11-character YouTube video ID");
    }

    return videoId;
  }

  async fetchVideoTitle(videoId: string): Promise<string | null> {
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
      const res = await fetch(oembedUrl);
      if (!res.ok) return null;
      const data = (await res.json()) as { title?: string };
      return data.title?.trim() || null;
    } catch {
      return null;
    }
  }

  parseSrtOrVtt(subtitleText: string): CaptionSegment[] {
    const cleaned = subtitleText.replace(/\r\n/g, "\n").replace(/^WEBVTT[^\n]*\n+/, "");
    const blocks = cleaned.split(/\n{2,}/);
    const segments: CaptionSegment[] = [];

    for (const block of blocks) {
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const timeLineIdx = lines.findIndex((l) => l.includes("-->"));
      if (timeLineIdx === -1) continue;

      const timeLine = lines[timeLineIdx]!;
      const [startRaw, endRawWithExtra] = timeLine.split("-->");
      if (!startRaw || !endRawWithExtra) continue;
      const endRaw = endRawWithExtra.trim().split(/\s+/)[0] ?? "";

      const startMs = parseTimestampToMs(startRaw);
      const endMs = parseTimestampToMs(endRaw);
      const text = lines
        .slice(timeLineIdx + 1)
        .join(" ")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();

      if (text) {
        segments.push({ startMs, endMs: Math.max(endMs, startMs + 500), text });
      }
    }

    return this.mergeSegmentsIntoSentences(segments);
  }

  mergeSegmentsIntoSentences(rawSegments: CaptionSegment[]): CaptionSegment[] {
    // 0. Sort raw cues chronologically and clamp inflated YouTube display durations
    //    to the next cue's startMs BEFORE splitting mid-cue sentences.
    const sortedRaw = [...rawSegments]
      .map((s) => ({
        startMs: s.startMs,
        endMs: Math.max(s.endMs, s.startMs + 400),
        text: s.text
          .replace(/&gt;/gi, ">")
          .replace(/&lt;/gi, "<")
          .replace(/>>+\s*/g, "")
          .replace(/\[(?:music|applause|laughter|cheering|sighs?|inaudible|silence)\]/gi, "")
          .replace(/♪+/g, "")
          .replace(/\s+/g, " ")
          .trim(),
      }))
      .filter((s) => s.text.length > 0)
      .sort((a, b) => a.startMs - b.startMs);

    for (let i = 0; i < sortedRaw.length - 1; i++) {
      const curr = sortedRaw[i]!;
      const next = sortedRaw[i + 1]!;
      if (next.startMs > curr.startMs + 350 && curr.endMs > next.startMs) {
        curr.endMs = next.startMs;
      }
    }

    // 1. Split any single raw caption chunk that contains mid-chunk sentence endings (. ? !)
    const pieces: CaptionSegment[] = [];
    for (const seg of sortedRaw) {
      const text = seg.text;

      const parts = text
        .split(/(?<=[.!?])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);

      if (parts.length <= 1) {
        pieces.push({ startMs: seg.startMs, endMs: seg.endMs, text });
        continue;
      }

      const totalChars = parts.reduce((sum, p) => sum + p.length, 0) || 1;
      const totalDur = Math.max(400 * parts.length, seg.endMs - seg.startMs);
      let cursorMs = seg.startMs;

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i]!;
        const share = Math.round((part.length / totalChars) * totalDur);
        const endMs =
          i === parts.length - 1
            ? Math.max(seg.endMs, cursorMs + 400)
            : cursorMs + Math.max(400, share);
        pieces.push({ startMs: cursorMs, endMs, text: part });
        cursorMs = endMs;
      }
    }

    // 2. Merge consecutive pieces until a sentence-ending punctuation mark (. ? !)
    const sentences: CaptionSegment[] = [];
    let bufferText: string[] = [];
    let bufferStartMs: number | null = null;
    let bufferEndMs = 0;

    const normalizeCaptionCase = (raw: string): string => {
      const cleaned = raw
        .replace(/\[[^\]]*\]/g, " ")
        .replace(/\((?:music|applause|laughter|singing)[^)]*\)/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (!cleaned) return "";
      const letters = cleaned.replace(/[^a-zA-Z]/g, "");
      const upperCount = cleaned.replace(/[^A-Z]/g, "").length;
      if (letters.length >= 4 && upperCount / letters.length >= 0.8) {
        const lower = cleaned.toLowerCase();
        const sentenceCased = lower.charAt(0).toUpperCase() + lower.slice(1);
        return sentenceCased.replace(/\bi(?=('m|'ll|'ve|'d|\b))/g, "I");
      }
      return cleaned;
    };

    const flush = () => {
      if (bufferText.length === 0 || bufferStartMs === null) return;
      const text = normalizeCaptionCase(bufferText.join(" "));
      if (text) {
        sentences.push({
          startMs: bufferStartMs,
          endMs: Math.max(bufferEndMs, bufferStartMs + 500),
          text,
        });
      }
      bufferText = [];
      bufferStartMs = null;
      bufferEndMs = 0;
    };

    for (const piece of pieces) {
      if (bufferStartMs !== null && piece.startMs - bufferEndMs >= 450) {
        flush();
      }
      if (bufferStartMs === null) {
        bufferStartMs = piece.startMs;
      }
      bufferText.push(piece.text);
      bufferEndMs = Math.max(bufferEndMs, piece.endMs);

      const wordCount = bufferText.join(" ").split(/\s+/).length;
      const durationMs = bufferEndMs - bufferStartMs;
      if (/[.!?]["')\]]*$/.test(piece.text) || wordCount >= 10 || durationMs >= 5000) {
        flush();
      }
    }
    flush();

    // 3. Clamp each sentence's endMs so YouTube's trailing caption padding never bleeds into the next sentence
    for (let i = 0; i < sentences.length - 1; i++) {
      const curr = sentences[i]!;
      const next = sentences[i + 1]!;
      if (next.startMs > curr.startMs && curr.endMs > next.startMs) {
        curr.endMs = Math.max(curr.startMs + 350, next.startMs);
      }
    }

    return sentences;
  }

  async fetchPublicCaptions(videoId: string): Promise<CaptionSegment[]> {
    const playerRes = await fetch("https://www.youtube.com/youtubei/v1/player", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        context: { client: { clientName: "ANDROID", clientVersion: "20.10.38" } },
        videoId,
      }),
    });

    if (!playerRes.ok) {
      throw new BadRequestException(
        "Unable to fetch YouTube video metadata. Please paste .srt/.vtt subtitles manually.",
      );
    }

    const playerJson = (await playerRes.json()) as {
      captions?: {
        playerCaptionsTracklistRenderer?: {
          captionTracks?: Array<{
            baseUrl: string;
            languageCode: string;
            kind?: string;
          }>;
        };
      };
    };

    const tracks =
      playerJson.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];

    if (tracks.length === 0) {
      throw new BadRequestException(
        "This YouTube video has no public captions available. Please paste .srt or .vtt subtitles when importing.",
      );
    }

    const englishTrack =
      tracks.find((t) => t.languageCode === "en" && t.kind !== "asr") ??
      tracks.find((t) => t.languageCode.startsWith("en")) ??
      tracks[0];

    if (!englishTrack?.baseUrl) {
      throw new BadRequestException(
        "No English caption track found. Please paste .srt or .vtt subtitles manually.",
      );
    }

    const capRes = await fetch(englishTrack.baseUrl);
    if (!capRes.ok) {
      throw new BadRequestException("Failed to download YouTube captions.");
    }

    const body = await capRes.text();
    if (!body.trim()) {
      throw new BadRequestException(
        "YouTube returned an empty caption track. Please paste .srt or .vtt subtitles manually.",
      );
    }

    if (body.trimStart().startsWith("WEBVTT")) {
      return this.mergeSegmentsIntoSentences(this.parseSrtOrVtt(body));
    }

    // Parse YouTube timedtext XML (<p t="startMs" d="durMs">...</p>)
    const segments: CaptionSegment[] = [];
    const pRegex = /<p\s+t="(\d+)"(?:\s+d="(\d+)")?[^>]*>([\s\S]*?)<\/p>/g;
    let match: RegExpExecArray | null;
    while ((match = pRegex.exec(body)) !== null) {
      const startMs = Number(match[1]);
      const durMs = Number(match[2] ?? "3000");
      const text = (match[3] ?? "")
        .replace(/<[^>]+>/g, "")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\n/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (text) {
        segments.push({
          startMs,
          endMs: startMs + Math.max(500, durMs),
          text,
        });
      }
    }

    if (segments.length === 0) {
      throw new BadRequestException(
        "YouTube caption track was empty. Please paste .srt or .vtt subtitles manually.",
      );
    }

    return this.mergeSegmentsIntoSentences(segments);
  }
}
