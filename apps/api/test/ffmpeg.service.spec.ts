import { FfmpegService } from "../src/media/ffmpeg.service";

describe("FfmpegService", () => {
  const service = new FfmpegService();

  it("builds safe argument arrays for audio normalization without shell strings", () => {
    const args = service.buildNormalizeArgs("/tmp/in.mp4", "/tmp/out.mp3");
    expect(args).toEqual(["-y", "-i", "/tmp/in.mp4", "-vn", "-ac", "1", "-ar", "16000", "-b:a", "64k", "/tmp/out.mp3"]);
  });

  it("returns single chunk with 0 offset when media is shorter than chunk threshold", async () => {
    const chunks = await service.splitAudioChunks("/tmp/audio.mp3", "/tmp", 300, 600);
    expect(chunks).toEqual([{ filePath: "/tmp/audio.mp3", offsetMs: 0 }]);
  });
});
