import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { LiveCallService } from "./live-call.service";
import { SpeakingController } from "./speaking.controller";
import { SpeakingService } from "./speaking.service";

@Module({
  imports: [AiModule],
  controllers: [SpeakingController],
  providers: [SpeakingService, LiveCallService],
})
export class SpeakingModule {}
