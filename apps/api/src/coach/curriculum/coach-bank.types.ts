import type { CefrLevel } from "@prisma/client";
import type {
  CoachSkill,
  ContentReviewStatus,
  ItemBankPool,
  LearningBlockType,
} from "../engine/coach-policy.config";

export type CuratedItemPayload =
  | {
      kind: "MCQ";
      promptEn: string;
      promptVi?: string;
      options: string[];
      correctIndex: number;
      explanationVi: string;
      hints: [string, string, string];
    }
  | {
      kind: "AUDIO_CLOZE";
      audioScriptEn: string;
      questionEn: string;
      options: string[];
      correctIndex: number;
      clozeAnswer: string;
      explanationVi: string;
      hints: [string, string, string];
    }
  | {
      kind: "READING";
      titleEn: string;
      passageEn: string;
      summaryVi: string;
      questionEn: string;
      options: string[];
      correctIndex: number;
      evidenceSentenceEn: string;
      explanationVi: string;
      hints: [string, string, string];
    }
  | {
      kind: "TRANSLATION";
      viPrompt: string;
      targetConceptHintVi: string;
      acceptableAlternatives: string[];
      rubricVersion: string;
      keyCriteriaVi: string[];
      explanationVi: string;
      hints: [string, string, string];
    }
  | {
      kind: "WRITING";
      promptEn: string;
      promptVi: string;
      minWords: number;
      targetWords: string;
      rubricVersion: string;
      rubricCriteriaVi: string[];
      acceptableAlternatives: string[];
      hints: [string, string, string];
    }
  | {
      kind: "SPEAKING";
      scenarioTitleVi: string;
      aiOpeningEn: string;
      promptVi: string;
      goalsVi: string[];
      rubricVersion: string;
      rubricCriteriaVi: string[];
      acceptableAlternatives: string[];
      /** Voice STT required for Voice Speaking credit; TEXT routes to writing */
      requiresVoiceForSpeakingCredit: boolean;
      hints: [string, string, string];
    };

export interface CuratedBankItem {
  code: string;
  bankPool: ItemBankPool;
  competencyCode: string;
  conceptCodes: string[];
  cefrLevel: CefrLevel;
  skill: CoachSkill;
  /** Numeric difficulty: 0.8 (PRE_A1), 1.0–1.5 (A1), 2.0–2.5 (A2), 3.0+ (B1+) */
  difficultyScore: number;
  blockType: LearningBlockType;
  itemFamily: string;
  contextCategory: string;
  contextHash: string;
  isCurated: true;
  contentVersion: string;
  reviewStatus: ContentReviewStatus;
  rubricVersion?: string;
  payload: CuratedItemPayload;
}

export function extractPayloadTextForNovelty(payload: CuratedItemPayload): string {
  switch (payload.kind) {
    case "MCQ":
      return `${payload.promptEn} ${payload.options.join(" ")}`;
    case "AUDIO_CLOZE":
      return `${payload.audioScriptEn} ${payload.questionEn}`;
    case "READING":
      return `${payload.titleEn} ${payload.passageEn} ${payload.questionEn}`;
    case "TRANSLATION":
      return `${payload.viPrompt} ${payload.acceptableAlternatives.join(" ")}`;
    case "WRITING":
      return `${payload.promptEn} ${payload.acceptableAlternatives.join(" ")}`;
    case "SPEAKING":
      return `${payload.aiOpeningEn} ${payload.acceptableAlternatives.join(" ")}`;
  }
}
