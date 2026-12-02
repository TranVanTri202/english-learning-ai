import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  createLessonSchema,
  importUrlLessonSchema,
  importYouTubeLessonSchema,
  updateLessonSchema,
  type CreateLessonDto,
  type ImportUrlLessonDto,
  type ImportYouTubeLessonDto,
  type LessonDto,
  type PaginatedLessonsDto,
  type TranscriptDto,
  type UpdateLessonDto,
} from "@english-learning/contracts";
import type { CefrLevel, LessonStatus } from "@prisma/client";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { LessonsService } from "./lessons.service";

const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB ?? "100") * 1024 * 1024;

@ApiTags("lessons")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("lessons")
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get()
  @ApiOperation({ summary: "List lessons owned by current user or shared in community library" })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("search") search?: string,
    @Query("status") status?: LessonStatus,
    @Query("scope") scope?: "mine" | "community",
  ): Promise<PaginatedLessonsDto> {
    return this.lessonsService.listForUser(user.id, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search,
      status,
      scope,
    });
  }

  @Get(":id")
  @ApiOperation({ summary: "Get lesson by id" })
  getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<LessonDto> {
    return this.lessonsService.getForUser(user.id, id);
  }

  @Get(":id/transcript")
  @ApiOperation({ summary: "Get generated transcript and sentences for a lesson" })
  getTranscript(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<TranscriptDto> {
    return this.lessonsService.getTranscriptForUser(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: "Create a new lesson and enqueue processing job" })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createLessonSchema)) dto: CreateLessonDto,
  ): Promise<LessonDto> {
    return this.lessonsService.createForUser(user.id, dto);
  }

  @Post("import/url")
  @ApiOperation({ summary: "Import a lesson from a direct HTTP/HTTPS media URL" })
  importUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(importUrlLessonSchema)) dto: ImportUrlLessonDto,
  ): Promise<LessonDto> {
    return this.lessonsService.importFromUrl(user.id, dto);
  }

  @Post("import/youtube")
  @ApiOperation({ summary: "Import an embedded YouTube video lesson using captions/subtitles" })
  importYouTube(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(importYouTubeLessonSchema)) dto: ImportYouTubeLessonDto,
  ): Promise<LessonDto> {
    return this.lessonsService.importFromYouTube(user.id, dto);
  }

  @Post("import/upload")
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Upload an MP3 or MP4 file to generate a lesson" })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  importUpload(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body()
    body: {
      title?: string;
      category?: string;
      cefrLevel?: CefrLevel;
      retainVideo?: string;
    },
  ): Promise<LessonDto> {
    if (!file) {
      throw new BadRequestException("Media file is required");
    }
    const title = body.title?.trim() || file.originalname.replace(/\.(mp3|mp4)$/i, "");
    return this.lessonsService.importFromUpload(user.id, file, {
      title,
      category: body.category?.trim() || undefined,
      cefrLevel: body.cefrLevel,
      retainVideo: body.retainVideo === "true",
    });
  }

  @Post(":id/retry")
  @ApiOperation({ summary: "Retry a failed lesson generation pipeline" })
  retry(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<LessonDto> {
    return this.lessonsService.retryLessonForUser(user.id, id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update lesson metadata" })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateLessonSchema)) dto: UpdateLessonDto,
  ): Promise<LessonDto> {
    return this.lessonsService.updateForUser(user.id, id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete lesson and associated media" })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<void> {
    return this.lessonsService.deleteForUser(user.id, id);
  }
}
