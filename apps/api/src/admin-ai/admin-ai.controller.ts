import { Body, Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  updateAiTaskConfigSchema,
  type AiCostSummaryDto,
  type AiTaskConfigDto,
  type UpdateAiTaskConfigDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { AdminAiService } from "./admin-ai.service";

@ApiTags("admin-ai")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
@Controller("admin/ai")
export class AdminAiController {
  constructor(private readonly adminAiService: AdminAiService) {}

  @Get("configs")
  @ApiOperation({ summary: "List AI task configurations (Admin only)" })
  list(): Promise<AiTaskConfigDto[]> {
    return this.adminAiService.listConfigs();
  }

  @Patch("configs/:task")
  @ApiOperation({ summary: "Update an AI task configuration (Admin only)" })
  update(
    @Param("task") task: string,
    @Body(new ZodValidationPipe(updateAiTaskConfigSchema)) dto: UpdateAiTaskConfigDto,
  ): Promise<AiTaskConfigDto> {
    return this.adminAiService.updateConfig(task, dto);
  }

  @Get("cost-summary")
  @ApiOperation({ summary: "AI request volume, latency, and $0 paid budget cost dashboard (Admin only)" })
  getCostSummary(@Query("days") days?: string): Promise<AiCostSummaryDto> {
    const parsedDays = days ? Number(days) : 7;
    return this.adminAiService.getCostSummary(
      Number.isFinite(parsedDays) ? parsedDays : 7,
    );
  }
}
