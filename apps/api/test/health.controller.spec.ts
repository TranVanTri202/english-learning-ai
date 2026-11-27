import { Test, TestingModule } from "@nestjs/testing";
import { HealthController } from "../src/health/health.controller";
import { HealthService } from "../src/health/health.service";
import { PrismaService } from "../src/prisma/prisma.service";

describe("HealthController", () => {
  let controller: HealthController;

  beforeEach(async () => {
    const mockPrismaService = {
      isHealthy: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it("should return ok health status when database is up", async () => {
    const result = await controller.check();
    expect(result.status).toBe("ok");
    expect(result.service).toBe("english-learning-ai-api");
    expect(result.database.status).toBe("up");
    expect(typeof result.uptimeSeconds).toBe("number");
  });
});
