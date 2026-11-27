import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { HealthResponse } from "@english-learning/contracts";
import { HealthService } from "./health.service";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: "Check API and database health" })
  @ApiOkResponse({ description: "Health status returned" })
  async check(): Promise<HealthResponse> {
    return this.healthService.getHealth();
  }
}
