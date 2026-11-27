import { Injectable } from "@nestjs/common";
import type { HealthResponse } from "@english-learning/contracts";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class HealthService {
  private readonly startedAt = Date.now();

  constructor(private readonly prisma: PrismaService) {}

  async getHealth(): Promise<HealthResponse> {
    const dbUp = await this.prisma.isHealthy();

    return {
      status: dbUp ? "ok" : "degraded",
      service: "english-learning-ai-api",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor((Date.now() - this.startedAt) / 1000),
      database: {
        status: dbUp ? "up" : "down",
      },
    };
  }
}
