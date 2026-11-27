import { BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StorageService } from "../src/storage/storage.service";

describe("StorageService", () => {
  const service = new StorageService({
    get: () => "./storage",
  } as unknown as ConfigService);

  it("blocks path traversal outside storage root", () => {
    expect(() => service.resolveSafePath("../../etc/passwd")).toThrow(
      BadRequestException,
    );
  });

  it("resolves valid relative storage paths safely", () => {
    const resolved = service.resolveSafePath("lessons/lesson-1/audio.mp3");
    expect(resolved.startsWith(service.getRootDir())).toBe(true);
  });
});
