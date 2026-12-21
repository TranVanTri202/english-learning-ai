import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { GrammarController } from "./grammar.controller";
import { GrammarService } from "./grammar.service";

@Module({
  imports: [AiModule],
  controllers: [GrammarController],
  providers: [GrammarService],
})
export class GrammarModule {}
