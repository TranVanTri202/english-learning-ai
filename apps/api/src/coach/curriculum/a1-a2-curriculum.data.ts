import type { CefrLevel } from "@prisma/client";
import type {
  CoachSkill,
  CompetencyTier,
  CurriculumTrackType,
} from "../engine/coach-policy.config";
import type {
  CurriculumCompetencyDef,
  CurriculumConceptDef,
} from "../engine/curriculum-dag";

export interface CommonVietnameseMistake {
  wrongEn: string;
  rightEn: string;
  whyVi: string;
}

export interface ConceptExample {
  en: string;
  vi: string;
}

export interface CuratedConceptSpec extends CurriculumConceptDef {
  isPreA1Bridge: boolean;
  explanationVi: string;
  commonMistakes: CommonVietnameseMistake[];
  examples: ConceptExample[];
  contentVersion: string;
}

export interface CuratedCompetencySpec extends CurriculumCompetencyDef {
  /** Vietnamese learner-focused coaching guide for this Can-Do statement */
  teachingNotesVi: string;
  realWorldScenariosVi: string[];
  contentVersion: string;
}

export const COACH_CURRICULUM_A1_A2_META = {
  code: "cefr-core",
  version: "v1.0.0",
  trackType: "CEFR_CORE" as CurriculumTrackType,
  titleEn: "Luma CEFR Core Foundation (PRE_A1 Bridge + A1–A2)",
  titleVi: "Khung Giáo Trình Lõi Tham Chiếu CEFR (Nền PRE_A1 + A1–A2)",
  descriptionVi:
    "Giáo trình cốt lõi theo năng lực Can-Do tham chiếu CEFR cho người Việt học tiếng Anh từ mất gốc đến tiền trung cấp A2, phủ đủ 5 kỹ năng.",
  isActive: true,
};

/**
 * 22 Atomic Concepts (4 PRE_A1 bridge + 8 A1 core + 10 A2 core).
 * Distinct from Competencies (Can-Do Statements) and linked via N-N mapping.
 */
export const CURATED_CONCEPTS_A1_A2: CuratedConceptSpec[] = [
  // --- PRE_A1 BRIDGE (4 concepts) ---
  {
    code: "concept:pre-a1-subject-svo",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: true,
    titleEn: "Subject Pronouns & Basic S-V-O Word Order",
    titleVi: "Đại từ nhân xưng & trật tự câu cơ bản S–V–O",
    explanationVi:
      "Một câu tiếng Anh hoàn chỉnh luôn cần chủ ngữ (I, you, he, she, it, we, they) đứng trước động từ và tân ngữ. Khác với tiếng Việt có thể lược bỏ chủ ngữ khi nói nhanh, tiếng Anh gần như luôn bắt buộc ghi rõ chủ ngữ.",
    commonMistakes: [
      {
        wrongEn: "Like coffee very much.",
        rightEn: "I like coffee very much.",
        whyVi: "Tiếng Việt hay nói 'Thích cà phê lắm' nhưng tiếng Anh bắt buộc có chủ ngữ 'I'.",
      },
      {
        wrongEn: "Me work in Hanoi.",
        rightEn: "I work in Hanoi.",
        whyVi: "Dùng đại từ chủ ngữ 'I', không dùng đại từ tân ngữ 'me' ở đầu câu.",
      },
    ],
    examples: [
      { en: "She teaches English at a primary school.", vi: "Cô ấy dạy tiếng Anh ở một trường tiểu học." },
      { en: "We drink green tea every morning.", vi: "Chúng tôi uống trà xanh mỗi sáng." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:pre-a1-be-present",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: true,
    titleEn: "Verb 'To Be' (am / is / are) with Nouns & Adjectives",
    titleVi: "Động từ 'to be' (am / is / are) với danh từ & tính từ",
    explanationVi:
      "Dùng 'am' với I; 'is' với he/she/it và danh từ số ít; 'are' với you/we/they và danh từ số nhiều. Khi mô tả đặc điểm bằng tính từ (tired, busy, friendly), tiếng Anh bắt buộc có động từ 'to be' nối giữa chủ ngữ và tính từ.",
    commonMistakes: [
      {
        wrongEn: "My manager very friendly.",
        rightEn: "My manager is very friendly.",
        whyVi: "Tiếng Việt nói 'Quản lý tôi rất thân thiện' không cần 'là', nhưng tiếng Anh bắt buộc có 'is' trước tính từ.",
      },
      {
        wrongEn: "I am work as an accountant.",
        rightEn: "I work as an accountant. / I am an accountant.",
        whyVi: "Không đặt 'am' trước động từ thường nguyên mẫu 'work'.",
      },
    ],
    examples: [
      { en: "I am a software tester from Da Nang.", vi: "Tôi là nhân viên kiểm thử phần mềm đến từ Đà Nẵng." },
      { en: "Are they ready for the meeting?", vi: "Họ đã sẵn sàng cho cuộc họp chưa?" },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:pre-a1-articles-a-an-plural",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: true,
    titleEn: "Indefinite Articles (a / an) & Regular Plurals (-s / -es)",
    titleVi: "Mạo từ 'a / an' (theo âm) & danh từ số nhiều (-s / -es)",
    explanationVi:
      "Danh từ đếm được số ít phải có mạo từ đứng trước: dùng 'an' trước âm nguyên âm (an apple, an hour, an engineer) và 'a' trước âm phụ âm (a book, a university). Khi có từ 2 trở lên, thêm -s/-es vào danh từ.",
    commonMistakes: [
      {
        wrongEn: "She is a engineer.",
        rightEn: "She is an engineer.",
        whyVi: "'engineer' bắt đầu bằng âm nguyên âm /e/, nên bắt buộc dùng 'an'.",
      },
      {
        wrongEn: "I have two sister.",
        rightEn: "I have two sisters.",
        whyVi: "Tiếng Việt không biến đổi hình thức danh từ số nhiều, nhưng tiếng Anh bắt buộc thêm '-s' sau 'two'.",
      },
    ],
    examples: [
      { en: "Wait half an hour before the bus arrives.", vi: "Chờ nửa tiếng trước khi xe buýt tới." },
      { en: "There are three laptops on the desk.", vi: "Có ba chiếc máy tính xách tay trên bàn." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:pre-a1-numbers-time-prices",
    cefrLevel: "A1",
    domain: "VOCAB_FUNCTION",
    isPreA1Bridge: true,
    titleEn: "Numbers, Clock Time, Days, Months, Ordinal Dates & Basic Prices",
    titleVi: "Số đếm, giờ giấc, thứ ngày tháng, số thứ tự (1st/2nd/3rd) & giá tiền cơ bản",
    explanationVi:
      "Phân biệt rõ nhóm đuôi -teen (13–19, nhấn trọng âm cuối: fifTEEN) và -ty (30–90, nhấn trọng âm đầu: FIFty). Nắm 12 tháng trong năm, ngày dương lịch dùng số thứ tự (on May 1st / on the twenty-first of June) và cách đọc giờ/giá tiền.",
    commonMistakes: [
      {
        wrongEn: "It costs fifty thousand dong, wait—fifteen!",
        rightEn: "FIFty (50) vs fifTEEN (15)",
        whyVi: "Người Việt dễ nghe nhầm 15 và 50 vì không chú ý trọng âm và âm /n/ cuối.",
      },
      {
        wrongEn: "My birthday is in May 3.",
        rightEn: "My birthday is on May 3rd (the third of May).",
        whyVi: "Ngày cụ thể kèm tháng luôn dùng giới từ 'on' và đọc theo số thứ tự (third).",
      },
    ],
    examples: [
      { en: "The class starts at eight fifteen on Tuesday, October 14th.", vi: "Lớp học bắt đầu lúc 8 giờ 15 vào thứ Ba ngày 14 tháng 10." },
      { en: "Two iced coffees are six dollars fifty.", vi: "Hai ly cà phê đá có giá 6 đô la 50 xu." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-home-neighborhood-vocab",
    cefrLevel: "A1",
    domain: "VOCAB_FUNCTION",
    isPreA1Bridge: false,
    titleEn: "Home, Rooms, Rent & Neighborhood Facilities",
    titleVi: "Nhà ở, phòng ốc, nội thất cơ bản & tiện ích khu phố",
    explanationVi:
      "Từ vựng thiết yếu mô tả nơi sống ở A1: apartment, bedroom, balcony, kitchen, landlord, rent, noisy/quiet neighborhood, walking distance, next to / across from.",
    commonMistakes: [
      {
        wrongEn: "My room has big window and near bus stop.",
        rightEn: "My room has a big window, and my apartment is near a bus stop.",
        whyVi: "Không nối trực tiếp tính từ/giới từ 'near' sau động từ 'has'; cần tách vế có động từ 'is near'.",
      },
    ],
    examples: [
      { en: "Our apartment has two sunny bedrooms and a small balcony.", vi: "Căn hộ của chúng tôi có hai phòng ngủ đầy nắng và một ban công nhỏ." },
      { en: "The neighborhood is quiet, and there is a park within walking distance.", vi: "Khu phố rất yên tĩnh và có một công viên trong khoảng đi bộ được." },
    ],
    contentVersion: "v1.0.0",
  },

  // --- A1 CORE CONCEPTS (8 concepts) ---
  {
    code: "concept:a1-present-simple-3sg",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Present Simple (3rd Person -s/-es & do/does)",
    titleVi: "Hiện tại đơn: ngôi thứ 3 số ít (-s/-es) & trợ động từ do/does",
    explanationVi:
      "Dùng Hiện tại đơn cho thói quen, lịch trình và sự thật hiển nhiên. Với chủ ngữ he/she/it hoặc 1 người/vật, động từ khẳng định thêm -s/-es (goes, watches, studies). Trong câu phủ định và câu hỏi dùng 'does/doesn't' và đưa động từ chính về nguyên mẫu.",
    commonMistakes: [
      {
        wrongEn: "He go to work by motorbike.",
        rightEn: "He goes to work by motorbike.",
        whyVi: "Chủ ngữ ngôi thứ 3 số ít 'He' cần chia 'goes'.",
      },
      {
        wrongEn: "Does she likes tea?",
        rightEn: "Does she like tea?",
        whyVi: "Đã có trợ động từ 'Does' thì động từ chính 'like' giữ nguyên mẫu, không thêm '-s'.",
      },
    ],
    examples: [
      { en: "My sister opens her bakery at six every day.", vi: "Chị tôi mở tiệm bánh lúc 6 giờ mỗi ngày." },
      { en: "He doesn't watch television on weekdays.", vi: "Anh ấy không xem TV vào các ngày trong tuần." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-wh-questions",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Wh- Questions (What, Where, When, How much, How often)",
    titleVi: "Câu hỏi Wh- cơ bản & đảo trợ động từ",
    explanationVi:
      "Cấu trúc chuẩn: Từ để hỏi + do/does/am/is/are + Chủ ngữ + (Động từ nguyên mẫu). Luôn đặt từ để hỏi ở đầu câu, không giữ nguyên trật tự câu khẳng định như trong tiếng Việt.",
    commonMistakes: [
      {
        wrongEn: "Where you live?",
        rightEn: "Where do you live?",
        whyVi: "Thiếu trợ động từ 'do' trước chủ ngữ 'you'.",
      },
      {
        wrongEn: "How much this shirt?",
        rightEn: "How much is this shirt?",
        whyVi: "Thiếu động từ 'to be' ('is') trong câu hỏi giá.",
      },
    ],
    examples: [
      { en: "How often do you visit your grandparents?", vi: "Bạn thăm ông bà thường xuyên cỡ nào?" },
      { en: "What time does the pharmacy close?", vi: "Hiệu thuốc đóng cửa lúc mấy giờ?" },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-prepositions-place-time",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Prepositions of Time & Place (at / on / in)",
    titleVi: "Giới từ chỉ thời gian & địa điểm (at / on / in)",
    explanationVi:
      "Thời gian: 'at' cho giờ chính xác (at 7:30, at noon); 'on' cho thứ và ngày cụ thể (on Monday, on May 5th); 'in' cho buổi trong ngày, tháng, năm (in the morning, in July). Nơi chốn: 'at' cho điểm cụ thể, 'on' cho bề mặt/tầng, 'in' cho không gian kín/thành phố.",
    commonMistakes: [
      {
        wrongEn: "I have a meeting in Monday.",
        rightEn: "I have a meeting on Monday.",
        whyVi: "Thứ trong tuần luôn đi với 'on', không dùng 'in'.",
      },
      {
        wrongEn: "Let's meet on 7 p.m.",
        rightEn: "Let's meet at 7 p.m.",
        whyVi: "Giờ cụ thể luôn đi với 'at'.",
      },
    ],
    examples: [
      { en: "The train leaves at nine o'clock on Sunday morning.", vi: "Chuyến tàu rời đi lúc 9 giờ sáng Chủ nhật." },
      { en: "The café is on the second floor in the main building.", vi: "Quán cà phê nằm ở tầng hai trong tòa nhà chính." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-there-is-are-quantifiers",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "There is / There are & Basic Quantifiers (some / any)",
    titleVi: "Cấu trúc 'There is / There are' & lượng từ 'some / any'",
    explanationVi:
      "Dùng 'There is' với danh từ số ít hoặc không đếm được; 'There are' với danh từ số nhiều. Không dùng 'Have a bank near here' (dịch từng chữ từ 'Có một ngân hàng'). Dùng 'some' trong câu khẳng định/lời mời và 'any' trong câu phủ định/câu hỏi.",
    commonMistakes: [
      {
        wrongEn: "Near my house have a supermarket.",
        rightEn: "There is a supermarket near my house.",
        whyVi: "Lỗi dịch sát nghĩa từ tiếng Việt 'có' sang 'have'. Phải dùng 'There is / There are'.",
      },
    ],
    examples: [
      { en: "There is a pharmacy across from the bus stop.", vi: "Có một hiệu thuốc đối diện trạm xe buýt." },
      { en: "Are there any empty seats near the window?", vi: "Còn chỗ trống nào gần cửa sổ không?" },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-can-ability-request",
    cefrLevel: "A1",
    domain: "PRAGMATICS",
    isPreA1Bridge: false,
    titleEn: "Can / Could & Polite Ordering ('I'd like...')",
    titleVi: "Diễn đạt khả năng & yêu cầu lịch sự (Can I / I'd like)",
    explanationVi:
      "Dùng 'can + V nguyên mẫu' để nói khả năng (I can swim) hoặc hỏi xin lịch sự (Can I have a menu, please?). Khi gọi món, 'I'd like...' lịch sự và tự nhiên hơn nhiều so với 'I want...'.",
    commonMistakes: [
      {
        wrongEn: "I want a black coffee.",
        rightEn: "I'd like a black coffee, please. / Can I have a black coffee, please?",
        whyVi: "'I want' nghe hơi thẳng thừng với nhân viên phục vụ; hãy dùng 'I'd like' hoặc 'Can I have...'.",
      },
      {
        wrongEn: "She can to speak English.",
        rightEn: "She can speak English.",
        whyVi: "Sau động từ khuyết thiếu 'can' luôn là động từ nguyên mẫu không 'to'.",
      },
    ],
    examples: [
      { en: "I'd like a bowl of chicken noodle soup and iced tea, please.", vi: "Cho tôi một tô phở gà và trà đá nhé." },
      { en: "Could you repeat the address slowly, please?", vi: "Bạn có thể nhắc lại địa chỉ chậm hơn giúp tôi không?" },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-present-continuous",
    cefrLevel: "A1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Present Continuous (am/is/are + V-ing)",
    titleVi: "Hiện tại tiếp diễn diễn tả hành động đang diễn ra",
    explanationVi:
      "Dùng 'am/is/are + V-ing' cho việc đang xảy ra ngay lúc nói (now, right now, at the moment) hoặc trạng thái tạm thời trong tuần này.",
    commonMistakes: [
      {
        wrongEn: "I waiting for the taxi now.",
        rightEn: "I am waiting for the taxi now.",
        whyVi: "Quên động từ 'to be' ('am/is/are') trước V-ing.",
      },
    ],
    examples: [
      { en: "We are sitting in a small café near the lake.", vi: "Chúng tôi đang ngồi trong một quán cà phê nhỏ gần hồ." },
      { en: "She is preparing dinner in the kitchen right now.", vi: "Cô ấy đang nấu bữa tối trong bếp ngay lúc này." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-daily-vocab-food-travel",
    cefrLevel: "A1",
    domain: "VOCAB_FUNCTION",
    isPreA1Bridge: false,
    titleEn: "Core Everyday Vocabulary (Food, Places, Family & Directions)",
    titleVi: "Từ vựng đời sống thiết yếu (Đồ ăn, Địa điểm, Chỉ đường)",
    explanationVi:
      "Nhóm từ & cụm từ tần suất cao ở A1: gọi món (menu, bill, less sugar, takeaway), chỉ đường (turn left, go straight, next to, opposite), và đời sống gia đình/công việc.",
    commonMistakes: [
      {
        wrongEn: "Go straight ahead and turn to left.",
        rightEn: "Go straight ahead and turn left.",
        whyVi: "'turn left / turn right' không cần giới từ 'to'.",
      },
    ],
    examples: [
      { en: "Go straight for two blocks and turn right at the traffic light.", vi: "Đi thẳng hai dãy nhà rồi rẽ phải ở đèn giao thông." },
      { en: "Can I get this sandwich to go with less chili?", vi: "Tôi lấy bánh mì này mang đi và ít ớt được không?" },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a1-connectors-and-but-because",
    cefrLevel: "A1",
    domain: "DISCOURSE",
    isPreA1Bridge: false,
    titleEn: "Basic Sentence Connectors (and, but, because, so)",
    titleVi: "Từ nối câu cơ bản (and, but, because, so)",
    explanationVi:
      "Dùng 'and' (thêm ý), 'but' (tương phản), 'because' (nêu lý do), 'so' (nêu kết quả). Quan trọng: KHÔNG dùng đồng thời cả 'Because' và 'so' trong cùng một câu ghép.",
    commonMistakes: [
      {
        wrongEn: "Because it rains, so I stay home.",
        rightEn: "Because it is raining, I am staying home. / It is raining, so I am staying home.",
        whyVi: "Tiếng Việt nói 'Vì... nên...' nhưng tiếng Anh chỉ chọn MỘT trong hai: 'because' hoặc 'so'.",
      },
    ],
    examples: [
      { en: "I like jogging in the park because the air is fresh.", vi: "Tôi thích chạy bộ ở công viên vì không khí trong lành." },
      { en: "The café is small, but the coffee tastes great.", vi: "Quán cà phê nhỏ nhưng cà phê rất ngon." },
    ],
    contentVersion: "v1.0.0",
  },

  // --- A2 CORE CONCEPTS (10 concepts) ---
  {
    code: "concept:a2-past-simple-regular-irregular",
    cefrLevel: "A2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Past Simple (Regular -ed, Irregular V2 & did/didn't)",
    titleVi: "Quá khứ đơn (V-ed, động từ bất quy tắc & did/didn't)",
    explanationVi:
      "Dùng Quá khứ đơn cho sự việc đã xảy ra và kết thúc tại thời điểm xác định trong quá khứ (yesterday, last week, two days ago, in 2023). Trong câu phủ định/nghi vấn dùng 'did/didn't + V nguyên mẫu'.",
    commonMistakes: [
      {
        wrongEn: "Yesterday I go to Hue and eat bun bo.",
        rightEn: "Yesterday I went to Hue and ate bun bo.",
        whyVi: "Tiếng Việt chỉ cần thêm 'hôm qua', nhưng tiếng Anh bắt buộc chia động từ quá khứ 'went / ate'.",
      },
      {
        wrongEn: "Did you went to the workshop?",
        rightEn: "Did you go to the workshop?",
        whyVi: "Đã dùng 'Did' thì động từ chính 'go' phải trở về nguyên mẫu.",
      },
    ],
    examples: [
      { en: "Last weekend we visited a flower village and took dozens of photos.", vi: "Cuối tuần trước chúng tôi thăm làng hoa và chụp hàng chục tấm ảnh." },
      { en: "She didn't catch the early ferry because of heavy traffic.", vi: "Cô ấy không kịp bắt chuyến phà sớm vì kẹt xe." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-future-going-to-will",
    cefrLevel: "A2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Future Plans ('be going to') vs Instant Decisions & Promises ('will')",
    titleVi: "Tương lai gần ('be going to') & dự định/hứa hẹn ('will')",
    explanationVi:
      "Dùng 'am/is/are + going to + V' cho kế hoạch đã dự định sẵn từ trước. Dùng 'will + V' cho quyết định nảy ra ngay lúc nói, lời hứa hoặc đề nghị giúp đỡ.",
    commonMistakes: [
      {
        wrongEn: "I going to visit my uncle next month.",
        rightEn: "I am going to visit my uncle next month.",
        whyVi: "Thiếu động từ 'to be' ('am') trong cấu trúc 'be going to'.",
      },
    ],
    examples: [
      { en: "We are going to renovate the balcony this Saturday.", vi: "Chúng tôi dự định sửa lại ban công vào thứ Bảy này." },
      { en: "Don't worry, I will email you the updated invoice tonight.", vi: "Đừng lo, tối nay tôi sẽ gửi email hóa đơn cập nhật cho bạn." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-comparatives-superlatives",
    cefrLevel: "A2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Comparatives & Superlatives (-er/more, -est/most, irregulars)",
    titleVi: "So sánh hơn & so sánh nhất (tính từ ngắn, dài & bất quy tắc)",
    explanationVi:
      "Tính từ ngắn thêm '-er than' / 'the -est' (cheaper than, the fastest). Tính từ dài dùng 'more ... than' / 'the most ...' (more convenient than, the most reliable). Nhớ dạng bất quy tắc: good → better → the best; bad → worse → the worst.",
    commonMistakes: [
      {
        wrongEn: "This laptop is more cheaper than that one.",
        rightEn: "This laptop is cheaper than that one.",
        whyVi: "Không dùng kép cả 'more' và '-er' cho cùng một tính từ.",
      },
    ],
    examples: [
      { en: "Taking the train is more comfortable than riding a night bus.", vi: "Đi tàu hỏa thoải mái hơn đi xe khách đêm." },
      { en: "That guesthouse has the cleanest rooms in town.", vi: "Nhà khách đó có những căn phòng sạch nhất thị trấn." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-present-perfect-experience",
    cefrLevel: "A2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Present Perfect for Life Experiences & Recent Results (have/has + V3)",
    titleVi: "Hiện tại hoàn thành nói trải nghiệm & kết quả gần đây",
    explanationVi:
      "Dùng 'have/has + V3/ed' để nói trải nghiệm không nêu thời điểm cụ thể (ever, never) hoặc việc vừa hoàn thành còn liên quan hiện tại (already, yet, just). Nếu nêu thời gian cụ thể đã kết thúc (yesterday, in 2022), quay lại dùng Quá khứ đơn.",
    commonMistakes: [
      {
        wrongEn: "I have visited Hoi An last year.",
        rightEn: "I visited Hoi An last year. / I have visited Hoi An twice.",
        whyVi: "Có mốc thời gian cụ thể đã kết thúc 'last year' nên phải dùng Quá khứ đơn, không dùng Hiện tại hoàn thành.",
      },
    ],
    examples: [
      { en: "Have you ever tried kayaking in Ha Long Bay?", vi: "Bạn đã bao giờ thử chèo thuyền kayak ở vịnh Hạ Long chưa?" },
      { en: "I have already booked the clinic appointment for Friday.", vi: "Tôi đã đặt lịch khám ở phòng khám cho thứ Sáu rồi." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-modals-obligation-advice",
    cefrLevel: "A2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Modals for Advice & Obligation (should, must, have to)",
    titleVi: "Lời khuyên & nghĩa vụ/quy định (should, must, have to)",
    explanationVi:
      "Dùng 'should / shouldn't + V' để đưa lời khuyên nhẹ nhàng. Dùng 'have to / must' cho việc bắt buộc. Chú ý phủ định khác nghĩa: 'mustn't' = cấm làm, còn 'don't have to' = không cần thiết phải làm.",
    commonMistakes: [
      {
        wrongEn: "You mustn't bring your own towel; the hotel gives free towels.",
        rightEn: "You don't have to bring your own towel; the hotel provides free towels.",
        whyVi: "'mustn't' nghĩa là bị cấm; khi muốn nói 'không cần mang' phải dùng 'don't have to'.",
      },
    ],
    examples: [
      { en: "You should drink warm water and rest your voice today.", vi: "Hôm nay bạn nên uống nước ấm và giữ giọng nhé." },
      { en: "Passengers have to show their boarding pass at the gate.", vi: "Hành khách phải xuất trình thẻ lên máy bay tại cửa ra." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-countable-much-many-lot",
    cefrLevel: "A2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Countable vs Uncountable Nouns & Quantifiers (much, many, a lot of, a few, a little)",
    titleVi: "Danh từ đếm được / không đếm được & lượng từ A2",
    explanationVi:
      "Danh từ không đếm được (information, advice, luggage, traffic, equipment) KHÔNG thêm '-s' và đi với động từ số ít, dùng 'much / a little'. Danh từ đếm được số nhiều dùng 'many / a few'. 'A lot of' dùng được cho cả hai.",
    commonMistakes: [
      {
        wrongEn: "Thank you for many useful advices and informations.",
        rightEn: "Thank you for a lot of useful advice and information.",
        whyVi: "'advice' và 'information' không đếm được trong tiếng Anh, không thêm '-s' và không dùng với 'many'.",
      },
    ],
    examples: [
      { en: "We only have a little time before the workshop begins.", vi: "Chúng ta chỉ còn một chút thời gian trước khi hội thảo bắt đầu." },
      { en: "A few colleagues are joining the lunch by the river.", vi: "Một vài đồng nghiệp sẽ tham gia bữa trưa bên sông." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-polite-requests-appointments",
    cefrLevel: "A2",
    domain: "PRAGMATICS",
    isPreA1Bridge: false,
    titleEn: "Polite Rescheduling, Complaints & Service Requests",
    titleVi: "Cách nói lịch sự khi đặt/đổi lịch hẹn & xử lý dịch vụ",
    explanationVi:
      "Sử dụng các mẫu câu mềm mỏng, lịch sự: 'Could we move our meeting to...?', 'Would it be possible to exchange this item?', 'I'm afraid I can't make it on Thursday.'",
    commonMistakes: [
      {
        wrongEn: "Change my appointment to Friday.",
        rightEn: "Could we reschedule my appointment to Friday, please?",
        whyVi: "Câu mệnh lệnh trực tiếp nghe thiếu lịch sự trong môi trường dịch vụ và công sở.",
      },
    ],
    examples: [
      { en: "I'm sorry for the short notice, but could we move our call to 3 p.m.?", vi: "Xin lỗi vì báo gấp, nhưng mình dời cuộc gọi sang 3 giờ chiều được không?" },
      { en: "Would it be possible to exchange this jacket for a larger size?", vi: "Tôi có thể đổi chiếc áo khoác này sang cỡ lớn hơn được không?" },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-first-conditional",
    cefrLevel: "A2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "First Conditional (If + Present Simple, will + V)",
    titleVi: "Câu điều kiện loại 1 cho tình huống thực tế ở tương lai",
    explanationVi:
      "Diễn tả điều kiện có thật ở hiện tại/tương lai: mệnh đề 'If' chia Hiện tại đơn (KHÔNG dùng 'will' ngay sau 'If'), mệnh đề kết quả dùng 'will / can / should + V'.",
    commonMistakes: [
      {
        wrongEn: "If it will rain tomorrow, we will cancel the picnic.",
        rightEn: "If it rains tomorrow, we will cancel the picnic.",
        whyVi: "Không đặt 'will' trong mệnh đề chứa 'If'; phải chia Hiện tại đơn 'rains'.",
      },
    ],
    examples: [
      { en: "If you book the tickets early, you will save thirty percent.", vi: "Nếu bạn đặt vé sớm, bạn sẽ tiết kiệm được 30%." },
      { en: "We will eat indoors if the wind gets too strong.", vi: "Chúng ta sẽ ăn trong nhà nếu gió thổi quá mạnh." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-workplace-service-vocab",
    cefrLevel: "A2",
    domain: "VOCAB_FUNCTION",
    isPreA1Bridge: false,
    titleEn: "Everyday Workplace, Travel, Health & Customer Service Vocabulary",
    titleVi: "Từ vựng thực tế A2: công sở, du lịch, sức khỏe & dịch vụ",
    explanationVi:
      "Vốn từ vựng ứng dụng thực tế ở A2: receipt, refund, exchange, reschedule, deadline, colleague, prescription, delayed flight, direct train.",
    commonMistakes: [
      {
        wrongEn: "I want to return money for this broken charger.",
        rightEn: "I'd like a refund for this faulty charger, please.",
        whyVi: "Dùng danh từ tự nhiên 'a refund' (hoàn tiền) thay vì dịch sát 'return money'.",
      },
    ],
    examples: [
      { en: "Please keep your receipt if you need a refund or exchange.", vi: "Vui lòng giữ hóa đơn nếu bạn cần hoàn tiền hoặc đổi hàng." },
      { en: "Our flight was delayed by forty minutes due to fog.", vi: "Chuyến bay của chúng tôi bị hoãn 40 phút vì sương mù." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-health-symptoms-needs",
    cefrLevel: "A2",
    domain: "VOCAB_FUNCTION",
    isPreA1Bridge: false,
    titleEn: "Health Symptoms, Pharmacy Visits & Expressing Basic Needs",
    titleVi: "Mô tả triệu chứng sức khỏe cơ bản, mua thuốc & nêu nhu cầu thiết yếu",
    explanationVi:
      "Mẫu câu thiết yếu khi không khỏe ở A2: 'I have a sore throat / fever / headache / stomachache', 'I've felt dizzy since yesterday', 'I'm allergic to...', 'Could you recommend something for a cough?'",
    commonMistakes: [
      {
        wrongEn: "I am headache and sore throat.",
        rightEn: "I have a headache and a sore throat.",
        whyVi: "Trong tiếng Anh dùng 'have a + triệu chứng' (have a headache / fever / cold), không dùng 'am headache'.",
      },
    ],
    examples: [
      { en: "I have had a sore throat and a mild fever since last night.", vi: "Tôi bị đau họng và sốt nhẹ từ tối qua." },
      { en: "I am allergic to shellfish, so please leave out shrimp.", vi: "Tôi bị dị ứng hải sản có vỏ nên vui lòng bỏ tôm ra nhé." },
    ],
    contentVersion: "v1.0.0",
  },
  {
    code: "concept:a2-paragraph-sequencing",
    cefrLevel: "A2",
    domain: "DISCOURSE",
    isPreA1Bridge: false,
    titleEn: "Paragraph Sequencing & Contrast Linkers (First, Then, After that, Finally, However)",
    titleVi: "Từ nối trình tự & chuyển ý trong đoạn văn ngắn A2",
    explanationVi:
      "Giúp bài viết và bài kể chuyện 40–80 từ có bố cục rõ ràng thay vì nối toàn bộ bằng 'and... and...': mở đầu bằng 'First', tiếp nối bằng 'Then / After that', đối lập bằng 'However', và kết lại bằng 'Finally / Overall'.",
    commonMistakes: [
      {
        wrongEn: "We arrived at noon and we ate lunch and we rented bikes and we went home.",
        rightEn: "First, we arrived at noon and had lunch. After that, we rented bikes. Finally, we headed home before sunset.",
        whyVi: "Lặp quá nhiều 'and' khiến đoạn văn rối; hãy tách câu và dùng từ nối trình tự.",
      },
    ],
    examples: [
      { en: "First, we checked into the homestay. After that, we walked to the night market.", vi: "Đầu tiên, chúng tôi nhận phòng homestay. Sau đó, chúng tôi đi bộ ra chợ đêm." },
      { en: "The hotel was quiet. However, it was quite far from the beach.", vi: "Khách sạn rất yên tĩnh. Tuy nhiên, nó khá xa bãi biển." },
    ],
    contentVersion: "v1.0.0",
  },
];

/**
 * 24 Curated CEFR Can-Do Competencies (12 A1 + 12 A2) covering all 5 skills.
 * Strictly acyclic DAG; ZERO non-speaking competencies depend on voice-only speaking.
 */
export const CURATED_COMPETENCIES_A1_A2: CuratedCompetencySpec[] = [
  // ===================== A1 (12 COMPETENCIES) =====================
  {
    code: "cefr:a1-gv-be-intro",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Use subject pronouns, 'to be', and 'a/an' accurately to state identity, jobs, and basic traits.",
    canDoVi: "Dùng đúng đại từ chủ ngữ, động từ 'to be' và mạo từ 'a/an' để giới thiệu tên, nghề nghiệp và đặc điểm cơ bản.",
    conceptCodes: [
      { code: "concept:pre-a1-subject-svo", weight: 1.0 },
      { code: "concept:pre-a1-be-present", weight: 1.0 },
      { code: "concept:pre-a1-articles-a-an-plural", weight: 0.9 },
    ],
    prerequisiteCodes: [],
    orderIndex: 1,
    teachingNotesVi: "Trọng tâm xóa lỗi mất gốc phổ biến nhất của người Việt: thiếu 'to be' trước tính từ và thiếu 'a/an' trước danh từ nghề nghiệp.",
    realWorldScenariosVi: ["Giới thiệu bản thân trong lớp học/công ty", "Mô tả đồng nghiệp hoặc thành viên gia đình"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-gv-present-routine",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Use Present Simple (-s/-es, do/does) and time prepositions (at/on/in) to describe daily routines.",
    canDoVi: "Chia đúng Hiện tại đơn (-s/-es, do/does) và giới từ thời gian (at/on/in) để mô tả thói quen, lịch sinh hoạt hằng ngày.",
    conceptCodes: [
      { code: "concept:a1-present-simple-3sg", weight: 1.0 },
      { code: "concept:a1-wh-questions", weight: 0.8 },
      { code: "concept:a1-prepositions-place-time", weight: 0.9 },
    ],
    prerequisiteCodes: ["cefr:a1-gv-be-intro"],
    orderIndex: 2,
    teachingNotesVi: "Luyện phản xạ chia '-s/-es' với ngôi thứ 3 số ít và giữ động từ nguyên mẫu sau 'do/does'.",
    realWorldScenariosVi: ["Kể lịch làm việc trong tuần", "Hỏi giờ mở cửa hàng/phòng khám"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-gv-there-can-requests",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "grammarVocab",
    tier: "CORE",
    canDoEn: "Use 'There is/are', 'some/any', and 'can / would like' for shopping, places, and polite requests.",
    canDoVi: "Dùng 'There is/are', 'some/any' và 'can / would like' để hỏi địa điểm, mua sắm và yêu cầu lịch sự.",
    conceptCodes: [
      { code: "concept:a1-there-is-are-quantifiers", weight: 1.0 },
      { code: "concept:a1-can-ability-request", weight: 1.0 },
      { code: "concept:a1-daily-vocab-food-travel", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-gv-be-intro"],
    orderIndex: 3,
    teachingNotesVi: "Sửa triệt để lỗi dùng 'have' thay cho 'there is/are' và thay 'I want' bằng 'I'd like / Can I have'.",
    realWorldScenariosVi: ["Gọi món tại quán ăn/quán cà phê", "Hỏi tiện ích xung quanh khách sạn"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-li-personal-numbers",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "listening",
    tier: "CRITICAL",
    canDoEn: "Understand slow, clear spoken personal details including names, clock times, days, and prices.",
    canDoVi: "Nghe hiểu thông tin cá nhân cơ bản (tên, giờ giấc, thứ ngày, giá tiền) khi được nói chậm và rõ.",
    conceptCodes: [
      { code: "concept:pre-a1-numbers-time-prices", weight: 1.0 },
      { code: "concept:pre-a1-be-present", weight: 0.7 },
    ],
    prerequisiteCodes: ["cefr:a1-gv-be-intro"],
    orderIndex: 4,
    teachingNotesVi: "Tập trung phân biệt cặp số dễ nhầm (-teen vs -ty) và bắt nhanh giờ/giá trong hội thoại ngắn.",
    realWorldScenariosVi: ["Nghe giờ tàu/lớp học", "Nghe tổng tiền khi thanh toán"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-li-cafe-directions",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "listening",
    tier: "CORE",
    canDoEn: "Follow short, everyday conversations about ordering food/drinks and simple street directions.",
    canDoVi: "Nghe hiểu hội thoại đời sống ngắn về gọi đồ ăn/thức uống và chỉ đường cơ bản.",
    conceptCodes: [
      { code: "concept:a1-can-ability-request", weight: 0.9 },
      { code: "concept:a1-daily-vocab-food-travel", weight: 1.0 },
      { code: "concept:a1-prepositions-place-time", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-li-personal-numbers", "cefr:a1-gv-there-can-requests"],
    orderIndex: 5,
    teachingNotesVi: "Rèn nghe từ khóa chỉ hướng (straight, left, right, opposite) và tùy chọn món ăn (hot/iced, less sugar).",
    realWorldScenariosVi: ["Nghe nhân viên quán hỏi kích cỡ đồ uống", "Nghe người bản xứ chỉ đường đến trạm xe buýt"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-rd-signs-schedules",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Understand familiar words and key facts on everyday signs, menus, timetables, and short notes.",
    canDoVi: "Đọc hiểu thông tin chính trên biển báo, thực đơn, lịch trình và ghi chú ngắn quen thuộc.",
    conceptCodes: [
      { code: "concept:pre-a1-numbers-time-prices", weight: 0.9 },
      { code: "concept:a1-prepositions-place-time", weight: 0.9 },
      { code: "concept:a1-daily-vocab-food-travel", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-gv-be-intro"],
    orderIndex: 6,
    teachingNotesVi: "Luyện kỹ năng quét nhanh (scanning) tìm giờ mở cửa, giá tiền và điều kiện đơn giản.",
    realWorldScenariosVi: ["Đọc bảng giờ mở cửa siêu thị/bảo tàng", "Đọc thực đơn combo trưa"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-rd-daily-profile",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Read short, simple paragraphs (60–90 words) about people's family, jobs, and daily routines.",
    canDoVi: "Đọc hiểu đoạn văn ngắn (60–90 từ) về gia đình, nghề nghiệp và sinh hoạt hằng ngày.",
    conceptCodes: [
      { code: "concept:a1-present-simple-3sg", weight: 1.0 },
      { code: "concept:a1-connectors-and-but-because", weight: 0.9 },
    ],
    prerequisiteCodes: ["cefr:a1-rd-signs-schedules", "cefr:a1-gv-present-routine"],
    orderIndex: 7,
    teachingNotesVi: "Luyện đọc hiểu quan hệ nguyên nhân–kết quả (because/so) và đối chiếu chi tiết trong đoạn ngắn.",
    realWorldScenariosVi: ["Đọc bài giới thiệu thành viên mới trong nhóm", "Đọc mô tả một ngày làm việc"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-rd-home-neighborhood",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Understand short housing listings, room descriptions, and neighborhood guides to identify key living details.",
    canDoVi: "Đọc hiểu tin cho thuê phòng/căn hộ ngắn và mô tả khu phố để nắm thông tin phòng ốc, giá thuê và tiện ích xung quanh.",
    conceptCodes: [
      { code: "concept:a1-home-neighborhood-vocab", weight: 1.0 },
      { code: "concept:a1-there-is-are-quantifiers", weight: 0.9 },
      { code: "concept:pre-a1-numbers-time-prices", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-rd-signs-schedules", "cefr:a1-gv-there-can-requests"],
    orderIndex: 8,
    teachingNotesVi: "Bổ sung chủ điểm Nhà ở & môi trường xung quanh (A1 Can-Do): đọc giá thuê, số phòng, tiện ích đi kèm và khoảng cách.",
    realWorldScenariosVi: ["Đọc tin cho thuê căn hộ/phòng trọ", "Đọc mô tả homestay và tiện ích gần đó"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-wr-self-intro-note",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "writing",
    tier: "CRITICAL",
    canDoEn: "Write 3–4 simple connected sentences introducing yourself, your job/studies, and daily routine.",
    canDoVi: "Viết 3–4 câu hoàn chỉnh có nối ý (and/but/because) để giới thiệu bản thân, công việc và thói quen.",
    conceptCodes: [
      { code: "concept:pre-a1-be-present", weight: 0.9 },
      { code: "concept:a1-present-simple-3sg", weight: 1.0 },
      { code: "concept:a1-connectors-and-but-because", weight: 1.0 },
    ],
    prerequisiteCodes: ["cefr:a1-gv-present-routine"],
    orderIndex: 8,
    teachingNotesVi: "Kiểm tra đủ chủ ngữ + động từ, không dùng kép 'because... so...', độ dài tối thiểu 15 từ theo rubric A1.",
    realWorldScenariosVi: ["Viết phần giới thiệu bản thân trong nhóm học tiếng Anh", "Điền hồ sơ giới thiệu ngắn"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-wr-short-message",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "writing",
    tier: "CORE",
    canDoEn: "Write a short message or chat note to invite a friend, confirm time/place, or make a simple request.",
    canDoVi: "Viết tin nhắn ngắn mời bạn đi ăn/uống, xác nhận giờ và địa điểm hoặc nhờ một việc đơn giản.",
    conceptCodes: [
      { code: "concept:a1-prepositions-place-time", weight: 1.0 },
      { code: "concept:a1-can-ability-request", weight: 0.9 },
      { code: "concept:a1-wh-questions", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-wr-self-intro-note"],
    orderIndex: 9,
    teachingNotesVi: "Chấp nhận nhiều cách diễn đạt lịch sự tự nhiên; chú ý dùng đúng at/on/in cho giờ và ngày.",
    realWorldScenariosVi: ["Nhắn tin rủ đồng nghiệp ăn trưa", "Nhắn tin đặt bàn cho 2 người"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-wr-hobby-postcard",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "writing",
    tier: "OPTIONAL",
    canDoEn: "Write a brief postcard or status update describing where you are and what you are doing right now.",
    canDoVi: "Viết bưu thiếp hoặc bài đăng ngắn mô tả nơi bạn đang ở và hoạt động đang làm lúc này.",
    conceptCodes: [
      { code: "concept:a1-present-continuous", weight: 1.0 },
      { code: "concept:a1-there-is-are-quantifiers", weight: 0.8 },
      { code: "concept:a1-connectors-and-but-because", weight: 0.7 },
    ],
    prerequisiteCodes: ["cefr:a1-wr-self-intro-note"],
    orderIndex: 10,
    teachingNotesVi: "Phân biệt khi nào dùng Hiện tại tiếp diễn (đang diễn ra) và Hiện tại đơn (thói quen).",
    realWorldScenariosVi: ["Viết tin nhắn kể đang đi chơi cuối tuần", "Đăng caption tiếng Anh ngắn"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-sp-greet-introduce",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "speaking",
    tier: "CORE",
    canDoEn: "Greet someone, introduce yourself, and answer basic personal questions in spoken interaction.",
    canDoVi: "Chào hỏi, tự giới thiệu và trả lời các câu hỏi cá nhân cơ bản trong giao tiếp nói.",
    conceptCodes: [
      { code: "concept:pre-a1-be-present", weight: 1.0 },
      { code: "concept:a1-wh-questions", weight: 0.9 },
      { code: "concept:a1-present-simple-3sg", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-gv-be-intro", "cefr:a1-li-personal-numbers"],
    orderIndex: 11,
    teachingNotesVi: "Người không có micro có thể luyện khái niệm qua TEXT_CONVERSATION (tính vào kỹ năng viết), còn xác nhận Speaking âm thanh yêu cầu VOICE_STT.",
    realWorldScenariosVi: ["Làm quen người mới tại sự kiện", "Trả lời câu hỏi cơ bản về nơi ở và công việc"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a1-sp-order-food-cafe",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A1",
    skill: "speaking",
    tier: "SUPPORTING",
    canDoEn: "Order food and drinks, ask prices, and handle simple polite requests at a café or restaurant.",
    canDoVi: "Gọi đồ ăn/thức uống, hỏi giá và đưa yêu cầu lịch sự cơ bản tại quán cà phê hoặc nhà hàng.",
    conceptCodes: [
      { code: "concept:a1-can-ability-request", weight: 1.0 },
      { code: "concept:a1-daily-vocab-food-travel", weight: 1.0 },
      { code: "concept:pre-a1-numbers-time-prices", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-sp-greet-introduce", "cefr:a1-gv-there-can-requests"],
    orderIndex: 12,
    teachingNotesVi: "Khuyến khích dùng 'I'd like...', 'Could I have...', 'please/thank you' thay vì câu cụt.",
    realWorldScenariosVi: ["Gọi cà phê đá ít đường", "Hỏi tổng tiền và thanh toán bằng thẻ"],
    contentVersion: "v1.0.0",
  },

  // ===================== A2 (12 COMPETENCIES) =====================
  {
    code: "cefr:a2-gv-past-narrative",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Use Past Simple (regular, irregular, and did/didn't) accurately to recount completed past events.",
    canDoVi: "Dùng chính xác Quá khứ đơn (có quy tắc, bất quy tắc và did/didn't) để kể lại sự việc đã xảy ra.",
    conceptCodes: [
      { code: "concept:a2-past-simple-regular-irregular", weight: 1.0 },
      { code: "concept:a2-paragraph-sequencing", weight: 0.7 },
    ],
    prerequisiteCodes: ["cefr:a1-gv-present-routine"],
    orderIndex: 13,
    teachingNotesVi: "Xử lý triệt để thói quen quên chia động từ quá khứ của người Việt khi đã có trạng từ thời gian (yesterday/last week).",
    realWorldScenariosVi: ["Kể lại chuyến du lịch cuối tuần", "Báo cáo công việc đã làm hôm qua"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-gv-future-compare",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Express future plans ('be going to / will') and compare options using comparatives and superlatives.",
    canDoVi: "Diễn đạt kế hoạch tương lai ('be going to / will') và so sánh lựa chọn bằng so sánh hơn/so sánh nhất.",
    conceptCodes: [
      { code: "concept:a2-future-going-to-will", weight: 1.0 },
      { code: "concept:a2-comparatives-superlatives", weight: 1.0 },
    ],
    prerequisiteCodes: ["cefr:a2-gv-past-narrative"],
    orderIndex: 14,
    teachingNotesVi: "Phân biệt rõ dự định đã lên kế hoạch (going to) với quyết định tức thì (will), và chặn lỗi dùng kép 'more + -er'.",
    realWorldScenariosVi: ["So sánh phương tiện đi lại khi lên kế hoạch du lịch", "Cam kết thời gian gửi tài liệu"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-gv-modals-perfect",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "grammarVocab",
    tier: "CORE",
    canDoEn: "Use advice/obligation modals, Present Perfect for experiences, quantifiers, and First Conditional in everyday contexts.",
    canDoVi: "Vận dụng modals lời khuyên/quy định, Hiện tại hoàn thành nói trải nghiệm, lượng từ và Điều kiện loại 1.",
    conceptCodes: [
      { code: "concept:a2-modals-obligation-advice", weight: 1.0 },
      { code: "concept:a2-present-perfect-experience", weight: 0.9 },
      { code: "concept:a2-countable-much-many-lot", weight: 0.8 },
      { code: "concept:a2-first-conditional", weight: 0.9 },
    ],
    prerequisiteCodes: ["cefr:a2-gv-future-compare"],
    orderIndex: 15,
    teachingNotesVi: "Chú trọng các bẫy kinh điển của người Việt: mustn't vs don't have to, advice/information không đếm được, không dùng 'will' sau 'if'.",
    realWorldScenariosVi: ["Khuyên bạn cách giữ sức khỏe", "Đọc quy định sân bay/khách sạn", "Lập phương án dự phòng thời tiết"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-li-appointments-plans",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "listening",
    tier: "CRITICAL",
    canDoEn: "Understand clear spoken announcements and dialogues about booking, rescheduling, and travel plans.",
    canDoVi: "Nghe hiểu thông báo và hội thoại rõ ràng về đặt lịch, đổi hẹn và kế hoạch di chuyển.",
    conceptCodes: [
      { code: "concept:a2-future-going-to-will", weight: 0.9 },
      { code: "concept:a2-polite-requests-appointments", weight: 1.0 },
      { code: "concept:a2-workplace-service-vocab", weight: 0.9 },
    ],
    prerequisiteCodes: ["cefr:a1-li-cafe-directions", "cefr:a2-gv-future-compare"],
    orderIndex: 16,
    teachingNotesVi: "Rèn nghe thông tin bị thay đổi giữa chừng (giờ hẹn cũ vs giờ hẹn mới, cổng lên máy bay mới).",
    realWorldScenariosVi: ["Nghe lễ tân đổi lịch khám răng", "Nghe thông báo đổi giờ tàu/chuyến bay"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-li-past-stories-advice",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "listening",
    tier: "CORE",
    canDoEn: "Follow the main points of short spoken stories about past experiences and practical advice.",
    canDoVi: "Nghe nắm bắt ý chính và chi tiết quan trọng trong câu chuyện quá khứ hoặc lời khuyên đời sống.",
    conceptCodes: [
      { code: "concept:a2-past-simple-regular-irregular", weight: 1.0 },
      { code: "concept:a2-modals-obligation-advice", weight: 0.9 },
    ],
    prerequisiteCodes: ["cefr:a2-li-appointments-plans", "cefr:a2-gv-past-narrative"],
    orderIndex: 17,
    teachingNotesVi: "Rèn nhận diện động từ bất quy tắc khi nói tự nhiên và phân biệt lời khuyên (should) với sự việc đã xảy ra.",
    realWorldScenariosVi: ["Nghe bạn kể sự cố chuyến đi", "Nghe bác sĩ hoặc huấn luyện viên dặn dò"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-rd-emails-notices",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Understand short routine emails, service notices, and customer policies with clear structure.",
    canDoVi: "Đọc hiểu email công việc đơn giản, thông báo dịch vụ và chính sách đổi trả cơ bản.",
    conceptCodes: [
      { code: "concept:a2-workplace-service-vocab", weight: 1.0 },
      { code: "concept:a2-polite-requests-appointments", weight: 0.9 },
      { code: "concept:a2-modals-obligation-advice", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-rd-daily-profile", "cefr:a2-gv-future-compare"],
    orderIndex: 18,
    teachingNotesVi: "Tập trung tìm mục đích email, hạn chót (deadline) và điều kiện hoàn/đổi hàng.",
    realWorldScenariosVi: ["Đọc email xác nhận đặt phòng/đổi lịch họp", "Đọc chính sách đổi trả sản phẩm"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-rd-short-articles",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Read short everyday articles (120–160 words) comparing options or describing past trips and habits.",
    canDoVi: "Đọc hiểu bài viết ngắn (120–160 từ) về trải nghiệm du lịch, thói quen sống hoặc so sánh lựa chọn.",
    conceptCodes: [
      { code: "concept:a2-past-simple-regular-irregular", weight: 0.9 },
      { code: "concept:a2-comparatives-superlatives", weight: 0.9 },
      { code: "concept:a2-paragraph-sequencing", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a2-rd-emails-notices", "cefr:a2-gv-past-narrative"],
    orderIndex: 19,
    teachingNotesVi: "Rèn đọc ý chính từng đoạn và suy luận đơn giản dựa trên từ nối tương phản (However/But).",
    realWorldScenariosVi: ["Đọc bài đánh giá 2 khách sạn", "Đọc bài chia sẻ mẹo học tập/sức khỏe"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-wr-past-weekend-story",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "writing",
    tier: "CRITICAL",
    canDoEn: "Write a short connected paragraph (40–70 words) recounting a past trip or event with sequencing linkers.",
    canDoVi: "Viết đoạn văn ngắn (40–70 từ) kể lại chuyến đi hoặc sự kiện đã qua bằng Quá khứ đơn và từ nối trình tự.",
    conceptCodes: [
      { code: "concept:a2-past-simple-regular-irregular", weight: 1.0 },
      { code: "concept:a2-paragraph-sequencing", weight: 1.0 },
    ],
    prerequisiteCodes: ["cefr:a1-wr-self-intro-note", "cefr:a2-gv-past-narrative"],
    orderIndex: 20,
    teachingNotesVi: "Đánh giá theo rubric-a2-v1 (tối thiểu 30 từ): nhất quán thì Quá khứ đơn, dùng ít nhất 2 từ nối trình tự, chấp nhận nhiều cách kể.",
    realWorldScenariosVi: ["Viết nhật ký chuyến đi cuối tuần", "Kể lại một buổi sự kiện công ty cho bạn bè"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-wr-reschedule-email",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "writing",
    tier: "CORE",
    canDoEn: "Write a polite short email to reschedule an appointment, ask for information, or request an exchange.",
    canDoVi: "Viết email ngắn lịch sự để đổi lịch hẹn, hỏi thông tin dịch vụ hoặc yêu cầu đổi trả hàng.",
    conceptCodes: [
      { code: "concept:a2-polite-requests-appointments", weight: 1.0 },
      { code: "concept:a2-future-going-to-will", weight: 0.9 },
      { code: "concept:a2-workplace-service-vocab", weight: 0.9 },
    ],
    prerequisiteCodes: ["cefr:a1-wr-short-message", "cefr:a2-gv-future-compare"],
    orderIndex: 21,
    teachingNotesVi: "Kiểm tra bố cục 3 phần (lời chào + lý do/đề xuất giờ mới + cảm ơn), giọng điệu lịch sự không mệnh lệnh.",
    realWorldScenariosVi: ["Gửi email đổi lịch phỏng vấn/cuộc họp", "Nhắn bộ phận hỗ trợ đổi kích cỡ sản phẩm"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-wr-product-comparison",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "writing",
    tier: "OPTIONAL",
    canDoEn: "Write a short recommendation comparing two everyday choices using comparatives and 'should'.",
    canDoVi: "Viết đoạn ngắn so sánh 2 lựa chọn quen thuộc và đưa ra khuyến nghị bằng so sánh hơn và 'should'.",
    conceptCodes: [
      { code: "concept:a2-comparatives-superlatives", weight: 1.0 },
      { code: "concept:a2-modals-obligation-advice", weight: 0.9 },
      { code: "concept:a2-first-conditional", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a2-wr-past-weekend-story", "cefr:a2-gv-modals-perfect"],
    orderIndex: 22,
    teachingNotesVi: "Giúp người học kết hợp so sánh (cheaper/more convenient) với lời khuyên có lý do.",
    realWorldScenariosVi: ["Gợi ý cho bạn chọn khách sạn hoặc phương tiện du lịch", "So sánh 2 khóa học/thiết bị"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-sp-past-and-plans",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "speaking",
    tier: "CORE",
    canDoEn: "Describe past weekend activities and discuss upcoming plans in a short spoken conversation.",
    canDoVi: "Kể ngắn về hoạt động cuối tuần đã qua và trao đổi kế hoạch sắp tới trong hội thoại nói.",
    conceptCodes: [
      { code: "concept:a2-past-simple-regular-irregular", weight: 1.0 },
      { code: "concept:a2-future-going-to-will", weight: 0.9 },
      { code: "concept:a2-paragraph-sequencing", weight: 0.7 },
    ],
    prerequisiteCodes: ["cefr:a1-sp-greet-introduce", "cefr:a2-gv-past-narrative", "cefr:a2-li-appointments-plans"],
    orderIndex: 23,
    teachingNotesVi: "Chấm theo rubric A2 (nội dung, ngữ pháp, từ vựng, mạch lạc; chỉ chấm WPM/fluency khi STT có dữ liệu thời gian).",
    realWorldScenariosVi: ["Trò chuyện sáng thứ Hai với đồng nghiệp về cuối tuần", "Bàn kế hoạch du lịch cùng bạn bè"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-sp-service-reschedule",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "speaking",
    tier: "SUPPORTING",
    canDoEn: "Handle practical service interactions such as rescheduling an appointment or requesting an exchange politely.",
    canDoVi: "Xử lý tình huống dịch vụ thực tế như gọi điện đổi lịch hẹn hoặc nhờ đổi hàng một cách lịch sự.",
    conceptCodes: [
      { code: "concept:a2-polite-requests-appointments", weight: 1.0 },
      { code: "concept:a2-workplace-service-vocab", weight: 0.9 },
      { code: "concept:a2-modals-obligation-advice", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a2-sp-past-and-plans", "cefr:a2-gv-modals-perfect"],
    orderIndex: 25,
    teachingNotesVi: "Khuyến khích dùng mẫu lịch sự 'Could we...', 'Would it be possible...', chấp nhận nhiều cách diễn đạt tự nhiên.",
    realWorldScenariosVi: ["Gọi phòng khám đổi giờ hẹn", "Đổi size áo tại cửa hàng"],
    contentVersion: "v1.0.0",
  },
  {
    code: "cefr:a2-sp-health-basic-needs",
    curriculumVersion: "v1.0.0",
    trackType: "CEFR_CORE",
    cefrLevel: "A2",
    skill: "speaking",
    tier: "CORE",
    canDoEn: "Describe common health symptoms, allergies, or urgent basic needs clearly at a pharmacy, clinic, or hotel.",
    canDoVi: "Mô tả rõ triệu chứng sức khỏe thường gặp, dị ứng hoặc nhu cầu thiết yếu tại nhà thuốc, phòng khám hoặc khi đi du lịch.",
    conceptCodes: [
      { code: "concept:a2-health-symptoms-needs", weight: 1.0 },
      { code: "concept:a2-modals-obligation-advice", weight: 0.9 },
      { code: "concept:a2-polite-requests-appointments", weight: 0.8 },
    ],
    prerequisiteCodes: ["cefr:a1-sp-order-food-cafe", "cefr:a2-li-past-stories-advice"],
    orderIndex: 26,
    teachingNotesVi: "Sửa lỗi 'I am headache' → 'I have a headache'; luyện diễn đạt rõ dị ứng thực phẩm và xin tư vấn thuốc không kê đơn.",
    realWorldScenariosVi: ["Mua thuốc ho/sốt tại hiệu thuốc", "Báo dị ứng thực phẩm hoặc mô tả triệu chứng với bác sĩ"],
    contentVersion: "v1.0.0",
  },
];

export function computeCurriculumCoverageSummary(): {
  totalConcepts: number;
  preA1BridgeConcepts: number;
  totalCompetencies: number;
  totalPrerequisites: number;
  byLevelAndSkill: Record<CefrLevel, Record<CoachSkill, number>>;
  byTier: Record<CompetencyTier, number>;
} {
  const emptySkills = (): Record<CoachSkill, number> => ({
    grammarVocab: 0,
    listening: 0,
    reading: 0,
    writing: 0,
    speaking: 0,
  });
  const byLevelAndSkill: Record<CefrLevel, Record<CoachSkill, number>> = {
    A1: emptySkills(),
    A2: emptySkills(),
    B1: emptySkills(),
    B2: emptySkills(),
    C1: emptySkills(),
    C2: emptySkills(),
  };
  const byTier: Record<CompetencyTier, number> = {
    CRITICAL: 0,
    CORE: 0,
    SUPPORTING: 0,
    OPTIONAL: 0,
    SPECIALIZED: 0,
  };
  let totalPrerequisites = 0;

  for (const comp of CURATED_COMPETENCIES_A1_A2) {
    byLevelAndSkill[comp.cefrLevel][comp.skill] += 1;
    byTier[comp.tier] += 1;
    totalPrerequisites += comp.prerequisiteCodes.length;
  }

  return {
    totalConcepts: CURATED_CONCEPTS_A1_A2.length,
    preA1BridgeConcepts: CURATED_CONCEPTS_A1_A2.filter((c) => c.isPreA1Bridge).length,
    totalCompetencies: CURATED_COMPETENCIES_A1_A2.length,
    totalPrerequisites,
    byLevelAndSkill,
    byTier,
  };
}
