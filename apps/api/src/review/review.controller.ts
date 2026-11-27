import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  submitReviewSchema,
  type SubmitReviewDto,
  type SubmitReviewResultDto,
  type UserVocabularyItemDto,
  type WeakTranslationItemDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { ReviewService } from "./review.service";

@ApiTags("review")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("review")
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Get("due")
  @ApiOperation({ summary: "Get due flashcards scheduled by FSRS" })
  getDue(@CurrentUser() user: AuthenticatedUser): Promise<UserVocabularyItemDto[]> {
    return this.reviewService.getDueForUser(user.id);
  }

  @Post("submit")
  @ApiOperation({ summary: "Submit flashcard review rating (AGAIN, HARD, GOOD, EASY)" })
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(submitReviewSchema)) dto: SubmitReviewDto,
  ): Promise<SubmitReviewResultDto> {
    return this.reviewService.submitReview(user.id, dto);
  }

  @Get("weak-translations")
  @ApiOperation({ summary: "Get latest translation sentences scored below 50 for review" })
  getWeakTranslations(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WeakTranslationItemDto[]> {
    return this.reviewService.getWeakTranslationsForUser(user.id);
  }
}
