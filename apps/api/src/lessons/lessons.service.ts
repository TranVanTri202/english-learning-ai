import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type {
  CreateLessonDto,
  ImportUrlLessonDto,
  ImportYouTubeLessonDto,
  LessonDto,
  PaginatedLessonsDto,
  TranscriptDto,
  UpdateLessonDto,
} from "@english-learning/contracts";
import type { CefrLevel, Lesson, LessonStatus, MediaSourceType, Prisma } from "@prisma/client";
import { JobsService } from "../jobs/jobs.service";
import { UrlSecurityService } from "../media/url-security.service";
import { YouTubeService } from "../media/youtube.service";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";

export function toLessonDto(
  lesson: Lesson & { user?: { fullName: string; avatarUrl?: string | null } | null },
  overrideProgressPercent?: number,
): LessonDto {
  return {
    id: lesson.id,
    userId: lesson.userId,
    title: lesson.title,
    description: lesson.description,
    sourceType: lesson.sourceType,
    sourceUrl: lesson.sourceUrl,
    youtubeVideoId: lesson.youtubeVideoId,
    retainVideo: lesson.retainVideo,
    isPublic: lesson.isPublic,
    authorName: lesson.user?.fullName ?? null,
    authorAvatarUrl: lesson.user?.avatarUrl ?? null,
    category: lesson.category,
    cefrLevel: lesson.cefrLevel,
    durationSeconds: lesson.durationSeconds,
    status: lesson.status,
    progressPercent:
      overrideProgressPercent !== undefined ? overrideProgressPercent : lesson.progressPercent,
    errorMessage: lesson.errorMessage,
    lastStudiedAt: lesson.lastStudiedAt ? lesson.lastStudiedAt.toISOString() : null,
    createdAt: lesson.createdAt.toISOString(),
    updatedAt: lesson.updatedAt.toISOString(),
  };
}

@Injectable()
export class LessonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jobsService: JobsService,
    private readonly storageService: StorageService,
    private readonly urlSecurity: UrlSecurityService,
    private readonly youtube: YouTubeService,
  ) {}

  async listForUser(
    userId: string,
    query: {
      page?: number;
      limit?: number;
      search?: string;
      status?: LessonStatus;
      scope?: "mine" | "community";
    },
  ): Promise<PaginatedLessonsDto> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const isCommunity = query.scope === "community";
    const where: Prisma.LessonWhereInput = {
      ...(isCommunity ? { isPublic: true } : { userId }),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: "insensitive" } },
              { category: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.lesson.findMany({
        where,
        include: { user: { select: { fullName: true, avatarUrl: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.lesson.count({ where }),
    ]);

    const readyIds = items.filter((l) => l.status === "READY").map((l) => l.id);
    const studyProgressMap = new Map<string, number>();

    if (
      readyIds.length > 0 &&
      typeof this.prisma.transcript?.findMany === "function" &&
      typeof this.prisma.exerciseAttempt?.findMany === "function"
    ) {
      const [transcripts, attempts] = await Promise.all([
        this.prisma.transcript.findMany({
          where: { lessonId: { in: readyIds } },
          select: { lessonId: true, _count: { select: { sentences: true } } },
        }),
        this.prisma.exerciseAttempt.findMany({
          where: { userId, lessonId: { in: readyIds } },
          select: { lessonId: true, sentenceId: true },
          distinct: ["lessonId", "sentenceId"],
        }),
      ]);

      const totalByLesson = new Map<string, number>();
      for (const tr of transcripts) {
        totalByLesson.set(tr.lessonId, tr._count.sentences);
      }

      const practicedByLesson = new Map<string, number>();
      for (const att of attempts) {
        practicedByLesson.set(att.lessonId, (practicedByLesson.get(att.lessonId) ?? 0) + 1);
      }

      for (const id of readyIds) {
        const totalSentences = totalByLesson.get(id) ?? 0;
        const practiced = practicedByLesson.get(id) ?? 0;
        const pct =
          totalSentences > 0 ? Math.min(100, Math.round((practiced / totalSentences) * 100)) : 0;
        studyProgressMap.set(id, pct);
      }
    }

    return {
      items: items.map((lesson) =>
        toLessonDto(
          lesson,
          lesson.status === "READY" ? (studyProgressMap.get(lesson.id) ?? 0) : undefined,
        ),
      ),
      total,
      page,
      limit,
    };
  }

  async getForUser(userId: string, lessonId: string): Promise<LessonDto> {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id: lessonId,
        OR: [{ userId }, { isPublic: true }],
      },
      include: { user: { select: { fullName: true } } },
    });

    if (!lesson) {
      throw new NotFoundException("Lesson not found");
    }

    return toLessonDto(lesson);
  }

  async createForUser(userId: string, dto: CreateLessonDto): Promise<LessonDto> {
    const lesson = await this.prisma.lesson.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description ?? null,
        sourceType: dto.sourceType as MediaSourceType,
        sourceUrl: dto.sourceUrl ?? null,
        category: dto.category ?? null,
        cefrLevel: (dto.cefrLevel as CefrLevel | undefined) ?? null,
        status: "PENDING",
      },
    });

    await this.jobsService.enqueueLessonProcessing(userId, lesson.id);

    return toLessonDto(lesson);
  }

  async updateForUser(
    userId: string,
    lessonId: string,
    dto: UpdateLessonDto,
  ): Promise<LessonDto> {
    const existing = await this.prisma.lesson.findFirst({
      where: { id: lessonId, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException("Lesson not found");
    }

    const updated = await this.prisma.lesson.update({
      where: { id: existing.id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.cefrLevel !== undefined
          ? { cefrLevel: dto.cefrLevel as CefrLevel | null }
          : {}),
        ...(dto.isPublic !== undefined ? { isPublic: dto.isPublic } : {}),
      },
    });

    return toLessonDto(updated);
  }

  async deleteForUser(userId: string, lessonId: string): Promise<void> {
    const existing = await this.prisma.lesson.findFirst({
      where: { id: lessonId, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException("Lesson not found");
    }

    await this.prisma.lesson.delete({ where: { id: existing.id } });
    await this.storageService.deleteRelativePath(`lessons/${existing.id}`);
  }

  async importFromUrl(userId: string, dto: ImportUrlLessonDto): Promise<LessonDto> {
    const maxBytes = Number(process.env.MAX_UPLOAD_MB ?? "100") * 1024 * 1024;
    const parsed = await this.urlSecurity.assertDirectMediaUrl(dto.sourceUrl, maxBytes);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const isTikTokValid =
      (host === "tiktok.com" || host.endsWith(".tiktok.com")) &&
      (host.startsWith("vm.") ||
        host.startsWith("vt.") ||
        path.includes("/video/") ||
        path.includes("/t/"));
    const isFacebookReelValid =
      host === "fb.watch" ||
      ((host === "facebook.com" || host.endsWith(".facebook.com")) &&
        (path.startsWith("/reel/") ||
          path.startsWith("/reels/") ||
          path.startsWith("/share/r/") ||
          path.startsWith("/share/v/")));
    if (!isTikTokValid && !isFacebookReelValid) {
      throw new BadRequestException(
        "Chỉ hỗ trợ link video TikTok (tiktok.com/.../video/...) hoặc Facebook Reel (facebook.com/reel/..., fb.watch/...).",
      );
    }
    let resolvedTitle = dto.title?.trim();
    if (!resolvedTitle && this.urlSecurity.isSocialVideoUrl(dto.sourceUrl)) {
      resolvedTitle = (await this.urlSecurity.getSocialVideoTitle(dto.sourceUrl)) ?? undefined;
    }
    const derivedName = parsed.pathname.split("/").filter(Boolean).pop()?.replace(/\.[^.]+$/, "");
    const title = resolvedTitle || derivedName || "Audio Lesson";

    const lesson = await this.prisma.lesson.create({
      data: {
        userId,
        title,
        sourceType: "DIRECT_URL",
        sourceUrl: dto.sourceUrl,
        retainVideo: dto.retainVideo ?? false,
        category: dto.category ?? null,
        cefrLevel: (dto.cefrLevel as CefrLevel | undefined) ?? null,
        status: "PENDING",
      },
    });

    await this.jobsService.enqueueLessonProcessing(userId, lesson.id);
    return toLessonDto(lesson);
  }

  async importFromUpload(
    userId: string,
    file: Express.Multer.File,
    body: {
      title: string;
      category?: string;
      cefrLevel?: CefrLevel;
      retainVideo?: boolean;
    },
  ): Promise<LessonDto> {
    const allowedMimes = new Set([
      "audio/mpeg",
      "audio/mp3",
      "video/mp4",
      "audio/mp4",
      "application/octet-stream",
    ]);
    if (!allowedMimes.has(file.mimetype) && !/\.(mp3|mp4)$/i.test(file.originalname)) {
      throw new BadRequestException("Only MP3 and MP4 files are supported");
    }

    const isMp4 =
      file.mimetype === "video/mp4" || file.originalname.toLowerCase().endsWith(".mp4");

    const lesson = await this.prisma.lesson.create({
      data: {
        userId,
        title: body.title,
        sourceType: isMp4 ? "UPLOAD_MP4" : "UPLOAD_MP3",
        retainVideo: body.retainVideo ?? false,
        category: body.category ?? null,
        cefrLevel: body.cefrLevel ?? null,
        status: "PENDING",
      },
    });

    const ext = isMp4 ? "mp4" : "mp3";
    const relPath = `lessons/${lesson.id}/original.${ext}`;
    const saved = await this.storageService.saveBuffer(relPath, file.buffer);

    await this.prisma.mediaAsset.create({
      data: {
        lessonId: lesson.id,
        kind: "ORIGINAL_VIDEO",
        mimeType: file.mimetype,
        storagePath: relPath,
        sizeBytes: BigInt(saved.sizeBytes),
        sha256: saved.sha256,
        retained: body.retainVideo ?? false,
      },
    });

    await this.jobsService.enqueueLessonProcessing(userId, lesson.id);
    return toLessonDto(lesson);
  }

  async getTranscriptForUser(userId: string, lessonId: string): Promise<TranscriptDto> {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id: lessonId,
        OR: [{ userId }, { isPublic: true }],
      },
      include: {
        transcript: {
          include: {
            sentences: {
              orderBy: { orderIndex: "asc" },
              include: {
                words: { orderBy: { orderIndex: "asc" } },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException("Lesson not found");
    }
    if (!lesson.transcript) {
      throw new NotFoundException("Transcript not generated yet");
    }

    return {
      id: lesson.transcript.id,
      lessonId: lesson.id,
      language: lesson.transcript.language,
      provider: lesson.transcript.provider,
      model: lesson.transcript.model,
      rawText: lesson.transcript.rawText,
      sentences: lesson.transcript.sentences.map((s) => ({
        id: s.id,
        orderIndex: s.orderIndex,
        startMs: s.startMs,
        endMs: s.endMs,
        enText: s.enText,
        viText: s.viText,
        cefrLevel: s.cefrLevel,
        words: s.words.map((w) => ({
          id: w.id,
          orderIndex: w.orderIndex,
          word: w.word,
          normalizedWord: w.normalizedWord,
          startMs: w.startMs,
          endMs: w.endMs,
        })),
      })),
    };
  }

  async retryLessonForUser(userId: string, lessonId: string): Promise<LessonDto> {
    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, userId },
    });
    if (!lesson) {
      throw new NotFoundException("Lesson not found");
    }
    if (lesson.status !== "FAILED") {
      throw new BadRequestException("Only failed lessons can be retried");
    }

    const updated = await this.prisma.lesson.update({
      where: { id: lesson.id },
      data: { status: "PENDING", errorMessage: null },
    });

    await this.jobsService.enqueueLessonProcessing(userId, lesson.id);
    return toLessonDto(updated);
  }

  async importFromYouTube(
    userId: string,
    dto: ImportYouTubeLessonDto,
  ): Promise<LessonDto> {
    const videoId = this.youtube.extractVideoId(dto.youtubeUrl);
    const autoTitle =
      dto.title?.trim() ||
      (await this.youtube.fetchVideoTitle(videoId)) ||
      `YouTube Lesson (${videoId})`;

    const lesson = await this.prisma.lesson.create({
      data: {
        userId,
        title: autoTitle,
        sourceType: "YOUTUBE_EMBED",
        sourceUrl: dto.youtubeUrl,
        youtubeVideoId: videoId,
        subtitleText: dto.subtitleText?.trim() || null,
        retainVideo: true,
        isPublic: true,
        category: dto.category ?? null,
        cefrLevel: (dto.cefrLevel as CefrLevel | undefined) ?? null,
        status: "PENDING",
      },
    });

    await this.jobsService.enqueueLessonProcessing(userId, lesson.id);
    return toLessonDto(lesson);
  }
}
