import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  generateToeicItemSchema,
  recordToeicAttemptSchema,
  type GenerateToeicItemDto,
  type RecordToeicAttemptDto,
  type ToeicBankResponseDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { ToeicService } from "./toeic.service";

@ApiTags("toeic")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("toeic")
export class ToeicController {
  constructor(private readonly toeicService: ToeicService) {}

  @Get("bank")
  @ApiOperation({ summary: "Get TOEIC Listening Part 1-4 practice items" })
  getBank(@CurrentUser() user: AuthenticatedUser): Promise<ToeicBankResponseDto> {
    return this.toeicService.getBank(user.id);
  }

  @Post("generate")
  @ApiOperation({ summary: "Generate new AI TOEIC practice items" })
  generate(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(generateToeicItemSchema)) dto: GenerateToeicItemDto,
  ): Promise<unknown> {
    return this.toeicService.generateItem(user.id, dto);
  }

  @Post("attempts")
  @ApiOperation({ summary: "Record a TOEIC exercise attempt for progress & AI Coach" })
  recordAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(recordToeicAttemptSchema)) dto: RecordToeicAttemptDto,
  ): Promise<{ ok: boolean }> {
    return this.toeicService.recordAttempt(user.id, dto);
  }
}
