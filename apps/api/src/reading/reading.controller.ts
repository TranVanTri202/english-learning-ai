import { Body, Controller, Delete, Get, Param, Post, Res, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import {
  generateReadingStorySchema,
  type GenerateReadingStoryDto,
  type ReadingStoryDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { DailyNewsService } from "./daily-news.service";
import { ReadingService } from "./reading.service";

@ApiTags("reading")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("reading")
export class ReadingController {
  constructor(
    private readonly readingService: ReadingService,
    private readonly dailyNewsService: DailyNewsService,
  ) {}

  @Post("import-url")
  @ApiOperation({ summary: "Import a personal article or RSS feed URL into a bilingual reading story (free AI)" })
  importFromUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { url?: string; cefrLevel?: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"; sourceLabel?: string },
  ): Promise<ReadingStoryDto> {
    return this.dailyNewsService.importFromUrl(user.id, {
      url: body?.url ?? "",
      cefrLevel: body?.cefrLevel,
      sourceLabel: body?.sourceLabel,
    });
  }

  @Get("stories")
  @ApiOperation({ summary: "List illustrated graded reading stories (A1-C2)" })
  listStories(@CurrentUser() user: AuthenticatedUser): Promise<ReadingStoryDto[]> {
    return this.readingService.listStories(user.id);
  }

  @Delete("stories/:id")
  @ApiOperation({ summary: "Delete a user's personal generated or imported reading story" })
  deleteStory(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") storyId: string,
  ): Promise<{ deleted: boolean }> {
    return this.readingService.deleteGeneratedStory(user.id, storyId);
  }

  @Post("generate")
  @ApiOperation({ summary: "Generate a new illustrated bilingual short story using AI" })
  generateStory(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(generateReadingStorySchema))
    dto: GenerateReadingStoryDto,
  ): Promise<ReadingStoryDto> {
    return this.readingService.generateStory(user.id, dto);
  }

  @Post("tts")
  @ApiOperation({ summary: "Synthesize natural neural English speech (MP3)" })
  async tts(
    @Body() body: { text?: string; voice?: string; rate?: number; pitch?: string },
    @Res() res: Response,
  ): Promise<void> {
    const audioBuffer = await this.readingService.synthesizeSpeech(
      body.text ?? "",
      body.voice,
      body.rate,
      body.pitch,
    );
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "private, max-age=86400");
    res.send(audioBuffer);
  }
}
