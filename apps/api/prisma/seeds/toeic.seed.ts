import type { Prisma, PrismaClient } from "@prisma/client";
import {
  CURATED_TOEIC_PART1,
  CURATED_TOEIC_PART2,
  CURATED_TOEIC_PART3,
  CURATED_TOEIC_PART4,
  CURATED_TOEIC_PART5,
  CURATED_TOEIC_PART6,
  CURATED_TOEIC_PART7,
} from "../../src/toeic/toeic-bank";

export async function seedToeic(prisma: PrismaClient): Promise<number> {
  const allItems = [
    ...CURATED_TOEIC_PART1,
    ...CURATED_TOEIC_PART2,
    ...CURATED_TOEIC_PART3,
    ...CURATED_TOEIC_PART4,
    ...CURATED_TOEIC_PART5,
    ...CURATED_TOEIC_PART6,
    ...CURATED_TOEIC_PART7,
  ];

  let count = 0;
  for (let i = 0; i < allItems.length; i += 1) {
    const item = allItems[i]!;
    await prisma.toeicCuratedItem.upsert({
      where: { id: item.id },
      update: {
        part: item.part,
        sortOrder: i,
        payloadJson: item as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: item.id,
        part: item.part,
        sortOrder: i,
        payloadJson: item as unknown as Prisma.InputJsonValue,
      },
    });
    count += 1;
  }

  console.log(`[seed:toeic] Upserted ${count} TOEIC curated items (Parts 1–7).`);
  return count;
}
