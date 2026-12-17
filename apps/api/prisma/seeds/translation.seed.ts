import type { Prisma, PrismaClient } from "@prisma/client";
import { CURATED_TRANSLATION_PACKS } from "../../src/translation/translation-packs";

export async function seedTranslation(prisma: PrismaClient): Promise<number> {
  const validIds = CURATED_TRANSLATION_PACKS.map((p) => p.id);
  await prisma.translationCuratedPack.deleteMany({
    where: { id: { notIn: validIds } },
  });

  let count = 0;
  for (let i = 0; i < CURATED_TRANSLATION_PACKS.length; i += 1) {
    const pack = CURATED_TRANSLATION_PACKS[i]!;
    await prisma.translationCuratedPack.upsert({
      where: { id: pack.id },
      update: {
        cefrLevel: pack.cefrLevel,
        sortOrder: i,
        payloadJson: pack as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: pack.id,
        cefrLevel: pack.cefrLevel,
        sortOrder: i,
        payloadJson: pack as unknown as Prisma.InputJsonValue,
      },
    });
    count += 1;
  }

  console.log(`[seed:translation] Upserted ${count} translation packs.`);
  return count;
}
