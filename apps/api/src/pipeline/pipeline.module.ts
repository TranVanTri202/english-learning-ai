import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { MediaModule } from "../media/media.module";
import { LessonPipelineService } from "./lesson-pipeline.service";

@Module({
  imports: [MediaModule, AiModule],
  providers: [LessonPipelineService],
  exports: [LessonPipelineService],
})
export class PipelineModule {}
