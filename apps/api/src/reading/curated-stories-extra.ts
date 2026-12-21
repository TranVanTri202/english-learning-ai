import type { ReadingStoryDto } from "@english-learning/contracts";

/**
 * 12 additional curated illustrated bilingual stories (2 per CEFR level A1–C2)
 * bringing the built-in reading library to 18 stories (3 per level).
 */
export const EXTRA_CURATED_READING_STORIES: ReadingStoryDto[] = [
  // ======================== A1 (2 extra) ========================
  {
    id: "story-a1-weekend-market",
    cefrLevel: "A1",
    title: "Sunday at the Local Market",
    titleVi: "Chủ Nhật ở khu chợ địa phương",
    topic: "Ẩm thực & Mua sắm",
    imageUrl: "/stories/story-a1.jpg",
    readingMinutes: 2,
    isGenerated: false,
    paragraphs: [
      {
        en: "On Sunday morning, Lan goes to the local market with her mother. The market is bright, colorful, and full of friendly people.",
        vi: "Vào sáng Chủ Nhật, Lan đi chợ địa phương cùng mẹ. Khu chợ sáng sủa, đầy màu sắc và có rất nhiều người thân thiện.",
      },
      {
        en: "First, they buy fresh tomatoes, green onions, and sweet mangoes from a smiling fruit seller. Everything looks very fresh and smells wonderful.",
        vi: "Đầu tiên, hai mẹ con mua cà chua tươi, hành lá và xoài chín ngọt từ một cô bán trái cây hay cười. Mọi thứ trông rất tươi và thơm ngon.",
      },
      {
        en: "Before going home, they stop at a small stall for two bowls of hot noodle soup. Lan loves Sunday mornings because she can spend time with her mom.",
        vi: "Trước khi về nhà, họ ghé một quầy nhỏ ăn hai tô phở nóng. Lan rất thích những buổi sáng Chủ Nhật vì được ở bên mẹ.",
      },
    ],
    questions: [
      {
        question: "Who does Lan go to the market with?",
        options: ["Her sister", "Her mother", "Her best friend"],
        correctIndex: 1,
        explanationVi: "Đoạn 1 ghi rõ: 'Lan goes to the local market with her mother'.",
      },
      {
        question: "Which fruit do they buy at the market?",
        options: ["Sweet mangoes", "Red apples", "Yellow bananas"],
        correctIndex: 0,
        explanationVi: "Đoạn 2 nói họ mua 'fresh tomatoes, green onions, and sweet mangoes'.",
      },
      {
        question: "What do they eat before going home?",
        options: ["Banh mi", "Fried rice", "Two bowls of hot noodle soup"],
        correctIndex: 2,
        explanationVi: "Đoạn 3 có câu: 'they stop at a small stall for two bowls of hot noodle soup'.",
      },
    ],
  },
  {
    id: "story-a1-my-new-puppy",
    cefrLevel: "A1",
    title: "Bông the Playful Puppy",
    titleVi: "Chú cún con tinh nghịch tên Bông",
    topic: "Thú cưng & Gia đình",
    imageUrl: "/stories/story-a1.jpg",
    readingMinutes: 2,
    isGenerated: false,
    paragraphs: [
      {
        en: "Nam has a small white puppy named Bông. Bông has round dark eyes, soft ears, and a very short tail that wags all day.",
        vi: "Nam có một chú cún con màu trắng tên là Bông. Bông có đôi mắt tròn đen láy, đôi tai mềm và cái đuôi ngắn ngủn lúc nào cũng ngoe nguẩy.",
      },
      {
        en: "Every afternoon after school, Nam takes Bông to the park near their apartment. Bông loves chasing a yellow tennis ball on the green grass.",
        vi: "Mỗi buổi chiều sau giờ học, Nam dắt Bông ra công viên gần chung cư. Bông rất thích đuổi theo quả bóng tennis màu vàng trên bãi cỏ xanh.",
      },
      {
        en: "When they get home, Bông drinks a bowl of water and falls asleep next to Nam's desk while he does his homework.",
        vi: "Khi về nhà, Bông uống một bát nước rồi ngủ thiếp đi ngay cạnh bàn học của Nam trong lúc cậu làm bài tập.",
      },
    ],
    questions: [
      {
        question: "What color is Bông?",
        options: ["Brown", "Black", "White"],
        correctIndex: 2,
        explanationVi: "Đoạn 1: 'Nam has a small white puppy named Bông'.",
      },
      {
        question: "What does Bông love chasing at the park?",
        options: ["A yellow tennis ball", "A red balloon", "Small birds"],
        correctIndex: 0,
        explanationVi: "Đoạn 2: 'Bông loves chasing a yellow tennis ball on the green grass'.",
      },
      {
        question: "Where does Bông sleep at home?",
        options: ["On the sofa", "Next to Nam's desk", "In the kitchen"],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'falls asleep next to Nam's desk'.",
      },
    ],
  },

  // ======================== A2 (2 extra) ========================
  {
    id: "story-a2-rainy-dalat",
    cefrLevel: "A2",
    title: "A Rainy Weekend in Da Lat",
    titleVi: "Cuối tuần mưa ở Đà Lạt",
    topic: "Du lịch & Trải nghiệm",
    imageUrl: "/stories/story-a2.jpg",
    readingMinutes: 3,
    isGenerated: false,
    paragraphs: [
      {
        en: "Last month, Huy and his friends took a night bus from Ho Chi Minh City to Da Lat. They planned to visit flower gardens and hike up Langbiang Mountain.",
        vi: "Tháng trước, Huy và nhóm bạn đi xe khách đêm từ TP.HCM lên Đà Lạt. Họ dự định tham quan vườn hoa và leo núi Langbiang.",
      },
      {
        en: "However, when they arrived on Saturday morning, a gentle rain started falling across the pine hills. At first, everyone felt a little disappointed because their outdoor plans had to change.",
        vi: "Tuy nhiên, khi họ đến vào sáng thứ Bảy, một cơn mưa nhẹ bắt đầu rơi khắp những đồi thông. Ban đầu, ai cũng hơi thất vọng vì kế hoạch ngoài trời phải thay đổi.",
      },
      {
        en: "Instead of staying in the hotel, they found a cozy wooden café overlooking the misty valley. They drank hot ginger tea, played board games, and laughed for hours.",
        vi: "Thay vì ở lì trong khách sạn, họ tìm thấy một quán cà phê gỗ ấm cúng nhìn ra thung lũng đầy sương. Họ uống trà gừng nóng, chơi board game và cười nói suốt nhiều giờ.",
      },
      {
        en: "By the end of the trip, Huy realized that bad weather cannot ruin a vacation when you are with good friends.",
        vi: "Kết thúc chuyến đi, Huy nhận ra rằng thời tiết xấu không thể làm hỏng kỳ nghỉ khi bạn ở bên những người bạn tốt.",
      },
    ],
    questions: [
      {
        question: "How did Huy and his friends travel to Da Lat?",
        options: ["By plane", "By night bus", "By motorbike"],
        correctIndex: 1,
        explanationVi: "Đoạn 1: 'took a night bus from Ho Chi Minh City to Da Lat'.",
      },
      {
        question: "Why did their original plans change?",
        options: [
          "The hotel was full",
          "It started raining on Saturday morning",
          "They woke up too late",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'a gentle rain started falling across the pine hills'.",
      },
      {
        question: "What did they do at the wooden café?",
        options: [
          "Drank hot ginger tea and played board games",
          "Worked on their laptops",
          "Watched a movie",
        ],
        correctIndex: 0,
        explanationVi: "Đoạn 3: 'drank hot ginger tea, played board games, and laughed for hours'.",
      },
    ],
  },
  {
    id: "story-a2-first-remote-job",
    cefrLevel: "A2",
    title: "My First Week Working from Home",
    titleVi: "Tuần đầu tiên làm việc tại nhà",
    topic: "Công việc & Kỹ năng",
    imageUrl: "/stories/story-a2.jpg",
    readingMinutes: 3,
    isGenerated: false,
    paragraphs: [
      {
        en: "When Mai started her first remote job as a junior designer, she was excited because she did not have to sit in traffic every morning.",
        vi: "Khi Mai bắt đầu công việc làm từ xa đầu tiên ở vị trí thiết kế viên, cô rất hào hứng vì không còn phải kẹt xe mỗi sáng.",
      },
      {
        en: "During the first two days, however, she found it surprisingly hard to focus. She checked her phone too often and sometimes worked from her bed.",
        vi: "Tuy nhiên, trong hai ngày đầu, cô thấy việc tập trung lại khó đến bất ngờ. Cô xem điện thoại quá nhiều và đôi khi còn làm việc ngay trên giường.",
      },
      {
        en: "On Wednesday, Mai decided to set clear rules. She cleaned her desk, dressed neatly as if going to an office, and used a 25-minute timer for each task.",
        vi: "Đến thứ Tư, Mai quyết định đặt ra nguyên tắc rõ ràng. Cô dọn gọn bàn làm việc, ăn mặc chỉnh tề như đi văn phòng và dùng đồng hồ bấm giờ 25 phút cho mỗi đầu việc.",
      },
      {
        en: "By Friday, she finished all her designs ahead of schedule and still had energy to go for an evening run.",
        vi: "Đến thứ Sáu, cô hoàn thành toàn bộ thiết kế trước hạn và vẫn còn năng lượng để đi chạy bộ buổi tối.",
      },
    ],
    questions: [
      {
        question: "Why was Mai excited about working remotely at first?",
        options: [
          "She got a higher salary",
          "She didn't have to sit in traffic",
          "She could travel every week",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 1: 'she did not have to sit in traffic every morning'.",
      },
      {
        question: "What problem did Mai face during the first two days?",
        options: [
          "Her Wi-Fi stopped working",
          "She found it hard to focus",
          "Her team had too many meetings",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'she found it surprisingly hard to focus'.",
      },
      {
        question: "What helped Mai become more productive on Wednesday?",
        options: [
          "Working from a café",
          "Cleaning her desk and using a 25-minute timer",
          "Turning off her computer",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'cleaned her desk, dressed neatly... and used a 25-minute timer'.",
      },
    ],
  },

  // ======================== B1 (2 extra) ========================
  {
    id: "story-b1-digital-detox",
    cefrLevel: "B1",
    title: "48 Hours Without a Smartphone",
    titleVi: "48 giờ không dùng điện thoại thông minh",
    topic: "Công nghệ & Lối sống",
    imageUrl: "/stories/story-b1.jpg",
    readingMinutes: 3,
    isGenerated: false,
    paragraphs: [
      {
        en: "Last weekend, Khoa noticed that his weekly screen time had reached nearly seven hours a day. Shocked by the number, he challenged himself to turn off his smartphone for 48 hours.",
        vi: "Cuối tuần trước, Khoa nhận thấy thời gian dùng màn hình của mình lên tới gần bảy tiếng mỗi ngày. Bị sốc trước con số đó, cậu tự thử thách tắt điện thoại trong 48 giờ.",
      },
      {
        en: "The first few hours felt strangely uncomfortable. Whenever he waited in line or took a short break, his hand automatically reached for his empty pocket.",
        vi: "Vài giờ đầu trôi qua khá bứt rứt. Mỗi khi xếp hàng hay nghỉ giải lao ngắn, tay cậu lại tự động thò vào chiếc túi trống không.",
      },
      {
        en: "By Saturday afternoon, however, the urge to check notifications began to fade. He finished half of a novel he had ignored for months, cooked a proper meal, and had a long, uninterrupted conversation with his parents.",
        vi: "Tuy nhiên, đến chiều thứ Bảy, cảm giác thôi thúc kiểm tra thông báo dần biến mất. Cậu đọc xong nửa cuốn tiểu thuyết bỏ dở nhiều tháng, tự nấu một bữa ăn đàng hoàng và trò chuyện rất lâu không bị ngắt quãng với bố mẹ.",
      },
      {
        en: "When he finally turned his phone back on Monday morning, nothing urgent had happened. Khoa realized that most notifications feel urgent only because we let them interrupt us.",
        vi: "Khi bật lại điện thoại vào sáng thứ Hai, chẳng có chuyện gì khẩn cấp xảy ra cả. Khoa nhận ra đa số thông báo chỉ có vẻ gấp gáp vì chính ta cho phép chúng làm phiền mình.",
      },
    ],
    questions: [
      {
        question: "What motivated Khoa to try a 48-hour digital detox?",
        options: [
          "His phone battery broke",
          "His daily screen time reached nearly seven hours",
          "His doctor told him to stop using screens",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 1: 'his weekly screen time had reached nearly seven hours a day'.",
      },
      {
        question: "How did Khoa feel during the first few hours?",
        options: [
          "Immediately relaxed",
          "Strangely uncomfortable with a habit of reaching for his pocket",
          "Angry at his friends",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'felt strangely uncomfortable... his hand automatically reached for his empty pocket'.",
      },
      {
        question: "What lesson did Khoa learn by Monday morning?",
        options: [
          "Smartphones are completely useless",
          "Most notifications only feel urgent because we let them interrupt us",
          "He missed several important work emergencies",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn cuối: 'most notifications feel urgent only because we let them interrupt us'.",
      },
    ],
  },
  {
    id: "story-b1-night-street-food",
    cefrLevel: "B1",
    title: "The Secret Behind Grandmother's Broth",
    titleVi: "Bí quyết đằng sau nồi nước dùng của bà",
    topic: "Văn hóa & Ẩm thực",
    imageUrl: "/stories/story-b1.jpg",
    readingMinutes: 3,
    isGenerated: false,
    paragraphs: [
      {
        en: "In a narrow alley in Hanoi, Mrs. Hoa has run a tiny pho stall for more than thirty years. Even though there is no neon sign and only six plastic tables, regulars line up every evening.",
        vi: "Trong một con ngõ nhỏ ở Hà Nội, bà Hoa đã bán một quán phở bé xíu suốt hơn ba mươi năm. Dù chẳng có biển hiệu đèn neon và chỉ có sáu chiếc bàn nhựa, khách quen vẫn xếp hàng mỗi tối.",
      },
      {
        en: "Every morning at 4 a.m., she begins simmering beef bones with charred ginger, star anise, and cinnamon. She never rushes the heat because, as she puts it, good broth needs patience rather than shortcuts.",
        vi: "Mỗi sáng lúc 4 giờ, bà bắt đầu ninh xương bò cùng gừng nướng, hoa hồi và quế. Bà không bao giờ vặn lửa to vội vàng bởi theo bà, nước dùng ngon cần sự kiên nhẫn chứ không phải đường tắt.",
      },
      {
        en: "Recently, her grandson Tuan created a short video about her cooking routine. Within two days, the clip received half a million views, and young visitors from across the city came to taste her pho.",
        vi: "Gần đây, cháu trai Tuấn quay một video ngắn về quy trình nấu nướng của bà. Chỉ trong hai ngày, đoạn clip đạt nửa triệu lượt xem và nhiều bạn trẻ khắp thành phố tìm đến thưởng thức.",
      },
      {
        en: "Despite the sudden fame, Mrs. Hoa still prepares the exact same number of bowls each day so that every customer gets the same rich flavor.",
        vi: "Dù bất ngờ nổi tiếng, bà Hoa vẫn chỉ nấu đúng số tô như mọi ngày để mỗi vị khách đều thưởng thức được hương vị đậm đà nguyên bản.",
      },
    ],
    questions: [
      {
        question: "How long has Mrs. Hoa run her pho stall?",
        options: ["For 10 years", "For more than 30 years", "Since last year"],
        correctIndex: 1,
        explanationVi: "Đoạn 1: 'has run a tiny pho stall for more than thirty years'.",
      },
      {
        question: "Why doesn't Mrs. Hoa rush the heat when cooking broth?",
        options: [
          "To save gas",
          "Because good broth needs patience rather than shortcuts",
          "Because her pot is too small",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'good broth needs patience rather than shortcuts'.",
      },
      {
        question: "What did Mrs. Hoa do after becoming famous online?",
        options: [
          "She opened five new branches",
          "She doubled the price",
          "She kept making the exact same number of bowls to protect quality",
        ],
        correctIndex: 2,
        explanationVi: "Đoạn 4: 'still prepares the exact same number of bowls each day so that every customer gets the same rich flavor'.",
      },
    ],
  },

  // ======================== B2 (2 extra) ========================
  {
    id: "story-b2-ai-copilot-work",
    cefrLevel: "B2",
    title: "Working Alongside AI: Threat or Multiplier?",
    titleVi: "Làm việc cùng AI: Mối đe dọa hay đòn bẩy?",
    topic: "Công nghệ & Sự nghiệp",
    imageUrl: "/stories/story-b2.jpg",
    readingMinutes: 4,
    isGenerated: false,
    paragraphs: [
      {
        en: "Over the past few years, generative AI tools have moved rapidly from experimental demos into daily office workflows. Software engineers, marketers, and analysts now use them to draft reports, summarize meetings, and debug complex code.",
        vi: "Trong vài năm qua, các công cụ AI tạo sinh đã chuyển mình nhanh chóng từ bản thử nghiệm sang quy trình làm việc hằng ngày. Kỹ sư phần mềm, nhân viên marketing và chuyên viên phân tích nay dùng chúng để soạn báo cáo, tóm tắt cuộc họp và gỡ lỗi mã nguồn phức tạp.",
      },
      {
        en: "While many workers initially feared that automation would replace entire professions, real-world adoption reveals a more nuanced picture. AI excels at repetitive synthesis, yet it still struggles with ambiguous human context, ethical judgment, and genuine accountability.",
        vi: "Dù ban đầu nhiều người lo ngại tự động hóa sẽ thay thế cả ngành nghề, thực tế ứng dụng lại cho thấy bức tranh tinh tế hơn. AI rất giỏi tổng hợp việc lặp lại, nhưng vẫn lúng túng trước bối cảnh con người mơ hồ, phán đoán đạo đức và trách nhiệm thực sự.",
      },
      {
        en: "As a result, the most valuable professionals today are rarely those who compete against AI on speed. Instead, they are people who know how to ask sharper questions, verify outputs critically, and combine technical leverage with empathy.",
        vi: "Vì vậy, những nhân sự giá trị nhất hiện nay hiếm khi là người đua tốc độ với AI. Thay vào đó, họ là người biết đặt câu hỏi sắc bén hơn, kiểm chứng kết quả một cách phản biện và kết hợp sức mạnh công nghệ với sự thấu cảm.",
      },
    ],
    questions: [
      {
        question: "According to the passage, what does AI still struggle with?",
        options: [
          "Summarizing long meetings",
          "Ambiguous human context and ethical judgment",
          "Drafting basic reports",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'struggles with ambiguous human context, ethical judgment, and genuine accountability'.",
      },
      {
        question: "Who are the most valuable professionals in the AI era?",
        options: [
          "People who type faster than AI",
          "People who refuse to use AI tools",
          "People who ask sharper questions and verify outputs critically",
        ],
        correctIndex: 2,
        explanationVi: "Đoạn 3 nhấn mạnh kỹ năng đặt câu hỏi sắc bén, kiểm chứng phản biện và thấu cảm.",
      },
      {
        question: "What does the word 'nuanced' in paragraph 2 most closely mean?",
        options: [
          "Simple and black-and-white",
          "Having subtle differences and complexity",
          "Completely negative",
        ],
        correctIndex: 1,
        explanationVi: "'nuanced' nghĩa là tinh tế, có nhiều sắc thái/chiều sâu chứ không đơn giản một chiều.",
      },
    ],
  },
  {
    id: "story-b2-compound-habits",
    cefrLevel: "B2",
    title: "Why 15 Minutes a Day Beats Weekend Marathons",
    titleVi: "Vì sao 15 phút mỗi ngày thắng buổi học dồn cuối tuần",
    topic: "Tâm lý học & Học tập",
    imageUrl: "/stories/story-b2.jpg",
    readingMinutes: 4,
    isGenerated: false,
    paragraphs: [
      {
        en: "Many adult learners approach English with bursts of intense motivation: they buy five textbooks, study for four hours on a Sunday, and then abandon the routine by Wednesday due to exhaustion.",
        vi: "Nhiều người lớn học tiếng Anh theo từng đợt cảm hứng bùng nổ: họ mua năm cuốn sách, học liền bốn tiếng vào Chủ Nhật, rồi bỏ dở ngay thứ Tư vì kiệt sức.",
      },
      {
        en: "Cognitive science explains why this pattern fails. Long-term memory is strengthened not by cramming, but by spaced retrieval—repeatedly recalling information just before you are about to forget it.",
        vi: "Khoa học nhận thức giải thích lý do mô hình này thất bại. Trí nhớ dài hạn không mạnh lên nhờ nhồi nhét, mà nhờ gợi nhớ ngắt quãng — liên tục truy xuất thông tin ngay trước lúc bạn sắp quên.",
      },
      {
        en: "Spending just fifteen focused minutes every day creates over ninety hours of active practice in a year. More importantly, a small daily commitment lowers mental resistance, making it far easier to show up even on stressful days.",
        vi: "Chỉ cần dành mười lăm phút tập trung mỗi ngày sẽ tạo ra hơn chín mươi giờ luyện tập chủ động trong một năm. Quan trọng hơn, cam kết nhỏ mỗi ngày giúp giảm sức ì tâm lý, khiến bạn dễ duy trì ngay cả những ngày căng thẳng.",
      },
    ],
    questions: [
      {
        question: "Why do weekend study marathons often fail?",
        options: [
          "Textbooks are too expensive",
          "Learners burn out and cramming doesn't build long-term memory",
          "Weekends are too noisy",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 1 & 2 giải thích việc học dồn gây kiệt sức và không giúp củng cố trí nhớ dài hạn bằng spaced retrieval.",
      },
      {
        question: "How many hours of practice does 15 minutes a day add up to in a year?",
        options: ["About 30 hours", "Over 90 hours", "Over 300 hours"],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'creates over ninety hours of active practice in a year'.",
      },
      {
        question: "What is the main psychological benefit of a small daily commitment?",
        options: [
          "It lowers mental resistance so you keep showing up",
          "It eliminates the need to review vocabulary",
          "It guarantees fluency in one month",
        ],
        correctIndex: 0,
        explanationVi: "Đoạn 3: 'lowers mental resistance, making it far easier to show up'.",
      },
    ],
  },

  // ======================== C1 (2 extra) ========================
  {
    id: "story-c1-urban-microclimates",
    cefrLevel: "C1",
    title: "Designing Cooler Cities with Sponge Architecture",
    titleVi: "Thiết kế đô thị mát hơn nhờ kiến trúc 'bọt biển'",
    topic: "Kiến trúc & Môi trường",
    imageUrl: "/stories/story-c1.jpg",
    readingMinutes: 4,
    isGenerated: false,
    paragraphs: [
      {
        en: "Rapid urbanization across Southeast Asia has intensified the urban heat island effect, turning dense concrete districts into heat traps that remain sweltering long after sunset.",
        vi: "Quá trình đô thị hóa nhanh khắp Đông Nam Á đã làm trầm trọng thêm hiệu ứng đảo nhiệt đô thị, biến những khu bê tông dày đặc thành bẫy nhiệt oi bức kéo dài ngay cả sau khi mặt trời lặn.",
      },
      {
        en: "In response, urban planners are increasingly embracing 'sponge city' principles—integrating permeable pavements, rooftop wetlands, and shaded tree corridors that absorb monsoon rainwater rather than channeling it rapidly into overwhelmed drains.",
        vi: "Để ứng phó, các nhà quy hoạch đô thị ngày càng áp dụng nguyên lý 'thành phố bọt biển' — kết hợp vỉa hè thấm nước, vùng ngập nước trên mái và hành lang cây xanh nhằm hấp thụ nước mưa thay vì xả ồ ạt vào hệ thống cống quá tải.",
      },
      {
        en: "Beyond mitigating flash floods, these nature-based interventions can lower ambient street temperatures by up to four degrees Celsius, proving that ecological resilience and livable city design are mutually reinforcing.",
        vi: "Không chỉ giảm lũ quét, những giải pháp thuận tự nhiên này còn có thể hạ nhiệt độ không khí ngoài đường tới bốn độ C, chứng minh rằng khả năng chống chịu sinh thái và thiết kế đô thị đáng sống luôn bổ trợ lẫn nhau.",
      },
    ],
    questions: [
      {
        question: "What is the main goal of 'sponge city' infrastructure?",
        options: [
          "To build taller concrete skyscrapers",
          "To absorb rainwater naturally and cool dense urban areas",
          "To replace all public parks with drainage pipes",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2 & 3 nêu rõ nguyên lý thành phố bọt biển giúp hấp thụ nước mưa tự nhiên và giảm nhiệt độ đô thị.",
      },
      {
        question: "By how much can nature-based interventions lower street temperatures?",
        options: ["Up to 1°C", "Up to 4°C", "Up to 10°C"],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'lower ambient street temperatures by up to four degrees Celsius'.",
      },
      {
        question: "What does 'mutually reinforcing' imply in the final sentence?",
        options: [
          "They conflict with each other",
          "They strengthen and support each other",
          "One is far more expensive than the other",
        ],
        correctIndex: 1,
        explanationVi: "'mutually reinforcing' nghĩa là củng cố và hỗ trợ lẫn nhau.",
      },
    ],
  },
  {
    id: "story-c1-paradox-of-choice",
    cefrLevel: "C1",
    title: "The Paradox of Infinite Choice",
    titleVi: "Nghịch lý của sự lựa chọn vô hạn",
    topic: "Tâm lý học hành vi",
    imageUrl: "/stories/story-c1.jpg",
    readingMinutes: 4,
    isGenerated: false,
    paragraphs: [
      {
        en: "Conventional economic wisdom assumes that more options inevitably lead to greater satisfaction. Yet anyone who has spent forty minutes scrolling through streaming platforms only to watch nothing knows that abundance can paralyze rather than liberate.",
        vi: "Tư duy kinh tế truyền thống cho rằng càng nhiều lựa chọn thì mức độ hài lòng càng cao. Thế nhưng bất kỳ ai từng lướt nền tảng xem phim suốt bốn mươi phút rồi chẳng chọn được gì đều hiểu rằng sự dư thừa đôi khi gây tê liệt thay vì giải phóng.",
      },
      {
        en: "Psychologists describe this phenomenon as decision fatigue compounded by anticipated regret. When dozens of attractive alternatives exist, every selection feels like a sacrifice of the unchosen paths, eroding our enjoyment of the option we ultimately pick.",
        vi: "Các nhà tâm lý học gọi hiện tượng này là sự mệt mỏi quyết định kết hợp với nỗi tiếc nuối dự đoán. Khi có hàng tá phương án hấp dẫn, mỗi lựa chọn đều giống như sự đánh đổi các con đường bị bỏ lại, làm xói mòn niềm vui với thứ ta đã chọn.",
      },
      {
        en: "Curating deliberate constraints—such as narrowing a restaurant search to three trusted spots or setting a fixed study roadmap—often restores clarity and deepens satisfaction.",
        vi: "Việc chủ động đặt ra giới hạn có chủ đích — như thu hẹp tìm kiếm quán ăn còn ba địa điểm tin cậy hay bám sát một lộ trình học cố định — thường giúp khôi phục sự sáng suốt và tăng mức độ hài lòng.",
      },
    ],
    questions: [
      {
        question: "Why does having too many options often reduce satisfaction?",
        options: [
          "Because all options are low quality",
          "Because each choice feels like sacrificing other attractive alternatives",
          "Because people enjoy scrolling more than deciding",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'every selection feels like a sacrifice of the unchosen paths, eroding our enjoyment'.",
      },
      {
        question: "What practical solution does the author suggest?",
        options: [
          "Always research every single option available",
          "Create deliberate constraints to narrow down choices",
          "Let algorithms make all life decisions",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'Curating deliberate constraints... restores clarity and deepens satisfaction'.",
      },
      {
        question: "Which example is used to illustrate choice paralysis?",
        options: [
          "Buying a new car",
          "Scrolling streaming platforms for 40 minutes without watching anything",
          "Choosing a university major",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 1 đưa ví dụ lướt nền tảng xem phim 40 phút mà không xem gì.",
      },
    ],
  },

  // ======================== C2 (2 extra) ========================
  {
    id: "story-c2-language-thought",
    cefrLevel: "C2",
    title: "Does Language Shape the Way We Perceive Time?",
    titleVi: "Ngôn ngữ có định hình cách ta cảm nhận thời gian?",
    topic: "Ngôn ngữ học & Tri nhận",
    imageUrl: "/stories/story-c2.jpg",
    readingMinutes: 5,
    isGenerated: false,
    paragraphs: [
      {
        en: "For decades, linguists have debated the extent to which the grammar and metaphors embedded in a language subtly steer human cognition. Nowhere is this interplay more intriguing than in how different cultures spatialize time.",
        vi: "Suốt nhiều thập kỷ, các nhà ngôn ngữ học đã tranh luận về mức độ mà ngữ pháp và phép ẩn dụ trong một ngôn ngữ âm thầm dẫn dắt nhận thức con người. Không nơi nào sự giao thoa này thú vị hơn cách các nền văn hóa không gian hóa thời gian.",
      },
      {
        en: "English speakers predominantly map time along a horizontal axis—speaking of 'looking forward' to the future or 'putting the past behind.' Conversely, Mandarin speakers frequently employ vertical metaphors, referring to earlier months as 'up' and later ones as 'down.'",
        vi: "Người nói tiếng Anh chủ yếu ánh xạ thời gian theo trục ngang — như 'nhìn về phía trước' cho tương lai hay 'gác quá khứ lại phía sau'. Ngược lại, tiếng Hoa thường dùng ẩn dụ trục dọc, gọi tháng trước là 'trên' và tháng sau là 'dưới'.",
      },
      {
        en: "While few scholars today endorse rigid linguistic determinism, empirical studies confirm that acquiring a second language does not merely add new vocabulary; it equips the mind with an alternative conceptual lens through which to organize reality.",
        vi: "Dù ngày nay ít học giả ủng hộ thuyết quyết định ngôn ngữ cứng nhắc, các nghiên cứu thực nghiệm khẳng định rằng học thêm một ngôn ngữ mới không chỉ bổ sung từ vựng; nó trang bị cho tâm trí một lăng kính khái niệm khác để sắp xếp thực tại.",
      },
    ],
    questions: [
      {
        question: "How do English speakers typically conceptualize time?",
        options: [
          "Along a vertical axis (up and down)",
          "Along a horizontal axis (ahead and behind)",
          "Purely in circular cycles",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'English speakers predominantly map time along a horizontal axis'.",
      },
      {
        question: "What is the modern scholarly consensus mentioned in paragraph 3?",
        options: [
          "Language completely traps what humans can think",
          "Language has zero influence on cognition",
          "Learning a second language offers an alternative conceptual lens without rigid determinism",
        ],
        correctIndex: 2,
        explanationVi: "Đoạn 3 bác bỏ thuyết quyết định cứng nhắc nhưng khẳng định ngôn ngữ thứ hai mang lại lăng kính khái niệm mới.",
      },
      {
        question: "What does 'spatialize' mean in the context of paragraph 1?",
        options: [
          "To represent an abstract concept using physical space",
          "To travel into outer space",
          "To shorten the duration of an event",
        ],
        correctIndex: 0,
        explanationVi: "'spatialize time' = biểu đạt khái niệm trừu tượng (thời gian) bằng hình ảnh không gian (trước/sau, trên/dưới).",
      },
    ],
  },
  {
    id: "story-c2-attention-economy",
    cefrLevel: "C2",
    title: "Reclaiming Deep Attention in an Algorithmic Age",
    titleVi: "Giành lại sự chú ý sâu trong kỷ nguyên thuật toán",
    topic: "Xã hội & Triết lý sống",
    imageUrl: "/stories/story-c2.jpg",
    readingMinutes: 5,
    isGenerated: false,
    paragraphs: [
      {
        en: "In an economy where human attention has become the scarcest commodity, digital platforms are engineered with extraordinary precision to reward novelty and outrage over sustained contemplation.",
        vi: "Trong một nền kinh tế mà sự chú ý của con người trở thành tài nguyên khan hiếm nhất, các nền tảng số được thiết kế với độ chính xác phi thường nhằm ưu ái sự mới lạ và phẫn nộ hơn là sự chiêm nghiệm bền bỉ.",
      },
      {
        en: "The casualty of this relentless fragmentation is not merely productivity, but the capacity to inhabit complex ideas long enough to form original insights. Deep reading and unhurried reflection require a quiet cognitive runway that constant context-switching systematically erodes.",
        vi: "Nạn nhân của sự phân mảnh không ngừng này không chỉ là năng suất, mà còn là năng lực đắm mình vào những ý tưởng phức tạp đủ lâu để hình thành góc nhìn nguyên bản. Đọc sâu và suy ngẫm thong thả đòi hỏi một đường băng nhận thức tĩnh lặng mà việc chuyển ngữ cảnh liên tục đang bào mòn từng ngày.",
      },
      {
        en: "Reclaiming agency, therefore, demands more than fleeting willpower; it calls for deliberate environmental design—carving out sanctuaries of uninterrupted time where curiosity can unfold at a human pace.",
        vi: "Vì thế, giành lại quyền tự chủ đòi hỏi nhiều hơn ý chí nhất thời; nó đòi hỏi thiết kế môi trường có chủ đích — tạo ra những khoảng lặng không bị gián đoạn để trí tò mò được nở rộ theo nhịp độ tự nhiên của con người.",
      },
    ],
    questions: [
      {
        question: "What does the author identify as the deeper casualty of fragmented attention?",
        options: [
          "Slower internet speeds",
          "The capacity to dwell on complex ideas and form original insights",
          "Higher subscription costs",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 2: 'the capacity to inhabit complex ideas long enough to form original insights'.",
      },
      {
        question: "What does the author recommend to reclaim cognitive agency?",
        options: [
          "Relying purely on momentary willpower",
          "Deliberate environmental design that protects uninterrupted time",
          "Quitting all digital technology forever",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn 3: 'calls for deliberate environmental design—carving out sanctuaries of uninterrupted time'.",
      },
      {
        question: "What is the tone of the passage?",
        options: [
          "Reflective and analytical",
          "Humorous and sarcastic",
          "Indifferent and casual",
        ],
        correctIndex: 0,
        explanationVi: "Giọng văn mang tính phân tích sâu sắc và chiêm nghiệm ('reflective and analytical').",
      },
    ],
  },
];
