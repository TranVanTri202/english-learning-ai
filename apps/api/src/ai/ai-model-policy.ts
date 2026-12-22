import type { ConfigService } from "@nestjs/config";

export type AiProviderName = "openrouter" | "groq" | "msedge-tts";

export interface AiBudgetPolicy {
  /**
   * Daily paid API budget in USD. Default is strictly 0.
   * When <= 0, ALL paid and unknown models are hard-blocked (fail-closed).
   */
  dailyPaidBudgetUsd: number;
  /**
   * Global env switch ALLOW_PAID_AI_FALLBACK. Default is strictly false.
   * Note: Disabling paid fallback does NOT allow paid primary models;
   * dailyPaidBudgetUsd > 0 is ALSO required for any non-free model.
   */
  allowPaidFallback: boolean;
}

export interface ModelCandidate {
  provider: AiProviderName;
  model: string;
  isFallback: boolean;
}

export interface ModelAccessDecision {
  allowed: boolean;
  tier: "FREE" | "PAID_OR_UNKNOWN";
  reason:
    | "VERIFIED_FREE"
    | "PAID_APPROVED"
    | "PAID_BUDGET_ZERO"
    | "PAID_FALLBACK_DISABLED"
    | "TASK_PAID_DISABLED"
    | "UNKNOWN_MODEL_BLOCKED";
}

/**
 * Explicit allowlist of Groq models verified on Groq's free tier.
 * Any unrecognized Groq model is treated as PAID_OR_UNKNOWN (fail-closed).
 */
const VERIFIED_FREE_GROQ_MODELS = new Set<string>([
  "whisper-large-v3-turbo",
  "whisper-large-v3",
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "meta-llama/llama-4-scout-17b-16e-instruct",
]);

/**
 * Known paid OpenRouter models explicitly recognized for clearer audit reason codes.
 * Even models NOT in this set are fail-closed unless they pass isVerifiedFreeModel().
 */
const KNOWN_PAID_OPENROUTER_MODELS = new Set<string>([
  "google/gemini-2.5-flash-lite",
  "google/gemini-2.5-flash",
  "openai/gpt-4o-mini",
  "openai/gpt-4o",
  "anthropic/claude-3.5-sonnet",
]);

/**
 * Verified zero-cost model check (fail-closed by design).
 * If a model cannot be positively verified as free, returns false.
 */
export function isVerifiedFreeModel(provider: AiProviderName, model: string): boolean {
  const clean = model.trim().toLowerCase();
  if (!clean) return false;

  if (provider === "msedge-tts") {
    return true;
  }

  if (provider === "openrouter") {
    return clean === "openrouter/free" || clean.endsWith(":free");
  }

  if (provider === "groq") {
    return VERIFIED_FREE_GROQ_MODELS.has(clean);
  }

  return false;
}

export function readAiBudgetPolicy(
  configService: Pick<ConfigService, "get">,
): AiBudgetPolicy {
  const rawBudget = configService.get<string | number>("AI_DAILY_PAID_BUDGET_USD");
  const parsedBudget =
    typeof rawBudget === "number"
      ? rawBudget
      : typeof rawBudget === "string" && rawBudget.trim() !== ""
        ? Number(rawBudget)
        : 0;

  const dailyPaidBudgetUsd =
    Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : 0;

  const rawFallback = configService.get<string | boolean>("ALLOW_PAID_AI_FALLBACK");
  const allowPaidFallback =
    rawFallback === true ||
    (typeof rawFallback === "string" && rawFallback.trim().toLowerCase() === "true");

  return {
    dailyPaidBudgetUsd,
    allowPaidFallback,
  };
}

/**
 * Single enforcement point evaluated BEFORE every provider request.
 * Distinguishes primary paid models vs paid fallbacks, and fails closed
 * on any model whose free status cannot be verified when budget === 0.
 */
export function evaluateModelAccess(params: {
  provider: AiProviderName;
  model: string;
  isFallback: boolean;
  policy: AiBudgetPolicy;
  taskAllowPaidFallback?: boolean;
}): ModelAccessDecision {
  const cleanModel = params.model.trim();
  if (isVerifiedFreeModel(params.provider, cleanModel)) {
    return {
      allowed: true,
      tier: "FREE",
      reason: "VERIFIED_FREE",
    };
  }

  const isKnownPaid =
    params.provider === "openrouter" &&
    KNOWN_PAID_OPENROUTER_MODELS.has(cleanModel.toLowerCase());

  // Rule 1: Zero paid budget blocks ALL non-free and unknown models (primary AND fallback).
  if (params.policy.dailyPaidBudgetUsd <= 0) {
    return {
      allowed: false,
      tier: "PAID_OR_UNKNOWN",
      reason: isKnownPaid ? "PAID_BUDGET_ZERO" : "UNKNOWN_MODEL_BLOCKED",
    };
  }

  // Rule 2: Unknown/unrecognized models are blocked even if budget > 0 unless explicitly known.
  if (!isKnownPaid) {
    return {
      allowed: false,
      tier: "PAID_OR_UNKNOWN",
      reason: "UNKNOWN_MODEL_BLOCKED",
    };
  }

  // Rule 3: Task-level opt-in is required for paid usage.
  if (params.taskAllowPaidFallback === false) {
    return {
      allowed: false,
      tier: "PAID_OR_UNKNOWN",
      reason: "TASK_PAID_DISABLED",
    };
  }

  // Rule 4: Paid fallback requires BOTH global ALLOW_PAID_AI_FALLBACK=true AND task allowPaidFallback=true.
  if (params.isFallback && (!params.policy.allowPaidFallback || params.taskAllowPaidFallback !== true)) {
    return {
      allowed: false,
      tier: "PAID_OR_UNKNOWN",
      reason: "PAID_FALLBACK_DISABLED",
    };
  }

  // Rule 5: Even for primary paid models, require explicit global opt-in.
  if (!params.isFallback && !params.policy.allowPaidFallback) {
    return {
      allowed: false,
      tier: "PAID_OR_UNKNOWN",
      reason: "PAID_FALLBACK_DISABLED",
    };
  }

  return {
    allowed: true,
    tier: "PAID_OR_UNKNOWN",
    reason: "PAID_APPROVED",
  };
}

export function filterAllowedModelCandidates(params: {
  candidates: ModelCandidate[];
  policy: AiBudgetPolicy;
  taskAllowPaidFallback?: boolean;
}): {
  allowed: ModelCandidate[];
  blocked: Array<ModelCandidate & { decision: ModelAccessDecision }>;
} {
  const seen = new Set<string>();
  const allowed: ModelCandidate[] = [];
  const blocked: Array<ModelCandidate & { decision: ModelAccessDecision }> = [];

  for (const cand of params.candidates) {
    const cleanModel = cand.model.trim();
    if (!cleanModel) continue;
    const key = `${cand.provider}:${cleanModel.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const decision = evaluateModelAccess({
      provider: cand.provider,
      model: cleanModel,
      isFallback: cand.isFallback,
      policy: params.policy,
      taskAllowPaidFallback: params.taskAllowPaidFallback,
    });

    if (decision.allowed) {
      allowed.push({ ...cand, model: cleanModel });
    } else {
      blocked.push({ ...cand, model: cleanModel, decision });
    }
  }

  return { allowed, blocked };
}
