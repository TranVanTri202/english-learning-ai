import type { CefrLevel } from "@prisma/client";
import type {
  CoachSkill,
  CurriculumTrackType,
} from "../engine/coach-policy.config";
import type {
  CuratedCompetencySpec,
  CuratedConceptSpec,
} from "./a1-a2-curriculum.data";
import type { CuratedBankItem } from "./coach-bank.types";

export const COACH_CURRICULUM_FULL_META = {
  code: "cefr-core",
  version: "v1.1.0",
  trackType: "CEFR_CORE" as CurriculumTrackType,
  titleEn: "Luma CEFR Core Complete (PRE_A1 Bridge + A1–C2)",
  titleVi: "Khung Giáo Trình Lõi CEFR Toàn Diện (Nền PRE_A1 + A1–C2)",
  descriptionVi:
    "Phiên bản mở rộng đầy đủ 6 cấp độ CEFR (A1–C2), kế thừa 100% mã năng lực A1–A2 từ v1.0.0 và bổ sung 20 năng lực trung-cao cấp (B1–C2).",
  isActive: true,
};

export const CURATED_CONCEPTS_B1_C2: CuratedConceptSpec[] = [
  // --- B1 (4 concepts) ---
  {
    code: "concept:b1-passive-voice",
    cefrLevel: "B1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Passive Voice (Present & Past Simple)",
    titleVi: "Câu bị động (Hiện tại đơn & Quá khứ đơn)",
    explanationVi:
      "Dùng câu bị động (be + V3/ed) khi muốn nhấn mạnh hành động hoặc đối tượng chịu tác động thay vì người thực hiện.",
    commonMistakes: [
      {
        wrongEn: "The report was write yesterday.",
        rightEn: "The report was written yesterday.",
        whyVi: "Sau 'was/were' trong câu bị động phải dùng quá khứ phân từ (V3), không dùng nguyên mẫu.",
      },
    ],
    examples: [
      { en: "Coffee is grown in the Central Highlands of Vietnam.", vi: "Cà phê được trồng ở vùng Tây Nguyên Việt Nam." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:b1-relative-clauses",
    cefrLevel: "B1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Defining Relative Clauses (who, which, that, where)",
    titleVi: "Mệnh đề quan hệ xác định (who, which, that, where)",
    explanationVi:
      "Nối hai câu ngắn thành một câu mạch lạc hơn bằng đại từ quan hệ bổ nghĩa trực tiếp cho danh từ đứng trước.",
    commonMistakes: [
      {
        wrongEn: "The colleague which helped me is very kind.",
        rightEn: "The colleague who helped me is very kind.",
        whyVi: "Dùng 'who/that' cho người, không dùng 'which'.",
      },
    ],
    examples: [
      { en: "This is the app that helps me practice English every day.", vi: "Đây là ứng dụng giúp tôi luyện tiếng Anh mỗi ngày." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:b1-reported-speech",
    cefrLevel: "B1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Reported Speech (Statements & Requests)",
    titleVi: "Câu tường thuật (Lời kể & Lời yêu cầu)",
    explanationVi:
      "Tường thuật lại lời người khác bằng cách lùi thì động từ và đổi đại từ/trạng từ chỉ thời gian phù hợp.",
    commonMistakes: [
      {
        wrongEn: "She said me that she was tired.",
        rightEn: "She told me that she was tired.",
        whyVi: "'tell + tân ngữ' hoặc 'say + (to tân ngữ) + that'.",
      },
    ],
    examples: [
      { en: "He told me that the meeting had been moved to Friday.", vi: "Anh ấy nói với tôi rằng cuộc họp đã được dời sang thứ Sáu." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:b1-conditionals-type2",
    cefrLevel: "B1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Second Conditional (Hypothetical Present/Future)",
    titleVi: "Câu điều kiện loại 2 (Giả định không có thật ở hiện tại)",
    explanationVi:
      "Dùng 'If + Quá khứ đơn, would + V' để nói về tình huống giả định hoặc đưa ra lời khuyên lịch sự ('If I were you...').",
    commonMistakes: [
      {
        wrongEn: "If I would have more time, I will travel.",
        rightEn: "If I had more time, I would travel.",
        whyVi: "Không dùng 'would' ngay trong mệnh đề 'If'.",
      },
    ],
    examples: [
      { en: "If I were you, I would accept the internship offer.", vi: "Nếu tôi là bạn, tôi sẽ nhận lời mời thực tập đó." },
    ],
    contentVersion: "v1.1.0",
  },

  // --- B2 (4 concepts) ---
  {
    code: "concept:b2-past-perfect-narrative",
    cefrLevel: "B2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Past Perfect & Narrative Sequencing",
    titleVi: "Quá khứ hoàn thành & Sắp xếp trình tự sự kiện",
    explanationVi:
      "Dùng 'had + V3' để làm rõ sự kiện xảy ra trước một mốc thời gian hoặc hành động khác trong quá khứ.",
    commonMistakes: [
      {
        wrongEn: "By the time we arrived, the train already left.",
        rightEn: "By the time we arrived, the train had already left.",
        whyVi: "Hành động tàu rời bến xảy ra trước lúc chúng tôi đến nên cần dùng Quá khứ hoàn thành.",
      },
    ],
    examples: [
      { en: "She had never worked remotely before she joined the startup.", vi: "Cô ấy chưa từng làm việc từ xa trước khi gia nhập công ty khởi nghiệp đó." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:b2-conditionals-type3-mixed",
    cefrLevel: "B2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Third & Mixed Conditionals (Past Regret & Present Impact)",
    titleVi: "Câu điều kiện loại 3 & Hỗn hợp",
    explanationVi:
      "Diễn tả điều giả định trái ngược với quá khứ ('If + had V3, would have V3') hoặc kết quả kéo dài đến hiện tại ('would + V').",
    commonMistakes: [
      {
        wrongEn: "If we checked the budget earlier, we wouldn't have lost money.",
        rightEn: "If we had checked the budget earlier, we wouldn't have lost money.",
        whyVi: "Mệnh đề If của điều kiện loại 3 bắt buộc dùng 'had + V3'.",
      },
    ],
    examples: [
      { en: "If they had backed up the server, we wouldn't be facing downtime now.", vi: "Nếu họ đã sao lưu máy chủ, hiện tại chúng ta đã không gặp sự cố gián đoạn." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:b2-academic-cohesion",
    cefrLevel: "B2",
    domain: "DISCOURSE",
    isPreA1Bridge: false,
    titleEn: "Contrastive & Causal Discourse Markers (Although, Despite, Consequently)",
    titleVi: "Từ nối lập luận tương phản & hệ quả (Although, Despite, Consequently)",
    explanationVi:
      "Phân biệt rõ 'Although/Even though + Mệnh đề' với 'Despite/In spite of + Cụm danh từ/V-ing' để viết bài luận mạch lạc.",
    commonMistakes: [
      {
        wrongEn: "Despite it was raining, we continued the event.",
        rightEn: "Despite the rain, we continued the event.",
        whyVi: "Sau 'Despite' là cụm danh từ hoặc V-ing, không dùng mệnh đề S+V trực tiếp.",
      },
    ],
    examples: [
      { en: "Although initial costs are high, renewable energy reduces long-term expenses.", vi: "Mặc dù chi phí ban đầu cao, năng lượng tái tạo giúp giảm chi phí dài hạn." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:b2-workplace-negotiation-register",
    cefrLevel: "B2",
    domain: "PRAGMATICS",
    isPreA1Bridge: false,
    titleEn: "Diplomatic Softeners & Workplace Negotiation",
    titleVi: "Ngôn ngữ mềm mỏng & Đàm phán chuyên nghiệp",
    explanationVi:
      "Sử dụng cấu trúc giảm nhẹ ('I appreciate your point, however...', 'Would it be feasible to...') để phản biện lịch sự trong họp.",
    commonMistakes: [
      {
        wrongEn: "Your deadline is impossible. Change it now.",
        rightEn: "Given the current scope, would it be feasible to extend the deadline by two days?",
        whyVi: "Cách nói quá trực diện dễ gây căng thẳng trong môi trường công sở quốc tế.",
      },
    ],
    examples: [
      { en: "I see where you're coming from, though we may need to prioritize stability first.", vi: "Tôi hiểu góc nhìn của bạn, tuy nhiên có lẽ chúng ta cần ưu tiên tính ổn định trước." },
    ],
    contentVersion: "v1.1.0",
  },

  // --- C1 (4 concepts) ---
  {
    code: "concept:c1-negative-inversion",
    cefrLevel: "C1",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Negative & Restrictive Inversion (Seldom, Not only, Under no circumstances)",
    titleVi: "Đảo ngữ với trạng từ phủ định/hạn định",
    explanationVi:
      "Khi đưa trạng từ phủ định lên đầu câu để nhấn mạnh trang trọng, cần đảo trợ động từ lên trước chủ ngữ ('Seldom have I seen...').",
    commonMistakes: [
      {
        wrongEn: "Not only the policy reduced costs, but it also improved quality.",
        rightEn: "Not only did the policy reduce costs, but it also improved quality.",
        whyVi: "Cần đảo trợ động từ 'did' lên trước chủ ngữ sau 'Not only'.",
      },
    ],
    examples: [
      { en: "Rarely have we observed such rapid adoption across all age groups.", vi: "Hiếm khi chúng tôi chứng kiến tốc độ đón nhận nhanh đến vậy ở mọi lứa tuổi." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:c1-hedging-nuance",
    cefrLevel: "C1",
    domain: "PRAGMATICS",
    isPreA1Bridge: false,
    titleEn: "Academic & Executive Hedging (tends to, arguably, to a large extent)",
    titleVi: "Ngôn ngữ rào đón & Sắc thái chính xác (Hedging)",
    explanationVi:
      "Tránh khẳng định tuyệt đối thiếu cơ sở bằng cách dùng động từ/trạng từ rào đón ('suggests that', 'arguably', 'tends to').",
    commonMistakes: [
      {
        wrongEn: "Remote work always destroys team culture.",
        rightEn: "Unstructured remote work can, to some extent, weaken informal team cohesion.",
        whyVi: "Lập luận C1 cần độ chính xác và tránh khái quát hóa cực đoan.",
      },
    ],
    examples: [
      { en: "The findings appear to indicate a strong correlation rather than direct causation.", vi: "Các phát hiện dường như chỉ ra mối tương quan mạnh hơn là quan hệ nhân quả trực tiếp." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:c1-cleft-emphasis",
    cefrLevel: "C1",
    domain: "DISCOURSE",
    isPreA1Bridge: false,
    titleEn: "Cleft Sentences & Information Focus (It is... that / What... is)",
    titleVi: "Câu chẻ nhấn mạnh trọng tâm thông tin",
    explanationVi:
      "Dùng câu chẻ ('What matters most is...', 'It was the lack of clarity that...') để điều hướng sự chú ý của người nghe/đọc.",
    commonMistakes: [
      {
        wrongEn: "What I need it is clearer feedback.",
        rightEn: "What I need is clearer feedback.",
        whyVi: "Không lặp lại chủ ngữ giả 'it' sau mệnh đề 'What...'.",
      },
    ],
    examples: [
      { en: "What distinguishes great leaders is their ability to listen under pressure.", vi: "Điều làm nên khác biệt của những lãnh đạo giỏi là khả năng lắng nghe dưới áp lực." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:c1-idiomatic-pragmatics",
    cefrLevel: "C1",
    domain: "VOCAB_FUNCTION",
    isPreA1Bridge: false,
    titleEn: "High-Precision Collocations & Pragmatic Idioms",
    titleVi: "Cụm từ cố định (Collocations) & Thành ngữ ngữ dụng",
    explanationVi:
      "Sử dụng các kết hợp từ tự nhiên chuẩn bản ngữ ('mitigate risks', 'strike a balance', 'address the root cause') đúng ngữ cảnh.",
    commonMistakes: [
      {
        wrongEn: "We need to do a balance between speed and safety.",
        rightEn: "We need to strike a balance between speed and safety.",
        whyVi: "Collocation chuẩn là 'strike a balance', không dùng 'do a balance'.",
      },
    ],
    examples: [
      { en: "Policymakers must strike a delicate balance between innovation and privacy.", vi: "Các nhà hoạch định chính sách phải tìm sự cân bằng tinh tế giữa đổi mới và quyền riêng tư." },
    ],
    contentVersion: "v1.1.0",
  },

  // --- C2 (4 concepts) ---
  {
    code: "concept:c2-rhetorical-precision",
    cefrLevel: "C2",
    domain: "DISCOURSE",
    isPreA1Bridge: false,
    titleEn: "Rhetorical Precision, Concession & Counter-Argumentation",
    titleVi: "Lập luận tu từ tinh tế, Nhượng bộ & Phản biện",
    explanationVi:
      "Xây dựng lập luận đa chiều bằng cấu trúc nhượng bộ tinh tế ('Compelling though this argument may be...', 'Notwithstanding...').",
    commonMistakes: [
      {
        wrongEn: "Although compelling this argument is, it fails.",
        rightEn: "Compelling though this argument may be, it overlooks structural constraints.",
        whyVi: "Cấu trúc đảo tính từ + though/as + S + V tạo sắc thái C2 trang trọng.",
      },
    ],
    examples: [
      { en: "Plausible as the forecast appears, it rests on fragile macroeconomic assumptions.", vi: "Dự báo nghe có vẻ hợp lý đến đâu thì vẫn dựa trên các giả định kinh tế vĩ mô mong manh." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:c2-subtle-register-shift",
    cefrLevel: "C2",
    domain: "PRAGMATICS",
    isPreA1Bridge: false,
    titleEn: "Mastery of Register, Tone & Implicit Meaning",
    titleVi: "Làm chủ thanh điệu, Sắc thái trang trọng & Hàm ý",
    explanationVi:
      "Chuyển đổi mượt mà giữa văn phong điều hành, học thuật và đối thoại tinh tế; nhận diện ẩn ý (understatement, irony).",
    commonMistakes: [
      {
        wrongEn: "The board kinda hated the proposal.",
        rightEn: "The board expressed considerable reservations regarding the proposal.",
        whyVi: "Tránh ngôn ngữ khẩu ngữ ('kinda', 'hated') trong báo cáo điều hành cấp cao.",
      },
    ],
    examples: [
      { en: "Her remarks were diplomatic yet unmistakable in their critique of the merger.", vi: "Phát biểu của bà rất ngoại giao nhưng hàm ý phê bình thương vụ sáp nhập lại vô cùng rõ ràng." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:c2-complex-participle-clauses",
    cefrLevel: "C2",
    domain: "GRAMMAR",
    isPreA1Bridge: false,
    titleEn: "Complex Participle & Absolute Clauses",
    titleVi: "Mệnh đề phân từ phức hợp & Mệnh đề độc lập",
    explanationVi:
      "Nén thông tin dày đặc nhưng vẫn trong sáng bằng mệnh đề phân từ hoàn thành ('Having scrutinized the data...') và mệnh đề tuyệt đối.",
    commonMistakes: [
      {
        wrongEn: "Having analyzed the results, the conclusion became clear.",
        rightEn: "Having analyzed the results, the researchers reached an unambiguous conclusion.",
        whyVi: "Tránh lỗi chủ ngữ lơ lửng (dangling participle): chủ ngữ hai vế phải đồng nhất.",
      },
    ],
    examples: [
      { en: "All things considered, the reform yielded more equitable outcomes than anticipated.", vi: "Xét trên mọi phương diện, cải cách đã mang lại kết quả công bằng hơn dự kiến." },
    ],
    contentVersion: "v1.1.0",
  },
  {
    code: "concept:c2-synthesis-critique",
    cefrLevel: "C2",
    domain: "DISCOURSE",
    isPreA1Bridge: false,
    titleEn: "Cross-Source Synthesis & Critical Evaluation",
    titleVi: "Tổng hợp đa nguồn & Đánh giá phê bình học thuật",
    explanationVi:
      "Tổng hợp quan điểm đối lập từ nhiều văn bản/bài nói phức tạp và đánh giá độ tin cậy của luận chứng.",
    commonMistakes: [
      {
        wrongEn: "Author A says yes and Author B says no.",
        rightEn: "Whereas Author A attributes growth to deregulation, Author B contends that institutional trust plays the decisive role.",
        whyVi: "Tổng hợp C2 cần đối chiếu cơ chế lập luận, không chỉ tóm tắt cơ học.",
      },
    ],
    examples: [
      { en: "Synthesizing both longitudinal studies reveals a nuanced divergence in long-term outcomes.", vi: "Tổng hợp cả hai nghiên cứu theo chiều dọc cho thấy sự phân hóa tinh tế trong kết quả dài hạn." },
    ],
    contentVersion: "v1.1.0",
  },
];

// 20 B1-C2 Competencies (5 skills x 4 levels), chained cleanly from A2 -> B1 -> B2 -> C1 -> C2
export const CURATED_COMPETENCIES_B1_C2: CuratedCompetencySpec[] = [
  // ---- B1 (orderIndex 27..31) ----
  {
    code: "cefr:b1-gv-passive-relative-reported",
    cefrLevel: "B1",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Use passive voice, defining relative clauses, reported speech, and 2nd conditionals accurately.",
    canDoVi: "Sử dụng chuẩn câu bị động, mệnh đề quan hệ, câu tường thuật và điều kiện loại 2.",
    teachingNotesVi: "Trọng tâm chuyển từ câu đơn A2 sang câu phức B1.",
    realWorldScenariosVi: ["Báo cáo quy trình làm việc", "Tường thuật cuộc họp", "Đưa lời khuyên giả định"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b1-passive-voice", weight: 1.0 }, { code: "concept:b1-relative-clauses", weight: 0.7 }, { code: "concept:b1-reported-speech", weight: 0.7 }, { code: "concept:b1-conditionals-type2", weight: 0.7 }],
    prerequisiteCodes: ["cefr:a2-gv-past-narrative", "cefr:a2-gv-modals-perfect"],
    orderIndex: 27,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b1-li-interviews-podcasts",
    cefrLevel: "B1",
    skill: "listening",
    tier: "CORE",
    canDoEn: "Understand main points and opinions in standard-speed interviews and workplace briefings.",
    canDoVi: "Nghe hiểu ý chính và quan điểm trong phỏng vấn hoặc họp nhóm tốc độ chuẩn.",
    teachingNotesVi: "Tập trung nhận diện từ chuyển ý và thái độ người nói.",
    realWorldScenariosVi: ["Podcast công nghệ/đời sống", "Cuộc họp cập nhật tiến độ"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b1-reported-speech", weight: 1.0 }, { code: "concept:b1-relative-clauses", weight: 0.7 }],
    prerequisiteCodes: ["cefr:a2-li-appointments-plans"],
    orderIndex: 28,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b1-rd-opinion-articles",
    cefrLevel: "B1",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Identify main arguments, cause-effect, and writer attitude in straightforward news and opinion articles.",
    canDoVi: "Đọc hiểu luận điểm chính, quan hệ nhân quả và thái độ tác giả trong bài báo/bài bình luận.",
    teachingNotesVi: "Luyện đọc lướt lấy ý chính và đọc kỹ tìm dẫn chứng.",
    realWorldScenariosVi: ["Đọc báo quốc tế", "Đọc hướng dẫn chính sách công ty"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b1-passive-voice", weight: 1.0 }, { code: "concept:b1-relative-clauses", weight: 0.7 }],
    prerequisiteCodes: ["cefr:a2-rd-short-articles"],
    orderIndex: 29,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b1-wr-structured-opinion",
    cefrLevel: "B1",
    skill: "writing",
    tier: "CRITICAL",
    canDoEn: "Write a connected paragraph or short essay stating an opinion with clear reasons and examples.",
    canDoVi: "Viết đoạn văn/bài luận ngắn nêu quan điểm rõ ràng kèm lý do và ví dụ minh họa.",
    teachingNotesVi: "Cấu trúc Topic sentence -> 2 lý do -> Ví dụ -> Kết luận ngắn.",
    realWorldScenariosVi: ["Viết phản hồi đề xuất công việc", "Viết bài luận ý kiến 120–150 từ"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b1-conditionals-type2", weight: 1.0 }, { code: "concept:b1-relative-clauses", weight: 0.7 }],
    prerequisiteCodes: ["cefr:a2-wr-reschedule-email"],
    orderIndex: 30,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b1-sp-explain-opinions",
    cefrLevel: "B1",
    skill: "speaking",
    tier: "CORE",
    canDoEn: "Explain personal opinions, plans, and hypothetical choices coherently in extended conversation.",
    canDoVi: "Trình bày quan điểm cá nhân, kế hoạch và giả định mạch lạc trong hội thoại mở rộng.",
    teachingNotesVi: "Khuyến khích trả lời 3–5 câu liền mạch có lý do và ví dụ.",
    realWorldScenariosVi: ["Phỏng vấn xin việc cơ bản", "Thảo luận chọn giải pháp nhóm"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b1-conditionals-type2", weight: 1.0 }, { code: "concept:b1-reported-speech", weight: 0.7 }],
    prerequisiteCodes: ["cefr:a2-sp-past-and-plans"],
    orderIndex: 31,
    contentVersion: "v1.1.0",
  },

  // ---- B2 (orderIndex 32..36) ----
  {
    code: "cefr:b2-gv-complex-clauses-cohesion",
    cefrLevel: "B2",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Control past perfect, 3rd/mixed conditionals, and contrastive discourse markers with high accuracy.",
    canDoVi: "Làm chủ quá khứ hoàn thành, điều kiện loại 3/hỗn hợp và từ nối tương phản học thuật.",
    teachingNotesVi: "Tập trung độ chính xác cấu trúc phức trong bối cảnh học thuật & công việc.",
    realWorldScenariosVi: ["Phân tích sự cố dự án", "Viết báo cáo so sánh phương án"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b2-past-perfect-narrative", weight: 1.0 }, { code: "concept:b2-conditionals-type3-mixed", weight: 0.7 }, { code: "concept:b2-academic-cohesion", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b1-gv-passive-relative-reported"],
    orderIndex: 32,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b2-li-lectures-debates",
    cefrLevel: "B2",
    skill: "listening",
    tier: "CORE",
    canDoEn: "Follow extended lectures, debates, and implicit viewpoints on abstract or professional topics.",
    canDoVi: "Nghe hiểu bài giảng, tranh luận dài và quan điểm ngầm trong chủ đề chuyên môn.",
    teachingNotesVi: "Nhận diện luận điểm phản biện và sắc thái đồng tình/phản đối.",
    realWorldScenariosVi: ["Hội thảo chuyên ngành", "Tranh luận chiến lược sản phẩm"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b2-academic-cohesion", weight: 1.0 }, { code: "concept:b2-workplace-negotiation-register", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b1-li-interviews-podcasts"],
    orderIndex: 33,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b2-rd-complex-reports",
    cefrLevel: "B2",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Analyze complex reports and contemporary articles, distinguishing facts from writer stance.",
    canDoVi: "Phân tích báo cáo chuyên sâu và bài viết dài, phân biệt dữ kiện với lập trường tác giả.",
    teachingNotesVi: "Luyện suy luận ý ngầm và đánh giá cấu trúc lập luận.",
    realWorldScenariosVi: ["Báo cáo thị trường", "Bài phân tích công nghệ/kinh tế"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b2-academic-cohesion", weight: 1.0 }, { code: "concept:b2-past-perfect-narrative", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b1-rd-opinion-articles"],
    orderIndex: 34,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b2-wr-argumentative-essay",
    cefrLevel: "B2",
    skill: "writing",
    tier: "CRITICAL",
    canDoEn: "Write a clear, well-structured argumentative essay weighing pros, cons, and counter-arguments.",
    canDoVi: "Viết bài luận tranh biện chặt chẽ, cân nhắc hai mặt và phản biện hợp lý.",
    teachingNotesVi: "Áp dụng liên kết mạch lạc (Despite, Consequently, Nevertheless).",
    realWorldScenariosVi: ["Bài luận IELTS/B2", "Đề xuất kinh doanh (Business Proposal)"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b2-academic-cohesion", weight: 1.0 }, { code: "concept:b2-conditionals-type3-mixed", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b1-wr-structured-opinion"],
    orderIndex: 35,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:b2-sp-negotiate-defend",
    cefrLevel: "B2",
    skill: "speaking",
    tier: "CORE",
    canDoEn: "Defend viewpoints diplomatically, negotiate compromises, and handle unexpected follow-up questions.",
    canDoVi: "Bảo vệ quan điểm ngoại giao, thương lượng thỏa hiệp và xử lý câu hỏi phản biện bất ngờ.",
    teachingNotesVi: "Thực hành ngôn ngữ mềm mỏng công sở thay vì phản bác cứng nhắc.",
    realWorldScenariosVi: ["Đàm phán deadline/ngân sách", "Thuyết trình Q&A"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:b2-workplace-negotiation-register", weight: 1.0 }, { code: "concept:b2-academic-cohesion", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b1-sp-explain-opinions"],
    orderIndex: 36,
    contentVersion: "v1.1.0",
  },

  // ---- C1 (orderIndex 37..41) ----
  {
    code: "cefr:c1-gv-inversion-cleft-hedging",
    cefrLevel: "C1",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Deploy negative inversion, cleft emphasis, hedging, and idiomatic collocations naturally.",
    canDoVi: "Vận dụng tự nhiên đảo ngữ phủ định, câu chẻ nhấn mạnh, ngôn ngữ rào đón và collocation chuẩn bản ngữ.",
    teachingNotesVi: "Nâng độ tinh tế và chuẩn mực văn phong điều hành/học thuật.",
    realWorldScenariosVi: ["Bài phát biểu lãnh đạo", "Nghiên cứu & báo cáo chiến lược"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c1-negative-inversion", weight: 1.0 }, { code: "concept:c1-hedging-nuance", weight: 0.7 }, { code: "concept:c1-cleft-emphasis", weight: 0.7 }, { code: "concept:c1-idiomatic-pragmatics", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b2-gv-complex-clauses-cohesion"],
    orderIndex: 37,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c1-li-nuanced-talks",
    cefrLevel: "C1",
    skill: "listening",
    tier: "CORE",
    canDoEn: "Understand extended fast-paced talks even when structure is implicit and attitudes are subtly signaled.",
    canDoVi: "Nghe hiểu bài nói dài tốc độ cao kể cả khi cấu trúc ngầm và thái độ được thể hiện tinh tế.",
    teachingNotesVi: "Nhận diện ẩn ý, rào đón và mỉa mai nhẹ.",
    realWorldScenariosVi: ["Tọa đàm chuyên gia (Panel discussion)", "Keynote quốc tế"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c1-hedging-nuance", weight: 1.0 }, { code: "concept:c1-idiomatic-pragmatics", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b2-li-lectures-debates"],
    orderIndex: 38,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c1-rd-academic-policy",
    cefrLevel: "C1",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Critically read dense academic, technical, or policy texts and identify subtle rhetorical strategies.",
    canDoVi: "Đọc phê bình văn bản học thuật/chính sách dày đặc và nhận diện chiến lược lập luận tinh vi.",
    teachingNotesVi: "Phân tích mức độ chắc chắn (hedging) và giả định ẩn của tác giả.",
    realWorldScenariosVi: ["Báo cáo chính sách", "Bài báo khoa học/chuyên khảo"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c1-hedging-nuance", weight: 1.0 }, { code: "concept:c1-cleft-emphasis", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b2-rd-complex-reports"],
    orderIndex: 39,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c1-wr-executive-synthesis",
    cefrLevel: "C1",
    skill: "writing",
    tier: "CRITICAL",
    canDoEn: "Write well-crafted executive memos and analytical essays with nuanced hedging and lexical precision.",
    canDoVi: "Viết bản ghi nhớ điều hành và bài phân tích sắc sảo với ngôn ngữ rào đón và từ vựng chính xác.",
    teachingNotesVi: "Kiểm soát giọng điệu khách quan, sắc bén và mạch lạc.",
    realWorldScenariosVi: ["Executive Memo", "Bài phân tích chiến lược 250+ từ"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c1-hedging-nuance", weight: 1.0 }, { code: "concept:c1-cleft-emphasis", weight: 0.7 }, { code: "concept:c1-idiomatic-pragmatics", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b2-wr-argumentative-essay"],
    orderIndex: 40,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c1-sp-persuasive-presentation",
    cefrLevel: "C1",
    skill: "speaking",
    tier: "CORE",
    canDoEn: "Deliver fluent, persuasive arguments spontaneously with appropriate emphasis and register control.",
    canDoVi: "Thuyết trình và lập luận thuyết phục trôi chảy ứng biến với nhấn mạnh và sắc thái phù hợp.",
    teachingNotesVi: "Dùng câu chẻ và collocation tự nhiên để nhấn mạnh thông điệp cốt lõi.",
    realWorldScenariosVi: ["Thuyết trình gọi vốn/chiến lược", "Phản biện hội đồng"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c1-cleft-emphasis", weight: 1.0 }, { code: "concept:c1-idiomatic-pragmatics", weight: 0.7 }],
    prerequisiteCodes: ["cefr:b2-sp-negotiate-defend"],
    orderIndex: 41,
    contentVersion: "v1.1.0",
  },

  // ---- C2 (orderIndex 42..46) ----
  {
    code: "cefr:c2-gv-rhetoric-participles",
    cefrLevel: "C2",
    skill: "grammarVocab",
    tier: "CRITICAL",
    canDoEn: "Command complex participle/absolute clauses, rhetorical concession, and subtle register shifts effortlessly.",
    canDoVi: "Làm chủ hoàn toàn mệnh đề phân từ phức, nhượng bộ tu từ và chuyển đổi thanh điệu tinh tế.",
    teachingNotesVi: "Độ tinh luyện cao nhất về cú pháp và sắc thái ngữ nghĩa.",
    realWorldScenariosVi: ["Biên tập học thuật/xuất bản", "Phát biểu ngoại giao cấp cao"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c2-rhetorical-precision", weight: 1.0 }, { code: "concept:c2-subtle-register-shift", weight: 0.7 }, { code: "concept:c2-complex-participle-clauses", weight: 0.7 }],
    prerequisiteCodes: ["cefr:c1-gv-inversion-cleft-hedging"],
    orderIndex: 42,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c2-li-implicit-critique",
    cefrLevel: "C2",
    skill: "listening",
    tier: "CORE",
    canDoEn: "Comprehend any spoken discourse effortlessly, including understatement, irony, and cultural allusions.",
    canDoVi: "Nghe hiểu trọn vẹn mọi diễn ngôn nói tự nhiên, bao gồm hàm ý giảm nhẹ, châm biếm và điển tích văn hóa.",
    teachingNotesVi: "Phân biệt nghĩa đen và hàm ý ngữ dụng trong hội thoại bản ngữ tốc độ cao.",
    realWorldScenariosVi: ["Tranh luận học thuật cấp cao", "Phỏng vấn báo chí sắc bén"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c2-subtle-register-shift", weight: 1.0 }, { code: "concept:c2-synthesis-critique", weight: 0.7 }],
    prerequisiteCodes: ["cefr:c1-li-nuanced-talks"],
    orderIndex: 43,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c2-rd-cross-source-critique",
    cefrLevel: "C2",
    skill: "reading",
    tier: "CORE",
    canDoEn: "Synthesize and critically evaluate competing arguments across complex abstract texts.",
    canDoVi: "Tổng hợp và đánh giá phê bình các luận điểm đối lập xuyên suốt nhiều văn bản trừu tượng phức tạp.",
    teachingNotesVi: "Đánh giá lỗ hổng phương pháp luận và thiên kiến lập luận.",
    realWorldScenariosVi: ["Tổng quan nghiên cứu (Literature Review)", "Phản biện chính sách"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c2-synthesis-critique", weight: 1.0 }, { code: "concept:c2-rhetorical-precision", weight: 0.7 }],
    prerequisiteCodes: ["cefr:c1-rd-academic-policy"],
    orderIndex: 44,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c2-wr-critical-synthesis",
    cefrLevel: "C2",
    skill: "writing",
    tier: "CRITICAL",
    canDoEn: "Compose authoritative, stylistically refined critical syntheses with seamless rhetorical cohesion.",
    canDoVi: "Soạn thảo bài tổng hợp phê bình sắc sảo, văn phong chuẩn mực và mạch lạc tu từ hoàn chỉnh.",
    teachingNotesVi: "Kết hợp nhượng bộ, mệnh đề phân từ và tổng hợp đa nguồn tự nhiên.",
    realWorldScenariosVi: ["Whitepaper / Luận văn", "Bài xã luận phân tích chuyên sâu"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c2-rhetorical-precision", weight: 1.0 }, { code: "concept:c2-complex-participle-clauses", weight: 0.7 }, { code: "concept:c2-synthesis-critique", weight: 0.7 }],
    prerequisiteCodes: ["cefr:c1-wr-executive-synthesis"],
    orderIndex: 45,
    contentVersion: "v1.1.0",
  },
  {
    code: "cefr:c2-sp-nuanced-diplomacy",
    cefrLevel: "C2",
    skill: "speaking",
    tier: "CORE",
    canDoEn: "Convey finer shades of meaning precisely and reformulate effortlessly in high-stakes dialogue.",
    canDoVi: "Truyền đạt chính xác những sắc thái nghĩa tinh tế và diễn đạt lại linh hoạt trong đối thoại cấp cao.",
    teachingNotesVi: "Xử lý câu hỏi hóc búa bằng ngôn ngữ ngoại giao, chính xác và thuyết phục.",
    realWorldScenariosVi: ["Đàm phán điều hành cấp cao", "Bảo vệ luận án / Hội thảo quốc tế"],
    curriculumVersion: "v1.1.0",
    trackType: "CEFR_CORE",
    conceptCodes: [{ code: "concept:c2-subtle-register-shift", weight: 1.0 }, { code: "concept:c2-rhetorical-precision", weight: 0.7 }],
    prerequisiteCodes: ["cefr:c1-sp-persuasive-presentation"],
    orderIndex: 46,
    contentVersion: "v1.1.0",
  },
];

const LEVEL_DIFFICULTY: Record<CefrLevel, number> = {
  A1: 1.2,
  A2: 2.2,
  B1: 3.2,
  B2: 4.2,
  C1: 5.2,
  C2: 5.8,
};

function buildB1C2Items(
  pool: "PRACTICE" | "ASSESSMENT_EXAM",
): CuratedBankItem[] {
  const variants = pool === "PRACTICE" ? [1, 2] : [1];
  const prefix = pool === "PRACTICE" ? "prac" : "exam";
  const out: CuratedBankItem[] = [];

  for (const comp of CURATED_COMPETENCIES_B1_C2) {
    for (const v of variants) {
      const slug = comp.code.replace("cefr:", "");
      const code = `${prefix}:${slug}-0${v}`;
      const diff = Number(
        (LEVEL_DIFFICULTY[comp.cefrLevel] + (v - 1) * 0.15).toFixed(2),
      );
      const primaryConcept = comp.conceptCodes[0]?.code ?? "concept:b1-passive-voice";
      const isOpen = comp.skill === "writing" || comp.skill === "speaking";

      if (comp.skill === "writing") {
        out.push({
          code,
          bankPool: pool,
          competencyCode: comp.code,
          conceptCodes: comp.conceptCodes.map((c) => c.code),
          cefrLevel: comp.cefrLevel,
          skill: comp.skill,
          difficultyScore: diff,
          blockType: "WRITING_TASK",
          itemFamily: `${prefix}-writing-${comp.cefrLevel.toLowerCase()}`,
          contextCategory: `${slug}-${pool.toLowerCase()}-ctx-${v}`,
          contextHash: `hash:${code}`,
          isCurated: true,
          contentVersion: "v1.1.0",
          reviewStatus: "ACTIVE",
          rubricVersion: `cefr-writing-${comp.cefrLevel.toLowerCase()}-v1`,
          payload: {
            kind: "WRITING",
            promptEn:
              v === 1
                ? `[${comp.cefrLevel} ${pool === "ASSESSMENT_EXAM" ? "Exam" : "Practice"}] ${comp.canDoEn} Write a focused response (60–120 words) addressing a realistic workplace or social scenario.`
                : `[${comp.cefrLevel} Practice #2] Provide a concise counter-perspective and recommendation (60–120 words) demonstrating ${primaryConcept}.`,
            promptVi: `${comp.canDoVi} (viết 60–120 từ mạch lạc, đúng văn phong ${comp.cefrLevel}).`,
            minWords: 45,
            targetWords: "60–120 words",
            rubricVersion: `cefr-writing-${comp.cefrLevel.toLowerCase()}-v1`,
            rubricCriteriaVi: [
              `Đạt mục tiêu Can-Do cấp ${comp.cefrLevel}`,
              "Liên kết mạch lạc, dùng đúng cấu trúc trọng tâm",
              "Văn phong và lựa chọn từ phù hợp ngữ cảnh",
            ],
            acceptableAlternatives: [
              "Any coherent, accurate response fulfilling the prompt at target CEFR register.",
            ],
            hints: [
              `Gợi ý 1: Lập dàn ý ngắn gồm luận điểm chính + 1–2 lý do cụ thể cho cấp ${comp.cefrLevel}.`,
              `Gợi ý 2: Sử dụng tự nhiên cấu trúc trọng tâm (${primaryConcept}).`,
              "Gợi ý 3: Đọc lại để kiểm tra liên từ, thì động từ và sắc thái trang trọng.",
            ],
          },
        });
      } else if (comp.skill === "speaking") {
        out.push({
          code,
          bankPool: pool,
          competencyCode: comp.code,
          conceptCodes: comp.conceptCodes.map((c) => c.code),
          cefrLevel: comp.cefrLevel,
          skill: comp.skill,
          difficultyScore: diff,
          blockType: "VOICE_ROLEPLAY",
          itemFamily: `${prefix}-speaking-${comp.cefrLevel.toLowerCase()}`,
          contextCategory: `${slug}-${pool.toLowerCase()}-ctx-${v}`,
          contextHash: `hash:${code}`,
          isCurated: true,
          contentVersion: "v1.1.0",
          reviewStatus: "ACTIVE",
          rubricVersion: `cefr-speaking-${comp.cefrLevel.toLowerCase()}-v1`,
          payload: {
            kind: "SPEAKING",
            scenarioTitleVi: `${comp.cefrLevel} · ${comp.realWorldScenariosVi[0] ?? "Hội thoại thực tế"}`,
            aiOpeningEn:
              v === 1
                ? `You are discussing "${comp.canDoEn.replace(/\.$/, "")}". Share your main opinion in 2–4 clear sentences and give one real-life example to support it.`
                : `Imagine a friend or colleague disagrees with your point on "${comp.canDoEn.replace(/\.$/, "")}". Respond politely, acknowledge their view, and explain why your recommendation still works best.`,
            promptVi: comp.canDoVi,
            goalsVi: [
              `Trình bày rõ ràng đạt chuẩn ${comp.cefrLevel}`,
              "Sử dụng cấu trúc ngữ pháp & sắc thái phù hợp",
            ],
            rubricVersion: `cefr-speaking-${comp.cefrLevel.toLowerCase()}-v1`,
            rubricCriteriaVi: [
              "Hoàn thành nhiệm vụ giao tiếp",
              "Độ chính xác ngữ pháp & từ vựng",
              "Mạch lạc & sắc thái phù hợp",
            ],
            acceptableAlternatives: [
              "Any natural spoken response addressing the prompt clearly at target CEFR level.",
            ],
            requiresVoiceForSpeakingCredit: true,
            hints: [
              "Gợi ý 1: Nêu quan điểm chính trước, sau đó bổ sung 1–2 lý do ngắn gọn.",
              `Gợi ý 2: Dùng cụm nối và cấu trúc đặc trưng của ${comp.cefrLevel}.`,
              "Gợi ý 3: Giữ giọng điệu lịch sự, rõ ràng và kết lại bằng đề xuất cụ thể.",
            ],
          },
        });
      } else {
        // MCQ / Reading / Listening deterministic items
        const mcqData = getB1C2DeterministicQuestion(comp.cefrLevel, comp.skill, pool, v);
        out.push({
          code,
          bankPool: pool,
          competencyCode: comp.code,
          conceptCodes: comp.conceptCodes.map((c) => c.code),
          cefrLevel: comp.cefrLevel,
          skill: comp.skill,
          difficultyScore: diff,
          blockType: isOpen ? "WRITING_TASK" : "RECALL_CHOICE",
          itemFamily: `${prefix}-${comp.skill}-${comp.cefrLevel.toLowerCase()}`,
          contextCategory: `${slug}-${pool.toLowerCase()}-ctx-${v}`,
          contextHash: `hash:${code}`,
          isCurated: true,
          contentVersion: "v1.2.0",
          reviewStatus: "ACTIVE",
          payload: {
            kind: "MCQ",
            promptEn: mcqData.promptEn,
            ...(mcqData.audioScriptEn ? { audioScriptEn: mcqData.audioScriptEn } : {}),
            ...(mcqData.passageEn ? { passageEn: mcqData.passageEn } : {}),
            promptVi: comp.canDoVi,
            options: mcqData.options,
            correctIndex: mcqData.correctIndex,
            explanationVi: mcqData.explanationVi,
            hints: mcqData.hints,
          },
        });
      }
    }
  }
  return out;
}

function getB1C2DeterministicQuestion(
  level: CefrLevel,
  skill: CoachSkill,
  pool: "PRACTICE" | "ASSESSMENT_EXAM",
  variant: number,
): {
  promptEn: string;
  audioScriptEn?: string;
  passageEn?: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
  hints: [string, string, string];
} {
  // Select slot 0 (Practice #1), 1 (Practice #2), 2 (Exam #1), 3 (Exam #2)
  const slot = pool === "ASSESSMENT_EXAM" ? (variant === 1 ? 2 : 3) : variant === 1 ? 0 : 1;

  if (level === "B1") {
    if (skill === "grammarVocab") {
      const bank = [
        {
          promptEn: "The annual budget report ___ by the finance team last Friday.",
          options: ["prepared", "was prepared", "has prepare", "is preparing"],
          correctIndex: 1,
          explanationVi: "Chủ ngữ 'report' chịu tác động + 'last Friday' → bị động quá khứ đơn 'was prepared'.",
          hints: ["Gợi ý 1: Xác định câu chủ động hay bị động.", "Gợi ý 2: Dấu hiệu 'last Friday' là quá khứ đơn.", "Đáp án: was prepared."] as [string, string, string],
        },
        {
          promptEn: "If I ___ closer to the office, I wouldn't spend two hours commuting daily.",
          options: ["live", "lived", "would live", "am living"],
          correctIndex: 1,
          explanationVi: "Điều kiện loại 2 (giả định hiện tại): If + Quá khứ đơn ('lived'), would + V.",
          hints: ["Gợi ý 1: Xem vế chính có 'wouldn't spend'.", "Gợi ý 2: Vế If của điều kiện loại 2 chia quá khứ đơn.", "Đáp án: lived."] as [string, string, string],
        },
        {
          promptEn: "She told me that she ___ her presentation before the meeting started.",
          options: ["finishes", "had finished", "will finish", "is finishing"],
          correctIndex: 1,
          explanationVi: "Câu tường thuật ở quá khứ + hành động xảy ra trước 'started' → dùng quá khứ hoàn thành 'had finished'.",
          hints: ["Gợi ý 1: Chú ý động từ tường thuật 'told' ở quá khứ.", "Gợi ý 2: Hành động xảy ra trước một mốc quá khứ dùng had + V3.", "Đáp án: had finished."] as [string, string, string],
        },
        {
          promptEn: "We've been waiting for the delivery ___ over forty minutes.",
          options: ["since", "for", "during", "from"],
          correctIndex: 1,
          explanationVi: "Đi với khoảng thời gian ('over forty minutes') trong thì hiện tại hoàn thành tiếp diễn dùng 'for'.",
          hints: ["Gợi ý 1: 'over forty minutes' là khoảng thời gian hay mốc thời gian?", "Gợi ý 2: Khoảng thời gian đi với 'for', mốc thời gian đi với 'since'.", "Đáp án: for."] as [string, string, string],
        },
      ];
      return bank[slot % bank.length]!;
    }
    if (skill === "listening") {
      const bank = [
        {
          audioScriptEn:
            "Hi everyone, quick update about Friday's team lunch. Because the Italian restaurant downtown is closed for renovations, we've booked a table at the Vietnamese bistro next to Central Park at 12:30 instead. Please let me know if you have any dietary requests.",
          promptEn: "Why did the speaker change the restaurant for Friday's team lunch?",
          options: [
            "The original restaurant was too expensive.",
            "The Italian restaurant is closed for renovations.",
            "Everyone preferred Central Park.",
            "The lunch was moved to Saturday.",
          ],
          correctIndex: 1,
          explanationVi: "Người nói giải thích nhà hàng Ý đang đóng cửa sửa chữa ('closed for renovations') nên đổi sang quán Việt.",
          hints: ["Gợi ý 1: Nghe kỹ lý do sau từ 'Because'.", "Gợi ý 2: Chú ý cụm 'closed for renovations'.", "Đáp án: B."] as [string, string, string],
        },
        {
          audioScriptEn:
            "Attention passengers on Train 402 to Brighton. Due to signal maintenance near Gatwick, this service will depart from Platform 7 instead of Platform 3, and there will be a ten-minute delay. We apologize for the inconvenience.",
          promptEn: "What should passengers on Train 402 do?",
          options: [
            "Wait at Platform 3 as originally planned.",
            "Take a bus to Gatwick Airport.",
            "Go to Platform 7 and expect a 10-minute delay.",
            "Cancel their tickets immediately.",
          ],
          correctIndex: 2,
          explanationVi: "Thông báo cho biết tàu khởi hành ở Sân ga 7 ('Platform 7') và trễ 10 phút ('ten-minute delay').",
          hints: ["Gợi ý 1: Nghe số sân ga mới sau cụm 'depart from'.", "Gợi ý 2: Chú ý thời gian trễ được nhắc ở cuối câu.", "Đáp án: C."] as [string, string, string],
        },
        {
          audioScriptEn:
            "Hey Minh, I just checked the conference schedule. The UX design workshop we wanted to attend is already full, so I registered both of us for the mobile accessibility talk in Room 204 at 2 PM. Hope that works for you!",
          promptEn: "What did the speaker register them for?",
          options: [
            "The UX design workshop at 10 AM.",
            "A mobile accessibility talk in Room 204 at 2 PM.",
            "A keynote speech in the main hall.",
            "An online webinar tomorrow morning.",
          ],
          correctIndex: 1,
          explanationVi: "Vì workshop UX đã kín chỗ, người nói đăng ký buổi nói chuyện về 'mobile accessibility' tại Phòng 204 lúc 2 giờ chiều.",
          hints: ["Gợi ý 1: Workshop đầu tiên bị sao?", "Gợi ý 2: Nghe tên buổi nói chuyện sau cụm 'registered both of us for'.", "Đáp án: B."] as [string, string, string],
        },
        {
          audioScriptEn:
            "Welcome to City Fitness! Just a reminder that our swimming pool closes at 8 PM on weekdays for cleaning, although the weight room and cardio zone stay open until 10 PM. Locker keys are available at the front desk.",
          promptEn: "When does the swimming pool close on weekdays?",
          options: [
            "At 10 PM.",
            "At 8 PM.",
            "At 6 PM.",
            "It is closed all weekday.",
          ],
          correctIndex: 1,
          explanationVi: "Thông báo nêu rõ hồ bơi đóng cửa lúc 8 giờ tối các ngày trong tuần để vệ sinh ('closes at 8 PM on weekdays').",
          hints: ["Gợi ý 1: Phân biệt giờ đóng cửa của hồ bơi và phòng gym.", "Gợi ý 2: Hồ bơi đóng cửa sớm hơn để dọn vệ sinh.", "Đáp án: B."] as [string, string, string],
        },
      ];
      return bank[slot % bank.length]!;
    }
    // B1 Reading
    const bank = [
      {
        passageEn:
          "Although the new subway line cost 20% more than city planners originally estimated, daily traffic congestion along the eastern corridor dropped by nearly 30% within six months. Local shop owners also reported a steady rise in foot traffic near the new stations, suggesting that the long-term economic benefits may outweigh the initial construction expense.",
        promptEn: "What is the main takeaway of this passage?",
        options: [
          "The subway project was cancelled due to high costs.",
          "Despite exceeding its budget, the subway significantly reduced traffic and boosted local shops.",
          "Traffic congestion increased by 30% after the opening.",
          "Local businesses lost customers near the new stations.",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn văn nêu rõ dù chi phí vượt dự toán 20%, tuyến tàu điện đã giảm 30% tắc đường và giúp các cửa hàng địa phương đông khách hơn.",
        hints: ["Gợi ý 1: Chú ý mệnh đề tương phản bắt đầu bằng 'Although'.", "Gợi ý 2: Đọc thêm câu cuối về tác động đến các cửa hàng địa phương.", "Đáp án: B."] as [string, string, string],
      },
      {
        passageEn:
          "Many companies that switched to a four-day workweek during a recent six-month trial noticed surprising results. Employee stress levels fell sharply, and sick days dropped by almost half. Rather than losing productivity, most teams maintained or even improved their output by cutting unnecessary status meetings and using shared documents for routine updates.",
        promptEn: "How did most teams keep their productivity high during the four-day workweek trial?",
        options: [
          "By working longer hours on weekends.",
          "By hiring twice as many employees.",
          "By reducing unnecessary meetings and using shared documents for updates.",
          "By eliminating all team collaboration.",
        ],
        correctIndex: 2,
        explanationVi: "Câu cuối cho biết các nhóm giữ vững hiệu suất bằng cách cắt bỏ cuộc họp không cần thiết và dùng tài liệu dùng chung.",
        hints: ["Gợi ý 1: Tìm cụm 'maintained or even improved their output by...'.", "Gợi ý 2: Xem hai hành động cụ thể sau chữ 'by'.", "Đáp án: C."] as [string, string, string],
      },
      {
        passageEn:
          "Urban rooftop gardens are becoming a popular way to cool down dense apartment buildings during hot summers. Beyond lowering indoor temperatures by up to three degrees, these green spaces absorb heavy rainwater that would otherwise flood city streets, while giving residents a quiet place to grow herbs and vegetables.",
        promptEn: "Which benefit of rooftop gardens is NOT mentioned in the passage?",
        options: [
          "Lowering indoor temperatures in summer.",
          "Absorbing heavy rainwater to reduce street flooding.",
          "Providing space for residents to grow herbs and vegetables.",
          "Generating solar electricity for the apartment building.",
        ],
        correctIndex: 3,
        explanationVi: "Đoạn văn nhắc đến làm mát, thấm nước mưa và trồng rau thơm/rau củ, hoàn toàn không nhắc đến phát điện mặt trời.",
        hints: ["Gợi ý 1: Câu hỏi hỏi lợi ích nào KHÔNG được nhắc tới ('NOT mentioned').", "Gợi ý 2: Đối chiếu từng đáp án với 2 câu trong đoạn văn.", "Đáp án: D."] as [string, string, string],
      },
      {
        passageEn:
          "When booking flights online, travelers often assume that buying tickets on a Tuesday midnight guarantees the lowest fare. However, recent aviation pricing studies show that fare changes depend far more on seat availability and how far in advance you book—typically one to three months ahead for international trips—than on the specific day of the week.",
        promptEn: "According to the passage, what matters most for getting a good flight price?",
        options: [
          "Booking strictly at midnight on Tuesday.",
          "Seat availability and booking far enough in advance.",
          "Waiting until the day before departure.",
          "Using only mobile apps instead of websites.",
        ],
        correctIndex: 1,
        explanationVi: "Nghiên cứu cho thấy giá vé phụ thuộc nhiều hơn vào lượng ghế trống ('seat availability') và thời điểm đặt trước ('how far in advance').",
        hints: ["Gợi ý 1: Đọc kỹ câu bắt đầu bằng 'However'.", "Gợi ý 2: Tìm hai yếu tố đứng sau 'depend far more on'.", "Đáp án: B."] as [string, string, string],
      },
    ];
    return bank[slot % bank.length]!;
  }

  if (level === "B2") {
    if (skill === "grammarVocab") {
      const bank = [
        {
          promptEn: "___ the tight deadline, the engineering team delivered the release with zero critical bugs.",
          options: ["Although", "Despite", "Even though", "Whereas"],
          correctIndex: 1,
          explanationVi: "'the tight deadline' là cụm danh từ nên bắt buộc dùng 'Despite', không dùng 'Although/Even though'.",
          hints: ["Gợi ý 1: Xác định sau chỗ trống là mệnh đề hay cụm danh từ.", "Gợi ý 2: Sau cụm danh từ dùng Despite / In spite of.", "Đáp án: Despite."] as [string, string, string],
        },
        {
          promptEn: "If we ___ the server logs earlier, we would have prevented the outage.",
          options: ["checked", "had checked", "would check", "have checked"],
          correctIndex: 1,
          explanationVi: "Điều kiện loại 3 (giả định trái quá khứ): If + had + V3, would have + V3.",
          hints: ["Gợi ý 1: Vế chính là 'would have prevented'.", "Gợi ý 2: Vế If điều kiện loại 3 dùng Quá khứ hoàn thành.", "Đáp án: had checked."] as [string, string, string],
        },
        {
          promptEn: "Not only ___ the presentation early, but she also prepared backup charts for every question.",
          options: ["she finished", "did she finish", "she had finished", "was she finishing"],
          correctIndex: 1,
          explanationVi: "'Not only' đứng đầu câu kích hoạt đảo ngữ: Not only + trợ động từ + S + V ('did she finish').",
          hints: ["Gợi ý 1: Chú ý cụm 'Not only' đứng ở đầu câu.", "Gợi ý 2: Khi đảo ngữ ở quá khứ đơn, đưa 'did' lên trước chủ ngữ.", "Đáp án: did she finish."] as [string, string, string],
        },
      ];
      return bank[slot % bank.length]!;
    }
    if (skill === "listening") {
      const bank = [
        {
          audioScriptEn:
            "Good morning, team. Before we finalize the Q4 marketing budget, I want to flag one risk: our paid social acquisition costs rose 18% last quarter. Instead of pouring more money into the same channels, I suggest reallocating 25% toward customer referrals and partner webinars.",
          promptEn: "What does the speaker recommend for the Q4 marketing budget?",
          options: [
            "Increasing spending on paid social ads by 18%.",
            "Shifting 25% of the budget toward referrals and partner webinars.",
            "Freezing all marketing campaigns until next year.",
            "Cancelling partner webinars to save money.",
          ],
          correctIndex: 1,
          explanationVi: "Người nói đề xuất chuyển 25% ngân sách sang giới thiệu khách hàng ('customer referrals') và hội thảo đối tác ('partner webinars').",
          hints: ["Gợi ý 1: Nghe kỹ đề xuất sau cụm 'I suggest'.", "Gợi ý 2: Chú ý con số 25% và hai kênh mới.", "Đáp án: B."] as [string, string, string],
        },
        {
          audioScriptEn:
            "On today's tech podcast, we're examining why so many smart-home gadgets struggle after their first year. While customers love the initial convenience, frustration quickly builds when manufacturers stop pushing security updates or lock basic features behind unexpected monthly subscriptions.",
          promptEn: "According to the podcast host, what frustrates smart-home users most?",
          options: [
            "Devices are too difficult to plug into wall outlets.",
            "Stopped security updates and unexpected subscription fees for basic features.",
            "Smart-home devices use too much paint.",
            "There are not enough colors available.",
          ],
          correctIndex: 1,
          explanationVi: "Người dẫn chương trình chỉ ra 2 nguyên nhân gây khó chịu: ngừng cập nhật bảo mật và khóa tính năng cơ bản sau gói thuê bao hàng tháng.",
          hints: ["Gợi ý 1: Nghe kỹ vế sau cụm 'frustration quickly builds when...'.", "Gợi ý 2: Chú ý hai vấn đề về cập nhật và phí hàng tháng.", "Đáp án: B."] as [string, string, string],
        },
      ];
      return bank[slot % bank.length]!;
    }
    // B2 Reading
    const bank = [
      {
        passageEn:
          "While workplace automation displaced a noticeable share of routine clerical roles over the past decade, it simultaneously generated sustained demand for analysts who can audit automated decisions and handle edge cases. Economists therefore argue that reskilling programs should emphasize judgment, cross-functional communication, and data literacy rather than narrow tool training.",
        promptEn: "Which statement best reflects the author's balanced view?",
        options: [
          "Automation only destroys jobs without creating new ones.",
          "Automation had both disruptive and job-creating effects, requiring broader reskilling.",
          "Data oversight is no longer needed in modern offices.",
          "Clerical roles doubled after automation was introduced.",
        ],
        correctIndex: 1,
        explanationVi: "Cấu trúc 'While..., it simultaneously...' thể hiện đánh giá cân bằng hai mặt của tự động hóa và nhấn mạnh đào tạo lại kỹ năng rộng hơn.",
        hints: ["Gợi ý 1: Chú ý cặp từ 'While' và 'simultaneously'.", "Gợi ý 2: Tác giả nêu cả tác động thay thế lẫn tạo nhu cầu mới.", "Đáp án: B."] as [string, string, string],
      },
      {
        passageEn:
          "Several European cities have begun replacing asphalt schoolyards with shaded gardens, wooden climbing structures, and permeable stone paths. Early evaluations indicate not only cooler microclimates during summer heatwaves, but also calmer play dynamics and fewer minor injuries compared with traditional concrete playgrounds.",
        promptEn: "What unexpected social outcome was observed in the redesigned schoolyards?",
        options: [
          "Students stopped going outside during breaks.",
          "Calmer play dynamics and fewer minor injuries.",
          "Higher maintenance bills for asphalt repair.",
          "Longer school hours in summer.",
        ],
        correctIndex: 1,
        explanationVi: "Đoạn văn cho biết sân trường xanh giúp không khí mát hơn, đồng thời học sinh chơi hòa nhã hơn và ít chấn thương nhẹ hơn.",
        hints: ["Gợi ý 1: Đọc câu thứ hai sau cụm 'not only... but also'.", "Gợi ý 2: Chú ý cụm 'calmer play dynamics'.", "Đáp án: B."] as [string, string, string],
      },
    ];
    return bank[slot % bank.length]!;
  }

  if (level === "C1") {
    if (skill === "grammarVocab") {
      const bank = [
        {
          promptEn: "Seldom ___ such a transparent post-mortem report from a large enterprise.",
          options: ["we have seen", "have we seen", "did we saw", "we saw"],
          correctIndex: 1,
          explanationVi: "Trạng từ phủ định 'Seldom' đứng đầu câu bắt buộc đảo ngữ: Seldom + trợ động từ + S + V ('have we seen').",
          hints: ["Gợi ý 1: 'Seldom' đầu câu kích hoạt đảo ngữ.", "Gợi ý 2: Đưa trợ động từ 'have' lên trước chủ ngữ 'we'.", "Đáp án: have we seen."] as [string, string, string],
        },
        {
          promptEn: "Policymakers must ___ a delicate balance between rapid innovation and consumer privacy.",
          options: ["do", "make", "strike", "put"],
          correctIndex: 2,
          explanationVi: "Collocation chuẩn C1 là 'strike a balance' (tìm được sự cân bằng).",
          hints: ["Gợi ý 1: Đây là câu hỏi collocation chuẩn bản ngữ.", "Gợi ý 2: Động từ đi với 'a delicate balance' là 'strike'.", "Đáp án: strike."] as [string, string, string],
        },
        {
          promptEn: "Had the board intervened earlier, the subsidiary ___ forced to restructure its debt.",
          options: ["will not be", "would not have been", "had not been", "was not"],
          correctIndex: 1,
          explanationVi: "Đảo ngữ điều kiện loại 3 ('Had + S + V3') đi với mệnh đề chính 'would not have been'.",
          hints: ["Gợi ý 1: 'Had the board intervened' là dạng đảo ngữ của 'If the board had intervened'.", "Gợi ý 2: Vế chính điều kiện loại 3 dùng would have + V3.", "Đáp án: would not have been."] as [string, string, string],
        },
      ];
      return bank[slot % bank.length]!;
    }
    if (skill === "listening") {
      return {
        audioScriptEn:
          "While the preliminary trial data appears to point toward a meaningful correlation between sleep regularity and cognitive resilience, we should refrain from drawing definitive causal conclusions until the multi-year follow-up cohort is peer-reviewed.",
        promptEn: "Why does the speaker use cautious phrasing like 'appears to point toward' and 'refrain from drawing definitive conclusions'?",
        options: [
          "To express absolute certainty about the findings.",
          "To apply academic hedging and avoid overclaiming before peer review.",
          "To dismiss the trial data as completely invalid.",
          "To argue that sleep has no impact on cognition.",
        ],
        correctIndex: 1,
        explanationVi: "Ngôn ngữ rào đón học thuật (hedging) giúp trình bày kết quả sơ bộ một cách thận trọng trước khi có phản biện khoa học.",
        hints: ["Gợi ý 1: Chú ý sắc thái thận trọng của 'appears to' và 'refrain from'.", "Gợi ý 2: Đây là kỹ thuật hedging trong văn phong C1.", "Đáp án: B."] as [string, string, string],
      };
    }
    return {
      passageEn:
        "Although the longitudinal findings appear to suggest a correlation between flexible zoning and housing affordability, causal claims remain premature. Local tax incentives, transit investments, and demographic shifts occurred concurrently, making it difficult to isolate the effect of any single policy lever.",
      promptEn: "Why does the author consider causal claims premature?",
      options: [
        "Because no data was collected on housing affordability.",
        "Because multiple overlapping factors occurred at the same time, making it hard to isolate one cause.",
        "Because flexible zoning was never implemented.",
        "Because demographic shifts stopped completely.",
      ],
      correctIndex: 1,
      explanationVi: "Tác giả nêu rõ nhiều yếu tố xảy ra song song ('occurred concurrently') nên khó tách riêng tác động nhân quả của một chính sách đơn lẻ.",
      hints: ["Gợi ý 1: Đọc câu thứ hai để xem điều gì xảy ra song song.", "Gợi ý 2: Chú ý cụm 'occurred concurrently' và 'isolate the effect'.", "Đáp án: B."] as [string, string, string],
    };
  }

  // C2
  if (skill === "grammarVocab") {
    const bank = [
      {
        promptEn: "Compelling ___ the proposal may appear, it rests on untested macroeconomic assumptions.",
        options: ["although", "though", "despite", "however"],
        correctIndex: 1,
        explanationVi: "Cấu trúc nhượng bộ đảo tính từ C2: Adjective + though/as + S + may + V.",
        hints: ["Gợi ý 1: Tính từ 'Compelling' được đảo lên đầu câu.", "Gợi ý 2: Dùng 'though' hoặc 'as' ngay sau tính từ đảo.", "Đáp án: though."] as [string, string, string],
      },
      {
        promptEn: "Having scrutinized the longitudinal dataset, ___ an unambiguous divergence in outcomes.",
        options: [
          "the conclusion revealed",
          "it was discovered",
          "the researchers identified",
          "there appeared",
        ],
        correctIndex: 2,
        explanationVi: "Chủ ngữ của mệnh đề chính phải trùng với chủ thể thực hiện 'Having scrutinized' ('the researchers') để tránh dangling participle.",
        hints: ["Gợi ý 1: Ai là người thực hiện hành động 'Having scrutinized'?", "Gợi ý 2: Chủ ngữ vế sau phải là người ('the researchers').", "Đáp án: the researchers identified."] as [string, string, string],
      },
    ];
    return bank[slot % bank.length]!;
  }
  if (skill === "listening") {
    return {
      audioScriptEn:
        "If I were to put it diplomatically, one might describe last month's platform migration as somewhat less than seamless—particularly for enterprise accounts that woke up to missing permissions on a Monday morning.",
      promptEn: "What is the pragmatic meaning of the speaker's understatement 'somewhat less than seamless'?",
      options: [
        "The migration went almost flawlessly.",
        "The migration ran into serious problems, phrased diplomatically.",
        "The speaker did not follow the migration.",
        "The migration was delayed until next quarter.",
      ],
      correctIndex: 1,
      explanationVi: "Lối nói giảm nói tránh (understatement) 'somewhat less than seamless' diễn đạt ngoại giao rằng quá trình chuyển đổi gặp sự cố lớn.",
      hints: ["Gợi ý 1: Chú ý sắc thái mỉa mai nhẹ của 'put it diplomatically'.", "Gợi ý 2: Nghe ví dụ cụ thể về lỗi phân quyền sáng thứ Hai.", "Đáp án: B."] as [string, string, string],
    };
  }
  return {
    passageEn:
      "Critics of algorithmic curation seldom dispute its efficiency at surfacing familiar tastes; rather, their unease centers on the subtle narrowing of cultural serendipity. When every recommendation is optimized for immediate engagement, the friction required to encounter genuinely unfamiliar ideas quietly erodes.",
    promptEn: "What is the core concern of critics mentioned in the passage?",
    options: [
      "Algorithms are too slow at recommending familiar content.",
      "Optimizing for immediate engagement gradually reduces exposure to unfamiliar ideas.",
      "Users prefer more technical friction when loading pages.",
      "Cultural diversity has doubled under algorithmic feeds.",
    ],
    correctIndex: 1,
    explanationVi: "Các nhà phê bình lo ngại việc tối ưu cho tương tác tức thì làm thu hẹp cơ hội tình cờ tiếp xúc với các ý tưởng mới lạ.",
    hints: ["Gợi ý 1: Chú ý cụm 'subtle narrowing of cultural serendipity'.", "Gợi ý 2: Đọc câu cuối về hệ quả của 'optimized for immediate engagement'.", "Đáp án: B."] as [string, string, string],
  };
}

export const CURATED_PRACTICE_BANK_B1_C2: CuratedBankItem[] =
  buildB1C2Items("PRACTICE");

export const CURATED_ASSESSMENT_BANK_B1_C2: CuratedBankItem[] =
  buildB1C2Items("ASSESSMENT_EXAM");
