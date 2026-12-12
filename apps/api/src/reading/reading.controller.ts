import { Body, Controller, Get, Post, Res, UseGuards } from "@nestjs/common";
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
import { ReadingService } from "./reading.service";

@ApiTags("reading")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("reading")
export class ReadingController {
  constructor(private readonly readingService: ReadingService) {}

  @Get("stories")
  @ApiOperation({ summary: "List illustrated graded reading stories (A1-C2)" })
  listStories(@CurrentUser() user: AuthenticatedUser): Promise<ReadingStoryDto[]> {
    return this.readingService.listStories(user.id);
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
