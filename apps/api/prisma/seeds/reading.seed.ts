import type { Prisma, PrismaClient } from "@prisma/client";
import { CURATED_READING_STORIES } from "../../src/reading/curated-stories";

export async function seedReading(prisma: PrismaClient): Promise<number> {
  let count = 0;
  for (let i = 0; i < CURATED_READING_STORIES.length; i += 1) {
    const story = CURATED_READING_STORIES[i]!;
    await prisma.readingCuratedStory.upsert({
      where: { id: story.id },
      update: {
        cefrLevel: story.cefrLevel,
        sortOrder: i,
        payloadJson: story as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: story.id,
        cefrLevel: story.cefrLevel,
        sortOrder: i,
        payloadJson: story as unknown as Prisma.InputJsonValue,
      },
    });
    count += 1;
  }

  console.log(`[seed:reading] Upserted ${count} reading stories.`);
  return count;
}
