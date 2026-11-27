import type { ConfigService } from "@nestjs/config";
import { GroqSttService } from "../src/ai/groq-stt.service";
import type { PrismaService } from "../src/prisma/prisma.service";

describe("GroqSttService", () => {
  const service = new GroqSttService(
    { get: () => "mock-key" } as unknown as ConfigService,
    {} as PrismaService,
  );

  it("preserves global timestamp offsets across audio chunks without fabricating missing timestamps", () => {
    const merged = service.mergeChunkResponses([
      {
        offsetMs: 0,
        data: {
          text: "Hello world.",
          language: "en",
          segments: [{ start: 0.5, end: 1.8, text: "Hello world." }],
          words: [
            { word: "Hello", start: 0.5, end: 1.0 },
            { word: "world.", start: 1.1, end: 1.8 },
          ],
        },
      },
      {
        offsetMs: 600_000,
        data: {
          text: "Second part.",
          language: "en",
          segments: [{ start: 1.0, end: 2.5, text: "Second part." }],
          words: [],
        },
      },
    ]);

    expect(merged.segments).toHaveLength(2);
    expect(merged.segments[0]?.startMs).toBe(500);
    expect(merged.segments[0]?.words[1]?.endMs).toBe(1800);
    expect(merged.segments[1]?.startMs).toBe(601_000);
    // Word timestamps missing in chunk 2 must remain null (never fabricated)
    expect(merged.segments[1]?.words[0]?.startMs).toBeNull();
  });
});
