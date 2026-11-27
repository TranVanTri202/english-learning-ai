import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { WritingController } from "./writing.controller";
import { WritingService } from "./writing.service";

@Module({
  imports: [AiModule],
  controllers: [WritingController],
  providers: [WritingService],
  exports: [WritingService],
})
export class WritingModule {}
