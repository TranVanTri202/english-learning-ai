jest.mock("pg-boss", () => ({ PgBoss: jest.fn() }));

import { NotFoundException } from "@nestjs/common";
import type { JobsService } from "../src/jobs/jobs.service";
import { LessonsService } from "../src/lessons/lessons.service";
import type { UrlSecurityService } from "../src/media/url-security.service";
import type { YouTubeService } from "../src/media/youtube.service";
import type { PrismaService } from "../src/prisma/prisma.service";
import type { StorageService } from "../src/storage/storage.service";

describe("LessonsService", () => {
  it("enforces user ownership when fetching, updating, or deleting a lesson", async () => {
    const mockPrisma = {
      lesson: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const mockJobs = { enqueueLessonProcessing: jest.fn() } as unknown as JobsService;
    const mockStorage = { deleteRelativePath: jest.fn() } as unknown as StorageService;
    const mockUrlSecurity = { assertSafePublicUrl: jest.fn() } as unknown as UrlSecurityService;
    const mockYouTube = { extractVideoId: jest.fn() } as unknown as YouTubeService;

    const service = new LessonsService(
      mockPrisma,
      mockJobs,
      mockStorage,
      mockUrlSecurity,
      mockYouTube,
    );

    await expect(service.getForUser("user-2", "lesson-1")).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      service.updateForUser("user-2", "lesson-1", { title: "Hijack" }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.deleteForUser("user-2", "lesson-1")).rejects.toThrow(
      NotFoundException,
    );
  });
});
