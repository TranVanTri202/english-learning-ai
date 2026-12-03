import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { SpeakingController } from "./speaking.controller";
import { SpeakingService } from "./speaking.service";

@Module({
  imports: [AiModule],
  controllers: [SpeakingController],
  providers: [SpeakingService],
})
export class SpeakingModule {}
