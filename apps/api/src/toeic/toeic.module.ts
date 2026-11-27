import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { PrismaModule } from "../prisma/prisma.module";
import { ToeicController } from "./toeic.controller";
import { ToeicService } from "./toeic.service";

@Module({
  imports: [PrismaModule, AiModule],
  controllers: [ToeicController],
  providers: [ToeicService],
})
export class ToeicModule {}
