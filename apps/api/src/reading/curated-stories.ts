import type { ReadingStoryDto } from "@english-learning/contracts";
import { EXTRA_CURATED_READING_STORIES } from "./curated-stories-extra";

const BASE_CURATED_READING_STORIES: ReadingStoryDto[] = [
  {
    id: "story-a1-morning-coffee",
    cefrLevel: "A1",
    title: "A Quiet Morning Coffee",
    titleVi: "Ly cà phê sáng yên bình",
    topic: "Đời sống hàng ngày",
    imageUrl: "/stories/story-a1.jpg",
    readingMinutes: 2,
    isGenerated: false,
    paragraphs: [
      {
        en: "Every morning at seven o'clock, Minh walks to a small coffee shop near his house. The shop has green wooden windows and smells like fresh roasted coffee.",
        vi: "Mỗi sáng lúc bảy giờ, Minh đi bộ tới một quán cà phê nhỏ gần nhà. Quán có những ô cửa gỗ màu xanh và thơm mùi cà phê mới rang.",
      },
      {
        en: "He smiles at the barista and orders one iced milk coffee with less sugar. Then he sits by the sunny window and opens his small English notebook.",
        vi: "Cậu mỉm cười với nhân viên pha chế và gọi một ly cà phê sữa đá ít đường. Sau đó cậu ngồi bên cửa sổ đầy nắng và mở cuốn sổ tay tiếng Anh nhỏ của mình.",
      },
      {
        en: "Minh reads five new words and writes one short sentence for each word. Twenty quiet minutes in the morning help him feel ready for a busy day at work.",
        vi: "Minh đọc năm từ mới và viết một câu ngắn cho mỗi từ. Hai mươi phút yên tĩnh buổi sáng giúp cậu cảm thấy sẵn sàng cho một ngày làm việc bận rộn.",
      },
    ],
    questions: [
      {
        question: "What time does Minh go to the coffee shop?",
        options: ["At 6:00 AM", "At 7:00 AM", "At 8:30 AM"],
        correctIndex: 1,
        explanationVi: "Đoạn đầu tiên có câu: 'Every morning at seven o'clock, Minh walks to a small coffee shop'.",
      },
      {
        question: "What does Minh order?",
        options: ["Hot green tea", "Black coffee", "Iced milk coffee with less sugar"],
        correctIndex: 2,
        explanationVi: "Đoạn 2 nói: 'orders one iced milk coffee with less sugar'.",
      },
      {
        question: "How many new words does he study each morning?",
        options: ["Five words", "Ten words", "Twenty words"],
        correctIndex: 0,
        explanationVi: "Đoạn 3 nêu rõ: 'Minh reads five new words'.",
      },
    ],
  },
  {
    id: "story-a2-weekend-market",
    cefrLevel: "A2",
    title: "Lanterns at the Weekend Market",
    titleVi: "Đèn lồng ở chợ cuối tuần",
    topic: "Mua sắm & Bạn bè",
    imageUrl: "/stories/story-a2.jpg",
    readingMinutes: 2,
    isGenerated: false,
    paragraphs: [
      {
        en: "On Saturday evening, Linh and her friend Nam visited the outdoor weekend market. Colorful paper lanterns hung above the narrow street, making everything look warm and cheerful.",
        vi: "Tối thứ Bảy, Linh và bạn cô là Nam ghé thăm khu chợ cuối tuần ngoài trời. Những chiếc đèn lồng giấy nhiều màu treo dọc con phố nhỏ, khiến mọi thứ trông thật ấm áp và rộn ràng.",
      },
      {
        en: "They stopped at a fruit stall to buy fresh mangoes and sweet oranges. The friendly seller even gave them an extra slice of pineapple to taste for free.",
        vi: "Họ dừng lại ở một sạp trái cây để mua xoài tươi và cam ngọt. Cô bán hàng thân thiện còn tặng thêm cho họ một lát dứa để ăn thử miễn phí.",
      },
      {
        en: "After shopping, they found a quiet bench and shared two bowls of hot noodles. Both agreed that simple evenings with good friends are the best way to relax.",
        vi: "Sau khi mua sắm, cả hai tìm một chiếc ghế đá yên tĩnh và cùng thưởng thức hai tô mì nóng. Cả hai đều đồng ý rằng những buổi tối giản dị bên bạn thân là cách thư giãn tuyệt vời nhất.",
      },
    ],
    questions: [
      {
        question: "When did Linh and Nam go to the market?",
        options: ["Sunday morning", "Saturday evening", "Friday afternoon"],
        correctIndex: 1,
        explanationVi: "Câu đầu tiên cho biết: 'On Saturday evening, Linh and her friend Nam visited the outdoor weekend market.'",
      },
      {
        question: "What did the fruit seller give them for free?",
        options: ["A whole mango", "A slice of pineapple", "A bottle of juice"],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'gave them an extra slice of pineapple to taste for free.'",
      },
      {
        question: "How did they feel about the evening?",
        options: [
          "Too crowded and tiring",
          "Too expensive",
          "A great way to relax with friends",
        ],
        correctIndex: 2,
        explanationVi: "Câu cuối: 'simple evenings with good friends are the best way to relax.'",
      },
    ],
  },
  {
    id: "story-b1-misty-hills",
    cefrLevel: "B1",
    title: "Remote Work in the Misty Hills",
    titleVi: "Làm việc từ xa trên đồi sương mù",
    topic: "Công việc & Cân bằng sống",
    imageUrl: "/stories/story-b1.jpg",
    readingMinutes: 3,
    isGenerated: false,
    paragraphs: [
      {
        en: "Last month, Huy decided to spend two weeks working remotely from a small wooden cabin in Dalat. Tired of city traffic and constant noise, he wanted a calm place where he could focus deeply on his design project.",
        vi: "Tháng trước, Huy quyết định dành hai tuần làm việc từ xa tại một căn nhà gỗ nhỏ ở Đà Lạt. Mệt mỏi với kẹt xe và tiếng ồn liên tục ở thành phố, anh muốn tìm một nơi yên bình để tập trung sâu cho dự án thiết kế.",
      },
      {
        en: "Every morning, cool mist drifted past the pine trees outside his window while he joined his team's video standup. Because the internet connection was reliable, he never missed a single deadline.",
        vi: "Mỗi sáng, làn sương mát lành trôi ngang những rặng thông ngoài cửa sổ trong lúc anh họp nhanh trực tuyến cùng nhóm. Nhờ mạng internet ổn định, anh chưa từng trễ bất kỳ hạn chót nào.",
      },
      {
        en: "At five o'clock sharp, Huy closed his laptop and went for a long walk around the hills. Returning to the city later, he realized that changing his environment had restored both his creativity and his energy.",
        vi: "Đúng năm giờ chiều, Huy gập laptop lại và đi dạo một vòng quanh những ngọn đồi. Khi trở về thành phố sau đó, anh nhận ra việc thay đổi không gian đã khôi phục cả sự sáng tạo lẫn năng lượng cho mình.",
      },
    ],
    questions: [
      {
        question: "Why did Huy choose to work from Dalat?",
        options: [
          "His office closed permanently",
          "He wanted a calm place away from city noise to focus",
          "He was on vacation without a laptop",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 1: 'Tired of city traffic and constant noise, he wanted a calm place where he could focus deeply'.",
      },
      {
        question: "What did Huy do at 5 PM every day?",
        options: [
          "He worked overtime",
          "He closed his laptop and walked around the hills",
          "He drove back to the city",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'At five o'clock sharp, Huy closed his laptop and went for a long walk around the hills.'",
      },
      {
        question: "What was the main benefit of his trip?",
        options: [
          "He restored his creativity and energy",
          "He changed his career",
          "He bought a new house",
        ],
        correctIndex: 0,
        explanationVi: "Câu cuối cùng: 'restored both his creativity and his energy.'",
      },
    ],
  },
  {
    id: "story-b2-coastal-train",
    cefrLevel: "B2",
    title: "The Golden Hour Coastal Train",
    titleVi: "Chuyến tàu ven biển lúc hoàng hôn",
    topic: "Du lịch & Trải nghiệm",
    imageUrl: "/stories/story-b2.jpg",
    readingMinutes: 3,
    isGenerated: false,
    paragraphs: [
      {
        en: "Instead of taking a short domestic flight, Mai chose the coastal train from Da Nang to Quy Nhon. Many of her colleagues thought the six-hour ride was inefficient, yet she was eager to slow down and watch the landscape unfold.",
        vi: "Thay vì bay một chặng nội địa ngắn, Mai chọn đi tàu hỏa ven biển từ Đà Nẵng vào Quy Nhơn. Nhiều đồng nghiệp cho rằng chuyến đi sáu tiếng ấy kém hiệu quả, nhưng cô lại háo hức được sống chậm lại và ngắm nhìn cảnh vật dần mở ra.",
      },
      {
        en: "As the train curved along the green cliffs, golden sunlight shimmered across the ocean below. With her headphones on, Mai listened to an English storytelling podcast and jotted down expressions that caught her ear.",
        vi: "Khi đoàn tàu uốn lượn dọc theo những vách núi xanh mướt, ánh nắng vàng óng ánh trải dài trên mặt biển bên dưới. Đeo tai nghe, Mai lắng nghe một tập podcast kể chuyện bằng tiếng Anh và ghi nhanh lại những cách diễn đạt lọt vào tai mình.",
      },
      {
        en: "By the time the train pulled into the station at dusk, she had not only finished a full episode effortlessly, but also felt genuinely refreshed. Sometimes, she thought, the scenic route teaches us more than the fastest one.",
        vi: "Khi tàu vào ga lúc chạng vạng, cô không chỉ nghe trọn vẹn cả một tập podcast một cách nhẹ nhàng mà còn thấy tinh thần sảng khoái thật sự. Cô nghĩ thầm, đôi khi con đường ngắm cảnh lại dạy ta nhiều điều hơn con đường nhanh nhất.",
      },
    ],
    questions: [
      {
        question: "Why did Mai's colleagues question her choice of transport?",
        options: [
          "Train tickets were sold out",
          "They thought a six-hour train ride was inefficient compared to flying",
          "The weather forecast predicted a storm",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 1: 'Many of her colleagues thought the six-hour ride was inefficient'.",
      },
      {
        question: "What did Mai do while looking out at the ocean?",
        options: [
          "She slept the entire way",
          "She answered work emails",
          "She listened to an English podcast and noted useful expressions",
        ],
        correctIndex: 2,
        explanationVi: "Đoạn 2: 'listened to an English storytelling podcast and jotted down expressions that caught her ear.'",
      },
      {
        question: "What lesson does the final sentence suggest?",
        options: [
          "Always choose the fastest flight",
          "Slower journeys can be richer and more rewarding",
          "Never travel by train at dusk",
        ],
        correctIndex: 1,
        explanationVi: "Câu kết: 'Sometimes, she thought, the scenic route teaches us more than the fastest one.'",
      },
    ],
  },
  {
    id: "story-c1-studio-debate",
    cefrLevel: "C1",
    title: "The Sunlit Studio Collaboration",
    titleVi: "Cuộc thảo luận trong studio ngập nắng",
    topic: "Sáng tạo & Cộng tác",
    imageUrl: "/stories/story-c1.jpg",
    readingMinutes: 3,
    isGenerated: false,
    paragraphs: [
      {
        en: "In the sunlit corner of a shared studio lined with bookshelves and indoor plants, Trang and David spread out dozens of rough sketches across a wide oak table. Their challenge was straightforward to state yet notoriously difficult to execute: redesigning an educational app so that it felt inviting rather than overwhelming.",
        vi: "Tại góc ngập nắng của một studio chung với những kệ sách và cây xanh, Trang và David trải hàng chục bản phác thảo thô lên chiếc bàn gỗ sồi rộng. Thử thách của họ nghe thì đơn giản nhưng thực hiện lại nổi tiếng khó nhằn: thiết kế lại một ứng dụng học tập sao cho thân thiện thay vì gây choáng ngợp.",
      },
      {
        en: "Initially, the two held competing philosophies. David advocated for dense dashboards packed with analytics, arguing that data empowers learners to track every metric. Trang countered that excessive numbers induce anxiety, causing casual learners to abandon their routines within days.",
        vi: "Ban đầu, cả hai giữ hai quan điểm đối lập. David ủng hộ các bảng điều khiển dày đặc số liệu phân tích, lập luận rằng dữ liệu giúp người học theo dõi từng chỉ số. Trang phản biện rằng quá nhiều con số dễ gây áp lực, khiến người học phổ thông bỏ cuộc chỉ sau vài ngày.",
      },
      {
        en: "Rather than clinging stubbornly to either extreme, they synthesized their perspectives: keep the primary study screen calm and visual, while tucking detailed statistics neatly behind an optional profile menu. By afternoon, both realized that constructive disagreement had yielded a far sharper product than silent consensus ever could.",
        vi: "Thay vì khăng khăng giữ một thái cực, họ dung hòa hai góc nhìn: giữ màn hình học chính thật dịu mắt và trực quan, đồng thời cất gọn thống kê chi tiết vào menu hồ sơ tùy chọn. Đến chiều, cả hai nhận ra sự phản biện mang tính xây dựng đã tạo ra một sản phẩm sắc sảo hơn hẳn sự đồng thuận im lặng.",
      },
    ],
    questions: [
      {
        question: "What was Trang's concern about dense analytics dashboards?",
        options: [
          "They take too long to load",
          "Too many numbers can cause anxiety and make learners quit early",
          "They cannot display CEFR levels",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'Trang countered that excessive numbers induce anxiety, causing casual learners to abandon their routines within days.'",
      },
      {
        question: "How did they resolve their disagreement?",
        options: [
          "They kept the main learning screen calm and moved detailed stats to an optional menu",
          "They removed all statistics completely",
          "David's original dashboard design won",
        ],
        correctIndex: 0,
        explanationVi: "Đoạn 3: 'keep the primary study screen calm and visual, while tucking detailed statistics neatly behind an optional profile menu.'",
      },
      {
        question: "What does the story highlight about teamwork?",
        options: [
          "Teams should always agree immediately",
          "Constructive debate can lead to a stronger solution",
          "Designers should work alone",
        ],
        correctIndex: 1,
        explanationVi: "Câu cuối: 'constructive disagreement had yielded a far sharper product than silent consensus ever could.'",
      },
    ],
  },
  {
    id: "story-c2-observatory-night",
    cefrLevel: "C2",
    title: "Perspective from the Observatory Terrace",
    titleVi: "Góc nhìn từ sân thượng đài thiên văn",
    topic: "Triết lý & Chiêm nghiệm",
    imageUrl: "/stories/story-c2.jpg",
    readingMinutes: 4,
    isGenerated: false,
    paragraphs: [
      {
        en: "Long after the city's rush-hour clamor had subsided into a distant hum, Dr. An stepped onto the observatory terrace, where a brass telescope stood silhouetted against a twilight sky. Below, thousands of apartment windows flickered like amber embers; above, constellations emerged with unhurried precision.",
        vi: "Rất lâu sau khi sự ồn ào giờ tan tầm của thành phố lắng xuống thành tiếng rì rầm xa xăm, Tiến sĩ An bước ra sân thượng đài thiên văn, nơi chiếc kính thiên văn bằng đồng sừng sững in bóng lên nền trời chạng vạng. Phía dưới, hàng nghìn ô cửa căn hộ lấp lánh như những đốm than hồng; phía trên, các chòm sao dần hiện ra với độ chính xác thong thả.",
      },
      {
        en: "For years, An had equated mastery with relentless acceleration—cramming more papers into shorter evenings, treating curiosity as a race against obsolescence. Yet peering through the lens at light that had traveled centuries before reaching Earth invariably humbled that urgency.",
        vi: "Suốt nhiều năm, An từng đồng nhất sự tinh thông với việc tăng tốc không ngừng—nhồi nhét thêm nhiều bài nghiên cứu vào những buổi tối ngắn ngủi, coi sự tò mò như một cuộc chạy đua chống lại sự tụt hậu. Thế nhưng, khi nhìn qua thấu kính vào thứ ánh sáng đã du hành hàng thế kỷ mới chạm tới Trái Đất, cảm giác vội vã ấy bỗng trở nên khiêm nhường đến lạ.",
      },
      {
        en: "Fluency in any discipline, she reflected, resembles stargazing more than sprinting: you cannot force distant patterns to appear by squinting harder. You simply show up night after night, let your eyes adjust to the dark, and allow understanding to crystallize at its own quiet pace.",
        vi: "Sự thông thạo trong bất kỳ lĩnh vực nào, bà ngẫm nghĩ, giống việc ngắm sao hơn là chạy nước rút: ta không thể ép những chòm sao xa xôi hiện rõ chỉ bằng cách nheo mắt mạnh hơn. Ta chỉ cần đều đặn có mặt đêm này qua đêm khác, để mắt quen dần với bóng tối, và để sự thấu hiểu tự kết tinh theo nhịp điệu lặng lẽ của riêng nó.",
      },
    ],
    questions: [
      {
        question: "How did Dr. An previously view mastery?",
        options: [
          "As a slow, relaxing hobby",
          "As a relentless race requiring constant speed",
          "As something impossible to measure",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'equated mastery with relentless acceleration... treating curiosity as a race against obsolescence.'",
      },
      {
        question: "What shifted her perspective on the terrace?",
        options: [
          "Observing ancient starlight that traveled for centuries",
          "A phone call from a colleague",
          "The city's traffic noise",
        ],
        correctIndex: 0,
        explanationVi: "Đoạn 2: 'peering through the lens at light that had traveled centuries before reaching Earth invariably humbled that urgency.'",
      },
      {
        question: "According to the metaphor in the final paragraph, how does true fluency develop?",
        options: [
          "Through intense last-minute cramming",
          "By showing up consistently and letting understanding mature naturally",
          "By avoiding difficult subjects",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'simply show up night after night... and allow understanding to crystallize at its own quiet pace.'",
      },
    ],
  },
];

export const CURATED_READING_STORIES: ReadingStoryDto[] = [
  ...BASE_CURATED_READING_STORIES,
  ...EXTRA_CURATED_READING_STORIES,
];
