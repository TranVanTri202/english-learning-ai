import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  CefrLevel as ContractCefrLevel,
  GenerateReadingStoryDto,
  ReadingStoryDto,
} from "@english-learning/contracts";
import type { CefrLevel, Prisma } from "@prisma/client";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { z } from "zod";
import { OpenRouterLlmService } from "../ai/openrouter-llm.service";
import { PrismaService } from "../prisma/prisma.service";
import { CURATED_READING_STORIES } from "./curated-stories";

const aiStorySchema = z.object({
  title: z.string().min(3),
  titleVi: z.string().min(3),
  topic: z.string().min(2),
  paragraphs: z
    .array(
      z.object({
        en: z.string().min(10),
        vi: z.string().min(10),
      }),
    )
    .min(3)
    .max(6),
  questions: z
    .array(
      z.object({
        question: z.string().min(5),
        options: z.array(z.string().min(1)).min(3).max(4),
        correctIndex: z.number().int().min(0).max(3),
        explanationVi: z.string().min(5),
      }),
    )
    .min(2)
    .max(4),
});

const COVER_BY_LEVEL: Record<ContractCefrLevel, string> = {
  A1: "/stories/story-a1.jpg",
  A2: "/stories/story-a2.jpg",
  B1: "/stories/story-b1.jpg",
  B2: "/stories/story-b2.jpg",
  C1: "/stories/story-c1.jpg",
  C2: "/stories/story-c2.jpg",
};

@Injectable()
export class ReadingService {
  private readonly ttsCache = new Map<string, Buffer>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly openRouter: OpenRouterLlmService,
    private readonly configService: ConfigService,
  ) {}

  async synthesizeSpeech(
    text: string,
    voice = "en-US-AvaMultilingualNeural",
    rate?: number,
    pitch?: string,
  ): Promise<Buffer> {
    const cleanText = text.trim().slice(0, 2500);
    if (!cleanText) return Buffer.alloc(0);

    const allowedVoices = new Set([
      "en-US-AvaMultilingualNeural",
      "en-US-EmmaMultilingualNeural",
      "en-US-AndrewMultilingualNeural",
      "en-US-BrianMultilingualNeural",
      "en-US-AriaNeural",
      "en-US-AndrewNeural",
      "en-US-JennyNeural",
      "en-GB-SoniaNeural",
      "en-GB-LibbyNeural",
      "en-GB-RyanNeural",
      "en-AU-NatashaNeural",
      "en-AU-WilliamNeural",
      "en-CA-ClaraNeural",
      "en-CA-LiamNeural",
      "vi-VN-HoaiMyNeural",
      "vi-VN-NamMinhNeural",
    ]);
    const selectedVoice = allowedVoices.has(voice)
      ? voice
      : "en-US-AvaMultilingualNeural";

    const clampedRate =
      typeof rate === "number" && Number.isFinite(rate)
        ? Math.max(0.75, Math.min(1.35, rate))
        : 1.0;
    const ratePct = Math.round((clampedRate - 1.0) * 100);
    const rateStr = `${ratePct >= 0 ? "+" : ""}${ratePct}%`;

    const safePitch =
      typeof pitch === "string" && /^[+-]?\d{1,2}Hz$/i.test(pitch.trim())
        ? pitch.trim()
        : "+0Hz";

    const cacheKey = `${selectedVoice}:${rateStr}:${safePitch}:${cleanText}`;
    const cached = this.ttsCache.get(cacheKey);
    if (cached) return cached;

    const synthesizeOnce = async (voiceName: string, pitchVal: string): Promise<Buffer> => {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(cleanText, {
        rate: rateStr,
        pitch: pitchVal,
      });
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      return Buffer.concat(chunks);
    };

    let buffer: Buffer;
    try {
      buffer = await synthesizeOnce(selectedVoice, safePitch);
    } catch {
      // Transient Edge WebSocket drop: retry once with neutral pitch
      buffer = await synthesizeOnce(selectedVoice, "+0Hz");
    }

    if (this.ttsCache.size >= 250) {
      const oldestKey = this.ttsCache.keys().next().value;
      if (oldestKey) this.ttsCache.delete(oldestKey);
    }
    this.ttsCache.set(cacheKey, buffer);
    return buffer;
  }

  async listStories(userId: string): Promise<ReadingStoryDto[]> {
    const generated = await this.prisma.generatedReadingStory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    const mappedGenerated: ReadingStoryDto[] = generated.map((row) => ({
      id: row.id,
      cefrLevel: row.cefrLevel as ContractCefrLevel,
      title: row.title,
      titleVi: row.titleVi,
      topic: row.topic,
      imageUrl: row.imageUrl,
      readingMinutes: row.readingMinutes,
      isGenerated: true,
      paragraphs: row.paragraphsJson as Array<{ en: string; vi: string }>,
      questions: row.questionsJson as Array<{
        question: string;
        options: string[];
        correctIndex: number;
        explanationVi: string;
      }>,
    }));

    const curatedRows = await this.prisma.readingCuratedStory.findMany({
      where: { NOT: { id: { startsWith: "news-" } } },
      orderBy: { sortOrder: "asc" },
    });
    const dbCurated = curatedRows.map((r) => r.payloadJson as unknown as ReadingStoryDto);
    const seenIds = new Set<string>(dbCurated.map((s) => s.id));
    const mergedCurated = [
      ...dbCurated,
      ...CURATED_READING_STORIES.filter((s) => !seenIds.has(s.id)),
    ];

    return [...mappedGenerated, ...mergedCurated];
  }

  async deleteGeneratedStory(userId: string, storyId: string): Promise<{ deleted: boolean }> {
    await this.prisma.generatedReadingStory.deleteMany({
      where: { id: storyId, userId },
    });
    return { deleted: true };
  }

  async generateStory(
    userId: string,
    dto: GenerateReadingStoryDto,
  ): Promise<ReadingStoryDto> {
    const topicHint = dto.topic?.trim() || "Everyday life & personal growth";
    const hasOpenRouter = Boolean(this.configService.get<string>("OPENROUTER_API_KEY"));

    let storyData: z.infer<typeof aiStorySchema>;

    if (hasOpenRouter) {
      storyData = await this.openRouter.generateStructuredJson({
        task: "lesson_analysis",
        systemPrompt:
          "You write engaging, warm, graded English short stories for Vietnamese learners. " +
          "Return strict JSON: { title, titleVi, topic, paragraphs: [{ en, vi }], questions: [{ question, options: string[], correctIndex: number, explanationVi }] }. " +
          "Write 3 to 4 vivid paragraphs matching the exact CEFR level, with natural Vietnamese translations, and 3 comprehension questions.",
        userPrompt: `Write a short ${dto.cefrLevel} English story about "${topicHint}".`,
        schema: aiStorySchema,
        context: { userId },
      });
    } else {
      storyData = {
        title: `A New Day (${dto.cefrLevel})`,
        titleVi: `Một ngày mới (${dto.cefrLevel})`,
        topic: topicHint,
        paragraphs: [
          {
            en: `This morning started calmly with a warm cup of tea and a clear goal about ${topicHint}.`,
            vi: `Buổi sáng nay bắt đầu thật nhẹ nhàng với một tách trà ấm và mục tiêu rõ ràng về ${topicHint}.`,
          },
          {
            en: "Taking fifteen minutes to read a short story in English makes new words feel natural and memorable.",
            vi: "Dành mười lăm phút đọc một câu chuyện ngắn bằng tiếng Anh giúp từ mới trở nên tự nhiên và dễ nhớ hơn.",
          },
          {
            en: "Even small daily steps build strong confidence over time.",
            vi: "Ngay cả những bước nhỏ mỗi ngày cũng xây dựng sự tự tin vững chắc theo thời gian.",
          },
        ],
        questions: [
          {
            question: "How long does the narrator spend reading?",
            options: ["Five minutes", "Fifteen minutes", "One hour"],
            correctIndex: 1,
            explanationVi: "Đoạn 2 có nêu 'Taking fifteen minutes to read a short story'.",
          },
        ],
      };
    }

    const imageUrl = COVER_BY_LEVEL[dto.cefrLevel] ?? "/stories/story-b1.jpg";
    const saved = await this.prisma.generatedReadingStory.create({
      data: {
        userId,
        cefrLevel: dto.cefrLevel as CefrLevel,
        title: storyData.title,
        titleVi: storyData.titleVi,
        topic: storyData.topic,
        imageUrl,
        readingMinutes: Math.max(2, Math.min(5, storyData.paragraphs.length)),
        paragraphsJson: storyData.paragraphs as unknown as Prisma.InputJsonValue,
        questionsJson: storyData.questions as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      id: saved.id,
      cefrLevel: saved.cefrLevel as ContractCefrLevel,
      title: saved.title,
      titleVi: saved.titleVi,
      topic: saved.topic,
      imageUrl: saved.imageUrl,
      readingMinutes: saved.readingMinutes,
      isGenerated: true,
      paragraphs: storyData.paragraphs,
      questions: storyData.questions,
    };
  }
}
