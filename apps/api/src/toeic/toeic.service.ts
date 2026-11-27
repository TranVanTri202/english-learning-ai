import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  GenerateToeicItemDto,
  ToeicBankResponseDto,
  ToeicPart1ItemDto,
  ToeicPart2ItemDto,
  ToeicPart3ItemDto,
  ToeicPart4ItemDto,
} from "@english-learning/contracts";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { OpenRouterLlmService } from "../ai/openrouter-llm.service";
import { PrismaService } from "../prisma/prisma.service";
import {
  CURATED_TOEIC_PART1,
  CURATED_TOEIC_PART2,
  CURATED_TOEIC_PART3,
  CURATED_TOEIC_PART4,
} from "./toeic-bank";

const aiPart2Schema = z.object({
  questionText: z.string().min(5),
  responses: z.array(z.string().min(2)).length(3),
  correctIndex: z.number().int().min(0).max(2),
  questionType: z.string().min(2),
  explanationVi: z.string().min(5),
});

const aiPart3Schema = z.object({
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

const aiPart4Schema = z.object({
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
    const generated = await this.prisma.generatedToeicItem.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    const genPart1: ToeicPart1ItemDto[] = [];
    const genPart2: ToeicPart2ItemDto[] = [];
    const genPart3: ToeicPart3ItemDto[] = [];
    const genPart4: ToeicPart4ItemDto[] = [];

    for (const row of generated) {
      const payload = row.payloadJson as Record<string, unknown>;
      if (row.part === 1) {
        genPart1.push({ ...(payload as unknown as ToeicPart1ItemDto), id: row.id, isGenerated: true });
      } else if (row.part === 2) {
        genPart2.push({ ...(payload as unknown as ToeicPart2ItemDto), id: row.id, isGenerated: true });
      } else if (row.part === 3) {
        genPart3.push({ ...(payload as unknown as ToeicPart3ItemDto), id: row.id, isGenerated: true });
      } else if (row.part === 4) {
        genPart4.push({ ...(payload as unknown as ToeicPart4ItemDto), id: row.id, isGenerated: true });
      }
    }

    return {
      part1: [...genPart1, ...CURATED_TOEIC_PART1],
      part2: [...genPart2, ...CURATED_TOEIC_PART2],
      part3: [...genPart3, ...CURATED_TOEIC_PART3],
      part4: [...genPart4, ...CURATED_TOEIC_PART4],
    };
  }

  async generateItem(userId: string, dto: GenerateToeicItemDto): Promise<unknown> {
    const hasOpenRouter = Boolean(this.configService.get<string>("OPENROUTER_API_KEY"));
    const topicHint = dto.topic?.trim() || "office & daily business";
    const randIdx = Math.floor(Math.random() * TOEIC_VOICES.length);

    if (dto.part === 2) {
      let data: z.infer<typeof aiPart2Schema>;
      if (hasOpenRouter) {
        data = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            "Create 1 authentic TOEIC Listening Part 2 Question-Response item. " +
            "Return strict JSON: { questionText, responses: [3 short options], correctIndex: 0|1|2, questionType: 'Wh-'|'Yes/No'|'Choice'|'Request', explanationVi }. " +
            "Include realistic TOEIC traps (word repetition or wrong tense) in the 2 wrong options.",
          userPrompt: `Topic: ${topicHint}`,
          schema: aiPart2Schema,
          context: { userId },
        });
      } else {
        data = {
          questionText: "Have you sent the updated schedule to the team?",
          responses: [
            "Yes, I emailed everyone ten minutes ago.",
            "The schedule is on the wall.",
            "Around five team members.",
          ],
          correctIndex: 0,
          questionType: "Yes/No",
          explanationVi: "Câu hỏi Yes/No hỏi đã gửi lịch chưa → (A) 'Rồi, tôi đã gửi email cho mọi người 10 phút trước'.",
        };
      }
      const payload: Omit<ToeicPart2ItemDto, "id" | "isGenerated"> = {
        part: 2,
        questionVoice: pickVoice(randIdx),
        responseVoice: pickVoice(randIdx + 1),
        ...data,
      };
      const saved = await this.prisma.generatedToeicItem.create({
        data: { userId, part: 2, payloadJson: payload as unknown as Prisma.InputJsonValue },
      });
      return { ...payload, id: saved.id, isGenerated: true };
    }

    if (dto.part === 3) {
      let data: z.infer<typeof aiPart3Schema>;
      if (hasOpenRouter) {
        data = await this.openRouter.generateStructuredJson({
          task: "lesson_analysis",
          systemPrompt:
            "Create 1 authentic TOEIC Listening Part 3 Conversation (4 natural turns between Woman and Man) + 3 multiple-choice questions (4 options each) with Vietnamese explanations. " +
            "Return strict JSON: { contextLabel, lines: [{ speaker: 'Woman'|'Man', text }], questions: [{ question, options: [4 strings], correctIndex: 0..3, explanationVi }] }.",
          userPrompt: `Topic: ${topicHint}`,
          schema: aiPart3Schema,
          context: { userId },
        });
      } else {
        data = CURATED_TOEIC_PART3[0]!;
      }
      const womanVoice = "en-US-AriaNeural";
      const manVoice = "en-GB-RyanNeural";
      const payload: Omit<ToeicPart3ItemDto, "id" | "isGenerated"> = {
        part: 3,
        contextLabel: data.contextLabel,
        lines: data.lines.map((l, i) => ({
          speaker: l.speaker,
          voice: l.speaker.toLowerCase().includes("woman") || i % 2 === 0 ? womanVoice : manVoice,
          text: l.text,
        })),
        questions: data.questions,
      };
      const saved = await this.prisma.generatedToeicItem.create({
        data: { userId, part: 3, payloadJson: payload as unknown as Prisma.InputJsonValue },
      });
      return { ...payload, id: saved.id, isGenerated: true };
    }

    // Default / Part 4 (and Part 1 if requested, fallback to Part 4 talk)
    let data: z.infer<typeof aiPart4Schema>;
    if (hasOpenRouter) {
      data = await this.openRouter.generateStructuredJson({
        task: "lesson_analysis",
        systemPrompt:
          "Create 1 authentic TOEIC Listening Part 4 Short Talk (announcement, voicemail, or advertisement, ~70-90 words) + 3 multiple-choice questions (4 options each) with Vietnamese explanations. " +
          "Return strict JSON: { talkType, transcript, questions: [{ question, options: [4 strings], correctIndex: 0..3, explanationVi }] }.",
        userPrompt: `Topic: ${topicHint}`,
        schema: aiPart4Schema,
        context: { userId },
      });
    } else {
      data = CURATED_TOEIC_PART4[0]!;
    }
    const payload: Omit<ToeicPart4ItemDto, "id" | "isGenerated"> = {
      part: 4,
      talkType: data.talkType,
      voice: pickVoice(randIdx),
      transcript: data.transcript,
      questions: data.questions,
    };
    const saved = await this.prisma.generatedToeicItem.create({
      data: { userId, part: 4, payloadJson: payload as unknown as Prisma.InputJsonValue },
    });
    return { ...payload, id: saved.id, isGenerated: true };
  }
}
