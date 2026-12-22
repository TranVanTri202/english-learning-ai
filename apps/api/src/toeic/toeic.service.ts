import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  GenerateToeicItemDto,
  RecordToeicAttemptDto,
  ToeicBankResponseDto,
  ToeicPart1ItemDto,
  ToeicPart2ItemDto,
  ToeicPart3ItemDto,
  ToeicPart4ItemDto,
  ToeicPart5ItemDto,
  ToeicPart6ItemDto,
  ToeicPart7ItemDto,
} from "@english-learning/contracts";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { OpenRouterLlmService } from "../ai/openrouter-llm.service";
import { assertValidTopicPrompt } from "../common/input-validation";
import { PrismaService } from "../prisma/prisma.service";
import {
  CURATED_TOEIC_PART1,
  CURATED_TOEIC_PART2,
  CURATED_TOEIC_PART3,
  CURATED_TOEIC_PART4,
  CURATED_TOEIC_PART5,
  CURATED_TOEIC_PART6,
  CURATED_TOEIC_PART7,
} from "./toeic-bank";

const PART1_PHOTO_SCENES: Array<{ imageUrl: string; scene: string }> = [
  {
    imageUrl: "/toeic/part1-1.jpg",
    scene:
      "Colleagues sitting around a bright office conference table with open laptops and notebooks; one colleague is pointing at a laptop screen.",
  },
  {
    imageUrl: "/toeic/part1-2.jpg",
    scene:
      "A barista wearing an apron behind a cafe counter pouring coffee into a cup near an espresso machine while a customer waits.",
  },
  {
    imageUrl: "/toeic/part1-3.jpg",
    scene:
      "Pedestrians crossing a city street on a white-striped crosswalk lined with tall buildings and trees along the sidewalk.",
  },
  {
    imageUrl: "/toeic/part1-4.jpg",
    scene:
      "A warehouse worker wearing a high-visibility reflective vest pushing a wheeled cart loaded with cardboard boxes past tall metal storage shelves.",
  },
  {
    imageUrl: "/toeic/part1-5.jpg",
    scene:
      "A woman seated on a wooden park bench reading an open book under leafy trees casting shadows on a paved pathway.",
  },
  {
    imageUrl: "/toeic/part1-6.jpg",
    scene:
      "A traveler pulling a wheeled suitcase through a bright modern airport terminal concourse with large glass windows.",
  },
  {
    imageUrl: "/toeic/part1-7.jpg",
    scene:
      "A mechanic in dark blue coveralls holding a flashlight while inspecting the propped-open engine hood of a silver sedan inside a clean auto repair garage.",
  },
  {
    imageUrl: "/toeic/part1-8.jpg",
    scene:
      "Two chefs in white coats and aprons plating food onto white plates arranged side by side on a stainless steel restaurant kitchen counter.",
  },
  {
    imageUrl: "/toeic/part1-9.jpg",
    scene:
      "A librarian standing in a quiet library aisle with tall wooden bookshelves full of books, placing a hardcover book onto a wooden book cart.",
  },
  {
    imageUrl: "/toeic/part1-10.jpg",
    scene:
      "Several commuters in coats carrying backpacks waiting on a covered train station platform beside a stopped modern commuter train.",
  },
  {
    imageUrl: "/toeic/part1-11.jpg",
    scene:
      "A gardener wearing a straw sun hat and gloves watering potted plants arranged on a wooden bench with a metal watering can outside a glass greenhouse.",
  },
];

const aiPart1ItemSchema = z.object({
  photoIndex: z.number().int().min(0).max(PART1_PHOTO_SCENES.length - 1),
  statements: z.array(z.string().min(5)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string().min(5),
});

const aiPart2ItemSchema = z.object({
  questionText: z.string().min(5),
  responses: z.array(z.string().min(2)).length(3),
  correctIndex: z.number().int().min(0).max(2),
  questionType: z.string().min(2),
  explanationVi: z.string().min(5),
});

const aiPart3ItemSchema = z.object({
  contextLabel: z.string().min(3),
  lines: z
    .array(
      z.object({
        speaker: z.string().min(1),
        text: z.string().min(5),
      }),
    )
    .min(3)
    .max(6),
  questions: z
    .array(
      z.object({
        question: z.string().min(5),
        options: z.array(z.string().min(1)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanationVi: z.string().min(5),
      }),
    )
    .min(2)
    .max(3),
});

const aiPart4ItemSchema = z.object({
  talkType: z.string().min(3),
  transcript: z.string().min(30),
  questions: z
    .array(
      z.object({
        question: z.string().min(5),
        options: z.array(z.string().min(1)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanationVi: z.string().min(5),
      }),
    )
    .min(2)
    .max(3),
});

const aiPart5ItemSchema = z.object({
  grammarPoint: z.string().min(2),
  sentence: z.string().min(10),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string().min(5),
});

const aiPart6ItemSchema = z.object({
  title: z.string().min(3),
  passage: z.string().min(50),
  questions: z
    .array(
      z.object({
        blankNumber: z.number().int().min(1).max(4),
        options: z.array(z.string().min(1)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanationVi: z.string().min(5),
      }),
    )
    .length(4),
});

const aiPart7ItemSchema = z.object({
  passageType: z.enum(["Single", "Double", "Triple"]),
  title: z.string().min(3),
  passages: z
    .array(
      z.object({
        label: z.string().min(2),
        content: z.string().min(30),
      }),
    )
    .min(1)
    .max(3),
  questions: z
    .array(
      z.object({
        question: z.string().min(5),
        options: z.array(z.string().min(1)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanationVi: z.string().min(5),
      }),
    )
    .min(2)
    .max(4),
});

const TOEIC_VOICES = [
  "en-US-AndrewNeural",
  "en-US-AriaNeural",
  "en-GB-RyanNeural",
  "en-GB-SoniaNeural",
  "en-AU-WilliamNeural",
  "en-AU-NatashaNeural",
  "en-CA-LiamNeural",
  "en-CA-ClaraNeural",
];

function pickVoice(idx: number): string {
  return TOEIC_VOICES[idx % TOEIC_VOICES.length] ?? "en-US-AndrewNeural";
}

@Injectable()
export class ToeicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openRouter: OpenRouterLlmService,
    private readonly configService: ConfigService,
  ) {}

  async getBank(userId: string): Promise<ToeicBankResponseDto> {
    const [curatedRows, generated, attempts] = await Promise.all([
      this.prisma.toeicCuratedItem.findMany({
        orderBy: [{ part: "asc" }, { sortOrder: "asc" }],
      }),
      this.prisma.generatedToeicItem.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 120,
      }),
      this.prisma.toeicAttempt.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { itemId: true, part: true, accuracyPercent: true },
      }),
    ]);

    const completedSet = new Set<string>();
    const latestAttemptByItem = new Map<string, { part: number; accuracyPercent: number }>();
    for (const a of attempts) {
      // Keep Mock/Mini Test attempts separate so abandoned or partial mock exams
      // never distort per-part Practice accuracy, Est. Score, or Error Bank.
      if (a.itemId.startsWith("mini-test-") || a.itemId.startsWith("full-test-")) {
        continue;
      }
      if (a.accuracyPercent > 0) {
        completedSet.add(a.itemId);
      }
      if (!latestAttemptByItem.has(a.itemId)) {
        latestAttemptByItem.set(a.itemId, {
          part: a.part,
          accuracyPercent: a.accuracyPercent,
        });
      }
    }

    const wrongIds = Array.from(latestAttemptByItem.entries())
      .filter(([, meta]) => meta.accuracyPercent < 100)
      .map(([itemId]) => itemId);

    const partBuckets = new Map<number, number[]>();
    for (const meta of latestAttemptByItem.values()) {
      const list = partBuckets.get(meta.part) ?? [];
      list.push(meta.accuracyPercent);
      partBuckets.set(meta.part, list);
    }

    const partAccuracy: Record<string, number> = {};
    for (const [p, scores] of partBuckets.entries()) {
      partAccuracy[String(p)] = Math.round(
        scores.reduce((s, v) => s + v, 0) / scores.length,
      );
    }

    const genPart1: ToeicPart1ItemDto[] = [];
    const genPart2: ToeicPart2ItemDto[] = [];
    const genPart3: ToeicPart3ItemDto[] = [];
    const genPart4: ToeicPart4ItemDto[] = [];
    const genPart5: ToeicPart5ItemDto[] = [];
    const genPart6: ToeicPart6ItemDto[] = [];
    const genPart7: ToeicPart7ItemDto[] = [];

    for (const row of generated) {
      const payload = row.payloadJson as Record<string, unknown>;
      if (row.part === 1) {
        genPart1.push({
          ...(payload as Omit<ToeicPart1ItemDto, "id" | "isGenerated">),
          id: row.id,
          isGenerated: true,
        });
      } else if (row.part === 2) {
        genPart2.push({
          ...(payload as Omit<ToeicPart2ItemDto, "id" | "isGenerated">),
          id: row.id,
          isGenerated: true,
        });
      } else if (row.part === 3) {
        genPart3.push({
          ...(payload as Omit<ToeicPart3ItemDto, "id" | "isGenerated">),
          id: row.id,
          isGenerated: true,
        });
      } else if (row.part === 4) {
        genPart4.push({
          ...(payload as Omit<ToeicPart4ItemDto, "id" | "isGenerated">),
          id: row.id,
          isGenerated: true,
        });
      } else if (row.part === 5) {
        genPart5.push({
          ...(payload as Omit<ToeicPart5ItemDto, "id" | "isGenerated">),
          id: row.id,
          isGenerated: true,
        });
      } else if (row.part === 6) {
        genPart6.push({
          ...(payload as Omit<ToeicPart6ItemDto, "id" | "isGenerated">),
          id: row.id,
          isGenerated: true,
        });
      } else if (row.part === 7) {
        genPart7.push({
          ...(payload as Omit<ToeicPart7ItemDto, "id" | "isGenerated">),
          id: row.id,
          isGenerated: true,
        });
      }
    }

    const dbPart1: ToeicPart1ItemDto[] = [];
    const dbPart2: ToeicPart2ItemDto[] = [];
    const dbPart3: ToeicPart3ItemDto[] = [];
    const dbPart4: ToeicPart4ItemDto[] = [];
    const dbPart5: ToeicPart5ItemDto[] = [];
    const dbPart6: ToeicPart6ItemDto[] = [];
    const dbPart7: ToeicPart7ItemDto[] = [];

    for (const row of curatedRows) {
      const p = row.payloadJson as Record<string, unknown>;
      if (row.part === 1) dbPart1.push(p as unknown as ToeicPart1ItemDto);
      else if (row.part === 2) dbPart2.push(p as unknown as ToeicPart2ItemDto);
      else if (row.part === 3) dbPart3.push(p as unknown as ToeicPart3ItemDto);
      else if (row.part === 4) dbPart4.push(p as unknown as ToeicPart4ItemDto);
      else if (row.part === 5) dbPart5.push(p as unknown as ToeicPart5ItemDto);
      else if (row.part === 6) dbPart6.push(p as unknown as ToeicPart6ItemDto);
      else if (row.part === 7) dbPart7.push(p as unknown as ToeicPart7ItemDto);
    }

    return {
      part1: [...genPart1, ...(dbPart1.length > 0 ? dbPart1 : CURATED_TOEIC_PART1)],
      part2: [...genPart2, ...(dbPart2.length > 0 ? dbPart2 : CURATED_TOEIC_PART2)],
      part3: [...genPart3, ...(dbPart3.length > 0 ? dbPart3 : CURATED_TOEIC_PART3)],
      part4: [...genPart4, ...(dbPart4.length > 0 ? dbPart4 : CURATED_TOEIC_PART4)],
      part5: [...genPart5, ...(dbPart5.length > 0 ? dbPart5 : CURATED_TOEIC_PART5)],
      part6: [...genPart6, ...(dbPart6.length > 0 ? dbPart6 : CURATED_TOEIC_PART6)],
      part7: [...genPart7, ...(dbPart7.length > 0 ? dbPart7 : CURATED_TOEIC_PART7)],
      completedIds: Array.from(completedSet),
      wrongIds,
      partAccuracy,
    };
  }

  async recordAttempt(
    userId: string,
    dto: RecordToeicAttemptDto,
  ): Promise<{ ok: boolean }> {
    const accuracyPercent = Math.round(
      (Math.min(dto.correctCount, dto.totalCount) / Math.max(1, dto.totalCount)) * 100,
    );
    await this.prisma.toeicAttempt.create({
      data: {
        userId,
        itemId: dto.itemId,
        part: dto.part,
        correctCount: dto.correctCount,
        totalCount: dto.totalCount,
        accuracyPercent,
      },
    });
    return { ok: true };
  }

  async generateItem(
    userId: string,
    dto: GenerateToeicItemDto,
  ): Promise<{ count: number; items: unknown[] }> {
    const hasOpenRouter = Boolean(this.configService.get<string>("OPENROUTER_API_KEY"));
    const count = dto.count ?? 5;
    const rawTopic = dto.topic?.trim();
    const topicHint = rawTopic
      ? assertValidTopicPrompt(
          rawTopic,
          "Chủ đề TOEIC chưa rõ nghĩa. Bạn có thể để trống hoặc nhập chủ đề cụ thể (vd: Airport, Office, Hotel).",
        )
      : "business, travel, office, or daily services";
    const baseSeed = Math.floor(Math.random() * 100);

    if (dto.part === 1) {
      const shuffled = [...PART1_PHOTO_SCENES.keys()].sort(() => Math.random() - 0.5);
      const selectedIndices = shuffled.slice(0, count);
      const batchSchema = z.object({
        items: z.array(aiPart1ItemSchema).min(1).max(10),
      });

      let items: Array<z.infer<typeof aiPart1ItemSchema>>;
      if (hasOpenRouter) {
        const sceneList = selectedIndices
          .map((idx) => `- photoIndex ${idx}: ${PART1_PHOTO_SCENES[idx]!.scene}`)
          .join("\n");
        const res = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            `Create ${count} authentic TOEIC Listening Part 1 Photograph exercises, one for each provided photoIndex. ` +
            "Each exercise must have 4 short spoken statements (A-D): ONLY 1 accurately describes the scene (mix active & passive voice, e.g. 'is being...', 'are arranged...'), and 3 are realistic TOEIC distractors (wrong action, wrong object, or absent element). " +
            "Return strict JSON: { items: [{ photoIndex, statements: [4 strings], correctIndex: 0..3, explanationVi }] }.",
          userPrompt: `Focus/hint: ${topicHint}\nPhotos:\n${sceneList}`,
          schema: batchSchema,
          context: { userId },
        });
        items = res.items;
      } else {
        items = selectedIndices.map((idx, i) => ({
          photoIndex: idx,
          statements: CURATED_TOEIC_PART1[i % CURATED_TOEIC_PART1.length]!.statements,
          correctIndex: CURATED_TOEIC_PART1[i % CURATED_TOEIC_PART1.length]!.correctIndex,
          explanationVi: CURATED_TOEIC_PART1[i % CURATED_TOEIC_PART1.length]!.explanationVi,
        }));
      }

      const savedList: ToeicPart1ItemDto[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]!;
        const scene =
          PART1_PHOTO_SCENES[item.photoIndex] ?? PART1_PHOTO_SCENES[0]!;
        const payload: Omit<ToeicPart1ItemDto, "id" | "isGenerated"> = {
          part: 1,
          imageUrl: scene.imageUrl,
          voice: pickVoice(baseSeed + i),
          statements: item.statements,
          correctIndex: item.correctIndex,
          explanationVi: item.explanationVi,
        };
        const saved = await this.prisma.generatedToeicItem.create({
          data: {
            userId,
            part: 1,
            payloadJson: payload as unknown as Prisma.InputJsonValue,
          },
        });
        savedList.push({ ...payload, id: saved.id, isGenerated: true });
      }
      return { count: savedList.length, items: savedList };
    }

    if (dto.part === 2) {
      const batchSchema = z.object({
        items: z.array(aiPart2ItemSchema).min(1).max(5),
      });
      let items: Array<z.infer<typeof aiPart2ItemSchema>>;
      if (hasOpenRouter) {
        const res = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            `Create ${count} diverse, authentic TOEIC Listening Part 2 Question-Response items (mix Wh-questions, Yes/No indirect answers, Choice, Tag/Negative questions, and Statements) with realistic TOEIC traps and Vietnamese explanations. ` +
            "Return strict JSON: { items: [{ questionText, responses: [3 strings], correctIndex: 0..2, questionType, explanationVi }] }.",
          userPrompt: `Topics: ${topicHint}`,
          schema: batchSchema,
          context: { userId },
        });
        items = res.items;
      } else {
        items = CURATED_TOEIC_PART2.slice(0, count);
      }

      const savedList: ToeicPart2ItemDto[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]!;
        const payload: Omit<ToeicPart2ItemDto, "id" | "isGenerated"> = {
          part: 2,
          questionVoice: pickVoice(baseSeed + i * 2),
          responseVoice: pickVoice(baseSeed + i * 2 + 1),
          ...item,
        };
        const saved = await this.prisma.generatedToeicItem.create({
          data: {
            userId,
            part: 2,
            payloadJson: payload as unknown as Prisma.InputJsonValue,
          },
        });
        savedList.push({ ...payload, id: saved.id, isGenerated: true });
      }
      return { count: savedList.length, items: savedList };
    }

    if (dto.part === 3) {
      const batchSchema = z.object({
        items: z.array(aiPart3ItemSchema).min(1).max(5),
      });
      let items: Array<z.infer<typeof aiPart3ItemSchema>>;
      if (hasOpenRouter) {
        const res = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            `Create ${count} diverse, authentic TOEIC Listening Part 3 Conversations (each 4 natural turns between Woman and Man) + 3 multiple-choice questions (4 options each) with Vietnamese explanations. ` +
            "Return strict JSON: { items: [{ contextLabel, lines: [{ speaker: 'Woman'|'Man', text }], questions: [{ question, options: [4 strings], correctIndex: 0..3, explanationVi }] }] }.",
          userPrompt: `Topics: ${topicHint}`,
          schema: batchSchema,
          context: { userId },
        });
        items = res.items;
      } else {
        items = CURATED_TOEIC_PART3.slice(0, count);
      }

      const savedList: ToeicPart3ItemDto[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]!;
        const womanVoice = i % 2 === 0 ? "en-US-AriaNeural" : "en-AU-NatashaNeural";
        const manVoice = i % 2 === 0 ? "en-GB-RyanNeural" : "en-CA-LiamNeural";
        const payload: Omit<ToeicPart3ItemDto, "id" | "isGenerated"> = {
          part: 3,
          contextLabel: item.contextLabel,
          lines: item.lines.map((l, idx) => ({
            speaker: l.speaker,
            voice:
              l.speaker.toLowerCase().includes("woman") || idx % 2 === 0
                ? womanVoice
                : manVoice,
            text: l.text,
          })),
          questions: item.questions,
        };
        const saved = await this.prisma.generatedToeicItem.create({
          data: {
            userId,
            part: 3,
            payloadJson: payload as unknown as Prisma.InputJsonValue,
          },
        });
        savedList.push({ ...payload, id: saved.id, isGenerated: true });
      }
      return { count: savedList.length, items: savedList };
    }

    if (dto.part === 4) {
      // Part 4
      const batchSchema = z.object({
        items: z.array(aiPart4ItemSchema).min(1).max(5),
      });
      let items: Array<z.infer<typeof aiPart4ItemSchema>>;
      if (hasOpenRouter) {
        const res = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            `Create ${count} diverse, authentic TOEIC Listening Part 4 Short Talks (announcements, voicemails, ads, tour intros, ~65-85 words each) + 3 multiple-choice questions (4 options each) with Vietnamese explanations. ` +
            "Return strict JSON: { items: [{ talkType, transcript, questions: [{ question, options: [4 strings], correctIndex: 0..3, explanationVi }] }] }.",
          userPrompt: `Topics: ${topicHint}`,
          schema: batchSchema,
          context: { userId },
        });
        items = res.items;
      } else {
        items = CURATED_TOEIC_PART4.slice(0, count);
      }

      const savedList: ToeicPart4ItemDto[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]!;
        const payload: Omit<ToeicPart4ItemDto, "id" | "isGenerated"> = {
          part: 4,
          talkType: item.talkType,
          voice: pickVoice(baseSeed + i),
          transcript: item.transcript,
          questions: item.questions,
        };
        const saved = await this.prisma.generatedToeicItem.create({
          data: {
            userId,
            part: 4,
            payloadJson: payload as unknown as Prisma.InputJsonValue,
          },
        });
        savedList.push({ ...payload, id: saved.id, isGenerated: true });
      }
      return { count: savedList.length, items: savedList };
    }

    if (dto.part === 5) {
      const batchSchema = z.object({
        items: z.array(aiPart5ItemSchema).min(1).max(5),
      });
      let items: Array<z.infer<typeof aiPart5ItemSchema>>;
      if (hasOpenRouter) {
        const res = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            `Create ${count} diverse TOEIC Reading Part 5 Incomplete Sentences (testing word forms, prepositions, conjunctions, verb tenses, and business collocations) with '_______' blank and Vietnamese explanations. ` +
            "Return strict JSON: { items: [{ grammarPoint, sentence, options: [4 strings], correctIndex: 0..3, explanationVi }] }.",
          userPrompt: `Topics: ${topicHint}`,
          schema: batchSchema,
          context: { userId },
        });
        items = res.items;
      } else {
        items = CURATED_TOEIC_PART5.slice(0, count);
      }

      const savedList: ToeicPart5ItemDto[] = [];
      for (const item of items) {
        const payload: Omit<ToeicPart5ItemDto, "id" | "isGenerated"> = {
          part: 5,
          ...item,
        };
        const saved = await this.prisma.generatedToeicItem.create({
          data: {
            userId,
            part: 5,
            payloadJson: payload as unknown as Prisma.InputJsonValue,
          },
        });
        savedList.push({ ...payload, id: saved.id, isGenerated: true });
      }
      return { count: savedList.length, items: savedList };
    }

    if (dto.part === 6) {
      const p6Count = Math.min(count, 3);
      const batchSchema = z.object({
        items: z.array(aiPart6ItemSchema).min(1).max(5),
      });
      let items: Array<z.infer<typeof aiPart6ItemSchema>>;
      if (hasOpenRouter) {
        const res = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            `Create ${p6Count} authentic TOEIC Reading Part 6 Text Completion passages (emails, memos, or notices with 4 numbered blanks '[1] _______', '[2] _______', '[3] _______', '[4] _______', including 1 sentence-insertion blank) + Vietnamese explanations. ` +
            "Return strict JSON: { items: [{ title, passage, questions: [{ blankNumber: 1..4, options: [4 strings], correctIndex: 0..3, explanationVi }] }] }.",
          userPrompt: `Topics: ${topicHint}`,
          schema: batchSchema,
          context: { userId },
        });
        items = res.items;
      } else {
        items = CURATED_TOEIC_PART6.slice(0, p6Count);
      }

      const savedList: ToeicPart6ItemDto[] = [];
      for (const item of items) {
        const payload: Omit<ToeicPart6ItemDto, "id" | "isGenerated"> = {
          part: 6,
          ...item,
        };
        const saved = await this.prisma.generatedToeicItem.create({
          data: {
            userId,
            part: 6,
            payloadJson: payload as unknown as Prisma.InputJsonValue,
          },
        });
        savedList.push({ ...payload, id: saved.id, isGenerated: true });
      }
      return { count: savedList.length, items: savedList };
    }

    // Part 7
    const p7Count = Math.min(count, 3);
    const batchSchema = z.object({
      items: z.array(aiPart7ItemSchema).min(1).max(5),
    });
    let items: Array<z.infer<typeof aiPart7ItemSchema>>;
    if (hasOpenRouter) {
      const res = await this.openRouter.generateStructuredJson({
        task: "lesson_analysis",
        systemPrompt:
          `Create ${p7Count} authentic TOEIC Reading Part 7 Reading Comprehension sets (mix Single, Double, and Triple passages such as emails, invoices, notices, chat threads, or schedules) with 3 comprehension questions each and Vietnamese explanations. ` +
          "Return strict JSON: { items: [{ passageType: 'Single'|'Double'|'Triple', title, passages: [{ label, content }], questions: [{ question, options: [4 strings], correctIndex: 0..3, explanationVi }] }] }.",
        userPrompt: `Topics: ${topicHint}`,
        schema: batchSchema,
        context: { userId },
      });
      items = res.items;
    } else {
      items = CURATED_TOEIC_PART7.slice(0, p7Count);
    }

    const savedList: ToeicPart7ItemDto[] = [];
    for (const item of items) {
      const payload: Omit<ToeicPart7ItemDto, "id" | "isGenerated"> = {
        part: 7,
        ...item,
      };
      const saved = await this.prisma.generatedToeicItem.create({
        data: {
          userId,
          part: 7,
          payloadJson: payload as unknown as Prisma.InputJsonValue,
        },
      });
      savedList.push({ ...payload, id: saved.id, isGenerated: true });
    }
    return { count: savedList.length, items: savedList };
  }
}
