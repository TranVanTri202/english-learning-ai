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
    "id": "starter-basics",
    "titleVi": "Làm quen cơ bản",
    "titleEn": "Starter Basics",
    "cefrLevel": "A1",
    "items": [
      {
        "id": "a1-1",
        "viPrompt": "Xin chào, tên tôi là Minh. Rất vui được gặp bạn.",
        "referenceEn": "Hello, my name is Minh. Nice to meet you.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-2",
        "viPrompt": "Hôm nay tôi uống một ly cà phê sữa vào buổi sáng.",
        "referenceEn": "Today I drink a cup of milk coffee in the morning.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-3",
        "viPrompt": "Nhà tôi ở gần công viên và trường học.",
        "referenceEn": "My house is near the park and the school.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-4",
        "viPrompt": "Bạn có thích nghe nhạc tiếng Anh không?",
        "referenceEn": "Do you like listening to English music?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-5",
        "viPrompt": "Tôi đi làm bằng xe máy mỗi ngày.",
        "referenceEn": "I go to work by motorbike every day.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-6",
        "viPrompt": "Bây giờ là bảy giờ tối và tôi đang nấu bữa tối.",
        "referenceEn": "It is seven in the evening and I am cooking dinner.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f1",
        "viPrompt": "Tôi thức dậy lúc sáu giờ rưỡi mỗi sáng.",
        "referenceEn": "I wake up at six thirty every morning.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f2",
        "viPrompt": "Mẹ tôi nấu bữa sáng cho cả nhà.",
        "referenceEn": "My mother cooks breakfast for the whole family.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f3",
        "viPrompt": "Em trai tôi đi học bằng xe đạp.",
        "referenceEn": "My younger brother goes to school by bicycle.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f4",
        "viPrompt": "Tôi làm việc từ thứ Hai đến thứ Sáu.",
        "referenceEn": "I work from Monday to Friday.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f5",
        "viPrompt": "Vào buổi tối, chúng tôi xem tivi cùng nhau.",
        "referenceEn": "In the evening, we watch TV together.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f6",
        "viPrompt": "Bố tôi thích đọc báo sau bữa tối.",
        "referenceEn": "My father likes reading the newspaper after dinner.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f7",
        "viPrompt": "Tôi thường đi ngủ lúc mười giờ tối.",
        "referenceEn": "I usually go to bed at ten o'clock at night.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f8",
        "viPrompt": "Cuối tuần này tôi sẽ thăm ông bà.",
        "referenceEn": "This weekend I will visit my grandparents.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s1",
        "viPrompt": "Cái áo sơ mi màu xanh này giá bao nhiêu?",
        "referenceEn": "How much is this blue shirt?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s2",
        "viPrompt": "Cho tôi một chai nước suối lạnh, làm ơn.",
        "referenceEn": "Please give me a bottle of cold water.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s3",
        "viPrompt": "Tôi muốn mua hai cân táo tươi.",
        "referenceEn": "I want to buy two kilos of fresh apples.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s4",
        "viPrompt": "Cửa hàng mở cửa lúc mấy giờ?",
        "referenceEn": "What time does the store open?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s5",
        "viPrompt": "Món phở này rất ngon nhưng hơi cay.",
        "referenceEn": "This pho is very delicious, but a little spicy.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s6",
        "viPrompt": "Tôi có thể trả bằng thẻ ngân hàng không?",
        "referenceEn": "Can I pay by bank card?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s7",
        "viPrompt": "Tôi đang tìm một đôi giày màu đen cỡ 40.",
        "referenceEn": "I am looking for a pair of black shoes in size 40.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s8",
        "viPrompt": "Cảm ơn rất nhiều, chúc bạn một ngày tốt lành!",
        "referenceEn": "Thank you very much, have a nice day!",
        "cefrLevel": "A1"
      }
    ]
  },
  {
    "id": "daily-life",
    "titleVi": "Giao tiếp hàng ngày",
    "titleEn": "Everyday Conversations",
    "cefrLevel": "A2",
    "items": [
      {
        "id": "dl-1",
        "viPrompt": "Cuối tuần này bạn thường làm gì để thư giãn sau giờ làm việc?",
        "referenceEn": "What do you usually do this weekend to relax after work?",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-2",
        "viPrompt": "Tôi thích đi dạo quanh chợ cuối tuần và thử các món ăn đường phố.",
        "referenceEn": "I enjoy walking around the weekend market and trying street food.",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-3",
        "viPrompt": "Xin lỗi, bạn có thể nói chậm hơn một chút được không?",
        "referenceEn": "Excuse me, could you speak a little more slowly?",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-4",
        "viPrompt": "Hôm nay trời khá mát mẻ, rất thích hợp để đi uống cà phê với bạn bè.",
        "referenceEn": "The weather is quite cool today, perfect for grabbing coffee with friends.",
        "cefrLevel": "B1"
      },
      {
        "id": "dl-5",
        "viPrompt": "Mỗi sáng tôi dành khoảng hai mươi phút để luyện nghe tiếng Anh.",
        "referenceEn": "Every morning I spend about twenty minutes practicing English listening.",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-6",
        "viPrompt": "Nếu bạn không phiền, chúng ta có thể hẹn gặp nhau lúc bảy giờ tối nay không?",
        "referenceEn": "If you don't mind, could we meet up at seven o'clock tonight?",
        "cefrLevel": "B1"
      },
      {
        "id": "dl-7",
        "viPrompt": "Món này trông rất ngon, nhưng tôi không ăn được đồ quá cay.",
        "referenceEn": "This dish looks delicious, but I can't eat food that is too spicy.",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-8",
        "viPrompt": "Cảm ơn bạn đã dành thời gian giúp tôi giải quyết vấn đề này.",
        "referenceEn": "Thank you for taking the time to help me solve this problem.",
        "cefrLevel": "B1"
      },
      {
        "id": "a2-t1",
        "viPrompt": "Xin lỗi, nhà ga gần nhất ở đâu vậy ạ?",
        "referenceEn": "Excuse me, where is the nearest train station?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t2",
        "viPrompt": "Bạn đi thẳng hai dãy nhà rồi rẽ trái ở đèn giao thông.",
        "referenceEn": "Go straight for two blocks and turn left at the traffic light.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t3",
        "viPrompt": "Chuyến bay của chúng tôi bị hoãn ba mươi phút vì trời mưa.",
        "referenceEn": "Our flight was delayed for thirty minutes because of the rain.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t4",
        "viPrompt": "Tôi đã đặt một phòng đôi hướng biển cho hai đêm.",
        "referenceEn": "I booked a double room with an ocean view for two nights.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t5",
        "viPrompt": "Từ khách sạn ra sân bay mất khoảng bao lâu?",
        "referenceEn": "How long does it take from the hotel to the airport?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t6",
        "viPrompt": "Làm ơn cho tôi xem hộ chiếu và vé máy bay của bạn.",
        "referenceEn": "Please show me your passport and boarding pass.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t7",
        "viPrompt": "Tôi thích đi du lịch bằng tàu hỏa hơn vì ngắm được cảnh đẹp.",
        "referenceEn": "I prefer traveling by train because I can enjoy the scenery.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t8",
        "viPrompt": "Đừng quên mang theo áo khoác vì tối nay trời sẽ lạnh.",
        "referenceEn": "Don't forget to bring a jacket because it will be cold tonight.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h1",
        "viPrompt": "Hôm qua tôi bị đau đầu nhẹ nên đã đi ngủ sớm.",
        "referenceEn": "Yesterday I had a mild headache, so I went to bed early.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h2",
        "viPrompt": "Bác sĩ khuyên tôi nên uống nhiều nước và tập thể dục đều đặn.",
        "referenceEn": "The doctor advised me to drink plenty of water and exercise regularly.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h3",
        "viPrompt": "Tôi bắt đầu học chơi guitar cách đây sáu tháng.",
        "referenceEn": "I started learning to play the guitar six months ago.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h4",
        "viPrompt": "Chiều thứ Bảy này bạn có rảnh đi đánh cầu lông không?",
        "referenceEn": "Are you free to play badminton this Saturday afternoon?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h5",
        "viPrompt": "Chụp ảnh phong cảnh là sở thích lớn nhất của tôi khi đi du lịch.",
        "referenceEn": "Taking landscape photos is my biggest hobby when traveling.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h6",
        "viPrompt": "Món này ít đường hơn nhiều so với món kia.",
        "referenceEn": "This dish has much less sugar than the other one.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h7",
        "viPrompt": "Tôi thường chạy bộ ở công viên mỗi sáng khoảng hai mươi phút.",
        "referenceEn": "I usually jog in the park every morning for about twenty minutes.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h8",
        "viPrompt": "Nếu trời không mưa ngày mai, chúng ta sẽ đi dã ngoại nhé.",
        "referenceEn": "If it doesn't rain tomorrow, we will go on a picnic.",
        "cefrLevel": "A2"
      }
    ]
  },
  {
    "id": "work-career",
    "titleVi": "Công việc & Phỏng vấn",
    "titleEn": "Work & Career",
    "cefrLevel": "B1",
    "items": [
      {
        "id": "wc-1",
        "viPrompt": "Tôi đã có ba năm kinh nghiệm làm việc trong lĩnh vực phát triển phần mềm.",
        "referenceEn": "I have three years of experience working in software development.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-2",
        "viPrompt": "Chúng ta cần hoàn thành báo cáo này trước thứ Sáu để kịp cuộc họp với khách hàng.",
        "referenceEn": "We need to finish this report before Friday in time for the client meeting.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-3",
        "viPrompt": "Điểm mạnh lớn nhất của tôi là khả năng học hỏi nhanh và làm việc nhóm hiệu quả.",
        "referenceEn": "My greatest strength is my ability to learn quickly and work effectively in a team.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-4",
        "viPrompt": "Tôi sẽ kiểm tra lại lịch trình và gửi phản hồi cho bạn qua email vào chiều nay.",
        "referenceEn": "I will check my schedule and get back to you via email this afternoon.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-5",
        "viPrompt": "Cuộc họp hôm nay bị hoãn sang sáng mai vì một số thành viên đang bận.",
        "referenceEn": "Today's meeting has been postponed until tomorrow morning because some members are busy.",
        "cefrLevel": "B2"
      },
      {
        "id": "wc-6",
        "viPrompt": "Việc giao tiếp rõ ràng giúp cả nhóm tránh được nhiều hiểu lầm không đáng có.",
        "referenceEn": "Clear communication helps the whole team avoid unnecessary misunderstandings.",
        "cefrLevel": "B2"
      },
      {
        "id": "wc-7",
        "viPrompt": "Bạn có thể chia sẻ thêm chi tiết về yêu cầu của dự án này được không?",
        "referenceEn": "Could you share more details about the requirements of this project?",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-8",
        "viPrompt": "Mục tiêu của tôi trong năm nay là nâng cao khả năng thuyết trình bằng tiếng Anh.",
        "referenceEn": "My goal this year is to improve my English presentation skills.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m1",
        "viPrompt": "Trước khi bắt đầu cuộc họp, hãy cùng điểm qua các mục tiêu tuần này.",
        "referenceEn": "Before we start the meeting, let's review our goals for this week.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m2",
        "viPrompt": "Tôi hoàn toàn đồng ý với đề xuất cắt giảm chi phí của bạn.",
        "referenceEn": "I completely agree with your proposal to reduce costs.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m3",
        "viPrompt": "Bạn có thể chia sẻ màn hình để mọi người xem bản thiết kế mới không?",
        "referenceEn": "Could you share your screen so everyone can see the new design?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m4",
        "viPrompt": "Chúng ta cần hoàn thành báo cáo tài chính trước thứ Sáu tuần sau.",
        "referenceEn": "We need to finish the financial report before next Friday.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m5",
        "viPrompt": "Nếu khách hàng yêu cầu chỉnh sửa thêm, nhóm kỹ thuật sẽ hỗ trợ ngay.",
        "referenceEn": "If the client requests further changes, the engineering team will support them right away.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m6",
        "viPrompt": "Tôi đã làm việc ở bộ phận tiếp thị được hơn ba năm rồi.",
        "referenceEn": "I have worked in the marketing department for over three years.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m7",
        "viPrompt": "Xin lỗi vì vào họp muộn, đường hôm nay kẹt xe quá.",
        "referenceEn": "Sorry for joining the meeting late; the traffic was really heavy today.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m8",
        "viPrompt": "Tôi sẽ gửi biên bản cuộc họp qua email cho cả nhóm vào cuối ngày.",
        "referenceEn": "I will email the meeting minutes to the whole team by the end of the day.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j1",
        "viPrompt": "Điểm mạnh lớn nhất của tôi là khả năng giải quyết vấn đề dưới áp lực.",
        "referenceEn": "My greatest strength is my ability to solve problems under pressure.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j2",
        "viPrompt": "Tại sao bạn lại muốn ứng tuyển vào vị trí này tại công ty chúng tôi?",
        "referenceEn": "Why are you interested in applying for this position at our company?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j3",
        "viPrompt": "Trong công việc trước đây, tôi từng quản lý một nhóm gồm năm thành viên.",
        "referenceEn": "In my previous job, I managed a team of five members.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j4",
        "viPrompt": "Tôi luôn cố gắng học hỏi công nghệ mới để cải thiện hiệu suất làm việc.",
        "referenceEn": "I always try to learn new technologies to improve my work efficiency.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j5",
        "viPrompt": "Bạn mong muốn mức lương bao nhiêu cho vị trí toàn thời gian này?",
        "referenceEn": "What salary range are you expecting for this full-time role?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j6",
        "viPrompt": "Tôi có thể bắt đầu làm việc ngay sau hai tuần thông báo nghỉ việc.",
        "referenceEn": "I can start working after giving two weeks' notice at my current job.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j7",
        "viPrompt": "Môi trường làm việc cởi mở ở đây là điều khiến tôi ấn tượng nhất.",
        "referenceEn": "The open work environment here is what impressed me the most.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j8",
        "viPrompt": "Cảm ơn anh chị đã dành thời gian phỏng vấn tôi ngày hôm nay.",
        "referenceEn": "Thank you for taking the time to interview me today.",
        "cefrLevel": "B1"
      }
    ]
  },
  {
    "id": "tech-life",
    "titleVi": "Công nghệ & Đời sống",
    "titleEn": "Technology & Modern Life",
    "cefrLevel": "B2",
    "items": [
      {
        "id": "tl-1",
        "viPrompt": "Trí tuệ nhân tạo đang âm thầm thay đổi cách chúng ta làm việc và học tập mỗi ngày.",
        "referenceEn": "Artificial intelligence is quietly reshaping how we work and learn every day.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-2",
        "viPrompt": "Thay vì học thuộc lòng máy móc, chúng ta nên học từ vựng qua ngữ cảnh thực tế.",
        "referenceEn": "Instead of rote memorization, we should learn vocabulary through real-life context.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-3",
        "viPrompt": "Việc duy trì thói quen học đều đặn mỗi ngày quan trọng hơn học dồn vào cuối tuần.",
        "referenceEn": "Maintaining a consistent daily study habit is more important than cramming on weekends.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-4",
        "viPrompt": "Nhiều người trẻ hiện nay thích làm việc từ xa để cân bằng giữa công việc và cuộc sống.",
        "referenceEn": "Many young people today prefer remote work to achieve a better work-life balance.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-5",
        "viPrompt": "Mặc dù công nghệ mang lại nhiều tiện lợi, chúng ta vẫn cần bảo vệ thông tin cá nhân.",
        "referenceEn": "Although technology brings many conveniences, we still need to protect our personal data.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-6",
        "viPrompt": "Nghe đi nghe lại một đoạn hội thoại ngắn giúp tai bạn quen dần với tốc độ nói tự nhiên.",
        "referenceEn": "Listening repeatedly to a short dialogue helps your ears get used to natural speaking speed.",
        "cefrLevel": "B1"
      },
      {
        "id": "tl-7",
        "viPrompt": "Đừng ngại mắc lỗi khi nói tiếng Anh, vì mỗi lỗi sai là một cơ hội để tiến bộ.",
        "referenceEn": "Don't be afraid of making mistakes when speaking English, because every mistake is an opportunity to improve.",
        "cefrLevel": "B1"
      },
      {
        "id": "tl-8",
        "viPrompt": "Sau khi đọc phản hồi, bạn có thể thử viết lại câu theo một cách tự nhiên hơn.",
        "referenceEn": "After reading the feedback, you can try rewriting the sentence in a more natural way.",
        "cefrLevel": "B1"
      },
      {
        "id": "b2-t1",
        "viPrompt": "Trí tuệ nhân tạo đang thay đổi cách chúng ta làm việc nhanh hơn bao giờ hết.",
        "referenceEn": "Artificial intelligence is transforming the way we work faster than ever before.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t2",
        "viPrompt": "Mặc dù làm việc từ xa giúp tiết kiệm thời gian đi lại, nó cũng dễ gây cảm giác cô lập.",
        "referenceEn": "Although remote work saves commuting time, it can also easily lead to feelings of isolation.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t3",
        "viPrompt": "Người dùng cần được bảo vệ quyền riêng tư khi dữ liệu cá nhân được thu thập trực tuyến.",
        "referenceEn": "Users need their privacy protected when personal data is collected online.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t4",
        "viPrompt": "Nếu không có sự đầu tư vào hạ tầng số, các doanh nghiệp nhỏ sẽ khó cạnh tranh.",
        "referenceEn": "Without investment in digital infrastructure, small businesses will struggle to compete.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t5",
        "viPrompt": "Ứng dụng này được thiết kế để giúp người học duy trì thói quen luyện tập mỗi ngày.",
        "referenceEn": "This application is designed to help learners maintain a daily practice habit.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t6",
        "viPrompt": "Thay vì thay thế hoàn toàn con người, tự động hóa nên đóng vai trò hỗ trợ ra quyết định.",
        "referenceEn": "Rather than replacing humans entirely, automation should serve to support decision-making.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t7",
        "viPrompt": "Chất lượng thông tin trên mạng xã hội đòi hỏi người đọc phải biết kiểm chứng nguồn tin.",
        "referenceEn": "The quality of information on social media requires readers to verify sources carefully.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t8",
        "viPrompt": "Cân bằng giữa thời gian dùng màn hình và hoạt động ngoài trời ngày càng trở nên thiết yếu.",
        "referenceEn": "Balancing screen time with outdoor activities is becoming increasingly essential.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e1",
        "viPrompt": "Việc chuyển sang năng lượng tái tạo là bước đi tất yếu để giảm phát thải carbon.",
        "referenceEn": "Transitioning to renewable energy is an inevitable step toward reducing carbon emissions.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e2",
        "viPrompt": "Nhiều công ty đang thay thế bao bì nhựa bằng vật liệu có thể tái chế hoàn toàn.",
        "referenceEn": "Many companies are replacing plastic packaging with fully recyclable materials.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e3",
        "viPrompt": "Giao thông công cộng thuận tiện hơn sẽ khuyến khích người dân hạn chế dùng xe cá nhân.",
        "referenceEn": "More convenient public transit will encourage residents to cut back on private vehicles.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e4",
        "viPrompt": "Biến đổi khí hậu không chỉ ảnh hưởng đến nông nghiệp mà còn tác động mạnh tới chuỗi cung ứng.",
        "referenceEn": "Climate change not only affects agriculture but also heavily impacts supply chains.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e5",
        "viPrompt": "Người tiêu dùng ngày nay sẵn sàng trả giá cao hơn cho các sản phẩm thân thiện với môi trường.",
        "referenceEn": "Consumers today are willing to pay more for environmentally friendly products.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e6",
        "viPrompt": "Chính phủ cần ban hành các quy định nghiêm ngặt hơn đối với việc xử lý rác thải công nghiệp.",
        "referenceEn": "The government needs to enforce stricter regulations on industrial waste treatment.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e7",
        "viPrompt": "Nâng cao nhận thức cộng đồng đóng vai trò then chốt trong mọi chiến dịch bảo vệ môi trường.",
        "referenceEn": "Raising public awareness plays a pivotal role in every environmental protection campaign.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e8",
        "viPrompt": "Tiết kiệm điện và nước tại văn phòng giúp doanh nghiệp vừa giảm chi phí vừa bảo vệ hành tinh.",
        "referenceEn": "Saving electricity and water at the office helps businesses cut costs while protecting the planet.",
        "cefrLevel": "B2"
      }
    ]
  },
  {
    "id": "academic-debate",
    "titleVi": "Lập luận & Thảo luận",
    "titleEn": "Argument & Discussion",
    "cefrLevel": "C1",
    "items": [
      {
        "id": "c1-1",
        "viPrompt": "Mặc dù chính sách mới mang lại lợi ích kinh tế trước mắt, tác động dài hạn đến môi trường vẫn cần được xem xét kỹ lưỡng.",
        "referenceEn": "Although the new policy brings immediate economic benefits, its long-term environmental impact still warrants careful consideration.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-2",
        "viPrompt": "Thay vì đổ lỗi cho hoàn cảnh, các nhà lãnh đạo nên chủ động đề xuất giải pháp khả thi.",
        "referenceEn": "Rather than blaming external circumstances, leaders should proactively propose viable solutions.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-3",
        "viPrompt": "Sự chênh lệch về cơ hội tiếp cận giáo dục chất lượng cao đang ngày càng thu hẹp nhờ các nền tảng trực tuyến.",
        "referenceEn": "The disparity in access to quality education is steadily narrowing thanks to online platforms.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-4",
        "viPrompt": "Để đạt được sự đồng thuận, hai bên buộc phải nhượng bộ ở một số điều khoản then chốt.",
        "referenceEn": "To reach a consensus, both sides had to compromise on several key provisions.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-5",
        "viPrompt": "Số liệu khảo sát cho thấy phần lớn người tiêu dùng sẵn sàng trả thêm tiền cho sản phẩm bền vững.",
        "referenceEn": "Survey data indicates that the majority of consumers are willing to pay a premium for sustainable products.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-6",
        "viPrompt": "Việc thiếu minh bạch trong quy trình ra quyết định có thể làm suy giảm niềm tin của cộng đồng.",
        "referenceEn": "A lack of transparency in the decision-making process can erode public trust.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l1",
        "viPrompt": "Một nhà lãnh đạo giỏi không chỉ giao việc mà còn trao quyền để nhân viên tự chủ quyết định.",
        "referenceEn": "A strong leader does not merely delegate tasks but also empowers employees to make autonomous decisions.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l2",
        "viPrompt": "Chỉ khi lắng nghe phản hồi thẳng thắn từ khách hàng, chúng ta mới nhận ra điểm mù của sản phẩm.",
        "referenceEn": "Only by listening to candid customer feedback can we identify our product's blind spots.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l3",
        "viPrompt": "Chiến lược mở rộng sang thị trường Đông Nam Á đòi hỏi sự am hiểu sâu sắc về văn hóa bản địa.",
        "referenceEn": "Expanding into Southeast Asian markets requires a nuanced understanding of local cultures.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l4",
        "viPrompt": "Dù dự báo doanh thu quý tới rất khả quan, ban giám đốc vẫn giữ thái độ thận trọng với chi tiêu.",
        "referenceEn": "Promising as next quarter's revenue forecast may be, the board remains cautious about spending.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l5",
        "viPrompt": "Việc thiếu giao tiếp minh bạch giữa các phòng ban thường dẫn đến chồng chéo nguồn lực.",
        "referenceEn": "A lack of transparent communication across departments often results in duplicated resources.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l6",
        "viPrompt": "Chúng tôi ưu tiên tăng trưởng bền vững thay vì chạy theo doanh số ngắn hạn bằng mọi giá.",
        "referenceEn": "We prioritize sustainable growth over chasing short-term sales figures at all costs.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l7",
        "viPrompt": "Nếu không có lộ trình đào tạo lại nhân sự, quá trình chuyển đổi số sẽ vấp phải nhiều lực cản.",
        "referenceEn": "Without a clear reskilling roadmap, digital transformation will inevitably face strong resistance.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l8",
        "viPrompt": "Khả năng thích ứng nhanh trước thay đổi chính là lợi thế cạnh tranh lớn nhất của công ty khởi nghiệp.",
        "referenceEn": "Rapid adaptability in the face of change is a startup's greatest competitive advantage.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d1",
        "viPrompt": "Số liệu thống kê ban đầu tuy ấn tượng nhưng chưa phản ánh đầy đủ bức tranh dài hạn.",
        "referenceEn": "While the initial statistics look impressive, they fail to capture the full long-term picture.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d2",
        "viPrompt": "Cần phân biệt rõ ràng giữa nguyên nhân gốc rễ và những triệu chứng bề mặt của vấn đề.",
        "referenceEn": "A clear distinction must be drawn between root causes and surface-level symptoms of the issue.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d3",
        "viPrompt": "Quan điểm này nghe có vẻ hợp lý về mặt lý thuyết nhưng lại thiếu tính khả thi khi triển khai thực tế.",
        "referenceEn": "This argument sounds plausible in theory, yet it lacks feasibility in real-world implementation.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d4",
        "viPrompt": "Càng phụ thuộc nhiều vào một nhà cung cấp duy nhất, chuỗi vận hành càng dễ bị tổn thương.",
        "referenceEn": "The more reliant an operation is on a single supplier, the more vulnerable it becomes to disruption.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d5",
        "viPrompt": "Không thể đánh giá hiệu quả chính sách nếu thiếu các chỉ số đo lường khách quan.",
        "referenceEn": "Policy effectiveness cannot be evaluated accurately in the absence of objective metrics.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d6",
        "viPrompt": "Báo cáo đã chỉ ra mối tương quan chặt chẽ giữa chất lượng giấc ngủ và khả năng tập trung.",
        "referenceEn": "The report highlighted a strong correlation between sleep quality and cognitive focus.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d7",
        "viPrompt": "Thay vì bác bỏ hoàn toàn ý kiến trái chiều, chúng ta nên xem xét các rủi ro mà họ nêu ra.",
        "referenceEn": "Instead of dismissing dissenting views outright, we should carefully examine the risks they raise.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d8",
        "viPrompt": "Việc trì hoãn quyết định quan trọng chỉ khiến chi phí khắc phục về sau tăng gấp bội.",
        "referenceEn": "Delaying critical decisions only compounds the eventual cost of remediation.",
        "cefrLevel": "C1"
      }
    ]
  },
  {
    "id": "nuance-idioms",
    "titleVi": "Diễn đạt tự nhiên & Sắc thái",
    "titleEn": "Nuance & Mastery",
    "cefrLevel": "C2",
    "items": [
      {
        "id": "c2-1",
        "viPrompt": "Thoạt nhìn tưởng chừng như một bước lùi, nhưng quyết định đó lại mở đường cho bước đột phá lớn nhất của công ty.",
        "referenceEn": "What initially seemed like a setback ultimately paved the way for the company's greatest breakthrough.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-2",
        "viPrompt": "Anh ấy có khả năng truyền đạt những khái niệm phức tạp một cách mạch lạc đến mức ai cũng nắm bắt được ngay.",
        "referenceEn": "He has a knack for distilling complex concepts with such clarity that anyone can grasp them effortlessly.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-3",
        "viPrompt": "Giữa bối cảnh thị trường biến động khôn lường, sự linh hoạt quan trọng hơn bất kỳ bản kế hoạch cứng nhắc nào.",
        "referenceEn": "Amid an increasingly volatile market, adaptability outweighs any rigid blueprint.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-4",
        "viPrompt": "Lời nhận xét tưởng như vô tình ấy lại vô hình trung chạm đúng vào nỗi băn khoăn lớn nhất của cả nhóm.",
        "referenceEn": "That seemingly offhand remark inadvertently struck a chord with the team's deepest concern.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-5",
        "viPrompt": "Không thể phủ nhận rằng sự cầu toàn quá mức đôi khi lại trở thành rào cản kìm hãm tiến độ.",
        "referenceEn": "There is no denying that relentless perfectionism can occasionally become a bottleneck that stalls progress.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-6",
        "viPrompt": "Khi mọi mảnh ghép cuối cùng cũng khớp vào nhau, toàn bộ chiến lược bỗng trở nên sáng rõ hơn bao giờ hết.",
        "referenceEn": "Once all the pieces finally fell into place, the overarching strategy became clearer than ever.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n1",
        "viPrompt": "Đằng sau vẻ điềm tĩnh thường ngày của ông ấy là một quyết tâm sắt đá hiếm thấy.",
        "referenceEn": "Beneath his characteristically composed demeanor lies an uncommon iron resolve.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n2",
        "viPrompt": "Thỏa thuận này, nói một cách công bằng, là điểm dung hòa khéo léo giữa hai lợi ích tưởng chừng đối lập.",
        "referenceEn": "Fairly put, this agreement strikes a deft balance between two seemingly irreconcilable interests.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n3",
        "viPrompt": "Chính sự chú trọng đến từng chi tiết nhỏ đã nâng tầm trải nghiệm khách hàng từ tốt lên xuất sắc.",
        "referenceEn": "It is precisely this meticulous attention to detail that elevates the customer experience from good to extraordinary.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n4",
        "viPrompt": "Dù kết quả trước mắt chưa như kỳ vọng, những nền móng chúng ta đặt hôm nay sẽ sớm đơm hoa kết trái.",
        "referenceEn": "Though immediate results fall short of expectations, the groundwork laid today will soon bear fruit.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n5",
        "viPrompt": "Ông ấy khéo léo lái cuộc thảo luận khỏi những tranh cãi vụn vặt để tập trung vào tầm nhìn chung.",
        "referenceEn": "He deftly steered the discussion away from petty disputes and back toward a shared vision.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n6",
        "viPrompt": "Ranh giới giữa tự tin và tự mãn đôi khi mong manh hơn nhiều người vẫn tưởng.",
        "referenceEn": "The line between confidence and complacency is often far finer than most people realize.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n7",
        "viPrompt": "Một khi niềm tin đã bị rạn nứt, việc khôi phục lại uy tín ban đầu đòi hỏi thời gian và hành động nhất quán.",
        "referenceEn": "Once trust has been eroded, restoring one's original credibility demands both time and consistent action.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n8",
        "viPrompt": "Nói cách khác, thành công bền vững không đến từ những bước nhảy vọt may rủi mà từ kỷ luật thầm lặng mỗi ngày.",
        "referenceEn": "In other words, enduring success stems not from lucky leaps, but from quiet, everyday discipline.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e1",
        "viPrompt": "Lịch sử thường lặp lại theo những cách tinh vi đến mức người trong cuộc chỉ nhận ra khi mọi chuyện đã an bài.",
        "referenceEn": "History tends to repeat itself in ways so subtle that participants only recognize the pattern in hindsight.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e2",
        "viPrompt": "Sự bùng nổ thông tin không đồng nghĩa với sự gia tăng tri thức nếu thiếu khả năng chọn lọc.",
        "referenceEn": "An explosion of information does not equate to a rise in wisdom without the discernment to filter it.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e3",
        "viPrompt": "Bản báo cáo vẽ nên một bức tranh vừa đáng khích lệ vừa đáng suy ngẫm về tương lai đô thị.",
        "referenceEn": "The report paints a portrait of urban life that is at once encouraging and sobering.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e4",
        "viPrompt": "Sẽ là thiển cận nếu đánh giá giá trị của giáo dục thuần túy qua thu nhập khởi điểm sau tốt nghiệp.",
        "referenceEn": "It would be short-sighted to measure the value of education purely by starting salaries after graduation.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e5",
        "viPrompt": "Những cải cách nửa vời hiếm khi tạo ra chuyển biến thực chất mà chỉ làm gia tăng sự hoài nghi.",
        "referenceEn": "Half-hearted reforms rarely yield meaningful change; more often, they merely deepen public skepticism.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e6",
        "viPrompt": "Điều làm nên sức sống lâu bền của tác phẩm ấy là cách nó chạm tới những trăn trở phổ quát của con người.",
        "referenceEn": "What gives the work its enduring vitality is the way it speaks to universal human anxieties.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e7",
        "viPrompt": "Trước tốc độ thay đổi chóng mặt của thời đại, năng lực tự học trở thành tấm hộ chiếu giá trị nhất.",
        "referenceEn": "Against the dizzying pace of modern change, the capacity for self-directed learning has become the ultimate passport.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e8",
        "viPrompt": "Suy cho cùng, ngôn ngữ không chỉ là công cụ truyền đạt thông tin mà còn là cầu nối thấu cảm giữa người với người.",
        "referenceEn": "Ultimately, language is not merely a conduit for information, but a bridge of empathy between people.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e9",
        "viPrompt": "Khó có thể phủ nhận rằng những bước ngoặt lớn nhất thường bắt nguồn từ các thay đổi âm thầm.",
        "referenceEn": "It is hard to deny that the most pivotal turning points often stem from quiet shifts.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e10",
        "viPrompt": "Dù lập luận sắc bén đến đâu, bài viết vẫn cần dẫn chứng thực tế để tạo sức nặng thuyết phục.",
        "referenceEn": "However incisive the argument may be, the essay still requires concrete evidence to carry persuasive weight.",
        "cefrLevel": "C2"
      }
    ]
  }
];
