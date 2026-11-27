import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { ProgressSummaryDto } from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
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
}
