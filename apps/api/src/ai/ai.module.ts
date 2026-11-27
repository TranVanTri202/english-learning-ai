import { Module } from "@nestjs/common";
import { GroqSttService } from "./groq-stt.service";
import { OpenRouterLlmService } from "./openrouter-llm.service";

@Module({
  providers: [GroqSttService, OpenRouterLlmService],
  exports: [GroqSttService, OpenRouterLlmService],
})
export class AiModule {}
