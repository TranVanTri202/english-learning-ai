import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  CefrLevel as ContractCefrLevel,
  ReadingStoryDto,
} from "@english-learning/contracts";
import type { CefrLevel, Prisma } from "@prisma/client";
import { lookup } from "dns/promises";
import { isIP } from "net";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.service";
import { evaluateModelAccess, readAiBudgetPolicy } from "../ai/ai-model-policy";

const FREE_NEWS_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "liquid/lfm-3-1.7b:free",
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
];

const COVER_BY_LEVEL: Record<ContractCefrLevel, string> = {
  A1: "/stories/story-a1.jpg",
  A2: "/stories/story-a2.jpg",
  B1: "/stories/story-b1.jpg",
  B2: "/stories/story-b2.jpg",
  C1: "/stories/story-c1.jpg",
  C2: "/stories/story-c2.jpg",
};

const aiArticleSchema = z.object({
  title: z.string().min(4),
  titleVi: z.string().min(4),
  paragraphs: z
    .array(
      z.object({
        en: z.string().min(15),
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

interface ExtractedArticle {
  title: string;
  bodyText: string;
  imageUrl?: string;
  articleUrl?: string;
  sourceHost: string;
}

function isPrivateIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  if (v === 6) {
    const lower = ip.toLowerCase();
    return lower === "::1" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80");
  }
  return true;
}

function decodeHtml(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractFromRss(
  xml: string,
  sourceHost: string,
  skipTitles: Set<string>,
): ExtractedArticle | null {
  const itemRegex = /<(?:item|entry)>([\s\S]*?)<\/(?:item|entry)>/gi;
  let match: RegExpExecArray | null;
  let fallback: ExtractedArticle | null = null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1] ?? "";
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(block);
    const descMatch =
      /<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i.exec(block) ??
      /<description[^>]*>([\s\S]*?)<\/description>/i.exec(block) ??
      /<summary[^>]*>([\s\S]*?)<\/summary>/i.exec(block);
    const thumbMatch =
      /<media:thumbnail[^>]+url=["']([^"']+)["']/i.exec(block) ??
      /<media:content[^>]+url=["']([^"']+)["']/i.exec(block) ??
      /<enclosure[^>]+url=["']([^"']+)["']/i.exec(block);
    const linkMatch =
      /<link[^>]*href=["']([^"']+)["']/i.exec(block) ??
      /<link[^>]*>([\s\S]*?)<\/link>/i.exec(block);

    const title = titleMatch ? decodeHtml(titleMatch[1] ?? "") : "";
    const bodyText = descMatch ? decodeHtml(descMatch[1] ?? "").slice(0, 3500) : "";
    const articleUrl = linkMatch ? decodeHtml(linkMatch[1] ?? "") : undefined;
    if (!title) continue;

    const item: ExtractedArticle = {
      title,
      bodyText: bodyText || title,
      imageUrl: thumbMatch?.[1]?.replace(/&amp;/g, "&").trim() || undefined,
      articleUrl: articleUrl && /^https?:\/\//i.test(articleUrl) ? articleUrl : undefined,
      sourceHost,
    };
    if (!fallback) fallback = item;

    const lower = title.toLowerCase();
    if (
      skipTitles.has(lower) ||
      lower.startsWith("watch:") ||
      lower.startsWith("listen:") ||
      bodyText.length < 40
    ) {
      continue;
    }
    return item;
  }

  return fallback;
}

function extractFromHtml(html: string, sourceHost: string): ExtractedArticle | null {
  const ogTitle =
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1] ??
    /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ??
    "";
  const ogImage =
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1] ??
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1];

  const cleanedHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ");

  const paragraphs: string[] = [];
  const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = pRegex.exec(cleanedHtml)) !== null) {
    const txt = decodeHtml(m[1] ?? "");
    if (txt.length >= 45) {
      paragraphs.push(txt);
    }
    if (paragraphs.join(" ").length > 3600) break;
  }

  const title = decodeHtml(ogTitle);
  const bodyText = paragraphs.join("\n\n").slice(0, 3800);
  if (!title && bodyText.length < 80) return null;

  return {
    title: title || `Article from ${sourceHost}`,
    bodyText: bodyText || title,
    imageUrl: ogImage?.trim() || undefined,
    sourceHost,
  };
}

@Injectable()
export class DailyNewsService {
  private readonly logger = new Logger(DailyNewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private async assertSafeUrl(rawUrl: string): Promise<URL> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl.trim());
    } catch {
      throw new BadRequestException("Đường dẫn URL không hợp lệ.");
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new BadRequestException("Chỉ hỗ trợ đường dẫn http:// hoặc https://.");
    }
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
      throw new BadRequestException("Không được phép truy cập địa chỉ nội bộ.");
    }
    try {
      const addresses = await lookup(host, { all: true });
      if (addresses.length === 0 || addresses.some((a) => isPrivateIp(a.address))) {
        throw new BadRequestException("Địa chỉ mạng không hợp lệ hoặc thuộc mạng nội bộ.");
      }
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException("Không thể phân giải tên miền của đường dẫn này.");
    }
    return parsed;
  }

  private async rewriteWithFreeModel(
    article: ExtractedArticle,
    cefrLevel: ContractCefrLevel,
  ): Promise<z.infer<typeof aiArticleSchema>> {
    const apiKey = this.configService.get<string>("OPENROUTER_API_KEY")?.trim();
    if (!apiKey) {
      throw new BadRequestException("OPENROUTER_API_KEY chưa được cấu hình trên server.");
    }

    const systemPrompt = [
      `You are an English reading editor for Vietnamese learners (target CEFR level: ${cefrLevel}).`,
      "Rewrite the provided real article/news into a clear, engaging 3-4 paragraph English reading passage adapted to the target CEFR level.",
      "CRITICAL: Stick strictly to the facts and topic in the provided Title & Content. Do NOT invent unrelated topics.",
      "Output ONLY valid JSON matching this exact shape (no markdown fences, no commentary):",
      '{ "title": "...", "titleVi": "...", "paragraphs": [{"en": "...", "vi": "..."}], "questions": [{"question": "...", "options": ["A","B","C"], "correctIndex": 0, "explanationVi": "..."}] }',
      "Rules: 3-4 paragraphs (2-3 sentences each), natural Vietnamese translation for each paragraph, 3 multiple-choice comprehension questions with 3 options each and Vietnamese explanations.",
    ].join("\n");

    const userPrompt = `Source: ${article.sourceHost}\nTitle: ${article.title}\nContent:\n${article.bodyText}`;

    const policy = readAiBudgetPolicy(this.configService);
    for (const model of FREE_NEWS_MODELS) {
      const decision = evaluateModelAccess({
        provider: "openrouter",
        model,
        isFallback: model !== FREE_NEWS_MODELS[0],
        policy,
      });
      if (!decision.allowed) {
        this.logger.warn(`DailyNews policy blocked openrouter/${model} (${decision.reason})`);
        continue;
      }
      const started = Date.now();
      try {
        const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          signal: AbortSignal.timeout(22_000),
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://luma-ai.local",
            "X-Title": "Luma AI Personal Reading Import",
          },
          body: JSON.stringify({
            model,
            temperature: 0.45,
            max_tokens: 1300,
            reasoning: { enabled: false },
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        });
        const latencyMs = Date.now() - started;
        if (!res.ok) {
          await this.prisma.aIRequestLog
            .create({
              data: {
                task: "daily_news_rewrite",
                provider: "openrouter",
                model,
                status: "failed",
                latencyMs,
                errorMessage: `HTTP ${res.status}`,
              },
            })
            .catch(() => {});
          continue;
        }
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        const raw = json.choices?.[0]?.message?.content?.trim() ?? "";
        if (!raw) continue;

        const cleaned = raw
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();
        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");
        if (start === -1 || end === -1) continue;

        const parsed = aiArticleSchema.safeParse(JSON.parse(cleaned.slice(start, end + 1)));
        if (parsed.success) {
          await this.prisma.aIRequestLog
            .create({
              data: {
                task: "daily_news_rewrite",
                provider: "openrouter",
                model,
                status: "success",
                latencyMs,
                promptTokens: json.usage?.prompt_tokens ?? null,
                completionTokens: json.usage?.completion_tokens ?? null,
              },
            })
            .catch(() => {});
          return parsed.data;
        }
      } catch {
        // try next free model
      }
    }

    throw new BadRequestException("AI miễn phí đang bận, bạn thử lại sau vài giây nhé.");
  }

  async importFromUrl(
    userId: string,
    params: { url: string; cefrLevel?: ContractCefrLevel; sourceLabel?: string },
  ): Promise<ReadingStoryDto> {
    const parsedUrl = await this.assertSafeUrl(params.url);
    const cefrLevel: ContractCefrLevel = params.cefrLevel ?? "B1";

    let rawText = "";
    try {
      const res = await fetch(parsedUrl.toString(), {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; LumaAI-Reader/1.0; +https://luma-ai.local)",
          Accept: "application/rss+xml, application/xml, text/xml, text/html;q=0.9",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        throw new BadRequestException(`Không tải được nội dung từ trang này (HTTP ${res.status}).`);
      }
      rawText = (await res.text()).slice(0, 350_000);
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException("Không thể kết nối tới đường dẫn này (quá thời gian hoặc bị chặn).");
    }

    // Check existing user titles to avoid duplicating the exact same RSS article
    const existing = await this.prisma.generatedReadingStory.findMany({
      where: { userId },
      select: { title: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    const skipTitles = new Set(existing.map((e) => e.title.toLowerCase()));

    const isRss =
      /<rss[\s>]|<feed[\s>]|<channel>/i.test(rawText.slice(0, 1200)) ||
      parsedUrl.pathname.endsWith(".xml") ||
      parsedUrl.pathname.includes("/feed") ||
      parsedUrl.pathname.includes("/rss");

    const sourceHost = parsedUrl.hostname.replace(/^www\./, "");
    const extracted = isRss
      ? extractFromRss(rawText, sourceHost, skipTitles)
      : extractFromHtml(rawText, sourceHost);

    if (!extracted) {
      throw new BadRequestException("Không trích xuất được nội dung bài viết từ đường dẫn này.");
    }

    // If RSS item didn't include a thumbnail, fetch og:image from the real article page
    if (!extracted.imageUrl && extracted.articleUrl) {
      try {
        const safeArticleUrl = await this.assertSafeUrl(extracted.articleUrl);
        const pageRes = await fetch(safeArticleUrl.toString(), {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; LumaAI-Reader/1.0)",
            Accept: "text/html",
          },
          redirect: "follow",
          signal: AbortSignal.timeout(5000),
        });
        if (pageRes.ok) {
          const headHtml = (await pageRes.text()).slice(0, 40_000);
          const ogImg =
            /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(headHtml)?.[1] ??
            /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(headHtml)?.[1] ??
            /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i.exec(headHtml)?.[1];
          if (ogImg) {
            extracted.imageUrl = ogImg.replace(/&amp;/g, "&").trim();
          }
        }
      } catch {
        // fallback to default cover
      }
    }

    const aiArticle = await this.rewriteWithFreeModel(extracted, cefrLevel);
    const today = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const label = params.sourceLabel?.trim() || sourceHost;
    const imageUrl =
      extracted.imageUrl && /^https?:\/\//i.test(extracted.imageUrl)
        ? extracted.imageUrl
        : COVER_BY_LEVEL[cefrLevel];

    const normalizedQuestions = aiArticle.questions.map((q) => ({
      question: q.question,
      options: q.options,
      correctIndex: Math.min(q.correctIndex, q.options.length - 1),
      explanationVi: q.explanationVi,
    }));

    const created = await this.prisma.generatedReadingStory.create({
      data: {
        userId,
        cefrLevel: cefrLevel as CefrLevel,
        title: aiArticle.title,
        titleVi: aiArticle.titleVi,
        topic: `📰 ${label} · ${today}`,
        imageUrl,
        readingMinutes: Math.max(2, aiArticle.paragraphs.length),
        paragraphsJson: aiArticle.paragraphs as unknown as Prisma.InputJsonValue,
        questionsJson: normalizedQuestions as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      id: created.id,
      cefrLevel,
      title: created.title,
      titleVi: created.titleVi,
      topic: created.topic,
      imageUrl: created.imageUrl,
      readingMinutes: created.readingMinutes,
      isGenerated: true,
      paragraphs: aiArticle.paragraphs,
      questions: normalizedQuestions,
    };
  }
}
