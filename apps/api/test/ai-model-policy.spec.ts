import { ServiceUnavailableException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type { Response } from "express";
import { z } from "zod";
import {
  evaluateModelAccess,
  filterAllowedModelCandidates,
  isVerifiedFreeModel,
  readAiBudgetPolicy,
} from "../src/ai/ai-model-policy";
import { OpenRouterLlmService } from "../src/ai/openrouter-llm.service";
import { GroqSttService } from "../src/ai/groq-stt.service";
import { LiveCallService } from "../src/speaking/live-call.service";
import type { PrismaService } from "../src/prisma/prisma.service";

function makeConfig(map: Record<string, unknown>): ConfigService {
  return {
    get: <T>(key: string): T | undefined => map[key] as T | undefined,
  } as unknown as ConfigService;
}

describe("AI Model Policy & $0 Budget Regression Suite", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("verifies free models strictly and fails closed on paid or unknown models", () => {
    expect(isVerifiedFreeModel("openrouter", "openrouter/free")).toBe(true);
    expect(isVerifiedFreeModel("openrouter", "nvidia/nemotron-3-ultra-550b-a55b:free")).toBe(true);
    expect(isVerifiedFreeModel("groq", "whisper-large-v3-turbo")).toBe(true);
    expect(isVerifiedFreeModel("groq", "openai/gpt-oss-120b")).toBe(true);
    expect(isVerifiedFreeModel("msedge-tts", "en-US-AvaMultilingualNeural")).toBe(true);

    // Paid & unknown models MUST fail closed
    expect(isVerifiedFreeModel("openrouter", "google/gemini-2.5-flash-lite")).toBe(false);
    expect(isVerifiedFreeModel("openrouter", "openai/gpt-4o-mini")).toBe(false);
    expect(isVerifiedFreeModel("openrouter", "vendor/mystery-unverified-model")).toBe(false);
    expect(isVerifiedFreeModel("groq", "groq/unknown-paid-model")).toBe(false);
  });

  it("defaults paid budget to $0 and blocks BOTH primary paid and fallback paid models", () => {
    const policy = readAiBudgetPolicy(makeConfig({}));
    expect(policy).toEqual({ dailyPaidBudgetUsd: 0, allowPaidFallback: false });

    const primaryPaid = evaluateModelAccess({
      provider: "openrouter",
      model: "google/gemini-2.5-flash-lite",
      isFallback: false,
      policy,
      taskAllowPaidFallback: true,
    });
    expect(primaryPaid.allowed).toBe(false);
    expect(primaryPaid.reason).toBe("PAID_BUDGET_ZERO");

    const unknownModel = evaluateModelAccess({
      provider: "openrouter",
      model: "some-vendor/unverified-model",
      isFallback: false,
      policy,
      taskAllowPaidFallback: true,
    });
    expect(unknownModel.allowed).toBe(false);
    expect(unknownModel.reason).toBe("UNKNOWN_MODEL_BLOCKED");
  });

  it("blocks paid primary/fallback even when .env and AITaskConfig misconfigure paid models", async () => {
    const calledModels: string[] = [];
    global.fetch = jest.fn(async (_url: unknown, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      calledModels.push(parsed.model ?? "");
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ ok: true }) } }],
          usage: { prompt_tokens: 12, completion_tokens: 8 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const createLog = jest.fn().mockResolvedValue({});
    const prisma = {
      aITaskConfig: {
        findUnique: jest.fn().mockResolvedValue({
          task: "writing_evaluation",
          provider: "openrouter",
          primaryModel: "google/gemini-2.5-flash-lite", // Misconfigured PAID primary!
          fallbackModels: ["openai/gpt-4o-mini", "vendor/unknown-model"], // Misconfigured PAID/UNKNOWN fallbacks!
          allowPaidFallback: true, // Even if task flag mistakenly true, budget=0 MUST still block!
          enabled: true,
          temperature: 0.2,
          maxOutputTokens: 500,
          timeoutMs: 5000,
          retryCount: 1,
        }),
      },
      aIRequestLog: { create: createLog },
    } as unknown as PrismaService;

    const service = new OpenRouterLlmService(
      makeConfig({
        OPENROUTER_API_KEY: "test-key",
        OPENROUTER_MODEL: "google/gemini-2.5-flash-lite", // Misconfigured PAID env!
        AI_DAILY_PAID_BUDGET_USD: "0",
        ALLOW_PAID_AI_FALLBACK: "false",
      }),
      prisma,
    );

    const result = await service.generateStructuredJson({
      task: "writing_evaluation",
      systemPrompt: "Return JSON",
      userPrompt: "Test",
      schema: z.object({ ok: z.boolean() }),
      context: { userId: "u1" },
    });

    expect(result).toEqual({ ok: true });
    // Paid & unknown models were NEVER called; only verified free model was used!
    expect(calledModels).toEqual(["openrouter/free"]);
    expect(calledModels).not.toContain("google/gemini-2.5-flash-lite");
    expect(calledModels).not.toContain("openai/gpt-4o-mini");
    expect(createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          model: "openrouter/free",
          status: "success",
        }),
      }),
    );
  });

  it("never falls back to paid model when free model fails (returns ServiceUnavailableException)", async () => {
    const calledModels: string[] = [];
    global.fetch = jest.fn(async (_url: unknown, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      calledModels.push(parsed.model ?? "");
      return new Response("Rate limit", { status: 429 });
    }) as unknown as typeof fetch;

    const prisma = {
      aITaskConfig: { findUnique: jest.fn().mockResolvedValue(null) },
      aIRequestLog: { create: jest.fn().mockResolvedValue({}) },
    } as unknown as PrismaService;

    const service = new OpenRouterLlmService(
      makeConfig({
        OPENROUTER_API_KEY: "test-key",
        OPENROUTER_MODEL: "openai/gpt-4o-mini",
        AI_DAILY_PAID_BUDGET_USD: "0",
        ALLOW_PAID_AI_FALLBACK: "false",
      }),
      prisma,
    );

    await expect(
      service.generateStructuredJson({
        task: "translation_evaluation",
        systemPrompt: "Return JSON",
        userPrompt: "Test",
        schema: z.object({ ok: z.boolean() }),
        context: { userId: "u1" },
      }),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(calledModels.every((m) => m === "openrouter/free")).toBe(true);
  });

  it("respects AITaskConfig.enabled=false and blocks execution before any provider call", async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const prisma = {
      aITaskConfig: {
        findUnique: jest.fn().mockResolvedValue({
          task: "writing_evaluation",
          provider: "openrouter",
          primaryModel: "openrouter/free",
          fallbackModels: [],
          allowPaidFallback: false,
          enabled: false,
        }),
      },
      aIRequestLog: { create: jest.fn().mockResolvedValue({}) },
    } as unknown as PrismaService;

    const service = new OpenRouterLlmService(
      makeConfig({ OPENROUTER_API_KEY: "test-key", AI_DAILY_PAID_BUDGET_USD: "0" }),
      prisma,
    );

    await expect(
      service.generateStructuredJson({
        task: "writing_evaluation",
        systemPrompt: "sys",
        userPrompt: "usr",
        schema: z.object({ ok: z.boolean() }),
        context: { userId: "u1" },
      }),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("LiveCallService never calls paid models under $0 budget and logs to AIRequestLog", async () => {
    const calledModels: string[] = [];
    const encoder = new TextEncoder();
    global.fetch = jest.fn(async (_url: unknown, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      calledModels.push(parsed.model ?? "");
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(
            encoder.encode('data: {"choices":[{"delta":{"content":"[EN]Hi![/EN]"}}]}\n\n'),
          );
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        },
      });
      return new Response(stream, { status: 200 });
    }) as unknown as typeof fetch;

    const createLog = jest.fn().mockResolvedValue({});
    const prisma = {
      aITaskConfig: { findUnique: jest.fn().mockResolvedValue(null) },
      aIRequestLog: { create: createLog },
    } as unknown as PrismaService;

    const liveService = new LiveCallService(
      makeConfig({
        OPENROUTER_API_KEY: "test-or-key",
        GROQ_API_KEY: "test-groq-key",
        AI_DAILY_PAID_BUDGET_USD: "0",
        ALLOW_PAID_AI_FALLBACK: "false",
      }),
      prisma,
    );

    const chunks: string[] = [];
    const mockRes = {
      setHeader: jest.fn(),
      flushHeaders: jest.fn(),
      on: jest.fn(),
      write: jest.fn((chunk: string) => chunks.push(chunk)),
      end: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;

    await liveService.streamTurn(
      "user-1",
      {
        cefrLevel: "A2",
        mode: "bilingual_tutor",
        topic: "Coffee shop",
        userMessage: "Hello!",
        history: [],
      },
      mockRes,
    );

    expect(calledModels).toEqual(["openai/gpt-oss-20b"]);
    expect(calledModels).not.toContain("google/gemini-2.5-flash-lite");
    expect(calledModels).not.toContain("openai/gpt-4o-mini");
    expect(chunks.join("")).toContain("[EN]Hi![/EN]");
    expect(createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          task: "live_call_turn",
          provider: "groq",
          model: "openai/gpt-oss-20b",
          status: "success",
        }),
      }),
    );
  });

  it("filterAllowedModelCandidates deduplicates and preserves order", () => {
    const policy = readAiBudgetPolicy(makeConfig({ AI_DAILY_PAID_BUDGET_USD: "0" }));
    const { allowed, blocked } = filterAllowedModelCandidates({
      candidates: [
        { provider: "openrouter", model: "google/gemini-2.5-flash-lite", isFallback: false },
        { provider: "openrouter", model: "openrouter/free", isFallback: true },
        { provider: "openrouter", model: "openrouter/free", isFallback: true },
        { provider: "groq", model: "qwen/qwen3.8-27b", isFallback: true },
      ],
      policy,
    });
    expect(allowed.map((c) => `${c.provider}:${c.model}`)).toEqual([
      "openrouter:openrouter/free",
      "groq:qwen/qwen3.8-27b",
    ]);
    expect(blocked).toHaveLength(1);
    expect(blocked[0]?.decision.reason).toBe("PAID_BUDGET_ZERO");
  });

  it("blocks direct GroqSttService provider calls if configured with an unverified/paid STT model under $0 budget", async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const prisma = {
      aIRequestLog: { create: jest.fn().mockResolvedValue({}) },
    } as unknown as PrismaService;

    const stt = new GroqSttService(
      makeConfig({
        GROQ_API_KEY: "test-groq-key",
        GROQ_WHISPER_MODEL: "groq/paid-whisper-enterprise",
        AI_DAILY_PAID_BUDGET_USD: "0",
        ALLOW_PAID_AI_FALLBACK: "false",
      }),
      prisma,
    );

    await expect(
      stt.transcribeChunks(
        [{ filePath: "/nonexistent/chunk.mp3", index: 0, offsetMs: 0 }],
        { userId: "u1", lessonId: "l1" },
      ),
    ).rejects.toThrow(/blocked by AI budget policy/i);

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
