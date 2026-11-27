import { Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { ProcessingJobDto } from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { JobsService } from "./jobs.service";

@ApiTags("jobs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("jobs")
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get(":id")
  @ApiOperation({ summary: "Get background job status" })
  getJob(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<ProcessingJobDto> {
    return this.jobsService.getJobForUser(user.id, id);
  }

  @Post(":id/retry")
  @ApiOperation({ summary: "Retry a failed background job" })
  retryJob(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<ProcessingJobDto> {
    return this.jobsService.retryJobForUser(user.id, id);
  }
}
