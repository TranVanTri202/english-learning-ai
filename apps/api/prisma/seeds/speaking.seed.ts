import type { Prisma, PrismaClient } from "@prisma/client";
import { CURATED_SPEAKING_SCENARIOS } from "./speaking-scenarios.data";

export async function seedSpeaking(prisma: PrismaClient): Promise<number> {
  let count = 0;
  for (let i = 0; i < CURATED_SPEAKING_SCENARIOS.length; i += 1) {
    const scenario = CURATED_SPEAKING_SCENARIOS[i]!;
    await prisma.speakingCuratedScenario.upsert({
      where: { id: scenario.id },
      update: {
        category: scenario.category,
        cefrLevel: scenario.level,
        sortOrder: i,
        payloadJson: scenario as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: scenario.id,
        category: scenario.category,
        cefrLevel: scenario.level,
        sortOrder: i,
        payloadJson: scenario as unknown as Prisma.InputJsonValue,
      },
    });
    count += 1;
  }

  console.log(`[seed:speaking] Upserted ${count} speaking scenarios.`);
  return count;
}
