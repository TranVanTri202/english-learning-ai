import { Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  AiCostSummaryDto,
  AiTaskConfigDto,
  UpdateAiTaskConfigDto,
} from "@english-learning/contracts";
import type { AITaskConfig } from "@prisma/client";
import { readAiBudgetPolicy } from "../ai/ai-model-policy";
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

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

  async getCostSummary(windowDaysRaw = 7): Promise<AiCostSummaryDto> {
    const windowDays = Math.min(90, Math.max(1, Math.floor(windowDaysRaw || 7)));
    const policy = readAiBudgetPolicy(this.configService);
    const now = new Date();
    const since = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
    const startOfTodayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );

    const logs = await this.prisma.aIRequestLog.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 5000,
    });

    let todayEstimatedPaidUsd = 0;
    let windowEstimatedPaidUsd = 0;
    let freeRequests = 0;
    let blockedPolicyRequests = 0;

    const groups = new Map<
      string,
      {
        provider: string;
        model: string;
        task: string;
        requestCount: number;
        successCount: number;
        failedCount: number;
        blockedCount: number;
        promptTokens: number;
        completionTokens: number;
        estimatedCostUsd: number;
        latencySum: number;
      }
    >();

    for (const row of logs) {
      const cost = Number(row.estimatedCostUsd ?? 0);
      windowEstimatedPaidUsd += cost;
      if (row.createdAt >= startOfTodayUtc) {
        todayEstimatedPaidUsd += cost;
      }
      if (row.status === "blocked") {
        blockedPolicyRequests += 1;
      } else if (cost === 0) {
        freeRequests += 1;
      }

      const key = `${row.provider}|${row.model}|${row.task}`;
      const cur = groups.get(key) ?? {
        provider: row.provider,
        model: row.model,
        task: row.task,
        requestCount: 0,
        successCount: 0,
        failedCount: 0,
        blockedCount: 0,
        promptTokens: 0,
        completionTokens: 0,
        estimatedCostUsd: 0,
        latencySum: 0,
      };
      cur.requestCount += 1;
      if (row.status === "success") cur.successCount += 1;
      else if (row.status === "blocked") cur.blockedCount += 1;
      else cur.failedCount += 1;
      cur.promptTokens += row.promptTokens ?? 0;
      cur.completionTokens += row.completionTokens ?? 0;
      cur.estimatedCostUsd += cost;
      cur.latencySum += row.latencyMs ?? 0;
      groups.set(key, cur);
    }

    const byModelTask = Array.from(groups.values())
      .map((g) => ({
        provider: g.provider,
        model: g.model,
        task: g.task,
        requestCount: g.requestCount,
        successCount: g.successCount,
        failedCount: g.failedCount,
        blockedCount: g.blockedCount,
        promptTokens: g.promptTokens,
        completionTokens: g.completionTokens,
        estimatedCostUsd: Number(g.estimatedCostUsd.toFixed(6)),
        avgLatencyMs: g.requestCount ? Math.round(g.latencySum / g.requestCount) : 0,
      }))
      .sort((a, b) => b.requestCount - a.requestCount);

    return {
      windowDays,
      dailyPaidBudgetUsd: policy.dailyPaidBudgetUsd,
      allowPaidFallback: policy.allowPaidFallback,
      todayEstimatedPaidUsd: Number(todayEstimatedPaidUsd.toFixed(6)),
      windowEstimatedPaidUsd: Number(windowEstimatedPaidUsd.toFixed(6)),
      totalRequests: logs.length,
      freeRequests,
      blockedPolicyRequests,
      byModelTask,
      generatedAt: now.toISOString(),
    };
  }
}
