import { Module } from "@nestjs/common";
import { JobsModule } from "../jobs/jobs.module";
import { MediaModule } from "../media/media.module";
import { LessonsController } from "./lessons.controller";
import { LessonsService } from "./lessons.service";

@Module({
  imports: [JobsModule, MediaModule],
  controllers: [LessonsController],
  providers: [LessonsService],
  exports: [LessonsService],
})
export class LessonsModule {}
