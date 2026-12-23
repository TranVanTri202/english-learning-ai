import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AdminAiModule } from "./admin-ai/admin-ai.module";
import { AiModule } from "./ai/ai.module";
import { AuthModule } from "./auth/auth.module";
import { CoachModule } from "./coach/coach.module";
import { GrammarModule } from "./grammar/grammar.module";
import { HealthModule } from "./health/health.module";
import { JobsModule } from "./jobs/jobs.module";
import { LessonsModule } from "./lessons/lessons.module";
import { ListeningModule } from "./listening/listening.module";
import { MediaModule } from "./media/media.module";
import { PipelineModule } from "./pipeline/pipeline.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProgressModule } from "./progress/progress.module";
import { ReadingModule } from "./reading/reading.module";
import { ReviewModule } from "./review/review.module";
import { SpeakingModule } from "./speaking/speaking.module";
import { StorageModule } from "./storage/storage.module";
import { ToeicModule } from "./toeic/toeic.module";
import { TranslationModule } from "./translation/translation.module";
import { UsersModule } from "./users/users.module";
import { VocabularyModule } from "./vocabulary/vocabulary.module";
import { WritingModule } from "./writing/writing.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env", "../../.env"],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    PrismaModule,
    StorageModule,
    MediaModule,
    AiModule,
    PipelineModule,
    AuthModule,
    UsersModule,
    JobsModule,
    LessonsModule,
    ListeningModule,
    ReadingModule,
    GrammarModule,
    ToeicModule,
    VocabularyModule,
    ReviewModule,
    TranslationModule,
    SpeakingModule,
    WritingModule,
    ProgressModule,
    AdminAiModule,
    CoachModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
