import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  evaluateWritingSchema,
  type EvaluateWritingDto,
  type WritingEvaluationResultDto,
  type WritingPromptsResponseDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { WritingService } from "./writing.service";

@ApiTags("writing")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("writing")
export class WritingController {
  constructor(private readonly writingService: WritingService) {}

  @Get("prompts")
  @ApiOperation({ summary: "Get writing prompts across 7 practice modes" })
  getPrompts(
    @CurrentUser() user: AuthenticatedUser,
    @Query("lessonId") lessonId?: string,
  ): Promise<WritingPromptsResponseDto> {
    return this.writingService.getPrompts(user.id, lessonId);
  }

  @Post("evaluate")
  @ApiOperation({ summary: "Evaluate learner writing and record recurring mistakes" })
  evaluate(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(evaluateWritingSchema)) dto: EvaluateWritingDto,
  ): Promise<WritingEvaluationResultDto> {
    return this.writingService.evaluate(user.id, dto);
  }
}
