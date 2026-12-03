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
import { createReadStream, existsSync, statSync } from "fs";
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
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("media")
export class MediaController {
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
    let fileSize: number;
    try {
      fileSize = statSync(fullPath).size;
    } catch {
      throw new NotFoundException("Media file missing from storage");
    }

    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Type", asset.mimeType || defaultMime);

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

  @Get(":lessonId/audio")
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

    const streamUrl = await this.urlSecurityService.resolveSocialStreamUrl(lesson.sourceUrl);
    const upstreamHeaders: Record<string, string> = {};
    if (range) {
      upstreamHeaders["Range"] = range;
    }

    const upstream = await fetch(streamUrl, { headers: upstreamHeaders });
    if (!upstream.ok || !upstream.body) {
      throw new NotFoundException("Upstream social video stream unavailable");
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
}
