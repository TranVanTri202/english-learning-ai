import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { VocabularyController } from "./vocabulary.controller";
import { VocabularyService } from "./vocabulary.service";

@Module({
  imports: [AiModule],
  controllers: [VocabularyController],
  providers: [VocabularyService],
  exports: [VocabularyService],
})
export class VocabularyModule {}
