import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  evaluatePackTranslationSchema,
  evaluateTranslationSchema,
  generateTranslationPackSchema,
  type EvaluatePackTranslationDto,
  type EvaluateTranslationDto,
  type GenerateTranslationPackDto,
  type GenerateTranslationPackResultDto,
  type TranslationEvaluationResultDto,
  type TranslationLessonSetDto,
  type TranslationPackDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { TranslationService } from "./translation.service";

@ApiTags("translation")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("translation")
export class TranslationController {
  constructor(private readonly translationService: TranslationService) {}

  @Get("packs")
  @ApiOperation({ summary: "Get curated Vietnamese-to-English translation packs" })
  getPacks(@CurrentUser() user: AuthenticatedUser): Promise<TranslationPackDto[]> {
    return this.translationService.getPacks(user.id);
  }

  @Get("lessons/:lessonId")
  @ApiOperation({ summary: "Get Vietnamese-to-English translation prompts for a lesson" })
  getLessonPrompts(
    @CurrentUser() user: AuthenticatedUser,
    @Param("lessonId") lessonId: string,
  ): Promise<TranslationLessonSetDto> {
    return this.translationService.getExercisesForLesson(user.id, lessonId);
  }

  @Post("evaluate")
  @ApiOperation({ summary: "Evaluate a lesson Vietnamese-to-English translation attempt" })
  evaluate(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(evaluateTranslationSchema))
    dto: EvaluateTranslationDto,
  ): Promise<TranslationEvaluationResultDto> {
    return this.translationService.evaluate(user.id, dto);
  }

  @Post("evaluate-pack")
  @ApiOperation({ summary: "Evaluate a curated pack Vietnamese-to-English translation attempt" })
  evaluatePack(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(evaluatePackTranslationSchema))
    dto: EvaluatePackTranslationDto,
  ): Promise<TranslationEvaluationResultDto> {
    return this.translationService.evaluatePack(user.id, dto);
  }

  @Post("packs/generate")
  @ApiOperation({ summary: "Generate additional AI translation sentences for a CEFR pack" })
  generatePackItems(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(generateTranslationPackSchema))
    dto: GenerateTranslationPackDto,
  ): Promise<GenerateTranslationPackResultDto> {
    return this.translationService.generatePackItems(user.id, dto);
  }
}
