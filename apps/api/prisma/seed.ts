import { PrismaClient, type CefrLevel } from "@prisma/client";
import { seedReading } from "./seeds/reading.seed";
import { seedSpeaking } from "./seeds/speaking.seed";
import { seedToeic } from "./seeds/toeic.seed";
import { seedTranslation } from "./seeds/translation.seed";
import { seedVocab } from "./seeds/vocab.seed";

const prisma = new PrismaClient();

interface StarterSentence {
  enText: string;
  viText: string;
  cefrLevel: CefrLevel;
}

interface StarterLesson {
  title: string;
  description: string;
  category: string;
  cefrLevel: CefrLevel;
  sentences: StarterSentence[];
}

const STARTER_LESSONS: StarterLesson[] = [
  {
    title: "Daily Morning Routine & Coffee Chat",
    description:
      "Bài nghe mở đầu trình độ A2 về thói quen buổi sáng và cách bắt chuyện tự nhiên nơi công sở.",
    category: "Daily Life",
    cefrLevel: "A2",
    sentences: [
      {
        enText: "I usually wake up at six thirty and drink a warm glass of water.",
        viText: "Tôi thường thức dậy lúc sáu giờ ba mươi và uống một ly nước ấm.",
        cefrLevel: "A2",
      },
      {
        enText: "Before leaving home, I check the weather forecast on my phone.",
        viText: "Trước khi ra khỏi nhà, tôi xem dự báo thời tiết trên điện thoại.",
        cefrLevel: "A2",
      },
      {
        enText: "On my way to the office, I stop by a small cafe near the bus station.",
        viText: "Trên đường đến văn phòng, tôi ghé qua một quán cà phê nhỏ gần bến xe buýt.",
        cefrLevel: "A2",
      },
      {
        enText: "Good morning! Could I have an iced latte with less sugar, please?",
        viText: "Chào buổi sáng! Cho tôi một ly latte đá ít đường nhé?",
        cefrLevel: "A2",
      },
      {
        enText: "Starting the day calmly helps me stay focused for the rest of the morning.",
        viText: "Bắt đầu ngày mới một cách bình tĩnh giúp tôi tập trung suốt cả buổi sáng.",
        cefrLevel: "B1",
      },
    ],
  },
  {
    title: "How to Speak Confidently in Office Meetings",
    description:
      "Bài luyện nghe & dịch trình độ B1 với các mẫu câu giao tiếp thực tế trong cuộc họp công ty.",
    category: "Workplace",
    cefrLevel: "B1",
    sentences: [
      {
        enText: "Thank you everyone for joining today's project update meeting on time.",
        viText: "Cảm ơn mọi người đã tham gia cuộc họp cập nhật dự án hôm nay đúng giờ.",
        cefrLevel: "B1",
      },
      {
        enText: "Before we dive into the details, let's review our main goals for this week.",
        viText: "Trước khi đi vào chi tiết, hãy cùng xem lại các mục tiêu chính trong tuần này.",
        cefrLevel: "B1",
      },
      {
        enText: "Could you clarify the timeline for the client presentation on Friday?",
        viText: "Bạn có thể làm rõ tiến độ cho buổi thuyết trình với khách hàng vào thứ Sáu không?",
        cefrLevel: "B1",
      },
      {
        enText: "That is a great point, and I would like to add one more suggestion.",
        viText: "Đó là một ý kiến rất hay, và tôi muốn bổ sung thêm một đề xuất nữa.",
        cefrLevel: "B1",
      },
      {
        enText: "Let's summarize our action items and send the notes right after this call.",
        viText: "Hãy tổng kết các đầu việc cần làm và gửi biên bản ngay sau cuộc họp này nhé.",
        cefrLevel: "B1",
      },
    ],
  },
  {
    title: "Travel Tips: Checking In at the Airport",
    description:
      "Tình huống làm thủ tục sân bay và hỏi thông tin chuyến bay quen thuộc khi đi du lịch hoặc công tác.",
    category: "Travel",
    cefrLevel: "A2",
    sentences: [
      {
        enText: "Excuse me, where is the check-in counter for international flights?",
        viText: "Xin lỗi, quầy làm thủ tục cho các chuyến bay quốc tế ở đâu ạ?",
        cefrLevel: "A2",
      },
      {
        enText: "Here is my passport and booking confirmation for the flight to Singapore.",
        viText: "Đây là hộ chiếu và xác nhận đặt vé cho chuyến bay đi Singapore của tôi.",
        cefrLevel: "A2",
      },
      {
        enText: "Would it be possible to get a window seat near the front of the cabin?",
        viText: "Tôi có thể chọn một ghế cạnh cửa sổ gần phía trước khoang máy bay không?",
        cefrLevel: "B1",
      },
      {
        enText: "Boarding starts at gate twelve in forty minutes, so we still have time.",
        viText: "Việc lên máy bay bắt đầu tại cửa số mười hai sau bốn mươi phút nữa, nên chúng ta vẫn còn thời gian.",
        cefrLevel: "B1",
      },
      {
        enText: "Please keep your boarding pass ready when you go through security.",
        viText: "Vui lòng chuẩn bị sẵn thẻ lên máy bay khi bạn đi qua cửa an ninh.",
        cefrLevel: "A2",
      },
    ],
  },
  {
    title: "Building Deep Focus in a Distracted World",
    description:
      "Bài luyện trình độ B2 về cách rèn luyện sự tập trung sâu và quản lý thời gian hiệu quả.",
    category: "Self-Improvement",
    cefrLevel: "B2",
    sentences: [
      {
        enText: "Constant notifications fragment our attention and make complex work feel exhausting.",
        viText: "Những thông báo liên tục làm phân mảnh sự chú ý và khiến công việc phức tạp trở nên kiệt sức.",
        cefrLevel: "B2",
      },
      {
        enText: "Setting aside ninety uninterrupted minutes each morning can double your daily output.",
        viText: "Dành ra chín mươi phút không bị gián đoạn mỗi sáng có thể nhân đôi hiệu suất hằng ngày của bạn.",
        cefrLevel: "B2",
      },
      {
        enText: "Instead of multitasking, focus on completing one meaningful task before switching.",
        viText: "Thay vì làm nhiều việc cùng lúc, hãy tập trung hoàn thành một nhiệm vụ quan trọng trước khi chuyển sang việc khác.",
        cefrLevel: "B2",
      },
      {
        enText: "Short breaks away from screens allow your brain to consolidate what you just learned.",
        viText: "Những khoảng nghỉ ngắn rời xa màn hình giúp não bộ củng cố những gì bạn vừa học.",
        cefrLevel: "B2",
      },
      {
        enText: "Consistency matters far more than perfection when building any lasting habit.",
        viText: "Sự kiên trì quan trọng hơn nhiều so với sự hoàn hảo khi xây dựng bất kỳ thói quen bền vững nào.",
        cefrLevel: "B2",
      },
    ],
  },
];

function tokenizeSentence(text: string): Array<{ orderIndex: number; word: string; normalizedWord: string }> {
  const rawTokens = text.split(/\s+/).filter(Boolean);
  return rawTokens
    .map((token, idx) => {
      const normalized = token
        .toLowerCase()
        .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");
      return {
        orderIndex: idx,
        word: token,
        normalizedWord: normalized || token.toLowerCase(),
      };
    });
}

async function main() {
  const libraryUser = await prisma.user.upsert({
    where: { email: "library@luma.ai" },
    update: { fullName: "Luma Library", role: "ADMIN" },
    create: {
      email: "library@luma.ai",
      fullName: "Luma Library",
      role: "ADMIN",
      isActive: true,
      preference: {
        create: {
          uiLanguage: "vi",
          theme: "light",
          cefrLevel: "B1",
          dailyGoalMinutes: 30,
        },
      },
    },
  });

  let createdCount = 0;
  let skippedCount = 0;

  for (const item of STARTER_LESSONS) {
    const existing = await prisma.lesson.findFirst({
      where: { userId: libraryUser.id, title: item.title },
      include: { transcript: { select: { id: true } } },
    });

    if (existing && existing.transcript) {
      skippedCount += 1;
      continue;
    }

    const lesson =
      existing ??
      (await prisma.lesson.create({
        data: {
          userId: libraryUser.id,
          title: item.title,
          description: item.description,
          sourceType: "DIRECT_URL",
          isPublic: true,
          category: item.category,
          cefrLevel: item.cefrLevel,
          status: "READY",
          progressPercent: 100,
        },
      }));

    await prisma.transcript.create({
      data: {
        lessonId: lesson.id,
        language: "en",
        provider: "seed",
        model: "curated-starter-v1",
        rawText: item.sentences.map((s) => s.enText).join(" "),
        sentences: {
          create: item.sentences.map((sentence, sIdx) => ({
            orderIndex: sIdx,
            startMs: null,
            endMs: null,
            enText: sentence.enText,
            viText: sentence.viText,
            cefrLevel: sentence.cefrLevel,
            words: {
              create: tokenizeSentence(sentence.enText).map((w) => ({
                orderIndex: w.orderIndex,
                word: w.word,
                normalizedWord: w.normalizedWord,
                startMs: null,
                endMs: null,
              })),
            },
          })),
        },
      },
    });

    createdCount += 1;
  }

  console.log(
    `[seed:listening] Starter lessons complete: ${createdCount} created, ${skippedCount} already existed.`,
  );

  await seedVocab(prisma);
  await seedToeic(prisma);
  await seedSpeaking(prisma);
  await seedTranslation(prisma);
  await seedReading(prisma);

  console.log("[seed] All starter learning datasets seeded successfully.");
}

main()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
