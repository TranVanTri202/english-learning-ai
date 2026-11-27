import type { CefrLevel } from "@english-learning/contracts";

export interface CuratedTranslationItem {
  id: string;
  viPrompt: string;
  referenceEn: string;
  cefrLevel: CefrLevel;
}

export interface CuratedTranslationPack {
  id: string;
  titleVi: string;
  titleEn: string;
  cefrLevel: CefrLevel;
  items: CuratedTranslationItem[];
}

export const CURATED_TRANSLATION_PACKS: CuratedTranslationPack[] = [
  {
    id: "starter-basics",
    titleVi: "Làm quen cơ bản",
    titleEn: "Starter Basics",
    cefrLevel: "A1",
    items: [
      {
        id: "a1-1",
        viPrompt: "Xin chào, tên tôi là Minh. Rất vui được gặp bạn.",
        referenceEn: "Hello, my name is Minh. Nice to meet you.",
        cefrLevel: "A1",
      },
      {
        id: "a1-2",
        viPrompt: "Hôm nay tôi uống một ly cà phê sữa vào buổi sáng.",
        referenceEn: "Today I drink a cup of milk coffee in the morning.",
        cefrLevel: "A1",
      },
      {
        id: "a1-3",
        viPrompt: "Nhà tôi ở gần công viên và trường học.",
        referenceEn: "My house is near the park and the school.",
        cefrLevel: "A1",
      },
      {
        id: "a1-4",
        viPrompt: "Bạn có thích nghe nhạc tiếng Anh không?",
        referenceEn: "Do you like listening to English music?",
        cefrLevel: "A1",
      },
      {
        id: "a1-5",
        viPrompt: "Tôi đi làm bằng xe máy mỗi ngày.",
        referenceEn: "I go to work by motorbike every day.",
        cefrLevel: "A1",
      },
      {
        id: "a1-6",
        viPrompt: "Bây giờ là bảy giờ tối và tôi đang nấu bữa tối.",
        referenceEn: "It is seven in the evening and I am cooking dinner.",
        cefrLevel: "A1",
      },
    ],
  },
  {
    id: "daily-life",
    titleVi: "Giao tiếp hàng ngày",
    titleEn: "Everyday Conversations",
    cefrLevel: "A2",
    items: [
      {
        id: "dl-1",
        viPrompt: "Cuối tuần này bạn thường làm gì để thư giãn sau giờ làm việc?",
        referenceEn: "What do you usually do this weekend to relax after work?",
        cefrLevel: "A2",
      },
      {
        id: "dl-2",
        viPrompt: "Tôi thích đi dạo quanh chợ cuối tuần và thử các món ăn đường phố.",
        referenceEn: "I enjoy walking around the weekend market and trying street food.",
        cefrLevel: "A2",
      },
      {
        id: "dl-3",
        viPrompt: "Xin lỗi, bạn có thể nói chậm hơn một chút được không?",
        referenceEn: "Excuse me, could you speak a little more slowly?",
        cefrLevel: "A2",
      },
      {
        id: "dl-4",
        viPrompt: "Hôm nay trời khá mát mẻ, rất thích hợp để đi uống cà phê với bạn bè.",
        referenceEn: "The weather is quite cool today, perfect for grabbing coffee with friends.",
        cefrLevel: "B1",
      },
      {
        id: "dl-5",
        viPrompt: "Mỗi sáng tôi dành khoảng hai mươi phút để luyện nghe tiếng Anh.",
        referenceEn: "Every morning I spend about twenty minutes practicing English listening.",
        cefrLevel: "A2",
      },
      {
        id: "dl-6",
        viPrompt: "Nếu bạn không phiền, chúng ta có thể hẹn gặp nhau lúc bảy giờ tối nay không?",
        referenceEn: "If you don't mind, could we meet up at seven o'clock tonight?",
        cefrLevel: "B1",
      },
      {
        id: "dl-7",
        viPrompt: "Món này trông rất ngon, nhưng tôi không ăn được đồ quá cay.",
        referenceEn: "This dish looks delicious, but I can't eat food that is too spicy.",
        cefrLevel: "A2",
      },
      {
        id: "dl-8",
        viPrompt: "Cảm ơn bạn đã dành thời gian giúp tôi giải quyết vấn đề này.",
        referenceEn: "Thank you for taking the time to help me solve this problem.",
        cefrLevel: "B1",
      },
    ],
  },
  {
    id: "work-career",
    titleVi: "Công việc & Phỏng vấn",
    titleEn: "Work & Career",
    cefrLevel: "B1",
    items: [
      {
        id: "wc-1",
        viPrompt: "Tôi đã có ba năm kinh nghiệm làm việc trong lĩnh vực phát triển phần mềm.",
        referenceEn: "I have three years of experience working in software development.",
        cefrLevel: "B1",
      },
      {
        id: "wc-2",
        viPrompt: "Chúng ta cần hoàn thành báo cáo này trước thứ Sáu để kịp cuộc họp với khách hàng.",
        referenceEn: "We need to finish this report before Friday in time for the client meeting.",
        cefrLevel: "B1",
      },
      {
        id: "wc-3",
        viPrompt: "Điểm mạnh lớn nhất của tôi là khả năng học hỏi nhanh và làm việc nhóm hiệu quả.",
        referenceEn: "My greatest strength is my ability to learn quickly and work effectively in a team.",
        cefrLevel: "B1",
      },
      {
        id: "wc-4",
        viPrompt: "Tôi sẽ kiểm tra lại lịch trình và gửi phản hồi cho bạn qua email vào chiều nay.",
        referenceEn: "I will check my schedule and get back to you via email this afternoon.",
        cefrLevel: "B1",
      },
      {
        id: "wc-5",
        viPrompt: "Cuộc họp hôm nay bị hoãn sang sáng mai vì một số thành viên đang bận.",
        referenceEn: "Today's meeting has been postponed until tomorrow morning because some members are busy.",
        cefrLevel: "B2",
      },
      {
        id: "wc-6",
        viPrompt: "Việc giao tiếp rõ ràng giúp cả nhóm tránh được nhiều hiểu lầm không đáng có.",
        referenceEn: "Clear communication helps the whole team avoid unnecessary misunderstandings.",
        cefrLevel: "B2",
      },
      {
        id: "wc-7",
        viPrompt: "Bạn có thể chia sẻ thêm chi tiết về yêu cầu của dự án này được không?",
        referenceEn: "Could you share more details about the requirements of this project?",
        cefrLevel: "B1",
      },
      {
        id: "wc-8",
        viPrompt: "Mục tiêu của tôi trong năm nay là nâng cao khả năng thuyết trình bằng tiếng Anh.",
        referenceEn: "My goal this year is to improve my English presentation skills.",
        cefrLevel: "B1",
      },
    ],
  },
  {
    id: "tech-life",
    titleVi: "Công nghệ & Đời sống",
    titleEn: "Technology & Modern Life",
    cefrLevel: "B2",
    items: [
      {
        id: "tl-1",
        viPrompt: "Trí tuệ nhân tạo đang âm thầm thay đổi cách chúng ta làm việc và học tập mỗi ngày.",
        referenceEn: "Artificial intelligence is quietly reshaping how we work and learn every day.",
        cefrLevel: "B2",
      },
      {
        id: "tl-2",
        viPrompt: "Thay vì học thuộc lòng máy móc, chúng ta nên học từ vựng qua ngữ cảnh thực tế.",
        referenceEn: "Instead of rote memorization, we should learn vocabulary through real-life context.",
        cefrLevel: "B2",
      },
      {
        id: "tl-3",
        viPrompt: "Việc duy trì thói quen học đều đặn mỗi ngày quan trọng hơn học dồn vào cuối tuần.",
        referenceEn: "Maintaining a consistent daily study habit is more important than cramming on weekends.",
        cefrLevel: "B2",
      },
      {
        id: "tl-4",
        viPrompt: "Nhiều người trẻ hiện nay thích làm việc từ xa để cân bằng giữa công việc và cuộc sống.",
        referenceEn: "Many young people today prefer remote work to achieve a better work-life balance.",
        cefrLevel: "B2",
      },
      {
        id: "tl-5",
        viPrompt: "Mặc dù công nghệ mang lại nhiều tiện lợi, chúng ta vẫn cần bảo vệ thông tin cá nhân.",
        referenceEn: "Although technology brings many conveniences, we still need to protect our personal data.",
        cefrLevel: "B2",
      },
      {
        id: "tl-6",
        viPrompt: "Nghe đi nghe lại một đoạn hội thoại ngắn giúp tai bạn quen dần với tốc độ nói tự nhiên.",
        referenceEn: "Listening repeatedly to a short dialogue helps your ears get used to natural speaking speed.",
        cefrLevel: "B1",
      },
      {
        id: "tl-7",
        viPrompt: "Đừng ngại mắc lỗi khi nói tiếng Anh, vì mỗi lỗi sai là một cơ hội để tiến bộ.",
        referenceEn: "Don't be afraid of making mistakes when speaking English, because every mistake is an opportunity to improve.",
        cefrLevel: "B1",
      },
      {
        id: "tl-8",
        viPrompt: "Sau khi đọc phản hồi, bạn có thể thử viết lại câu theo một cách tự nhiên hơn.",
        referenceEn: "After reading the feedback, you can try rewriting the sentence in a more natural way.",
        cefrLevel: "B1",
      },
    ],
  },
  {
    id: "academic-debate",
    titleVi: "Lập luận & Thảo luận",
    titleEn: "Argument & Discussion",
    cefrLevel: "C1",
    items: [
      {
        id: "c1-1",
        viPrompt: "Mặc dù chính sách mới mang lại lợi ích kinh tế trước mắt, tác động dài hạn đến môi trường vẫn cần được xem xét kỹ lưỡng.",
        referenceEn: "Although the new policy brings immediate economic benefits, its long-term environmental impact still warrants careful consideration.",
        cefrLevel: "C1",
      },
      {
        id: "c1-2",
        viPrompt: "Thay vì đổ lỗi cho hoàn cảnh, các nhà lãnh đạo nên chủ động đề xuất giải pháp khả thi.",
        referenceEn: "Rather than blaming external circumstances, leaders should proactively propose viable solutions.",
        cefrLevel: "C1",
      },
      {
        id: "c1-3",
        viPrompt: "Sự chênh lệch về cơ hội tiếp cận giáo dục chất lượng cao đang ngày càng thu hẹp nhờ các nền tảng trực tuyến.",
        referenceEn: "The disparity in access to quality education is steadily narrowing thanks to online platforms.",
        cefrLevel: "C1",
      },
      {
        id: "c1-4",
        viPrompt: "Để đạt được sự đồng thuận, hai bên buộc phải nhượng bộ ở một số điều khoản then chốt.",
        referenceEn: "To reach a consensus, both sides had to compromise on several key provisions.",
        cefrLevel: "C1",
      },
      {
        id: "c1-5",
        viPrompt: "Số liệu khảo sát cho thấy phần lớn người tiêu dùng sẵn sàng trả thêm tiền cho sản phẩm bền vững.",
        referenceEn: "Survey data indicates that the majority of consumers are willing to pay a premium for sustainable products.",
        cefrLevel: "C1",
      },
      {
        id: "c1-6",
        viPrompt: "Việc thiếu minh bạch trong quy trình ra quyết định có thể làm suy giảm niềm tin của cộng đồng.",
        referenceEn: "A lack of transparency in the decision-making process can erode public trust.",
        cefrLevel: "C1",
      },
    ],
  },
  {
    id: "nuance-idioms",
    titleVi: "Diễn đạt tự nhiên & Sắc thái",
    titleEn: "Nuance & Mastery",
    cefrLevel: "C2",
    items: [
      {
        id: "c2-1",
        viPrompt: "Thoạt nhìn tưởng chừng như một bước lùi, nhưng quyết định đó lại mở đường cho bước đột phá lớn nhất của công ty.",
        referenceEn: "What initially seemed like a setback ultimately paved the way for the company's greatest breakthrough.",
        cefrLevel: "C2",
      },
      {
        id: "c2-2",
        viPrompt: "Anh ấy có khả năng truyền đạt những khái niệm phức tạp một cách mạch lạc đến mức ai cũng nắm bắt được ngay.",
        referenceEn: "He has a knack for distilling complex concepts with such clarity that anyone can grasp them effortlessly.",
        cefrLevel: "C2",
      },
      {
        id: "c2-3",
        viPrompt: "Giữa bối cảnh thị trường biến động khôn lường, sự linh hoạt quan trọng hơn bất kỳ bản kế hoạch cứng nhắc nào.",
        referenceEn: "Amid an increasingly volatile market, adaptability outweighs any rigid blueprint.",
        cefrLevel: "C2",
      },
      {
        id: "c2-4",
        viPrompt: "Lời nhận xét tưởng như vô tình ấy lại vô hình trung chạm đúng vào nỗi băn khoăn lớn nhất của cả nhóm.",
        referenceEn: "That seemingly offhand remark inadvertently struck a chord with the team's deepest concern.",
        cefrLevel: "C2",
      },
      {
        id: "c2-5",
        viPrompt: "Không thể phủ nhận rằng sự cầu toàn quá mức đôi khi lại trở thành rào cản kìm hãm tiến độ.",
        referenceEn: "There is no denying that relentless perfectionism can occasionally become a bottleneck that stalls progress.",
        cefrLevel: "C2",
      },
      {
        id: "c2-6",
        viPrompt: "Khi mọi mảnh ghép cuối cùng cũng khớp vào nhau, toàn bộ chiến lược bỗng trở nên sáng rõ hơn bao giờ hết.",
        referenceEn: "Once all the pieces finally fell into place, the overarching strategy became clearer than ever.",
        cefrLevel: "C2",
      },
    ],
  },
];
