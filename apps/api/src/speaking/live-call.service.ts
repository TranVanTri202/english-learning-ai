import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  LiveCallSaveSessionDto,
  LiveCallTurnRequestDto,
} from "@english-learning/contracts";
import type { CefrLevel, Prisma } from "@prisma/client";
import type { Response } from "express";
import { PrismaService } from "../prisma/prisma.service";
import {
  evaluateModelAccess,
  filterAllowedModelCandidates,
  readAiBudgetPolicy,
  type ModelCandidate,
} from "../ai/ai-model-policy";

const LIVE_FREE_GROQ_MODELS = ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"];
const LIVE_FREE_OPENROUTER_MODELS = ["openrouter/free"];
const LIVE_OPTIN_PAID_MODELS = ["google/gemini-2.5-flash-lite", "openai/gpt-4o-mini"];

@Injectable()
export class LiveCallService {
  private readonly logger = new Logger(LiveCallService.name);
  private readonly recentHits = new Map<string, number[]>();

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private checkRateLimit(userId: string) {
    const now = Date.now();
    const hits = (this.recentHits.get(userId) ?? []).filter((t) => now - t < 60_000);
    if (hits.length >= 25) {
      throw new BadRequestException("Bạn đang nói hơi nhanh, vui lòng đợi vài giây nhé.");
    }
    hits.push(now);
    this.recentHits.set(userId, hits);
  }

  async transcribeAudio(buffer: Buffer, mimeType = "audio/webm"): Promise<{ text: string }> {
    const apiKey = this.configService.get<string>("GROQ_API_KEY")?.trim();
    if (!apiKey) {
      throw new BadRequestException("GROQ_API_KEY chưa được cấu hình trên server.");
    }
    if (!buffer || buffer.length < 800) {
      return { text: "" };
    }

    const ext = mimeType.includes("mp4") ? "m4a" : mimeType.includes("wav") ? "wav" : "webm";
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType || "audio/webm" });
    formData.append("file", blob, `turn.${ext}`);
    formData.append("model", "whisper-large-v3-turbo");
    formData.append("temperature", "0");
    formData.append("response_format", "json");
    // Multilingual prompt so Whisper accurately handles both English and Vietnamese questions
    formData.append(
      "prompt",
      "English and Vietnamese conversation between an English learner and a bilingual tutor.",
    );

    const policy = readAiBudgetPolicy(this.configService);
    const sttDecision = evaluateModelAccess({
      provider: "groq",
      model: "whisper-large-v3-turbo",
      isFallback: false,
      policy,
    });
    if (!sttDecision.allowed) {
      throw new BadRequestException("Model STT không được phép theo chính sách ngân sách hiện tại.");
    }

    const started = Date.now();
    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
    });

    const latencyMs = Date.now() - started;

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      this.logger.warn(`Groq Whisper live STT failed (${response.status}): ${errText.slice(0, 160)}`);
      await this.prisma.aIRequestLog
        .create({
          data: {
            task: "live_call_stt",
            provider: "groq",
            model: "whisper-large-v3-turbo",
            status: "failed",
            latencyMs,
            errorMessage: `HTTP ${response.status}: ${errText.slice(0, 200)}`,
          },
        })
        .catch(() => {});
      throw new BadRequestException("Không nhận diện được giọng nói, bạn thử nói lại nhé.");
    }

    await this.prisma.aIRequestLog
      .create({
        data: {
          task: "live_call_stt",
          provider: "groq",
          model: "whisper-large-v3-turbo",
          status: "success",
          latencyMs,
        },
      })
      .catch(() => {});

    const data = (await response.json()) as { text?: string };
    const text = (data.text ?? "").trim();

    // Filter out common Whisper silence hallucinations
    const lower = text.toLowerCase();
    if (
      !text ||
      lower === "thank you." ||
      lower === "thanks for watching." ||
      lower === "you" ||
      lower === "." ||
      lower === "thank you for watching."
    ) {
      return { text: "" };
    }

    return { text };
  }

  async streamTurn(
    userId: string,
    dto: LiveCallTurnRequestDto,
    res: Response,
  ): Promise<void> {
    this.checkRateLimit(userId);
    const openRouterKey = this.configService.get<string>("OPENROUTER_API_KEY")?.trim();
    const groqKey = this.configService.get<string>("GROQ_API_KEY")?.trim();
    if (!openRouterKey && !groqKey) {
      res.status(500).json({ message: "Chưa cấu hình khóa AI (OPENROUTER_API_KEY / GROQ_API_KEY)." });
      return;
    }

    const policy = readAiBudgetPolicy(this.configService);
    let taskAllowPaid = false;
    let taskPrimary: ModelCandidate | null = null;
    try {
      const taskCfg = await this.prisma.aITaskConfig.findUnique({
        where: { task: "live_call_turn" },
      });
      if (taskCfg) {
        if (!taskCfg.enabled) {
          res.status(503).json({ message: "Tính năng gọi Live đang tạm tắt." });
          return;
        }
        taskAllowPaid = taskCfg.allowPaidFallback;
        if (
          (taskCfg.provider === "groq" || taskCfg.provider === "openrouter") &&
          taskCfg.primaryModel.trim()
        ) {
          taskPrimary = {
            provider: taskCfg.provider,
            model: taskCfg.primaryModel.trim(),
            isFallback: false,
          };
        }
      }
    } catch {
      // ignore if table not initialized in tests
    }

    const rawCandidates: ModelCandidate[] = [
      ...(taskPrimary ? [taskPrimary] : []),
      // Prefer fast free Groq streaming models first when GROQ_API_KEY is available, then free OpenRouter
      ...(groqKey
        ? LIVE_FREE_GROQ_MODELS.map((m, i) => ({
            provider: "groq" as const,
            model: m,
            isFallback: Boolean(taskPrimary) || i > 0,
          }))
        : []),
      ...(openRouterKey
        ? LIVE_FREE_OPENROUTER_MODELS.map((m) => ({
            provider: "openrouter" as const,
            model: m,
            isFallback: true,
          }))
        : []),
      // Paid candidates are ONLY permitted if policy.dailyPaidBudgetUsd > 0 AND allowPaidFallback=true
      ...(openRouterKey
        ? LIVE_OPTIN_PAID_MODELS.map((m) => ({
            provider: "openrouter" as const,
            model: m,
            isFallback: true,
          }))
        : []),
    ];

    const { allowed: allowedCandidates, blocked } = filterAllowedModelCandidates({
      candidates: rawCandidates,
      policy,
      taskAllowPaidFallback: taskAllowPaid,
    });
    for (const b of blocked) {
      this.logger.warn(`LiveCall policy blocked ${b.provider}/${b.model} (${b.decision.reason})`);
    }

    const topicText = dto.topic?.trim() || "Everyday English conversation";
    const systemPrompt =
      dto.mode === "bilingual_tutor"
        ? [
            "You are Luma, a warm, encouraging bilingual English speaking tutor for Vietnamese learners on a live voice call.",
            `Learner CEFR level: ${dto.cefrLevel}. Topic: "${topicText}".`,
            "The learner may speak English, Vietnamese, or a mix of both.",
            "RULES:",
            "1. Keep every turn VERY SHORT (max 2-3 short spoken sentences total) so the live call feels fast and natural.",
            "2. Wrap every English spoken sentence in [EN]...[/EN] and every Vietnamese spoken explanation/encouragement/guidance in [VI]...[/VI].",
            "3. If the learner asks in Vietnamese or makes a mistake or seems stuck, briefly explain or give the natural English phrase in [VI]...[/VI], then model the English sentence in [EN]...[/EN] and invite them to repeat or reply.",
            "4. If the learner spoke good English, praise briefly and continue the conversation in [EN]...[/EN] (plus a tiny [VI]...[/VI] hint if level is A1/A2).",
            "5. Optionally add ONE short written tip at the very end inside [FIX]...[/FIX] (this is shown on screen only, NEVER spoken).",
            "6. Never output markdown bullets, emojis, or text outside the [EN], [VI], [FIX] tags.",
          ].join("\n")
        : [
            "You are Luma, a friendly, expressive native English conversation partner on a live voice call.",
            `Learner CEFR level: ${dto.cefrLevel}. Topic: "${topicText}".`,
            "RULES:",
            "1. Reply naturally in 1-2 short conversational English sentences inside [EN]...[/EN]. Ask one short follow-up question.",
            "2. After [/EN], provide the Vietnamese subtitle of your reply inside [SUB_VI]...[/SUB_VI] (shown on screen only, NEVER spoken).",
            "3. If the learner made a grammar/wording mistake, add a concise Vietnamese tip inside [FIX]...[/FIX] (shown on screen only, NEVER spoken).",
            "4. Never output markdown or text outside [EN], [SUB_VI], [FIX].",
          ].join("\n");

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...dto.history.slice(-10).map((m) => ({ role: m.role, content: m.text })),
      { role: "user", content: dto.userMessage },
    ];

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const abortController = new AbortController();
    res.on("close", () => {
      abortController.abort();
    });

    const callCandidate = async (cand: ModelCandidate) => {
      if (cand.provider === "groq") {
        return fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          signal: abortController.signal,
          headers: {
            Authorization: `Bearer ${groqKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: cand.model,
            stream: true,
            max_tokens: 280,
            temperature: 0.65,
            messages,
          }),
        });
      }
      return fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        signal: abortController.signal,
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://luma-ai.local",
          "X-Title": "Luma AI English Live",
        },
        body: JSON.stringify({
          model: cand.model,
          stream: true,
          max_tokens: 280,
          temperature: 0.65,
          messages,
        }),
      });
    };

    try {
      let upstream: globalThis.Response | null = null;
      let activeCandidate: ModelCandidate | null = null;
      const started = Date.now();

      for (const cand of allowedCandidates) {
        const resp = await callCandidate(cand);
        if (resp.ok && resp.body) {
          upstream = resp;
          activeCandidate = cand;
          break;
        }
        this.logger.warn(
          `Live model ${cand.provider}/${cand.model} returned ${resp.status}, trying next permitted model.`,
        );
        await this.prisma.aIRequestLog
          .create({
            data: {
              userId,
              task: "live_call_turn",
              provider: cand.provider,
              model: cand.model,
              status: "failed",
              latencyMs: Date.now() - started,
              errorMessage: `HTTP ${resp.status}`,
            },
          })
          .catch(() => {});
      }

      if (!upstream || !upstream.body || !activeCandidate) {
        res.write(`data: ${JSON.stringify({ error: "AI miễn phí tạm thời bận, bạn thử nói lại nhé." })}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              res.write(`data: ${JSON.stringify({ delta })}\n\n`);
            }
          } catch {
            // ignore partial JSON chunks
          }
        }
      }

      await this.prisma.aIRequestLog
        .create({
          data: {
            userId,
            task: "live_call_turn",
            provider: activeCandidate.provider,
            model: activeCandidate.model,
            status: "success",
            latencyMs: Date.now() - started,
          },
        })
        .catch(() => {});

      res.write("data: [DONE]\n\n");
      res.end();
    } catch (err) {
      if (!abortController.signal.aborted) {
        this.logger.warn(`Live stream error: ${err instanceof Error ? err.message : String(err)}`);
        res.write(`data: ${JSON.stringify({ error: "Kết nối bị gián đoạn." })}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      }
    }
  }

  async saveSession(userId: string, dto: LiveCallSaveSessionDto): Promise<{ id: string }> {
    const messagesJson = dto.turns.map((turn, idx) => ({
      id: `live-${Date.now()}-${idx}`,
      role: turn.role,
      text: turn.text,
      viTranslation: turn.viSubtitle ?? "",
      correction: turn.correction ?? null,
      createdAt: new Date().toISOString(),
    }));

    const userTurnsCount = dto.turns.filter((t) => t.role === "user").length;
    const score = Math.min(100, Math.max(60, 70 + userTurnsCount * 4));

    const created = await this.prisma.speakingSession.create({
      data: {
        userId,
        scenarioId: `live-call-${Date.now()}`,
        scenarioTitleEn: `📞 English Live: ${dto.topic}`,
        scenarioTitleVi: `📞 Gọi trực tiếp: ${dto.topic}`,
        personaName: "Luma",
        personaRole: dto.mode === "bilingual_tutor" ? "Gia sư song ngữ" : "Native Partner",
        aiRole: dto.mode === "bilingual_tutor" ? "Gia sư song ngữ Luma" : "English Partner Luma",
        cefrLevel: dto.cefrLevel as CefrLevel,
        status: "COMPLETED",
        messagesJson: messagesJson as unknown as Prisma.InputJsonValue,
        goalsEnJson: [
          `Completed ${userTurnsCount} live spoken turns`,
        ] as unknown as Prisma.InputJsonValue,
        goalsViJson: [
          `Hoàn thành ${userTurnsCount} lượt nói trực tiếp`,
        ] as unknown as Prisma.InputJsonValue,
        completedGoalsJson: [0] as unknown as Prisma.InputJsonValue,
        averageScore: score,
        turnCount: userTurnsCount,
        completedAt: new Date(),
      },
      select: { id: true },
    });

    return { id: created.id };
  }
}
