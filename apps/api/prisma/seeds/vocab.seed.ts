import type { PrismaClient } from "@prisma/client";
import { VOCAB_TRACKS } from "../../../web/src/data/vocab-tracks";

export async function seedVocab(prisma: PrismaClient): Promise<{
  tracks: number;
  topics: number;
  words: number;
}> {
  const validSlugs = VOCAB_TRACKS.map((t) => t.id);
  await prisma.vocabTrackCatalog.deleteMany({
    where: { slug: { notIn: validSlugs } },
  });

  let trackCount = 0;
  let topicCount = 0;
  let wordCount = 0;

  for (let tIdx = 0; tIdx < VOCAB_TRACKS.length; tIdx += 1) {
    const track = VOCAB_TRACKS[tIdx]!;
    const dbTrack = await prisma.vocabTrackCatalog.upsert({
      where: { slug: track.id },
      update: {
        badge: track.badge,
        titleVi: track.titleVi,
        titleEn: track.titleEn,
        descriptionVi: track.descriptionVi,
        descriptionEn: track.descriptionEn,
        accentColor: track.accentColor,
        softBg: track.softBg,
        sortOrder: tIdx,
      },
      create: {
        slug: track.id,
        badge: track.badge,
        titleVi: track.titleVi,
        titleEn: track.titleEn,
        descriptionVi: track.descriptionVi,
        descriptionEn: track.descriptionEn,
        accentColor: track.accentColor,
        softBg: track.softBg,
        sortOrder: tIdx,
      },
    });
    trackCount += 1;

    for (let topIdx = 0; topIdx < track.topics.length; topIdx += 1) {
      const topic = track.topics[topIdx]!;
      const dbTopic = await prisma.vocabTopicCatalog.upsert({
        where: { slug: topic.id },
        update: {
          trackId: dbTrack.id,
          titleVi: topic.titleVi,
          titleEn: topic.titleEn,
          subtitleVi: topic.subtitleVi,
          subtitleEn: topic.subtitleEn,
          illustration: topic.illustration,
          sortOrder: topIdx,
        },
        create: {
          slug: topic.id,
          trackId: dbTrack.id,
          titleVi: topic.titleVi,
          titleEn: topic.titleEn,
          subtitleVi: topic.subtitleVi,
          subtitleEn: topic.subtitleEn,
          illustration: topic.illustration,
          sortOrder: topIdx,
        },
      });
      topicCount += 1;

      for (let wIdx = 0; wIdx < topic.words.length; wIdx += 1) {
        const w = topic.words[wIdx]!;
        const normalizedTerm = w.term.trim().toLowerCase();
        await prisma.vocabWordCatalog.upsert({
          where: {
            topicId_normalizedTerm: {
              topicId: dbTopic.id,
              normalizedTerm,
            },
          },
          update: {
            term: w.term.trim(),
            ipa: w.ipa,
            pos: w.pos,
            cefr: w.cefr,
            meaningVi: w.meaningVi,
            exampleEn: w.exampleEn,
            exampleVi: w.exampleVi,
            sortOrder: wIdx,
          },
          create: {
            topicId: dbTopic.id,
            term: w.term.trim(),
            normalizedTerm,
            ipa: w.ipa,
            pos: w.pos,
            cefr: w.cefr,
            meaningVi: w.meaningVi,
            exampleEn: w.exampleEn,
            exampleVi: w.exampleVi,
            sortOrder: wIdx,
          },
        });
        wordCount += 1;
      }
    }
  }

  console.log(
    `[seed:vocab] Upserted ${trackCount} tracks, ${topicCount} topics, ${wordCount} words.`,
  );
  return { tracks: trackCount, topics: topicCount, words: wordCount };
}
