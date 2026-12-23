import type { ConfigService } from "@nestjs/config";
import { AdminAiService } from "../src/admin-ai/admin-ai.service";
import type { PrismaService } from "../src/prisma/prisma.service";

describe("Phase 5 — AdminAiService Cost Dashboard ($0 Budget Telemetry)", () => {
  it("aggregates AIRequestLog metrics accurately and reports $0 paid spend under free-only policy", async () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 25 * 60 * 60 * 1000);

    const mockLogs = [
      {
        provider: "groq",
        model: "openai/gpt-oss-120b",
        task: "coach_open_grade",
        status: "success",
        isFreeTier: true,
        estimatedCostUsd: 0,
        latencyMs: 650,
        promptTokens: 800,
        completionTokens: 210,
        createdAt: now,
      },
      {
        provider: "groq",
        model: "openai/gpt-oss-120b",
        task: "coach_open_grade",
        status: "success",
        isFreeTier: true,
        estimatedCostUsd: 0,
        latencyMs: 750,
        promptTokens: 820,
        completionTokens: 190,
        createdAt: yesterday,
      },
      {
        provider: "policy",
        model: "openrouter/openai/gpt-4o-mini",
        task: "writing_evaluation",
        status: "blocked",
        isFreeTier: false,
        estimatedCostUsd: 0,
        latencyMs: 0,
        promptTokens: null,
        completionTokens: null,
        createdAt: now,
      },
    ];

    const prisma = {
      aIRequestLog: {
        findMany: jest.fn().mockResolvedValue(mockLogs),
      },
    } as unknown as PrismaService;

    const config = {
      get: jest.fn((key: string) => {
        if (key === "AI_DAILY_PAID_BUDGET_USD") return "0";
        if (key === "ALLOW_PAID_AI_FALLBACK") return "false";
        return undefined;
      }),
    } as unknown as ConfigService;

    const service = new AdminAiService(prisma, config);
    const summary = await service.getCostSummary(7);

    expect(summary.windowDays).toBe(7);
    expect(summary.dailyPaidBudgetUsd).toBe(0);
    expect(summary.allowPaidFallback).toBe(false);
    expect(summary.todayEstimatedPaidUsd).toBe(0);
    expect(summary.windowEstimatedPaidUsd).toBe(0);
    expect(summary.totalRequests).toBe(3);
    expect(summary.freeRequests).toBe(2);
    expect(summary.blockedPolicyRequests).toBe(1);
    expect(summary.byModelTask.length).toBe(2);
    expect(summary.byModelTask[0]).toMatchObject({
      provider: "groq",
      model: "openai/gpt-oss-120b",
      task: "coach_open_grade",
      requestCount: 2,
      successCount: 2,
      promptTokens: 1620,
      completionTokens: 400,
      avgLatencyMs: 700,
    });
  });
});
