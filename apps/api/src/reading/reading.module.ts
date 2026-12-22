import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { PrismaModule } from "../prisma/prisma.module";
import { DailyNewsService } from "./daily-news.service";
import { ReadingController } from "./reading.controller";
import { ReadingService } from "./reading.service";

@Module({
  imports: [PrismaModule, AiModule],
  controllers: [ReadingController],
  providers: [ReadingService, DailyNewsService],
})
export class ReadingModule {}
