import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { JobsModule } from "../jobs/jobs.module";
import { PrismaModule } from "../prisma/prisma.module";
import { CoachAiGraderService } from "./coach-ai-grader.service";
import { CoachMasteryPersistenceService } from "./coach-mastery-persistence.service";
import { CoachController } from "./coach.controller";
import { CoachService } from "./coach.service";

@Module({
  imports: [PrismaModule, AiModule, JobsModule],
  controllers: [CoachController],
  providers: [
    CoachAiGraderService,
    CoachMasteryPersistenceService,
    CoachService,
  ],
  exports: [CoachService, CoachAiGraderService, CoachMasteryPersistenceService],
})
export class CoachModule {}
