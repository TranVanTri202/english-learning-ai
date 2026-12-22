import { CURATED_READING_STORIES } from "../../reading/curated-stories";
import { CURATED_TRANSLATION_PACKS } from "../../translation/translation-packs";
import {
  evaluateContextNovelty,
  extractContentLexemes,
  type ContextSignature,
} from "../engine/mastery-engine";
import {
  extractPayloadTextForNovelty,
  type CuratedBankItem,
} from "./coach-bank.types";

interface FreeStudySpeakingScenarioRef {
  id: string;
  level: "A1" | "A2";
  titleVi: string;
  descVi: string;
  openingEn: string;
  goalsVi: string[];
  starterReplies: string[];
  usefulVocab: Array<{ term: string }>;
}

/**
 * Verified A2 Speaking scenarios mirrored from `SpeakingCuratedScenario` (Free Study)
 * so Coach Practice Bank reuses them without violating NestJS `rootDir: src`.
 */
const FREE_STUDY_A2_SPEAKING_REFS: FreeStudySpeakingScenarioRef[] = [
  {
    id: "coffee-shop",
    level: "A2",
    titleVi: "Gọi đồ uống ở quán cà phê",
    descVi: "Đặt đồ uống, hỏi size, thêm topping và thanh toán tự nhiên.",
    openingEn: "Hi there! Welcome to Luma Coffee. What can I get started for you today?",
    goalsVi: ["Gọi đồ uống và tùy chỉnh theo sở thích", "Hỏi về menu, kích thước và giá", "Xác nhận và thanh toán"],
    starterReplies: ["Hi! Can I have an iced latte, please?", "What's your most popular drink here?"],
    usefulVocab: [{ term: "latte" }, { term: "for here or to go" }, { term: "less ice" }],
  },
  {
    id: "shopping",
    level: "A2",
    titleVi: "Mua sắm ở cửa hàng",
    descVi: "Hỏi size, thử đồ, hỏi giá và thanh toán tại cửa hàng.",
    openingEn: "Welcome in! Let me know if you need a different size or want to try anything on.",
    goalsVi: ["Hỏi kích cỡ và màu sắc sản phẩm", "Hỏi giá và thử đồ lịch sự"],
    starterReplies: ["Excuse me, do you have this shirt in medium?", "Where are the fitting rooms, please?"],
    usefulVocab: [{ term: "fitting room" }, { term: "medium size" }, { term: "discount" }],
  },
  {
    id: "restaurant",
    level: "A2",
    titleVi: "Đặt bàn và gọi món nhà hàng",
    descVi: "Đặt bàn, hỏi món đặc trưng, gọi món và xin hóa đơn.",
    openingEn: "Good evening! Welcome to Lotus Bistro. Do you have a reservation tonight?",
    goalsVi: ["Xác nhận bàn cho nhóm", "Gọi món chính & đồ uống lịch sự"],
    starterReplies: ["Hi, we'd like a table for two, please.", "Could you recommend your signature dish?"],
    usefulVocab: [{ term: "reservation" }, { term: "signature dish" }, { term: "bill" }],
  },
  {
    id: "airport",
    level: "A2",
    titleVi: "Làm thủ tục sân bay",
    descVi: "Check-in, ký gửi hành lý và hỏi cổng lên máy bay.",
    openingEn: "Good morning! Where are you flying today? May I see your passport and booking confirmation?",
    goalsVi: ["Trình hộ chiếu và xác nhận hành lý ký gửi", "Hỏi cổng và giờ lên máy bay"],
    starterReplies: ["Good morning! I'm flying to Da Nang and checking one suitcase.", "Which gate does my flight depart from?"],
    usefulVocab: [{ term: "boarding pass" }, { term: "checked luggage" }, { term: "departure gate" }],
  },
  {
    id: "hotel",
    level: "A2",
    titleVi: "Nhận phòng khách sạn",
    descVi: "Xác nhận đặt phòng, hỏi giờ ăn sáng và Wi-Fi.",
    openingEn: "Welcome to Riverside Hotel! Do you have a reservation under your name?",
    goalsVi: ["Xác nhận đặt phòng", "Hỏi giờ ăn sáng và mật khẩu Wi-Fi"],
    starterReplies: ["Yes, I booked a double room for two nights under Minh.", "What time is breakfast served tomorrow?"],
    usefulVocab: [{ term: "reservation" }, { term: "check-in" }, { term: "breakfast buffet" }],
  },
  {
    id: "directions",
    level: "A2",
    titleVi: "Hỏi đường đi trong thành phố",
    descVi: "Hỏi đường đi bộ, xe buýt và thời gian di chuyển.",
    openingEn: "Excuse me, you look like you're checking the map. Can I help you find a place nearby?",
    goalsVi: ["Hỏi đường tới địa điểm cụ thể", "Xác nhận khoảng cách hoặc tuyến xe buýt"],
    starterReplies: ["Yes please! Could you tell me how to get to the history museum?", "Is it within walking distance or should I take a bus?"],
    usefulVocab: [{ term: "walking distance" }, { term: "cross the street" }, { term: "bus stop" }],
  },
];

/**
 * Semantic mapper that assigns verified Free Study A1-A2 translation sentences
 * to the most pedagogically accurate Coach A1-A2 competency (NEVER random assignment).
 */
function mapFreeStudyTranslationToCompetency(
  cefrLevel: "A1" | "A2",
  enText: string,
  itemId: string,
): { competencyCode: string; conceptCodes: string[]; contextCategory: string } {
  const lower = enText.toLowerCase();

  if (cefrLevel === "A1") {
    if (
      /\b(house|apartment|room|home|park|near|kitchen|balcony|bedroom)\b/.test(lower)
    ) {
      return {
        competencyCode: "cefr:a1-rd-home-neighborhood",
        conceptCodes: ["concept:a1-home-neighborhood-vocab", "concept:a1-there-is-are-quantifiers"],
        contextCategory: `fs_home_${itemId}`,
      };
    }
    if (/\b(how much|price|dollar|buy|shirt|shop|store|coffee|tea|order|menu|eat|food|drink)\b/.test(lower)) {
      return {
        competencyCode: "cefr:a1-gv-there-can-requests",
        conceptCodes: ["concept:a1-can-ability-request", "concept:a1-daily-vocab-food-travel"],
        contextCategory: `fs_shop_cafe_${itemId}`,
      };
    }
    if (/\b(am|is|are)\s+\w+ing\b/.test(lower)) {
      return {
        competencyCode: "cefr:a1-wr-hobby-postcard",
        conceptCodes: ["concept:a1-present-continuous"],
        contextCategory: `fs_now_${itemId}`,
      };
    }
    if (/\b(name is|years old|nice to meet|from|teacher|student|doctor|engineer)\b/.test(lower)) {
      return {
        competencyCode: "cefr:a1-gv-be-intro",
        conceptCodes: ["concept:pre-a1-be-present", "concept:pre-a1-subject-svo"],
        contextCategory: `fs_intro_${itemId}`,
      };
    }
    if (/\b(can|could|please|meet|saturday|sunday|friday|tomorrow|tonight|invite)\b/.test(lower)) {
      return {
        competencyCode: "cefr:a1-wr-short-message",
        conceptCodes: ["concept:a1-can-ability-request", "concept:a1-prepositions-place-time"],
        contextCategory: `fs_msg_${itemId}`,
      };
    }
    if (/\b(every|usually|always|often|morning|evening|monday|wake up|go to)\b/.test(lower)) {
      return {
        competencyCode: "cefr:a1-gv-present-routine",
        conceptCodes: ["concept:a1-present-simple-3sg", "concept:a1-prepositions-place-time"],
        contextCategory: `fs_routine_${itemId}`,
      };
    }
    return {
      competencyCode: "cefr:a1-wr-self-intro-note",
      conceptCodes: ["concept:pre-a1-subject-svo", "concept:a1-connectors-and-but-because"],
      contextCategory: `fs_daily_${itemId}`,
    };
  }

  // A2 semantic mapping
  if (/\b(headache|fever|sick|doctor|medicine|pharmacy|cold|tired|sleep|health|cough|allergic)\b/.test(lower)) {
    return {
      competencyCode: "cefr:a2-sp-health-basic-needs",
      conceptCodes: ["concept:a2-health-symptoms-needs", "concept:a2-modals-obligation-advice"],
      contextCategory: `fs_health_${itemId}`,
    };
  }
  if (/\b(yesterday|last |ago|went|visited|bought|booked|ate|saw|was |were |delayed|finished)\b/.test(lower)) {
    return {
      competencyCode: "cefr:a2-gv-past-narrative",
      conceptCodes: ["concept:a2-past-simple-regular-irregular"],
      contextCategory: `fs_past_${itemId}`,
    };
  }
  if (/\b(cheaper|faster|better|worse|quieter|more |most |prefer|than )\b/.test(lower)) {
    return {
      competencyCode: "cefr:a2-wr-product-comparison",
      conceptCodes: ["concept:a2-comparatives-superlatives"],
      contextCategory: `fs_compare_${itemId}`,
    };
  }
  if (/\b(if |should|must|have to|ever |never |already|much |many )\b/.test(lower)) {
    return {
      competencyCode: "cefr:a2-gv-modals-perfect",
      conceptCodes: ["concept:a2-modals-obligation-advice", "concept:a2-first-conditional"],
      contextCategory: `fs_modals_${itemId}`,
    };
  }
  if (/\b(could we|would you|excuse me|reschedule|sorry|thank you|mind|appointment|help)\b/.test(lower)) {
    return {
      competencyCode: "cefr:a2-wr-reschedule-email",
      conceptCodes: ["concept:a2-polite-requests-appointments", "concept:a2-workplace-service-vocab"],
      contextCategory: `fs_polite_${itemId}`,
    };
  }
  return {
    competencyCode: "cefr:a2-gv-future-compare",
    conceptCodes: ["concept:a2-future-going-to-will", "concept:a2-workplace-service-vocab"],
    contextCategory: `fs_plan_${itemId}`,
  };
}

/**
 * Deterministically adapts verified Free Study A1–A2 curated assets (Translation Packs,
 * Curated Reading Stories, and Curated Speaking Scenarios) into Coach Practice Bank items
 * (`bankPool = "PRACTICE"`), deduplicated against existing items via Context Novelty Validator.
 * ZERO paid AI calls; maximizes reuse of Luma's existing curated library to prevent Practice Bank exhaustion.
 */
export function buildFreeStudyReusablePracticeItems(
  existingPracticeAndExamItems: CuratedBankItem[],
): CuratedBankItem[] {
  const now = new Date("2026-12-22T00:00:00Z");
  const seenSignatures: ContextSignature[] = existingPracticeAndExamItems.map((item) => ({
    contextHash: item.contextHash,
    contextCategory: item.contextCategory,
    itemFamily: item.itemFamily,
    lexemes: extractContentLexemes(extractPayloadTextForNovelty(item.payload)),
    seenAt: now,
  }));

  const reused: CuratedBankItem[] = [];

  const tryPush = (candidate: CuratedBankItem) => {
    const sig: ContextSignature = {
      contextHash: candidate.contextHash,
      contextCategory: candidate.contextCategory,
      itemFamily: candidate.itemFamily,
      lexemes: extractContentLexemes(extractPayloadTextForNovelty(candidate.payload)),
      seenAt: now,
    };
    const novelty = evaluateContextNovelty(sig, seenSignatures);
    if (!novelty.isNovel) return;
    seenSignatures.push(sig);
    reused.push(candidate);
  };

  // 1. Reuse A1 & A2 Curated Translation Packs (120 curated Vietnamese -> English items)
  for (const pack of CURATED_TRANSLATION_PACKS) {
    if (pack.cefrLevel !== "A1" && pack.cefrLevel !== "A2") continue;
    const rubricVersion = pack.cefrLevel === "A1" ? "rubric-a1-v1" : "rubric-a2-v1";
    const diff = pack.cefrLevel === "A1" ? 1.2 : 2.2;

    for (const item of pack.items) {
      const mapped = mapFreeStudyTranslationToCompetency(
        pack.cefrLevel,
        item.referenceEn,
        item.id,
      );
      // Generate a natural secondary phrasing note without altering reference meaning
      const altSecond = item.referenceEn.includes("I am ")
        ? item.referenceEn.replace("I am ", "I'm ")
        : item.referenceEn.includes("I will ")
          ? item.referenceEn.replace("I will ", "I'll ")
          : `${item.referenceEn} (or equivalent natural phrasing)`;

      tryPush({
        code: `fs-prac:tr-${item.id}`,
        bankPool: "PRACTICE",
        competencyCode: mapped.competencyCode,
        conceptCodes: mapped.conceptCodes,
        cefrLevel: pack.cefrLevel,
        skill: mapped.competencyCode.includes("-wr-")
          ? "writing"
          : mapped.competencyCode.includes("-rd-")
            ? "reading"
            : mapped.competencyCode.includes("-sp-")
              ? "speaking"
              : "grammarVocab",
        difficultyScore: diff,
        blockType: "GUIDED_TRANSLATION",
        itemFamily: "freestudy-translation-reuse",
        contextCategory: mapped.contextCategory,
        contextHash: `fs-tr-${pack.id}-${item.id}`,
        isCurated: true,
        contentVersion: "v1.0.0-freestudy-reuse",
        reviewStatus: "ACTIVE",
        rubricVersion,
        payload: {
          kind: "TRANSLATION",
          viPrompt: item.viPrompt,
          targetConceptHintVi: `Tái sử dụng học liệu Free Study (${pack.titleVi}) — ưu tiên câu đúng nghĩa và tự nhiên theo khung ${pack.cefrLevel}.`,
          acceptableAlternatives: [item.referenceEn, altSecond],
          rubricVersion,
          keyCriteriaVi: [
            "Truyền đạt đầy đủ ý chính của câu tiếng Việt",
            `Đúng ngữ pháp cốt lõi trình độ ${pack.cefrLevel}, chấp nhận nhiều cách diễn đạt tự nhiên`,
          ],
          explanationVi: `Câu mẫu tham khảo chuẩn Free Study: "${item.referenceEn}". Mọi cách diễn đạt tự nhiên tương đương đều được chấp nhận.`,
          hints: [
            "Xác định chủ ngữ, thì động từ và ý chính của câu tiếng Việt trước khi dịch.",
            `Chú ý cấu trúc tự nhiên ở bậc ${pack.cefrLevel}, tránh dịch từng chữ.`,
            `Câu mẫu chuẩn: ${item.referenceEn}`,
          ],
        },
      });
    }
  }

  // 2. Reuse A1 & A2 Curated Reading Stories (6 stories x 3 questions = 18 items)
  const seenStoryIds = new Set<string>();
  for (const story of CURATED_READING_STORIES) {
    if (story.cefrLevel !== "A1" && story.cefrLevel !== "A2") continue;
    if (seenStoryIds.has(story.id)) continue;
    seenStoryIds.add(story.id);

    const passageEn = story.paragraphs.map((p) => p.en).join(" ");
    const summaryVi = story.paragraphs.map((p) => p.vi).slice(0, 2).join(" ");
    const compCode =
      story.cefrLevel === "A1" ? "cefr:a1-rd-daily-profile" : "cefr:a2-rd-short-articles";
    const conceptCodes =
      story.cefrLevel === "A1"
        ? ["concept:a1-present-simple-3sg", "concept:a1-connectors-and-but-because"]
        : ["concept:a2-past-simple-regular-irregular", "concept:a2-paragraph-sequencing"];

    story.questions.forEach((q, idx) => {
      if (q.options.length < 3 || q.options.length > 4) return;
      tryPush({
        code: `fs-prac:rd-${story.id}-q${idx + 1}`,
        bankPool: "PRACTICE",
        competencyCode: compCode,
        conceptCodes,
        cefrLevel: story.cefrLevel,
        skill: "reading",
        difficultyScore: story.cefrLevel === "A1" ? 1.3 : 2.3,
        blockType: "READING_PASSAGE",
        itemFamily: "freestudy-reading-reuse",
        contextCategory: `fs_story_${story.id}_q${idx + 1}`,
        contextHash: `fs-rd-${story.id}-q${idx + 1}`,
        isCurated: true,
        contentVersion: "v1.0.0-freestudy-reuse",
        reviewStatus: "ACTIVE",
        payload: {
          kind: "READING",
          titleEn: story.title,
          passageEn,
          summaryVi,
          questionEn: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          evidenceSentenceEn: story.paragraphs[0]?.en ?? passageEn.slice(0, 120),
          explanationVi: q.explanationVi,
          hints: [
            "Đọc lướt đoạn văn tìm từ khóa liên quan tới câu hỏi.",
            "Loại trừ các phương án sai lệch chi tiết so với bài đọc.",
            `Đáp án đúng: ${q.options[q.correctIndex] ?? ""}`,
          ],
        },
      });
    });
  }

  // 3. Reuse A2 Curated Speaking Scenarios (6 verified A2 scenarios)
  for (const sc of FREE_STUDY_A2_SPEAKING_REFS) {
    if (sc.level !== "A1" && sc.level !== "A2") continue;
    const compCode =
      sc.id === "coffee-shop" || sc.id === "restaurant"
        ? "cefr:a1-sp-order-food-cafe"
        : "cefr:a2-sp-service-reschedule";
    const conceptCodes =
      compCode === "cefr:a1-sp-order-food-cafe"
        ? ["concept:a1-can-ability-request", "concept:a1-daily-vocab-food-travel"]
        : ["concept:a2-polite-requests-appointments", "concept:a2-workplace-service-vocab"];
    const rubricVersion = compCode.startsWith("cefr:a1") ? "rubric-a1-v1" : "rubric-a2-v1";

    tryPush({
      code: `fs-prac:sp-${sc.id}`,
      bankPool: "PRACTICE",
      competencyCode: compCode,
      conceptCodes,
      cefrLevel: sc.level,
      skill: "speaking",
      difficultyScore: sc.level === "A1" ? 1.3 : 2.3,
      blockType: "VOICE_ROLEPLAY",
      itemFamily: "freestudy-speaking-reuse",
      contextCategory: `fs_speaking_${sc.id}`,
      contextHash: `fs-sp-${sc.id}`,
      isCurated: true,
      contentVersion: "v1.0.0-freestudy-reuse",
      reviewStatus: "ACTIVE",
      rubricVersion,
      payload: {
        kind: "SPEAKING",
        scenarioTitleVi: `${sc.titleVi} (Free Study Reuse)`,
        aiOpeningEn: sc.openingEn,
        promptVi: sc.descVi,
        goalsVi: sc.goalsVi,
        rubricVersion,
        rubricCriteriaVi: [
          "Hoàn thành đầy đủ mục tiêu tình huống thực tế",
          "Diễn đạt tự nhiên, lịch sự theo đúng ngữ cảnh",
        ],
        acceptableAlternatives:
          sc.starterReplies.length >= 2
            ? sc.starterReplies
            : [sc.starterReplies[0] ?? "Hello, could you help me please?", "Hi there, I'd like some assistance please."],
        requiresVoiceForSpeakingCredit: true,
        hints: [
          `Gợi ý từ vựng hữu ích: ${sc.usefulVocab.map((v) => v.term).slice(0, 3).join(", ")}`,
          "Hoàn thành từng mục tiêu bằng câu hoàn chỉnh, lịch sự.",
          `Câu mở lời tham khảo: ${sc.starterReplies[0] ?? ""}`,
        ],
      },
    });
  }

  return reused;
}
