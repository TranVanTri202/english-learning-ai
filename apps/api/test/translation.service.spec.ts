import { ConfigService } from "@nestjs/config";
import type { OpenRouterLlmService } from "../src/ai/openrouter-llm.service";
import type { PrismaService } from "../src/prisma/prisma.service";
import { CURATED_TRANSLATION_PACKS } from "../src/translation/translation-packs";
import { TranslationService } from "../src/translation/translation.service";

describe("TranslationService", () => {
  const userId = "user-test-1";
  const samplePack = CURATED_TRANSLATION_PACKS[0]!;
  const sampleItem = samplePack.items[0]!;

  function createService(opts?: { hasOpenRouterKey?: boolean }) {
    const prisma = {
      translationCuratedPack: {
        findUnique: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
      },
      translationAttempt: {
        create: jest.fn().mockResolvedValue({ id: "attempt-1" }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      learningMistake: {
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      generatedTranslationItem: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: `gen-${Math.random().toString(36).slice(2, 8)}`,
            ...data,
            createdAt: data.createdAt ?? new Date(),
          }),
        ),
      },
      $transaction: jest
        .fn()
        .mockImplementation((ops: Array<Promise<unknown>>) => Promise.all(ops)),
    } as unknown as PrismaService;

    const openRouter = {
      generateStructuredJson: jest.fn(),
    } as unknown as OpenRouterLlmService;

    const configService = {
      get: jest.fn((key: string) =>
        key === "OPENROUTER_API_KEY" && opts?.hasOpenRouterKey !== false
          ? "sk-or-test-key"
          : undefined,
      ),
    } as unknown as ConfigService;

    const service = new TranslationService(prisma, openRouter, configService);
    return { service, prisma, openRouter };
  }

  it("grades exact VI->EN match locally with 100 and 0 AI calls (ignoring case/punctuation)", async () => {
    const { service, openRouter, prisma } = createService();

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: sampleItem.referenceEn.toLowerCase().replace(/[.?!,]/g, ""),
      direction: "vi-en",
    });

    expect(res.overallScore).toBe(100);
    expect(res.mistakes).toHaveLength(0);
    expect(res.isOfflineFallback).toBe(false);
    expect(openRouter.generateStructuredJson).not.toHaveBeenCalled();
    expect(prisma.translationAttempt.create).toHaveBeenCalledTimes(1);
  });

  it("treats contractions (don't === do not, I'm === I am) as exact 0-cost match", async () => {
    const { service, prisma, openRouter } = createService();
    (prisma.generatedTranslationItem.findFirst as jest.Mock).mockResolvedValue({
      id: "topic-1",
      userId,
      packId: "topic:Daily",
      cefrLevel: "A2",
      viPrompt: "Tôi không biết nhưng tôi đang học.",
      referenceEn: "I do not know, but I am learning.",
      createdAt: new Date(),
    });

    const res = await service.evaluateTopicItem(userId, {
      itemId: "topic-1",
      userTranslation: "I don't know but I'm learning!",
      direction: "vi-en",
    });

    expect(res.overallScore).toBe(100);
    expect(openRouter.generateStructuredJson).not.toHaveBeenCalled();
  });

  it("does NOT falsely match possessive 's with 'is' locally", async () => {
    const { service, prisma, openRouter } = createService();
    (prisma.generatedTranslationItem.findFirst as jest.Mock).mockResolvedValue({
      id: "topic-poss",
      userId,
      packId: "topic:Daily",
      cefrLevel: "A2",
      viPrompt: "Đó là nhà của bạn tôi.",
      referenceEn: "That is my friend's house.",
      createdAt: new Date(),
    });
    (openRouter.generateStructuredJson as jest.Mock).mockResolvedValue({
      overallScore: 60,
      dimensions: { semantic: 70, grammar: 40, vocabulary: 70, naturalness: 50, spelling: 80 },
      correctedSentence: "That is my friend's house.",
      alternatives: [],
      mistakes: [
        {
          category: "GRAMMAR",
          originalText: "my friend is house",
          correction: "my friend's house",
          explanationVi: "Cần dùng sở hữu cách friend's thay vì friend is.",
        },
      ],
      suggestedVocabulary: [],
    });

    const res = await service.evaluateTopicItem(userId, {
      itemId: "topic-poss",
      userTranslation: "That is my friend is house.",
      direction: "vi-en",
    });

    expect(openRouter.generateStructuredJson).toHaveBeenCalledTimes(1);
    expect(res.overallScore).toBe(60);
  });

  it("does NOT pass locally when a negation word ('not') is dropped from a long sentence", async () => {
    const { service, prisma, openRouter } = createService();
    (prisma.generatedTranslationItem.findFirst as jest.Mock).mockResolvedValue({
      id: "topic-neg",
      userId,
      packId: "topic:Work",
      cefrLevel: "B1",
      viPrompt: "Tôi không muốn tham gia cuộc họp sáng mai cùng phòng kinh doanh.",
      referenceEn:
        "I do not want to attend the meeting tomorrow morning with the sales team.",
      createdAt: new Date(),
    });
    (openRouter.generateStructuredJson as jest.Mock).mockResolvedValue({
      overallScore: 35,
      dimensions: { semantic: 20, grammar: 80, vocabulary: 80, naturalness: 80, spelling: 90 },
      correctedSentence:
        "I do not want to attend the meeting tomorrow morning with the sales team.",
      alternatives: [],
      mistakes: [
        {
          category: "STRUCTURE",
          originalText: "I want to attend",
          correction: "I do not want to attend",
          explanationVi: "Thiếu từ phủ định 'do not', làm ngược nghĩa câu gốc.",
        },
      ],
      suggestedVocabulary: [],
    });

    const res = await service.evaluateTopicItem(userId, {
      itemId: "topic-neg",
      userTranslation:
        "I want to attend the meeting tomorrow morning with the sales team.",
      direction: "vi-en",
    });

    expect(openRouter.generateStructuredJson).toHaveBeenCalledTimes(1);
    expect(res.overallScore).toBe(35);
    expect(prisma.learningMistake.createMany).toHaveBeenCalledTimes(1);
  });

  it("returns 0 locally for punctuation-only input without calling AI", async () => {
    const { service, openRouter } = createService();

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: "... !!! ???",
      direction: "vi-en",
    });

    expect(res.overallScore).toBe(0);
    expect(res.mistakes).toHaveLength(1);
    expect(openRouter.generateStructuredJson).not.toHaveBeenCalled();
  });

  it("calls AI for valid alternative phrasing and scales 1-10 scores safely if model returns small scale", async () => {
    const { service, openRouter } = createService();
    (openRouter.generateStructuredJson as jest.Mock).mockResolvedValue({
      overallScore: 9,
      dimensions: { semantic: 9, grammar: 9, vocabulary: 9, naturalness: 9, spelling: 10 },
      correctedSentence: sampleItem.referenceEn,
      alternatives: ["An alternative natural phrasing."],
      mistakes: [],
      suggestedVocabulary: ["reserve"],
    });

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: "A completely different natural English phrasing",
      direction: "vi-en",
    });

    expect(openRouter.generateStructuredJson).toHaveBeenCalledTimes(1);
    expect(res.overallScore).toBe(90);
    expect(res.dimensions.spelling).toBe(100);
    expect(res.suggestedVocabulary).toEqual(["reserve"]);
  });

  it("falls back gracefully offline when AI throws an error", async () => {
    const { service, openRouter } = createService();
    (openRouter.generateStructuredJson as jest.Mock).mockRejectedValue(
      new Error("Timeout"),
    );

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: "Something partially matching",
      direction: "vi-en",
    });

    expect(res.isOfflineFallback).toBe(true);
    expect(res.correctedSentence).toBe(sampleItem.referenceEn);
  });

  it("grades exact EN->VI match locally with 100 and 0 AI calls while preserving originalEnglish", async () => {
    const { service, openRouter } = createService();

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: sampleItem.viPrompt.toLowerCase().replace(/[.?!,]/g, ""),
      direction: "en-vi",
    });

    expect(res.overallScore).toBe(100);
    expect(res.correctedSentence).toBe(sampleItem.viPrompt);
    expect(res.originalEnglish).toBe(sampleItem.referenceEn);
    expect(openRouter.generateStructuredJson).not.toHaveBeenCalled();
  });

  it("calls AI with EN->VI prompt when Vietnamese phrasing differs", async () => {
    const { service, openRouter } = createService();
    (openRouter.generateStructuredJson as jest.Mock).mockResolvedValue({
      overallScore: 88,
      dimensions: { semantic: 90, grammar: 90, vocabulary: 85, naturalness: 88, spelling: 95 },
      correctedSentence: sampleItem.viPrompt,
      alternatives: [],
      mistakes: [],
      suggestedVocabulary: ["morning"],
    });

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: "Một cách diễn đạt tiếng Việt khác vẫn đúng ý",
      direction: "en-vi",
    });

    expect(openRouter.generateStructuredJson).toHaveBeenCalledTimes(1);
    const callArg = (openRouter.generateStructuredJson as jest.Mock).mock.calls[0]![0];
    expect(callArg.userPrompt).toContain("EN: <en>");
    expect(callArg.userPrompt).toContain("UserVI: <user>");
    expect(res.overallScore).toBe(88);
    expect(res.originalEnglish).toBe(sampleItem.referenceEn);
  });

  it("generates coherent paragraph mode items in deterministic chronological order", async () => {
    const { service, openRouter } = createService();
    (openRouter.generateStructuredJson as jest.Mock).mockResolvedValue({
      items: [
        { viPrompt: "Câu 1.", referenceEn: "Sentence 1." },
        { viPrompt: "Câu 2.", referenceEn: "Sentence 2." },
        { viPrompt: "Câu 3.", referenceEn: "Sentence 3." },
        { viPrompt: "Câu 4.", referenceEn: "Sentence 4." },
        { viPrompt: "Câu 5.", referenceEn: "Sentence 5." },
      ],
    });

    const created = await service.generateTopicParagraphs(userId, {
      topic: "Morning Routine",
      cefrLevel: "A2",
      count: 5,
      mode: "paragraph",
    });

    expect(created).toHaveLength(5);
    expect(created.every((c) => c.isParagraph === true)).toBe(true);
    expect(created[0]!.topic).toBe("Morning Routine");
    expect(created[0]!.createdAt < created[1]!.createdAt).toBe(true);
    expect(created[3]!.createdAt < created[4]!.createdAt).toBe(true);
  });

  it("auto-suffixes duplicate paragraph topics to #2 so stories never merge", async () => {
    const { service, prisma, openRouter } = createService();
    (prisma.generatedTranslationItem.findMany as jest.Mock)
      .mockResolvedValueOnce([{ packId: "topic:para:Coffee Shop" }])
      .mockResolvedValueOnce([]);
    (openRouter.generateStructuredJson as jest.Mock).mockResolvedValue({
      items: [
        { viPrompt: "A1.", referenceEn: "E1." },
        { viPrompt: "A2.", referenceEn: "E2." },
        { viPrompt: "A3.", referenceEn: "E3." },
        { viPrompt: "A4.", referenceEn: "E4." },
      ],
    });

    const created = await service.generateTopicParagraphs(userId, {
      topic: "Coffee Shop",
      cefrLevel: "B1",
      count: 4,
      mode: "paragraph",
    });

    expect(created[0]!.topic).toBe("Coffee Shop #2");
    expect(created[0]!.isParagraph).toBe(true);
  });

  it("parses paragraph and sentence topic groups cleanly in listTopicItems", async () => {
    const { service, prisma } = createService();
    const now = new Date();
    (prisma.generatedTranslationItem.findMany as jest.Mock).mockResolvedValue([
      {
        id: "p1",
        userId,
        packId: "topic:para:Travel",
        cefrLevel: "B1",
        viPrompt: "Tôi đến sân bay sớm.",
        referenceEn: "I arrived at the airport early.",
        createdAt: now,
      },
      {
        id: "s1",
        userId,
        packId: "topic:Work",
        cefrLevel: "A2",
        viPrompt: "Hôm nay tôi rất bận.",
        referenceEn: "I am very busy today.",
        createdAt: now,
      },
    ]);
    (prisma.translationAttempt.findMany as jest.Mock).mockResolvedValue([
      { sentenceId: "p1", overallScore: 92 },
    ]);

    const list = await service.listTopicItems(userId);
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({
      id: "p1",
      topic: "Travel",
      isParagraph: true,
      lastScore: 92,
    });
    expect(list[1]).toMatchObject({
      id: "s1",
      topic: "Work",
      isParagraph: false,
      lastScore: null,
    });
  });

  it("never calls AI in explicit exact gradingMode even when answer differs from reference", async () => {
    const { service, openRouter } = createService();

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: "Something completely different from sample",
      direction: "vi-en",
      gradingMode: "exact",
    });

    expect(openRouter.generateStructuredJson).not.toHaveBeenCalled();
    expect(res.isOfflineFallback).toBe(false);
    expect(res.overallScore).toBeLessThan(100);
    expect(res.correctedSentence).toBe(sampleItem.referenceEn);
    expect(res.mistakes).toHaveLength(1);
  });

  it("grades EN->VI locally in exact gradingMode with 0 AI calls", async () => {
    const { service, openRouter } = createService();

    const res = await service.evaluatePack(userId, {
      packId: samplePack.id,
      itemId: sampleItem.id,
      userTranslation: "Một câu dịch khác hoàn toàn với đáp án",
      direction: "en-vi",
      gradingMode: "exact",
    });

    expect(openRouter.generateStructuredJson).not.toHaveBeenCalled();
    expect(res.isOfflineFallback).toBe(false);
    expect(res.correctedSentence).toBe(sampleItem.viPrompt);
    expect(res.originalEnglish).toBe(sampleItem.referenceEn);
  });
});
