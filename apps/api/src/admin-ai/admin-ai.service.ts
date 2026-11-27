import { Injectable, NotFoundException } from "@nestjs/common";
import type { AiTaskConfigDto, UpdateAiTaskConfigDto } from "@english-learning/contracts";
import type { AITaskConfig } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

const DEFAULT_AI_TASKS = [
  {
    task: "stt_transcription",
    provider: "groq",
    primaryModel: "whisper-large-v3-turbo",
    fallbackModels: [],
    systemPrompt: "Groq Whisper verbatim speech-to-text with word & segment timestamps.",
  },
  {
    task: "lesson_translation_analysis",
    provider: "openrouter",
    primaryModel: "openrouter/free",
    fallbackModels: [],
    systemPrompt: "Translate English lesson sentences to natural Vietnamese and estimate CEFR.",
  },
  {
    task: "vocabulary_lookup",
    provider: "openrouter",
    primaryModel: "openrouter/free",
    fallbackModels: [],
    systemPrompt: "Contextual English-Vietnamese vocabulary dictionary explanation.",
  },
  {
    task: "translation_evaluation",
    provider: "openrouter",
    primaryModel: "openrouter/free",
    fallbackModels: [],
    systemPrompt: "Formative evaluation of Vietnamese-to-English learner translations.",
  },
  {
    task: "writing_evaluation",
    provider: "openrouter",
    primaryModel: "openrouter/free",
    fallbackModels: [],
    systemPrompt: "Supportive English writing feedback preserving learner meaning.",
  },
];

function toDto(row: AITaskConfig): AiTaskConfigDto {
  return {
    id: row.id,
    task: row.task,
    provider: row.provider,
    primaryModel: row.primaryModel,
    fallbackModels: row.fallbackModels,
    systemPrompt: row.systemPrompt,
    promptVersion: row.promptVersion,
    temperature: row.temperature,
    maxOutputTokens: row.maxOutputTokens,
    timeoutMs: row.timeoutMs,
    retryCount: row.retryCount,
    allowPaidFallback: row.allowPaidFallback,
    enabled: row.enabled,
  };
}

@Injectable()
export class AdminAiService {
  constructor(private readonly prisma: PrismaService) {}

  async listConfigs(): Promise<AiTaskConfigDto[]> {
    const count = await this.prisma.aITaskConfig.count();
    if (count === 0) {
      await this.prisma.aITaskConfig.createMany({
        data: DEFAULT_AI_TASKS,
        skipDuplicates: true,
      });
    }
    const rows = await this.prisma.aITaskConfig.findMany({
      orderBy: { task: "asc" },
    });
    return rows.map(toDto);
  }

  async updateConfig(task: string, dto: UpdateAiTaskConfigDto): Promise<AiTaskConfigDto> {
    const existing = await this.prisma.aITaskConfig.findUnique({ where: { task } });
    if (!existing) {
      throw new NotFoundException(`AI task config "${task}" not found`);
    }

    const updated = await this.prisma.aITaskConfig.update({
      where: { task },
      data: {
        ...(dto.primaryModel !== undefined ? { primaryModel: dto.primaryModel } : {}),
        ...(dto.temperature !== undefined ? { temperature: dto.temperature } : {}),
        ...(dto.maxOutputTokens !== undefined
          ? { maxOutputTokens: dto.maxOutputTokens }
          : {}),
        ...(dto.allowPaidFallback !== undefined
          ? { allowPaidFallback: dto.allowPaidFallback }
          : {}),
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
      },
    });
    return toDto(updated);
  }
}
