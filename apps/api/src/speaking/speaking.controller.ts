import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  roleplayTurnRequestSchema,
  type RoleplayTurnRequestDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { SpeakingService } from "./speaking.service";

@ApiTags("Speaking")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("speaking")
export class SpeakingController {
  constructor(private readonly speakingService: SpeakingService) {}

  @Post("roleplay/turn")
  @ApiOperation({ summary: "Send a learner speech/text turn and get an AI roleplay reply + feedback" })
  roleplayTurn(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(roleplayTurnRequestSchema)) dto: RoleplayTurnRequestDto,
  ) {
    return this.speakingService.generateRoleplayTurn(user.id, dto);
  }
}
