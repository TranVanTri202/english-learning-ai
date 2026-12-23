import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SAMPLE_LESSONS = [
  {
    id: "sample-listening-a2-coffee-shop",
    title: "Ordering Coffee & Small Talk at a Local Café (A2)",
    description:
      "Hội thoại ngắn tự nhiên khi gọi đồ uống và trò chuyện cùng nhân viên quán cà phê — tốc độ vừa phải, dễ luyện nghe chép chính tả.",
    category: "Daily Life",
    cefrLevel: "A2" as const,
    durationSeconds: 45,
    sourceUrl: "https://luma.local/samples/coffee-shop",
    sentences: [
      {
        enText: "Good morning! Could I get a medium iced latte with oat milk, please?",
        viText: "Chào buổi sáng! Cho tôi một ly latte đá cỡ vừa với sữa yến mạch nhé?",
        startSeconds: 0,
        endSeconds: 5,
      },
      {
        enText: "Of course. Would you like it lightly sweetened or unsweetened?",
        viText: "Tất nhiên rồi ạ. Bạn muốn ít đường hay không đường?",
        startSeconds: 5,
        endSeconds: 10,
      },
      {
        enText: "Just a little bit of honey if you have it, and one almond croissant.",
        viText: "Cho mình một chút mật ong nếu có, và thêm một bánh sừng bò hạnh nhân nhé.",
        startSeconds: 10,
        endSeconds: 16,
      },
      {
        enText: "Sure thing! Are you staying here to work today, or taking it to go?",
        viText: "Dạ được ạ! Hôm nay bạn ngồi lại làm việc ở quán hay mang đi?",
        startSeconds: 16,
        endSeconds: 22,
      },
      {
        enText: "I'll sit near the window for an hour before my afternoon meeting.",
        viText: "Mình sẽ ngồi gần cửa sổ khoảng một tiếng trước cuộc họp buổi chiều.",
        startSeconds: 22,
        endSeconds: 28,
      },
    ],
  },
  {
    id: "sample-listening-b1-remote-work",
    title: "Why Hybrid Work Is Changing Modern Offices (B1)",
    description:
      "Đoạn chia sẻ trình độ B1 về xu hướng làm việc linh hoạt (hybrid work), cân bằng năng suất và giao tiếp nhóm.",
    category: "Workplace",
    cefrLevel: "B1" as const,
    durationSeconds: 60,
    sourceUrl: "https://luma.local/samples/hybrid-work",
    sentences: [
      {
        enText: "Over the past three years, hybrid work has shifted from a temporary experiment to a standard expectation.",
        viText: "Trong ba năm qua, làm việc kết hợp đã chuyển từ một thử nghiệm tạm thời thành tiêu chuẩn phổ biến.",
        startSeconds: 0,
        endSeconds: 7,
      },
      {
        enText: "Most employees appreciate saving two hours of commuting time on remote days.",
        viText: "Phần lớn nhân viên đánh giá cao việc tiết kiệm được hai tiếng đi lại vào những ngày làm từ xa.",
        startSeconds: 7,
        endSeconds: 14,
      },
      {
        enText: "However, managers often notice that spontaneous brainstorming happens much more naturally in person.",
        viText: "Tuy nhiên, các quản lý thường nhận thấy việc nảy ý tưởng tự phát diễn ra tự nhiên hơn nhiều khi gặp trực tiếp.",
        startSeconds: 14,
        endSeconds: 22,
      },
      {
        enText: "That is why many teams now reserve Tuesdays and Thursdays for collaborative workshops.",
        viText: "Đó là lý do nhiều nhóm hiện dành riêng thứ Ba và thứ Năm cho các buổi làm việc nhóm trực tiếp.",
        startSeconds: 22,
        endSeconds: 29,
      },
      {
        enText: "Meanwhile, quiet deep-focus tasks are handled from home without constant office interruptions.",
        viText: "Trong khi đó, những công việc cần tập trung sâu được xử lý ở nhà mà không bị ngắt quãng liên tục.",
        startSeconds: 29,
        endSeconds: 36,
      },
    ],
  },
  {
    id: "sample-listening-b2-ai-productivity",
    title: "Using AI Tools Wisely Without Losing Critical Thinking (B2)",
    description:
      "Podcast ngắn trình độ B2 bàn về cách tận dụng công cụ AI thông minh nhưng vẫn giữ vững tư duy phản biện.",
    category: "Technology",
    cefrLevel: "B2" as const,
    durationSeconds: 65,
    sourceUrl: "https://luma.local/samples/ai-critical-thinking",
    sentences: [
      {
        enText: "AI assistants can summarize a forty-page report in seconds, yet speed alone does not guarantee accuracy.",
        viText: "Trợ lý AI có thể tóm tắt báo cáo 40 trang trong vài giây, nhưng tốc độ đơn thuần không đảm bảo độ chính xác.",
        startSeconds: 0,
        endSeconds: 8,
      },
      {
        enText: "When professionals rely blindly on generated drafts, subtle factual errors can easily slip into client presentations.",
        viText: "Khi người đi làm phụ thuộc mù quáng vào bản nháp AI, các lỗi dữ liệu tinh vi rất dễ lọt vào bài thuyết trình gửi khách hàng.",
        startSeconds: 8,
        endSeconds: 17,
      },
      {
        enText: "The most effective habit is treating AI as a thought partner rather than a final authority.",
        viText: "Thói quen hiệu quả nhất là xem AI như một người đồng hành gợi ý thay vì nguồn chân lý cuối cùng.",
        startSeconds: 17,
        endSeconds: 25,
      },
      {
        enText: "Always verify key numbers, challenge the main assumptions, and rewrite conclusions in your own voice.",
        viText: "Hãy luôn kiểm chứng số liệu chính, đặt câu hỏi với giả định cốt lõi và viết lại kết luận theo giọng văn của riêng bạn.",
        startSeconds: 25,
        endSeconds: 34,
      },
    ],
  },
];

async function main() {
  const owner = await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (!owner) {
    console.log("No user found in DB; skipping sample listening seed.");
    return;
  }

  let created = 0;
  for (const sample of SAMPLE_LESSONS) {
    const existing = await prisma.lesson.findUnique({ where: { id: sample.id } });
    if (existing) continue;

    const fullText = sample.sentences.map((s) => s.enText).join(" ");
    await prisma.lesson.create({
      data: {
        id: sample.id,
        userId: owner.id,
        title: sample.title,
        description: sample.description,
        sourceType: "DIRECT_URL",
        sourceUrl: sample.sourceUrl,
        isPublic: true,
        category: sample.category,
        cefrLevel: sample.cefrLevel,
        durationSeconds: sample.durationSeconds,
        status: "READY",
        progressPercent: 0,
        transcript: {
          create: {
            rawText: fullText,
            language: "en",
            provider: "curated-sample",
            model: "curated-v1",
            sentences: {
              create: sample.sentences.map((s, idx) => ({
                orderIndex: idx,
                enText: s.enText,
                viText: s.viText,
                startMs: s.startSeconds * 1000,
                endMs: s.endSeconds * 1000,
                cefrLevel: sample.cefrLevel,
              })),
            },
          },
        },
      },
    });
    created += 1;
  }

  console.log(`Sample public Listening lessons seeded: ${created} created (${SAMPLE_LESSONS.length} total).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
