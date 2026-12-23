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
                ? `In this ${comp.cefrLevel} scenario, how would you respond clearly and persuasively while maintaining the right tone?`
                : `Follow-up perspective (${comp.cefrLevel}): What trade-offs would you highlight if a colleague disagreed?`,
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
          contentVersion: "v1.1.0",
          reviewStatus: "ACTIVE",
          payload: {
            kind: "MCQ",
            promptEn: mcqData.promptEn,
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
  options: string[];
  correctIndex: number;
  explanationVi: string;
  hints: [string, string, string];
} {
  const tag = pool === "ASSESSMENT_EXAM" ? "Exam" : `Practice #${variant}`;
  if (level === "B1") {
    if (skill === "grammarVocab") {
      return variant === 1 && pool === "PRACTICE"
        ? {
            promptEn: `[B1 ${tag}] The annual budget report ___ by the finance team last Friday.`,
            options: ["prepared", "was prepared", "has prepare", "is preparing"],
            correctIndex: 1,
            explanationVi: "Chủ ngữ 'report' chịu tác động + 'last Friday' -> bị động quá khứ đơn 'was prepared'.",
            hints: ["Gợi ý 1: Xác định câu chủ động hay bị động.", "Gợi ý 2: Dấu hiệu 'last Friday' là quá khứ đơn.", "Đáp án: was prepared."],
          }
        : {
            promptEn: `[B1 ${tag}] If I ___ closer to the office, I wouldn't spend two hours commuting daily.`,
            options: ["live", "lived", "would live", "am living"],
            correctIndex: 1,
            explanationVi: "Điều kiện loại 2 (giả định hiện tại): If + Quá khứ đơn ('lived'), would + V.",
            hints: ["Gợi ý 1: Xem vế chính có 'wouldn't spend'.", "Gợi ý 2: Vế If của điều kiện loại 2 chia quá khứ đơn.", "Đáp án: lived."],
          };
    }
    return {
      promptEn: `[B1 ${skill} · ${tag}] Speaker/Text: "Although the new subway line cost more than expected, daily traffic congestion dropped by 30%." What is the main takeaway?`,
      options: [
        "The subway was cancelled due to cost.",
        "Despite high costs, the subway significantly reduced traffic.",
        "Traffic increased by 30%.",
        "No one uses the new subway.",
      ],
      correctIndex: 1,
      explanationVi: "'Although' nêu tương phản: dù chi phí cao nhưng tắc nghẽn giao thông giảm mạnh 30%.",
      hints: ["Gợi ý 1: Chú ý liên từ 'Although'.", "Gợi ý 2: 'dropped by 30%' nghĩa là giảm 30%.", "Đáp án: B."],
    };
  }

  if (level === "B2") {
    if (skill === "grammarVocab") {
      return variant === 1 && pool === "PRACTICE"
        ? {
            promptEn: `[B2 ${tag}] ___ the tight deadline, the engineering team delivered the release with zero critical bugs.`,
            options: ["Although", "Despite", "Even though", "Whereas"],
            correctIndex: 1,
            explanationVi: "'the tight deadline' là cụm danh từ nên bắt buộc dùng 'Despite', không dùng 'Although/Even though'.",
            hints: ["Gợi ý 1: Xác định sau chỗ trống là mệnh đề hay cụm danh từ.", "Gợi ý 2: Sau cụm danh từ dùng Despite / In spite of.", "Đáp án: Despite."],
          }
        : {
            promptEn: `[B2 ${tag}] If we ___ the server logs earlier, we would have prevented the outage.`,
            options: ["checked", "had checked", "would check", "have checked"],
            correctIndex: 1,
            explanationVi: "Điều kiện loại 3 (giả định trái quá khứ): If + had + V3, would have + V3.",
            hints: ["Gợi ý 1: Vế chính là 'would have prevented'.", "Gợi ý 2: Vế If điều kiện loại 3 dùng Quá khứ hoàn thành.", "Đáp án: had checked."],
          };
    }
    return {
      promptEn: `[B2 ${skill} · ${tag}] Report excerpt: "While automation displaced routine clerical roles, it simultaneously created demand for data oversight." Which statement best reflects the author's balanced view?`,
      options: [
        "Automation only destroys jobs.",
        "Automation had both disruptive and job-creating effects.",
        "Data oversight is no longer needed.",
        "Clerical roles doubled after automation.",
      ],
      correctIndex: 1,
      explanationVi: "Cấu trúc 'While..., it simultaneously...' thể hiện đánh giá cân bằng hai mặt của tự động hóa.",
      hints: ["Gợi ý 1: Chú ý cặp từ 'While' và 'simultaneously'.", "Gợi ý 2: Tác giả nêu cả tác động thay thế lẫn tạo nhu cầu mới.", "Đáp án: B."],
    };
  }

  if (level === "C1") {
    if (skill === "grammarVocab") {
      return variant === 1 && pool === "PRACTICE"
        ? {
            promptEn: `[C1 ${tag}] Seldom ___ such a transparent post-mortem report from a large enterprise.`,
            options: ["we have seen", "have we seen", "did we saw", "we saw"],
            correctIndex: 1,
            explanationVi: "Trạng từ phủ định 'Seldom' đứng đầu câu bắt buộc đảo ngữ: Seldom + trợ động từ + S + V ('have we seen').",
            hints: ["Gợi ý 1: 'Seldom' đầu câu kích hoạt đảo ngữ.", "Gợi ý 2: Đưa trợ động từ 'have' lên trước chủ ngữ 'we'.", "Đáp án: have we seen."],
          }
        : {
            promptEn: `[C1 ${tag}] Policymakers must ___ a delicate balance between rapid innovation and consumer privacy.`,
            options: ["do", "make", "strike", "put"],
            correctIndex: 2,
            explanationVi: "Collocation chuẩn C1 là 'strike a balance' (tìm được sự cân bằng).",
            hints: ["Gợi ý 1: Đây là câu hỏi collocation chuẩn bản ngữ.", "Gợi ý 2: Động từ đi với 'a delicate balance' là 'strike'.", "Đáp án: strike."],
          };
    }
    return {
      promptEn: `[C1 ${skill} · ${tag}] Excerpt: "The findings appear to suggest a correlation, though causal claims remain premature." Why does the speaker use 'appear to suggest' and 'premature'?`,
      options: [
        "To express absolute certainty",
        "To apply academic hedging and avoid overclaiming",
        "To reject the entire study as fraudulent",
        "To change the subject abruptly",
      ],
      correctIndex: 1,
      explanationVi: "Cụm 'appear to suggest' và 'remain premature' là ngôn ngữ rào đón học thuật (hedging) giúp tránh kết luận quá đà.",
      hints: ["Gợi ý 1: Chú ý sắc thái thận trọng của 'appear to' và 'premature'.", "Gợi ý 2: Đây là kỹ thuật hedging trong văn phong C1.", "Đáp án: B."],
    };
  }

  // C2
  if (skill === "grammarVocab") {
    return variant === 1 && pool === "PRACTICE"
      ? {
          promptEn: `[C2 ${tag}] Compelling ___ the proposal may appear, it rests on untested macroeconomic assumptions.`,
          options: ["although", "though", "despite", "however"],
          correctIndex: 1,
          explanationVi: "Cấu trúc nhượng bộ đảo tính từ C2: Adjective + though/as + S + may + V.",
          hints: ["Gợi ý 1: Tính từ 'Compelling' được đảo lên đầu câu.", "Gợi ý 2: Dùng 'though' hoặc 'as' ngay sau tính từ đảo.", "Đáp án: though."],
        }
      : {
          promptEn: `[C2 ${tag}] Having scrutinized the longitudinal dataset, ___ an unambiguous divergence in outcomes.`,
          options: [
            "the conclusion revealed",
            "it was discovered",
            "the researchers identified",
            "there appeared",
          ],
          correctIndex: 2,
          explanationVi: "Chủ ngữ của mệnh đề chính phải trùng với chủ thể thực hiện 'Having scrutinized' ('the researchers') để tránh dangling participle.",
          hints: ["Gợi ý 1: Ai là người thực hiện hành động 'Having scrutinized'?", "Gợi ý 2: Chủ ngữ vế sau phải là người ('the researchers').", "Đáp án: the researchers identified."],
        };
  }

  return {
    promptEn: `[C2 ${skill} · ${tag}] Remark: "One might politely describe the rollout as somewhat less than seamless." What is the pragmatic meaning of this understatement?`,
    options: [
      "The rollout went flawlessly.",
      "The rollout encountered significant problems, stated diplomatically.",
      "The speaker did not observe the rollout.",
      "The rollout was postponed indefinitely.",
    ],
    correctIndex: 1,
    explanationVi: "Cụm 'somewhat less than seamless' là lối nói giảm nói tránh (understatement) ngoại giao chỉ việc triển khai gặp nhiều trục trặc.",
    hints: ["Gợi ý 1: Chú ý sắc thái ngoại giao 'politely describe' + 'less than seamless'.", "Gợi ý 2: Understatement trong tiếng Anh bản ngữ giảm nhẹ lời chê.", "Đáp án: B."],
  };
}

export const CURATED_PRACTICE_BANK_B1_C2: CuratedBankItem[] =
  buildB1C2Items("PRACTICE");

export const CURATED_ASSESSMENT_BANK_B1_C2: CuratedBankItem[] =
  buildB1C2Items("ASSESSMENT_EXAM");
