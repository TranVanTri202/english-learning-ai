import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  checkListeningSchema,
  checkListeningWordSchema,
  listeningDifficultyApiSchema,
  listeningHintSchema,
  listeningModeApiSchema,
  revealListeningWordSchema,
  type CheckListeningDto,
  type CheckListeningResultDto,
  type CheckListeningWordDto,
  type CheckListeningWordResultDto,
  type ListeningExerciseSetDto,
  type ListeningHintDto,
  type ListeningHintResultDto,
  type ListeningHistoryDto,
  type RevealListeningWordDto,
  type RevealListeningWordResultDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { ListeningService } from "./listening.service";

@ApiTags("listening")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("listening")
export class ListeningController {
  constructor(private readonly listeningService: ListeningService) {}

  @Get("lessons/:lessonId")
  @ApiOperation({ summary: "Get deterministic listening exercises for a lesson" })
  getExercises(
    @CurrentUser() user: AuthenticatedUser,
    @Param("lessonId") lessonId: string,
    @Query("mode") modeQuery?: string,
    @Query("difficulty") difficultyQuery?: string,
  ): Promise<ListeningExerciseSetDto> {
    const mode = listeningModeApiSchema.catch("FILL_BLANKS").parse(modeQuery);
    const difficulty = listeningDifficultyApiSchema.catch("NORMAL").parse(difficultyQuery);
    return this.listeningService.getExercisesForLesson(user.id, lessonId, mode, difficulty);
  }

  @Post("check")
  @ApiOperation({ summary: "Deterministically check listening exercise answers" })
  check(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(checkListeningSchema)) dto: CheckListeningDto,
  ): Promise<CheckListeningResultDto> {
    return this.listeningService.checkAnswer(user.id, dto);
  }

  @Post("check-word")
  @ApiOperation({ summary: "Instant deterministic check for a single blank word" })
  checkWord(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(checkListeningWordSchema)) dto: CheckListeningWordDto,
  ): Promise<CheckListeningWordResultDto> {
    return this.listeningService.checkWord(user.id, dto);
  }

  @Post("reveal-word")
  @ApiOperation({ summary: "Reveal a single blank word when user clicks its eye icon" })
  revealWord(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(revealListeningWordSchema)) dto: RevealListeningWordDto,
  ): Promise<RevealListeningWordResultDto> {
    return this.listeningService.revealWord(user.id, dto);
  }

  @Post("hint")
  @ApiOperation({ summary: "Get a letter/length hint for a listening blank" })
  hint(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(listeningHintSchema)) dto: ListeningHintDto,
  ): Promise<ListeningHintResultDto> {
    return this.listeningService.getHint(user.id, dto);
  }

  @Get("lessons/:lessonId/history")
  @ApiOperation({ summary: "Get listening attempt history for a lesson" })
  history(
    @CurrentUser() user: AuthenticatedUser,
    @Param("lessonId") lessonId: string,
  ): Promise<ListeningHistoryDto> {
    return this.listeningService.getHistory(user.id, lessonId);
  }
}
