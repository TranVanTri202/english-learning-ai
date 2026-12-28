import {
  Controller,
  Get,
  Headers,
  NotFoundException,
  Param,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { MediaKind } from "@prisma/client";
import type { Response } from "express";
import { createReadStream, existsSync, mkdirSync, statSync } from "fs";
import { readdir, stat, unlink, utimes } from "fs/promises";
import { dirname, join } from "path";
import { Readable } from "stream";
import type { ReadableStream as NodeReadableStream } from "stream/web";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import { UrlSecurityService } from "./url-security.service";

@ApiTags("media")
@Controller("media")
export class MediaController {
  private readonly pendingThumbnails = new Map<string, Promise<boolean>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly urlSecurityService: UrlSecurityService,
  ) {}

  private async streamMediaAsset(
    userId: string,
    lessonId: string,
    kind: MediaKind,
    defaultMime: string,
    range: string | undefined,
    res: Response,
  ): Promise<void> {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: {
        lessonId,
        kind,
        ...(kind === "ORIGINAL_VIDEO" ? { retained: true } : {}),
        lesson: { userId },
      },
    });

    if (!asset) {
      throw new NotFoundException("Media asset not found");
    }

    const fullPath = this.storageService.resolveSafePath(asset.storagePath);
    return this.streamFileWithRange(fullPath, asset.mimeType || defaultMime, range, res);
  }

  private streamFileWithRange(
    fullPath: string,
    mimeType: string,
    range: string | undefined,
    res: Response,
  ): void {
    let fileSize: number;
    try {
      fileSize = statSync(fullPath).size;
    } catch {
      throw new NotFoundException("Media file missing from storage");
    }

    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Type", mimeType);

    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
        if (start >= fileSize || start > end) {
          res.status(416).setHeader("Content-Range", `bytes */${fileSize}`).end();
          return;
        }
        res.status(206);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
        res.setHeader("Content-Length", String(end - start + 1));
        createReadStream(fullPath, { start, end }).pipe(res);
        return;
      }
    }

    res.status(200);
    res.setHeader("Content-Length", String(fileSize));
    createReadStream(fullPath).pipe(res);
  }

  /**
   * LRU + TTL auto-cleanup for cached social MP4 files (`storage/lessons/:id/video.mp4`).
   * Keeps disk usage bounded (default 500 MB cap, 7-day TTL) while preserving lesson DB/audio data.
   */
  private async pruneSocialVideoCache(excludePath?: string): Promise<void> {
    try {
      const maxMb = Number(process.env.MAX_SOCIAL_VIDEO_CACHE_MB ?? "500");
      const maxBytes = Math.max(50, maxMb) * 1024 * 1024;
      const ttlMs = 7 * 24 * 60 * 60 * 1000;
      const nowMs = Date.now();

      const lessonsRoot = this.storageService.resolveSafePath("lessons");
      if (!existsSync(lessonsRoot)) return;
      const dirs = await readdir(lessonsRoot, { withFileTypes: true });
      const entries: Array<{ path: string; size: number; mtimeMs: number }> = [];

      for (const d of dirs) {
        if (!d.isDirectory()) continue;
        const vidPath = join(lessonsRoot, d.name, "video.mp4");
        if (vidPath === excludePath || !existsSync(vidPath)) continue;
        try {
          const st = await stat(vidPath);
          if (nowMs - st.mtimeMs > ttlMs) {
            await unlink(vidPath).catch(() => undefined);
          } else {
            entries.push({ path: vidPath, size: st.size, mtimeMs: st.mtimeMs });
          }
        } catch {
          // Ignore races
        }
      }

      let totalBytes = entries.reduce((sum, e) => sum + e.size, 0);
      if (excludePath && existsSync(excludePath)) {
        try {
          totalBytes += (await stat(excludePath)).size;
        } catch {
          // Ignore
        }
      }

      if (totalBytes <= maxBytes) return;
      entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
      for (const entry of entries) {
        if (totalBytes <= maxBytes) break;
        await unlink(entry.path).catch(() => undefined);
        totalBytes -= entry.size;
      }
    } catch {
      // Best-effort background cleanup
    }
  }

  @Get(":lessonId/audio")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Stream normalized lesson audio with HTTP Range support" })
  async streamAudio(
    @CurrentUser() user: AuthenticatedUser,
    @Param("lessonId") lessonId: string,
    @Headers("range") range: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    return this.streamMediaAsset(
      user.id,
      lessonId,
      "NORMALIZED_AUDIO",
      "audio/mpeg",
      range,
      res,
    );
  }

  @Get(":lessonId/video")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Stream retained or live social lesson video with HTTP Range support" })
  async streamVideo(
    @CurrentUser() user: AuthenticatedUser,
    @Param("lessonId") lessonId: string,
    @Headers("range") range: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const retained = await this.prisma.mediaAsset.findFirst({
      where: {
        lessonId,
        kind: "ORIGINAL_VIDEO",
        lesson: { OR: [{ userId: user.id }, { isPublic: true }] },
      },
    });
    if (retained && existsSync(this.storageService.resolveSafePath(retained.storagePath))) {
      return this.streamMediaAsset(
        user.id,
        lessonId,
        "ORIGINAL_VIDEO",
        "video/mp4",
        range,
        res,
      );
    }

    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id: lessonId,
        OR: [{ userId: user.id }, { isPublic: true }],
      },
      select: { sourceType: true, sourceUrl: true },
    });

    if (
      !lesson ||
      lesson.sourceType !== "DIRECT_URL" ||
      !lesson.sourceUrl ||
      !this.urlSecurityService.isSocialVideoUrl(lesson.sourceUrl)
    ) {
      throw new NotFoundException("Video stream not available for this lesson");
    }

    const cachedRelPath = `lessons/${lessonId}/video.mp4`;
    const cachedFullPath = this.storageService.resolveSafePath(cachedRelPath);
    if (existsSync(cachedFullPath)) {
      const now = new Date();
      void utimes(cachedFullPath, now, now).catch(() => undefined);
      return this.streamFileWithRange(cachedFullPath, "video/mp4", range, res);
    }

    const streamUrl = await this.urlSecurityService.resolveSocialStreamUrl(lesson.sourceUrl);
    const upstreamHeaders: Record<string, string> = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    };
    if (range) {
      upstreamHeaders["Range"] = range;
    }

    const upstream = await fetch(streamUrl, { headers: upstreamHeaders });
    if (!upstream.ok || !upstream.body) {
      // TikTok CDN URLs are bound to yt-dlp's session cookie (tt_chain_token) and return 403 on raw fetch.
      // Fall back to downloading the small MP4 once via yt-dlp and serving with HTTP Range support.
      await this.storageService.ensureDir(`lessons/${lessonId}`);
      await this.urlSecurityService.downloadSocialVideoMp4(lesson.sourceUrl, cachedFullPath);
      if (existsSync(cachedFullPath)) {
        void this.pruneSocialVideoCache(cachedFullPath);
        return this.streamFileWithRange(cachedFullPath, "video/mp4", range, res);
      }
      throw new NotFoundException(
        `Upstream social video stream unavailable (HTTP ${upstream.status})`,
      );
    }

    res.status(upstream.status);
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "video/mp4");
    res.setHeader("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) res.setHeader("Content-Length", contentLength);
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) res.setHeader("Content-Range", contentRange);

    Readable.fromWeb(upstream.body as unknown as NodeReadableStream).pipe(res);
  }

  @Get(":lessonId/thumbnail")
  @ApiOperation({ summary: "Serve cached social video thumbnail (~30KB JPEG)" })
  async streamThumbnail(
    @Param("lessonId") lessonId: string,
    @Res() res: Response,
  ): Promise<void> {
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(lessonId)) {
      throw new NotFoundException("Invalid lesson ID");
    }

    const relativePath = `thumbnails/${lessonId}.jpg`;
    const thumbPath = this.storageService.resolveSafePath(relativePath);

    if (!existsSync(thumbPath)) {
      const lesson = await this.prisma.lesson.findUnique({
        where: { id: lessonId },
        select: { sourceType: true, sourceUrl: true },
      });
      if (
        !lesson ||
        lesson.sourceType !== "DIRECT_URL" ||
        !lesson.sourceUrl ||
        !this.urlSecurityService.isSocialVideoUrl(lesson.sourceUrl)
      ) {
        throw new NotFoundException("Thumbnail not available");
      }

      mkdirSync(dirname(thumbPath), { recursive: true });
      let pending = this.pendingThumbnails.get(lessonId);
      if (!pending) {
        pending = this.urlSecurityService
          .downloadSocialThumbnail(lesson.sourceUrl, thumbPath)
          .finally(() => {
            this.pendingThumbnails.delete(lessonId);
          });
        this.pendingThumbnails.set(lessonId, pending);
      }
      const ok = await pending;
      if (!ok || !existsSync(thumbPath)) {
        throw new NotFoundException("Thumbnail could not be fetched");
      }
    }

    const fileSize = statSync(thumbPath).size;
    res.status(200);
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Content-Length", String(fileSize));
    res.setHeader("Cache-Control", "public, max-age=86400");
    createReadStream(thumbPath).pipe(res);
  }
}
