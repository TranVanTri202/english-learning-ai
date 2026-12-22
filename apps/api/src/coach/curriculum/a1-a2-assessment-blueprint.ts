import type { CefrLevel } from "@prisma/client";
import { COACH_POLICY_V1, type CoachSkill } from "../engine/coach-policy.config";

export interface AssessmentRubricDimension {
  key: string;
  labelVi: string;
  weight: number; // sums to 1.0
  requiresSttTiming?: boolean;
  descriptionVi: string;
}

export interface CuratedAssessmentRubric {
  rubricVersion: string;
  cefrLevel: CefrLevel;
  appliesTo: Array<"TRANSLATION" | "WRITING" | "SPEAKING">;
  minWritingWords: number;
  maxMajorErrorsForPass: number;
  majorErrorScoreCap: number;
  acceptsMultipleValidExpressions: true;
  dimensions: AssessmentRubricDimension[];
  excludedWithoutAcousticEngine: string[];
  notesVi: string;
}

export interface AssessmentBlueprintSpec {
  blueprintVersion: string;
  examType: "PLACEMENT" | "CHALLENGE" | "WEEKLY_CHECK" | "LEVEL_UP" | "SUPPLEMENTAL_SPEAKING";
  targetCefrScope: CefrLevel[];
  bankPoolRequired: "ASSESSMENT_EXAM";
  skillAllocation: Partial<Record<CoachSkill, { minItems: number; maxItems: number; difficultyRange: [number, number] }>>;
  rubricVersionsUsed: string[];
  passingCriteria: {
    minOverallScore: number;
    minPerSkillScore: number;
    masteryGateRequired: boolean;
  };
  noMicrophonePolicy: {
    allowProceedWithoutMic: boolean;
    resultingVerificationStatus: "PARTIALLY_VERIFIED" | "UNVERIFIED";
    speakingHandlingVi: string;
  };
}

export const CURATED_RUBRICS_A1_A2: Record<"rubric-a1-v1" | "rubric-a2-v1" | "rubric-b1-v1", CuratedAssessmentRubric> = {
  "rubric-a1-v1": {
    rubricVersion: "rubric-a1-v1",
    cefrLevel: "A1",
    appliesTo: ["TRANSLATION", "WRITING", "SPEAKING"],
    minWritingWords: COACH_POLICY_V1.rubricsByCefr.A1.minWritingWords,
    maxMajorErrorsForPass: COACH_POLICY_V1.rubricsByCefr.A1.maxMajorErrorsForPass,
    majorErrorScoreCap: COACH_POLICY_V1.rubricsByCefr.A1.majorErrorScoreCap,
    acceptsMultipleValidExpressions: true,
    dimensions: [
      {
        key: "taskCompletion",
        labelVi: "Hoàn thành yêu cầu giao tiếp",
        weight: 0.35,
        descriptionVi: "Truyền đạt đủ ý chính của tình huống A1; chấp nhận nhiều cách diễn đạt tự nhiên tương đương.",
      },
      {
        key: "grammar",
        labelVi: "Độ chính xác ngữ pháp nền tảng",
        weight: 0.3,
        descriptionVi: "Đúng trật tự S-V-O, 'to be', Present Simple -s/-es, mạo từ a/an và giới từ at/on/in cơ bản.",
      },
      {
        key: "vocabulary",
        labelVi: "Từ vựng phù hợp tình huống A1",
        weight: 0.2,
        descriptionVi: "Dùng đúng từ đời sống quen thuộc, không gây hiểu nhầm nghĩa.",
      },
      {
        key: "coherence",
        labelVi: "Mạch lạc & nối ý cơ bản",
        weight: 0.15,
        descriptionVi: "Biết tách câu rõ ràng và dùng từ nối cơ bản (and, but, because, so).",
      },
    ],
    excludedWithoutAcousticEngine: ["pronunciationPhonemes", "intonationStress"],
    notesVi:
      "Với Speaking âm thanh (VOICE_STT): chỉ bổ sung nhận xét speechRateWpm khi có audioDurationSec > 0 và fluencyPauses khi STT có wordTimestamps hợp lệ; tuyệt đối không chấm phát âm từng âm vị từ transcript.",
  },
  "rubric-a2-v1": {
    rubricVersion: "rubric-a2-v1",
    cefrLevel: "A2",
    appliesTo: ["TRANSLATION", "WRITING", "SPEAKING"],
    minWritingWords: COACH_POLICY_V1.rubricsByCefr.A2.minWritingWords,
    maxMajorErrorsForPass: COACH_POLICY_V1.rubricsByCefr.A2.maxMajorErrorsForPass,
    majorErrorScoreCap: COACH_POLICY_V1.rubricsByCefr.A2.majorErrorScoreCap,
    acceptsMultipleValidExpressions: true,
    dimensions: [
      {
        key: "taskCompletion",
        labelVi: "Đáp ứng tình huống & giọng điệu phù hợp",
        weight: 0.3,
        descriptionVi: "Đủ thông tin yêu cầu (kể sự kiện/đổi lịch/so sánh), giọng điệu lịch sự tự nhiên, chấp nhận nhiều cách diễn đạt đúng.",
      },
      {
        key: "grammar",
        labelVi: "Kiểm soát thì & cấu trúc A2",
        weight: 0.3,
        descriptionVi: "Chia nhất quán Quá khứ đơn, tương lai (going to/will), so sánh hơn/nhất, modals và Điều kiện loại 1.",
      },
      {
        key: "vocabulary",
        labelVi: "Vốn từ tình huống thực tế A2",
        weight: 0.2,
        descriptionVi: "Dùng đúng cụm từ thực tế (reschedule, receipt, refund, delayed, convenient...) và danh từ không đếm được.",
      },
      {
        key: "coherence",
        labelVi: "Liên kết đoạn văn & trình tự",
        weight: 0.2,
        descriptionVi: "Dùng từ nối trình tự/chuyển ý (First, Then, After that, However, Finally) tạo mạch kể rõ ràng.",
      },
    ],
    excludedWithoutAcousticEngine: ["pronunciationPhonemes", "intonationStress"],
    notesVi:
      "Chấm mở theo rubric-a2-v1 không bao giờ ép 1 đáp án duy nhất; mọi điểm giới hạn khi vượt quá maxMajorErrorsForPass bám sát COACH_POLICY_V1.1.1.",
  },
  "rubric-b1-v1": {
    rubricVersion: "rubric-b1-v1",
    cefrLevel: "B1",
    appliesTo: ["TRANSLATION", "WRITING", "SPEAKING"],
    minWritingWords: COACH_POLICY_V1.rubricsByCefr.B1.minWritingWords,
    maxMajorErrorsForPass: COACH_POLICY_V1.rubricsByCefr.B1.maxMajorErrorsForPass,
    majorErrorScoreCap: COACH_POLICY_V1.rubricsByCefr.B1.majorErrorScoreCap,
    acceptsMultipleValidExpressions: true,
    dimensions: [
      { key: "taskCompletion", labelVi: "Hoàn thành lập luận & tình huống B1", weight: 0.3, descriptionVi: "Trình bày rõ quan điểm, lý do và ví dụ." },
      { key: "grammar", labelVi: "Độ chính xác cấu trúc phức B1", weight: 0.3, descriptionVi: "Kiểm soát mệnh đề quan hệ, câu điều kiện và đa dạng thì." },
      { key: "vocabulary", labelVi: "Từ vựng mở rộng & collocations", weight: 0.2, descriptionVi: "Lựa chọn từ tự nhiên trong ngữ cảnh công việc/xã hội." },
      { key: "coherence", labelVi: "Mạch lạc & liên kết ý", weight: 0.2, descriptionVi: "Tổ chức đoạn mạch lạc với từ nối hợp lý." },
    ],
    excludedWithoutAcousticEngine: ["pronunciationPhonemes", "intonationStress"],
    notesVi: "Dùng riêng cho câu probe B1 trong Adaptive Placement để nhận diện người học vượt phạm vi A1–A2.",
  },
};

export const ASSESSMENT_BLUEPRINTS_A1_A2: Record<string, AssessmentBlueprintSpec> = {
  PLACEMENT_ADAPTIVE_v1: {
    blueprintVersion: "placement-a1-a2-v1.0",
    examType: "PLACEMENT",
    targetCefrScope: ["A1", "A2"],
    bankPoolRequired: "ASSESSMENT_EXAM",
    skillAllocation: {
      grammarVocab: { minItems: 4, maxItems: 7, difficultyRange: [0.8, 4.2] },
      listening: { minItems: 4, maxItems: 7, difficultyRange: [0.8, 4.2] },
      reading: { minItems: 4, maxItems: 7, difficultyRange: [0.8, 4.2] },
      writing: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 3.5] },
      speaking: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 3.5] },
    },
    rubricVersionsUsed: ["rubric-a1-v1", "rubric-a2-v1", "rubric-b1-v1"],
    passingCriteria: {
      minOverallScore: 0,
      minPerSkillScore: 0,
      masteryGateRequired: false,
    },
    noMicrophonePolicy: {
      allowProceedWithoutMic: true,
      resultingVerificationStatus: "PARTIALLY_VERIFIED",
      speakingHandlingVi:
        "Đánh dấu speaking = UNASSESSED (không suy ra từ kỹ năng khác). Học viên đạt ≥ 4 kỹ năng còn lại với đủ minimumRequiredItems nhận PARTIALLY_VERIFIED và có thể bổ sung Speaking sau.",
    },
  },
  CHALLENGE_A1_A2_v1: {
    blueprintVersion: "challenge-a1-a2-v1.0",
    examType: "CHALLENGE",
    targetCefrScope: ["A1", "A2"],
    bankPoolRequired: "ASSESSMENT_EXAM",
    skillAllocation: {
      grammarVocab: { minItems: 3, maxItems: 3, difficultyRange: [1.0, 2.5] },
      listening: { minItems: 3, maxItems: 3, difficultyRange: [1.0, 2.5] },
      reading: { minItems: 3, maxItems: 3, difficultyRange: [1.0, 2.5] },
      writing: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 2.5] },
      speaking: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 2.5] },
    },
    rubricVersionsUsed: ["rubric-a1-v1", "rubric-a2-v1"],
    passingCriteria: {
      minOverallScore: COACH_POLICY_V1.challengeProvisionalThreshold,
      minPerSkillScore: COACH_POLICY_V1.challengeProvisionalThreshold,
      masteryGateRequired: false,
    },
    noMicrophonePolicy: {
      allowProceedWithoutMic: true,
      resultingVerificationStatus: "PARTIALLY_VERIFIED",
      speakingHandlingVi: "Challenge cho năng lực phi-Speaking hoạt động bình thường; Challenge Voice Speaking yêu cầu micro.",
    },
  },
  WEEKLY_CHECK_A1_A2_v1: {
    blueprintVersion: "weekly-a1-a2-v1.0",
    examType: "WEEKLY_CHECK",
    targetCefrScope: ["A1", "A2"],
    bankPoolRequired: "ASSESSMENT_EXAM",
    skillAllocation: {
      grammarVocab: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 2.5] },
      listening: { minItems: 1, maxItems: 2, difficultyRange: [1.0, 2.5] },
      reading: { minItems: 1, maxItems: 2, difficultyRange: [1.0, 2.5] },
      writing: { minItems: 1, maxItems: 1, difficultyRange: [1.0, 2.5] },
      speaking: { minItems: 0, maxItems: 1, difficultyRange: [1.0, 2.5] },
    },
    rubricVersionsUsed: ["rubric-a1-v1", "rubric-a2-v1"],
    passingCriteria: {
      minOverallScore: 75,
      minPerSkillScore: 60,
      masteryGateRequired: false,
    },
    noMicrophonePolicy: {
      allowProceedWithoutMic: true,
      resultingVerificationStatus: "PARTIALLY_VERIFIED",
      speakingHandlingVi: "Khi không có micro, Weekly Check bỏ qua câu Voice Speaking và giữ nguyên trạng thái Speaking hiện có.",
    },
  },
  LEVEL_UP_A1_v1: {
    blueprintVersion: "levelup-a1-v1.0",
    examType: "LEVEL_UP",
    targetCefrScope: ["A1"],
    bankPoolRequired: "ASSESSMENT_EXAM",
    skillAllocation: {
      grammarVocab: { minItems: 3, maxItems: 3, difficultyRange: [1.0, 1.5] },
      listening: { minItems: 3, maxItems: 3, difficultyRange: [1.0, 1.5] },
      reading: { minItems: 3, maxItems: 3, difficultyRange: [1.0, 1.5] },
      writing: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 1.5] },
      speaking: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 1.5] },
    },
    rubricVersionsUsed: ["rubric-a1-v1"],
    passingCriteria: {
      minOverallScore: COACH_POLICY_V1.levelUpExam.minOverallScore,
      minPerSkillScore: COACH_POLICY_V1.levelUpExam.minPerSkillScore,
      masteryGateRequired: true,
    },
    noMicrophonePolicy: {
      allowProceedWithoutMic: true,
      resultingVerificationStatus: "PARTIALLY_VERIFIED",
      speakingHandlingVi:
        "Thi đạt 4 kỹ năng còn lại (TB ≥ 80%, không kỹ năng nào < 65%) sẽ nâng verifiedLevel → A1 với trạng thái PARTIALLY_VERIFIED; có thể làm bài SUPPLEMENTAL_SPEAKING_A1_A2_v1 sau để lên FULLY_VERIFIED.",
    },
  },
  LEVEL_UP_A2_v1: {
    blueprintVersion: "levelup-a2-v1.0",
    examType: "LEVEL_UP",
    targetCefrScope: ["A2"],
    bankPoolRequired: "ASSESSMENT_EXAM",
    skillAllocation: {
      grammarVocab: { minItems: 3, maxItems: 3, difficultyRange: [2.0, 2.5] },
      listening: { minItems: 3, maxItems: 3, difficultyRange: [2.0, 2.5] },
      reading: { minItems: 3, maxItems: 3, difficultyRange: [2.0, 2.5] },
      writing: { minItems: 2, maxItems: 3, difficultyRange: [2.0, 2.5] },
      speaking: { minItems: 2, maxItems: 3, difficultyRange: [2.0, 2.5] },
    },
    rubricVersionsUsed: ["rubric-a2-v1"],
    passingCriteria: {
      minOverallScore: COACH_POLICY_V1.levelUpExam.minOverallScore,
      minPerSkillScore: COACH_POLICY_V1.levelUpExam.minPerSkillScore,
      masteryGateRequired: true,
    },
    noMicrophonePolicy: {
      allowProceedWithoutMic: true,
      resultingVerificationStatus: "PARTIALLY_VERIFIED",
      speakingHandlingVi:
        "Thi đạt 4 kỹ năng còn lại (TB ≥ 80%, không kỹ năng nào < 65%) sẽ nâng verifiedLevel → A2 với trạng thái PARTIALLY_VERIFIED; có thể thi bổ sung riêng Speaking sau.",
    },
  },
  SUPPLEMENTAL_SPEAKING_A1_A2_v1: {
    blueprintVersion: "supplemental-speaking-a1-a2-v1.0",
    examType: "SUPPLEMENTAL_SPEAKING",
    targetCefrScope: ["A1", "A2"],
    bankPoolRequired: "ASSESSMENT_EXAM",
    skillAllocation: {
      speaking: { minItems: 2, maxItems: 3, difficultyRange: [1.0, 2.5] },
    },
    rubricVersionsUsed: ["rubric-a1-v1", "rubric-a2-v1"],
    passingCriteria: {
      minOverallScore: COACH_POLICY_V1.levelUpExam.minPerSkillScore,
      minPerSkillScore: COACH_POLICY_V1.levelUpExam.minPerSkillScore,
      masteryGateRequired: false,
    },
    noMicrophonePolicy: {
      allowProceedWithoutMic: false,
      resultingVerificationStatus: "PARTIALLY_VERIFIED",
      speakingHandlingVi: "Bài thi bổ sung Speaking bắt buộc dùng VOICE_STT (micro) để nâng từ PARTIALLY_VERIFIED lên FULLY_VERIFIED.",
    },
  },
};
