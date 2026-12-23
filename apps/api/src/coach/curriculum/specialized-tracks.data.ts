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

export interface SpecializedTrackDef {
  code: string;
  version: string;
  trackType: CurriculumTrackType;
  titleEn: string;
  titleVi: string;
  descriptionVi: string;
  recommendedMinLevel: CefrLevel;
  concepts: CuratedConceptSpec[];
  competencies: CuratedCompetencySpec[];
  practiceItems: CuratedBankItem[];
  assessmentItems: CuratedBankItem[];
}

function makeTrackItems(
  trackCode: string,
  competencies: CuratedCompetencySpec[],
  pool: "PRACTICE" | "ASSESSMENT_EXAM",
): CuratedBankItem[] {
  const prefix = pool === "PRACTICE" ? "prac" : "exam";
  return competencies.map((comp, idx) => {
    const slug = comp.code.replace(/[^a-z0-9-]/gi, "-");
    const code = `${prefix}:${slug}-01`;
    const isOpen = comp.skill === "writing" || comp.skill === "speaking";
    return {
      code,
      bankPool: pool,
      competencyCode: comp.code,
      conceptCodes: comp.conceptCodes.map((c) => c.code),
      cefrLevel: comp.cefrLevel,
      skill: comp.skill,
      difficultyScore: comp.cefrLevel === "A2" ? 2.3 : comp.cefrLevel === "B1" ? 3.3 : 4.3,
      blockType: isOpen
        ? comp.skill === "speaking"
          ? "VOICE_ROLEPLAY"
          : "WRITING_TASK"
        : "RECALL_CHOICE",
      itemFamily: `${prefix}-${trackCode}`,
      contextCategory: `${trackCode}-${pool.toLowerCase()}-${idx + 1}`,
      contextHash: `hash:${code}`,
      isCurated: true,
      contentVersion: "v1.0.0",
      reviewStatus: "ACTIVE",
      payload: isOpen
        ? comp.skill === "writing"
          ? {
              kind: "WRITING",
              promptEn: `[${trackCode.toUpperCase()} · ${pool === "ASSESSMENT_EXAM" ? "Exam" : "Practice"}] ${comp.canDoEn} Write 50–100 words for a realistic scenario.`,
              promptVi: comp.canDoVi,
              minWords: 40,
              targetWords: "50–100 words",
              rubricVersion: `spec-${trackCode}-v1`,
              rubricCriteriaVi: ["Đúng mục tiêu chuyên đề", "Ngữ pháp & từ vựng chính xác", "Văn phong chuyên nghiệp"],
              acceptableAlternatives: ["Any clear, accurate professional response meeting the scenario goal."],
              hints: [
                "Gợi ý 1: Mở đầu nêu thẳng mục đích giao tiếp.",
                "Gợi ý 2: Đưa 1–2 chi tiết cụ thể (thời gian, con số, đề xuất).",
                "Gợi ý 3: Kết thúc lịch sự với lời kêu gọi hành động rõ ràng.",
              ],
            }
          : {
              kind: "SPEAKING",
              scenarioTitleVi: `${trackCode.toUpperCase()} · ${comp.realWorldScenariosVi[0] ?? "Thực hành"}`,
              aiOpeningEn: `Welcome to this ${trackCode} simulation. Please respond naturally: ${comp.canDoEn}`,
              promptVi: comp.canDoVi,
              goalsVi: ["Trả lời tự nhiên đúng tình huống", "Sử dụng từ vựng chuyên đề chính xác"],
              rubricVersion: `spec-${trackCode}-v1`,
              rubricCriteriaVi: ["Hoàn thành mục tiêu giao tiếp", "Độ chính xác và tự nhiên"],
              acceptableAlternatives: ["Any natural spoken response fulfilling the prompt."],
              requiresVoiceForSpeakingCredit: true,
              hints: [
                "Gợi ý 1: Bắt đầu bằng cụm chào/chuyển ý tự nhiên.",
                "Gợi ý 2: Nêu rõ thông tin chính trong 2–3 câu.",
                "Gợi ý 3: Xác nhận lại với đối phương để kết thúc chuyên nghiệp.",
              ],
            }
        : {
            kind: "MCQ",
            promptEn: `[${trackCode.toUpperCase()} · ${pool === "ASSESSMENT_EXAM" ? "Exam" : "Practice"}] Choose the most accurate option for: ${comp.canDoEn}`,
            promptVi: comp.canDoVi,
            options: [
              "Informal slang inappropriate for context",
              "Clear, accurate expression matching professional/target register",
              "Grammatically incomplete fragment",
              "Unrelated off-topic response",
            ],
            correctIndex: 1,
            explanationVi: `Đáp án B truyền đạt chính xác, đúng ngữ pháp và phù hợp ngữ cảnh ${trackCode.toUpperCase()}.`,
            hints: [
              "Gợi ý 1: Loại bỏ các phương án sai sắc thái hoặc thiếu cấu trúc.",
              "Gợi ý 2: Chọn cách diễn đạt rõ ràng, chuẩn văn phong mục tiêu.",
              "Đáp án: B.",
            ],
          },
    };
  });
}

function buildTrack(params: {
  code: string;
  titleEn: string;
  titleVi: string;
  descriptionVi: string;
  recommendedMinLevel: CefrLevel;
  concepts: CuratedConceptSpec[];
  competencies: CuratedCompetencySpec[];
}): SpecializedTrackDef {
  return {
    code: params.code,
    version: "v1.0.0",
    trackType: "SPECIALIZED",
    titleEn: params.titleEn,
    titleVi: params.titleVi,
    descriptionVi: params.descriptionVi,
    recommendedMinLevel: params.recommendedMinLevel,
    concepts: params.concepts,
    competencies: params.competencies,
    practiceItems: makeTrackItems(params.code, params.competencies, "PRACTICE"),
    assessmentItems: makeTrackItems(params.code, params.competencies, "ASSESSMENT_EXAM"),
  };
}

export const SPECIALIZED_TRACKS: SpecializedTrackDef[] = [
  // 1. TOEIC Track
  buildTrack({
    code: "spec-toeic",
    titleEn: "TOEIC Listening & Reading Mastery",
    titleVi: "Chuyên đề TOEIC (Part 1–7)",
    descriptionVi:
      "Lộ trình chuyên sâu cho mục tiêu TOEIC 650–850+: ngữ pháp Part 5–6, đọc hiểu email/biểu mẫu Part 7 và bẫy nghe Part 2–4.",
    recommendedMinLevel: "B1",
    concepts: [
      {
        code: "concept:spec-toeic-word-forms",
        cefrLevel: "B1",
        domain: "GRAMMAR",
        isPreA1Bridge: false,
        titleEn: "TOEIC Part 5 Word Families & Collocations",
        titleVi: "Từ loại (Word Families) & Cụm từ kinh doanh Part 5",
        explanationVi: "Xác định nhanh vị trí danh/động/tính/trạng từ xung quanh chỗ trống để đạt tốc độ cao.",
        commonMistakes: [{ wrongEn: "The proposal was approve quick.", rightEn: "The proposal was approved quickly.", whyVi: "Cần trạng từ bổ nghĩa cho động từ bị động." }],
        examples: [{ en: "All reimbursement requests must be submitted promptly.", vi: "Mọi yêu cầu hoàn ứng phải được nộp kịp thời." }],
        contentVersion: "v1.0.0",
      },
      {
        code: "concept:spec-toeic-paraphrase-traps",
        cefrLevel: "B2",
        domain: "DISCOURSE",
        isPreA1Bridge: false,
        titleEn: "TOEIC Listening & Reading Paraphrase Recognition",
        titleVi: "Nhận diện diễn đạt đồng nghĩa (Paraphrase) & Bẫy lặp từ",
        explanationVi: "Đáp án đúng trong TOEIC thường diễn đạt lại ý bằng từ đồng nghĩa thay vì lặp nguyên văn từ khóa.",
        commonMistakes: [{ wrongEn: "Choosing an option solely because it repeats one word from audio.", rightEn: "Matching full meaning via synonyms (e.g., 'postpone' = 'reschedule').", whyVi: "Bẫy lặp từ là nguyên nhân mất điểm phổ biến nhất ở Part 2–4." }],
        examples: [{ en: "'Out of stock' in the email corresponds to 'currently unavailable' in the answer.", vi: "'Hết hàng' tương ứng với 'hiện không có sẵn'." }],
        contentVersion: "v1.0.0",
      },
    ],
    competencies: [
      {
        code: "spec:toeic-gv-part5-6",
        cefrLevel: "B1",
        skill: "grammarVocab",
        tier: "SPECIALIZED",
        canDoEn: "Solve TOEIC Part 5–6 word form, tense, and business collocation questions accurately under time pressure.",
        canDoVi: "Giải chính xác câu hỏi từ loại, thì và từ vựng kinh doanh TOEIC Part 5–6.",
        teachingNotesVi: "Tập trung cấu trúc câu doanh nghiệp và từ loại.",
        realWorldScenariosVi: ["TOEIC Part 5–6"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-toeic-word-forms", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 1,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:toeic-li-part2-4",
        cefrLevel: "B1",
        skill: "listening",
        tier: "SPECIALIZED",
        canDoEn: "Avoid homophone/keyword traps and identify paraphrases in TOEIC Part 2–4 announcements and dialogues.",
        canDoVi: "Tránh bẫy đồng âm/lặp từ và nhận diện paraphrase trong TOEIC Part 2–4.",
        teachingNotesVi: "Nghe ý chính và chức năng câu hỏi Wh-/Yes-No.",
        realWorldScenariosVi: ["TOEIC Part 2–4"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-toeic-paraphrase-traps", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 2,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:toeic-rd-part7-multi",
        cefrLevel: "B2",
        skill: "reading",
        tier: "SPECIALIZED",
        canDoEn: "Cross-reference details across double/triple business passages (emails, invoices, schedules) in Part 7.",
        canDoVi: "Đối chiếu chéo thông tin giữa nhiều văn bản doanh nghiệp (email, hóa đơn, lịch trình) trong Part 7.",
        teachingNotesVi: "Đọc câu hỏi trước rồi định vị thông tin chéo giữa 2 văn bản.",
        realWorldScenariosVi: ["TOEIC Part 7"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-toeic-paraphrase-traps", weight: 1.0 }],
        prerequisiteCodes: ["spec:toeic-gv-part5-6"],
        orderIndex: 3,
        contentVersion: "v1.0.0",
      },
    ],
  }),

  // 2. Workplace Track
  buildTrack({
    code: "spec-workplace",
    titleEn: "Workplace & Business English",
    titleVi: "Chuyên đề Tiếng Anh Công Sở",
    descriptionVi:
      "Giao tiếp công sở chuyên nghiệp: viết email điều phối, họp nhóm quốc tế, báo cáo tiến độ và đàm phán lịch sự.",
    recommendedMinLevel: "B1",
    concepts: [
      {
        code: "concept:spec-work-email-structure",
        cefrLevel: "B1",
        domain: "PRAGMATICS",
        isPreA1Bridge: false,
        titleEn: "Clear Action-Oriented Business Emails",
        titleVi: "Cấu trúc Email công sở rõ hành động (BLUF)",
        explanationVi: "Đặt mục đích ở dòng đầu, gạch đầu dòng các mốc quan trọng và nêu rõ hành động cần phản hồi.",
        commonMistakes: [{ wrongEn: "Please do this asap.", rightEn: "Could you please share the updated draft by Thursday at 3 PM?", whyVi: "Nêu rõ hạn chót và giọng điệu tôn trọng giúp phối hợp hiệu quả hơn." }],
        examples: [{ en: "I'm writing to follow up on the Q3 onboarding schedule.", vi: "Tôi viết thư để theo dõi tiến độ lịch hội nhập quý 3." }],
        contentVersion: "v1.0.0",
      },
      {
        code: "concept:spec-work-meeting-facilitation",
        cefrLevel: "B2",
        domain: "PRAGMATICS",
        isPreA1Bridge: false,
        titleEn: "Meeting Facilitation, Alignment & Pushback",
        titleVi: "Điều phối cuộc họp, chốt đầu việc & phản biện lịch sự",
        explanationVi: "Sử dụng mẫu câu mở cuộc họp, tóm tắt điểm thống nhất và nêu rủi ro mà không gây đối đầu.",
        commonMistakes: [{ wrongEn: "That idea won't work.", rightEn: "That's an interesting direction; my main concern is the integration timeline.", whyVi: "Ghi nhận trước rồi nêu rủi ro cụ thể." }],
        examples: [{ en: "To make sure we're aligned, let's recap the three action items.", vi: "Để chắc chắn chúng ta thống nhất, hãy điểm lại 3 đầu việc chính." }],
        contentVersion: "v1.0.0",
      },
    ],
    competencies: [
      {
        code: "spec:work-wr-status-email",
        cefrLevel: "B1",
        skill: "writing",
        tier: "SPECIALIZED",
        canDoEn: "Write concise status update, escalation, and follow-up emails with clear next steps.",
        canDoVi: "Viết email cập nhật tiến độ, báo rủi ro và nhắc việc ngắn gọn, rõ bước tiếp theo.",
        teachingNotesVi: "Áp dụng cấu trúc BLUF (Bottom Line Up Front).",
        realWorldScenariosVi: ["Email gửi sếp/khách hàng"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-work-email-structure", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 1,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:work-sp-standup-negotiation",
        cefrLevel: "B2",
        skill: "speaking",
        tier: "SPECIALIZED",
        canDoEn: "Lead standups, clarify blockers, and negotiate realistic timelines diplomatically.",
        canDoVi: "Trình bày standup, làm rõ vướng mắc và thương lượng tiến độ khéo léo.",
        teachingNotesVi: "Rèn cấu trúc Done / Next / Blockers + ngôn ngữ rào đón lịch sự.",
        realWorldScenariosVi: ["Daily Standup", "Họp với khách hàng nước ngoài"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-work-meeting-facilitation", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 2,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:work-rd-policy-specs",
        cefrLevel: "B2",
        skill: "reading",
        tier: "SPECIALIZED",
        canDoEn: "Extract obligations, deadlines, and acceptance criteria from project briefs and SLAs.",
        canDoVi: "Trích xuất nghĩa vụ, hạn chót và tiêu chí nghiệm thu từ tài liệu dự án/SLA.",
        teachingNotesVi: "Phân biệt 'must/shall' (bắt buộc) với 'should/may' (khuyến nghị).",
        realWorldScenariosVi: ["Đọc PRD / Contract SLA"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-work-email-structure", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 3,
        contentVersion: "v1.0.0",
      },
    ],
  }),

  // 3. Real-World Communication Track
  buildTrack({
    code: "spec-communication",
    titleEn: "Real-World Spoken Communication",
    titleVi: "Chuyên đề Giao Tiếp Thực Chiến",
    descriptionVi:
      "Phản xạ giao tiếp tự nhiên hằng ngày: bắt chuyện, xử lý tình huống du lịch/dịch vụ, kể chuyện cuốn hút và sửa lỗi phát âm L1.",
    recommendedMinLevel: "A2",
    concepts: [
      {
        code: "concept:spec-comm-small-talk",
        cefrLevel: "A2",
        domain: "PRAGMATICS",
        isPreA1Bridge: false,
        titleEn: "Natural Small Talk & Follow-Up Questions",
        titleVi: "Bắt chuyện tự nhiên & Đặt câu hỏi nối tiếp",
        explanationVi: "Giữ cuộc trò chuyện trôi chảy bằng cách phản hồi đồng cảm rồi đặt câu hỏi mở ('How about you?', 'What was that like?').",
        commonMistakes: [{ wrongEn: "Answering only 'Yes.' and stopping.", rightEn: "Yes, I really enjoyed it! Have you ever visited Hoi An?", whyVi: "Trả lời cộc lốc khiến hội thoại nhanh chóng kết thúc." }],
        examples: [{ en: "Sounds awesome! How long have you been living here?", vi: "Nghe tuyệt quá! Bạn sống ở đây bao lâu rồi?" }],
        contentVersion: "v1.0.0",
      },
      {
        code: "concept:spec-comm-clarification-repair",
        cefrLevel: "B1",
        domain: "PRAGMATICS",
        isPreA1Bridge: false,
        titleEn: "Asking for Clarification & Conversational Repair",
        titleVi: "Hỏi lại tự nhiên khi nghe chưa rõ & Sửa ý giữa chừng",
        explanationVi: "Dùng cụm tự nhiên ('Sorry, could you say that again?', 'What I meant to say is...') thay vì im lặng lúng túng.",
        commonMistakes: [{ wrongEn: "What? Repeat!", rightEn: "Sorry, I didn't quite catch that — could you say it one more time?", whyVi: "'What? Repeat!' nghe quá gắt trong giao tiếp tự nhiên." }],
        examples: [{ en: "Just to make sure I understood correctly, we're meeting at Gate 4, right?", vi: "Để chắc chắn tôi hiểu đúng, mình gặp nhau ở Cổng 4 phải không?" }],
        contentVersion: "v1.0.0",
      },
    ],
    competencies: [
      {
        code: "spec:comm-sp-small-talk",
        cefrLevel: "A2",
        skill: "speaking",
        tier: "SPECIALIZED",
        canDoEn: "Initiate and sustain friendly small talk using natural reactions and open follow-up questions.",
        canDoVi: "Mở lời và duy trì trò chuyện thân thiện bằng phản hồi tự nhiên và câu hỏi nối tiếp.",
        teachingNotesVi: "Luyện công thức: Trả lời + 1 chi tiết + Hỏi lại.",
        realWorldScenariosVi: ["Gặp đồng nghiệp mới", "Giao lưu bạn quốc tế"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-comm-small-talk", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 1,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:comm-li-fast-casual",
        cefrLevel: "B1",
        skill: "listening",
        tier: "SPECIALIZED",
        canDoEn: "Follow casual connected speech and natural fillers in everyday dialogues.",
        canDoVi: "Nghe hiểu nối âm và từ đệm tự nhiên trong hội thoại đời sống tốc độ thực.",
        teachingNotesVi: "Làm quen với dạng rút gọn (gonna, wanna, kind of).",
        realWorldScenariosVi: ["Hội thoại quán cà phê / sân bay"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-comm-clarification-repair", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 2,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:comm-sp-problem-solving",
        cefrLevel: "B1",
        skill: "speaking",
        tier: "SPECIALIZED",
        canDoEn: "Handle travel, hotel, and service issues calmly while clarifying misunderstandings.",
        canDoVi: "Xử lý sự cố du lịch, khách sạn, dịch vụ bình tĩnh và hỏi lại khi chưa rõ.",
        teachingNotesVi: "Kết hợp yêu cầu lịch sự và kỹ thuật xác nhận lại thông tin.",
        realWorldScenariosVi: ["Đổi chuyến bay", "Khiếu nại hóa đơn lịch sự"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-comm-clarification-repair", weight: 1.0 }],
        prerequisiteCodes: ["spec:comm-sp-small-talk"],
        orderIndex: 3,
        contentVersion: "v1.0.0",
      },
    ],
  }),

  // 4. Academic Track
  buildTrack({
    code: "spec-academic",
    titleEn: "Academic Reading, Writing & Critical Synthesis",
    titleVi: "Chuyên đề Tiếng Anh Học Thuật",
    descriptionVi:
      "Dành cho mục tiêu du học, IELTS Academic 7.0+ và viết nghiên cứu: cấu trúc luận điểm, diễn giải nguồn (paraphrase) và lập luận khách quan.",
    recommendedMinLevel: "B2",
    concepts: [
      {
        code: "concept:spec-acad-thesis-coherence",
        cefrLevel: "B2",
        domain: "DISCOURSE",
        isPreA1Bridge: false,
        titleEn: "Clear Thesis Statements & Paragraph Unity",
        titleVi: "Câu luận điểm (Thesis) & Tính thống nhất đoạn văn",
        explanationVi: "Mỗi đoạn thân bài tập trung vào 1 ý chủ đạo, có dẫn chứng cụ thể và liên kết ngược về luận điểm trung tâm.",
        commonMistakes: [{ wrongEn: "In this essay I will talk about many things.", rightEn: "This essay argues that targeted public transit investment outperforms road expansion in reducing urban emissions.", whyVi: "Thesis học thuật cần nêu lập trường cụ thể thay vì nói chung chung." }],
        examples: [{ en: "Furthermore, empirical data from three metropolitan areas corroborates this trend.", vi: "Hơn nữa, dữ liệu thực nghiệm từ ba khu đô thị củng cố xu hướng này." }],
        contentVersion: "v1.0.0",
      },
      {
        code: "concept:spec-acad-citation-paraphrase",
        cefrLevel: "C1",
        domain: "DISCOURSE",
        isPreA1Bridge: false,
        titleEn: "Academic Paraphrasing & Evidence Integration",
        titleVi: "Diễn giải học thuật (Paraphrasing) & Lồng ghép dẫn chứng",
        explanationVi: "Chuyển đổi cả cấu trúc cú pháp lẫn từ vựng khi trích dẫn ý tưởng từ nguồn để đảm bảo tính học thuật và tránh đạo văn.",
        commonMistakes: [{ wrongEn: "Replacing only 1-2 words with synonyms while copying sentence structure.", rightEn: "Restructuring the clause and attributing the source accurately.", whyVi: "Paraphrase chuẩn cần đổi cấu trúc câu và giữ nguyên độ chính xác học thuật." }],
        examples: [{ en: "As Nguyen (2025) observes, bilingual scaffolding accelerates early lexical retention.", vi: "Như Nguyễn (2025) nhận định, hỗ trợ song ngữ giúp tăng tốc ghi nhớ từ vựng giai đoạn đầu." }],
        contentVersion: "v1.0.0",
      },
    ],
    competencies: [
      {
        code: "spec:acad-rd-research-abstracts",
        cefrLevel: "B2",
        skill: "reading",
        tier: "SPECIALIZED",
        canDoEn: "Identify research questions, methodology, key findings, and limitations in academic abstracts.",
        canDoVi: "Nhận diện câu hỏi nghiên cứu, phương pháp, kết quả chính và giới hạn trong tóm tắt học thuật.",
        teachingNotesVi: "Tách bạch dữ kiện nghiên cứu với giả thuyết.",
        realWorldScenariosVi: ["Đọc bài báo khoa học / IELTS Reading Passage 3"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-acad-thesis-coherence", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 1,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:acad-wr-critical-essay",
        cefrLevel: "C1",
        skill: "writing",
        tier: "SPECIALIZED",
        canDoEn: "Compose a cohesive academic essay integrating paraphrased evidence and nuanced counter-arguments.",
        canDoVi: "Viết bài luận học thuật mạch lạc có lồng ghép dẫn chứng diễn giải và phản biện tinh tế.",
        teachingNotesVi: "Áp dụng hedging và chuyển đoạn mượt mà.",
        realWorldScenariosVi: ["IELTS Writing Task 2 / Luận đại học"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-acad-thesis-coherence", weight: 1.0 }, { code: "concept:spec-acad-citation-paraphrase", weight: 0.7 }],
        prerequisiteCodes: ["spec:acad-rd-research-abstracts"],
        orderIndex: 2,
        contentVersion: "v1.0.0",
      },
      {
        code: "spec:acad-sp-seminar-defense",
        cefrLevel: "C1",
        skill: "speaking",
        tier: "SPECIALIZED",
        canDoEn: "Present and defend a structured argument in an academic seminar or Q&A session.",
        canDoVi: "Trình bày và bảo vệ lập luận có cấu trúc trong buổi seminar hoặc hỏi đáp học thuật.",
        teachingNotesVi: "Rèn cách trả lời phản biện bình tĩnh và trích dẫn lý lẽ rõ ràng.",
        realWorldScenariosVi: ["Thuyết trình seminar / Phỏng vấn học bổng"],
        curriculumVersion: "v1.0.0",
    trackType: "SPECIALIZED",
    conceptCodes: [{ code: "concept:spec-acad-citation-paraphrase", weight: 1.0 }],
        prerequisiteCodes: [],
        orderIndex: 3,
        contentVersion: "v1.0.0",
      },
    ],
  }),
];

export const ALL_SPECIALIZED_CONCEPTS: CuratedConceptSpec[] =
  SPECIALIZED_TRACKS.flatMap((t) => t.concepts);

export const ALL_SPECIALIZED_COMPETENCIES: CuratedCompetencySpec[] =
  SPECIALIZED_TRACKS.flatMap((t) => t.competencies);

export const ALL_SPECIALIZED_PRACTICE_ITEMS: CuratedBankItem[] =
  SPECIALIZED_TRACKS.flatMap((t) => t.practiceItems);

export const ALL_SPECIALIZED_ASSESSMENT_ITEMS: CuratedBankItem[] =
  SPECIALIZED_TRACKS.flatMap((t) => t.assessmentItems);
