import { BadRequestException } from "@nestjs/common";
import { YouTubeService } from "../src/media/youtube.service";

describe("YouTubeService", () => {
  const service = new YouTubeService();

  it("extracts 11-character YouTube video IDs from standard URLs", () => {
    expect(service.extractVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(service.extractVideoId("https://youtu.be/dQw4w9WgXcQ?t=10")).toBe("dQw4w9WgXcQ");
    expect(service.extractVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(() => service.extractVideoId("https://example.com/video.mp4")).toThrow(
      BadRequestException,
    );
  });

  it("parses SRT and WebVTT captions with accurate millisecond timestamps", () => {
    const srt = `1
00:00:01,500 --> 00:00:04,200
Hello everyone, welcome back.

2
00:00:05,000 --> 00:00:08,750
Today we learn English together.`;

    const segments = service.parseSrtOrVtt(srt);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toEqual({
      startMs: 1500,
      endMs: 4200,
      text: "Hello everyone, welcome back.",
    });
    expect(segments[1]?.startMs).toBe(5000);
    expect(segments[1]?.endMs).toBe(8750);
  });

  it("merges fragmented YouTube caption chunks into complete natural sentences", () => {
    const merged = service.mergeSegmentsIntoSentences([
      { startMs: 160, endMs: 4319, text: "Hi there and welcome to the FiveMinute" },
      { startMs: 2159, endMs: 6560, text: "English Podcast. The place where you" },
      { startMs: 4319, endMs: 9679, text: "learn real English in 5 minutes a day." },
    ]);

    expect(merged).toHaveLength(2);
    expect(merged[0]?.text).toBe("Hi there and welcome to the FiveMinute English Podcast.");
    expect(merged[0]?.startMs).toBe(160);
    expect(merged[1]?.text).toBe(
      "The place where you learn real English in 5 minutes a day.",
    );
    expect(merged[1]?.endMs).toBe(9679);
  });
});
