import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  aiCoachChatRequestSchema,
  type AiCoachChatRequestDto,
  type AiCoachChatResponseDto,
  type ProgressSummaryDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { ProgressService } from "./progress.service";

@ApiTags("progress")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("progress")
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get("summary")
  @ApiOperation({ summary: "Get real learning progress summary for current user" })
  getSummary(@CurrentUser() user: AuthenticatedUser): Promise<ProgressSummaryDto> {
    return this.progressService.getSummary(user.id);
  }

  @Post("coach")
  @ApiOperation({ summary: "Chat with AI Learning Coach using user's real progress & app features" })
  chatWithCoach(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(aiCoachChatRequestSchema))
    dto: AiCoachChatRequestDto,
  ): Promise<AiCoachChatResponseDto> {
    return this.progressService.chatWithCoach(user.id, dto);
  }
}
