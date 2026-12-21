import { Injectable } from "@nestjs/common";
import { z } from "zod";
import type {
  GenerateGrammarExercisesDto,
  GenerateGrammarExercisesResponseDto,
} from "@english-learning/contracts";
import { OpenRouterLlmService } from "../ai/openrouter-llm.service";

const aiGrammarBatchSchema = z.object({
  items: z
    .array(
      z.object({
        type: z.enum(["fill", "mcq"]).catch("mcq"),
        prompt: z.string().min(4),
        verbHint: z.string().optional(),
        options: z.array(z.string()).min(2).max(4).optional(),
        answer: z.string().min(1),
        acceptedAnswers: z.array(z.string()).optional(),
        signalWord: z.string().optional(),
        explanationVi: z.string().min(4),
        explanationEn: z.string().min(4),
      }),
    )
    .min(1),
});

@Injectable()
export class GrammarService {
  constructor(private readonly llm: OpenRouterLlmService) {}

  async generateExercises(
    userId: string,
    dto: GenerateGrammarExercisesDto,
  ): Promise<GenerateGrammarExercisesResponseDto> {
    const count = dto.count ?? 8;
    const difficulty = dto.difficulty ?? "MEDIUM";
    const avoidList =
      dto.existingPrompts && dto.existingPrompts.length > 0
        ? `\nDo NOT repeat or closely paraphrase these existing sentences:\n${dto.existingPrompts
            .slice(-15)
            .map((p, i) => `${i + 1}. ${p}`)
            .join("\n")}`
        : "";

    const systemPrompt = [
      "You are an expert English grammar teacher for Vietnamese learners.",
      "Generate practical, natural, unambiguous English grammar practice exercises.",
      "Always return valid JSON matching: { \"items\": [ { \"type\": \"fill\" | \"mcq\", \"prompt\": \"...\", \"verbHint\": \"optional base verb\", \"options\": [\"4 choices if mcq\"], \"answer\": \"exact correct answer\", \"acceptedAnswers\": [\"optional valid contractions/variants\"], \"signalWord\": \"time marker in the sentence if any\", \"explanationVi\": \"short clear Vietnamese explanation\", \"explanationEn\": \"short English explanation\" } ] }.",
      "Mix roughly half 'fill' (verb conjugation in blanks using ____ and verbHint like 'go' or 'not / finish') and half 'mcq' (4 distinct options where exactly one is grammatically correct).",
      "For 'mcq', 'answer' MUST match one of the strings in 'options' verbatim.",
      "Keep sentences natural, everyday, and strictly aligned with the requested tense/topic and difficulty.",
    ].join(" ");

    const userPrompt = `Create ${count} fresh English grammar exercises for:
- Topic/Tense: ${dto.tenseNameEn} (${dto.tenseNameVi}) [id: ${dto.tenseId}]
- Difficulty: ${difficulty} (EASY = A1-A2 everyday sentences, MEDIUM = B1 practical sentences, HARD = B2-C1 nuanced/contrast sentences)${avoidList}`;

    const raw = await this.llm.generateStructuredJson({
      task: "grammar_generate_exercises",
      systemPrompt,
      userPrompt,
      schema: aiGrammarBatchSchema,
      context: { userId },
      temperature: 0.55,
      maxTokens: 2000,
      timeoutMs: 25_000,
    });

    const stamp = Date.now();
    const items = raw.items.slice(0, count).map((item, idx) => {
      const normalizedType: "fill" | "mcq" =
        item.type === "mcq" && item.options && item.options.length >= 2 ? "mcq" : "fill";
      return {
        id: `ai-${dto.tenseId}-${stamp}-${idx}`,
        type: normalizedType,
        prompt: item.prompt.trim(),
        verbHint: item.verbHint?.trim() || undefined,
        options: normalizedType === "mcq" ? item.options : undefined,
        answer: item.answer.trim(),
        acceptedAnswers: item.acceptedAnswers?.map((a) => a.trim()).filter(Boolean),
        signalWord: item.signalWord?.trim() || undefined,
        explanationVi: item.explanationVi.trim(),
        explanationEn: item.explanationEn.trim(),
      };
    });

    return { items };
  }
}
