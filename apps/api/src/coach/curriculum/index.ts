export * from "./coach-bank.types";
export * from "./a1-a2-curriculum.data";
export * from "./a1-a2-assessment-blueprint";
export * from "./a1-practice-bank.data";
export * from "./a2-practice-bank.data";
export * from "./practice-bank-expansion.data";
export * from "./practice-bank-anti-exhaustion.data";
export * from "./free-study-reusable-bridge";
export * from "./a1-a2-assessment-bank.data";
export * from "./a1-a2-assessment-expansion.data";

import { CURATED_PRACTICE_BANK_A1 } from "./a1-practice-bank.data";
import { CURATED_PRACTICE_BANK_A2 } from "./a2-practice-bank.data";
import { CURATED_PRACTICE_BANK_EXPANSION } from "./practice-bank-expansion.data";
import { CURATED_PRACTICE_ANTI_EXHAUSTION } from "./practice-bank-anti-exhaustion.data";
import { buildFreeStudyReusablePracticeItems } from "./free-study-reusable-bridge";
import { CURATED_ASSESSMENT_BANK_A1_A2 as BASE_ASSESSMENT_BANK } from "./a1-a2-assessment-bank.data";
import { CURATED_ASSESSMENT_BANK_EXPANSION } from "./a1-a2-assessment-expansion.data";
import type { CuratedBankItem } from "./coach-bank.types";

/** 158 handcrafted Coach Practice items (5-8 genuinely distinct contexts x 26 competencies) */
export const CURATED_CORE_PRACTICE_BANK_A1_A2: CuratedBankItem[] = [
  ...CURATED_PRACTICE_BANK_A1,
  ...CURATED_PRACTICE_BANK_A2,
  ...CURATED_PRACTICE_BANK_EXPANSION,
  ...CURATED_PRACTICE_ANTI_EXHAUSTION,
];

/** 81 strictly isolated Assessment Bank items (Form A + Form B Retake + PRE_A1..B2 Placement Probes) */
export const FULL_CURATED_ASSESSMENT_BANK_A1_A2: CuratedBankItem[] = [
  ...BASE_ASSESSMENT_BANK,
  ...CURATED_ASSESSMENT_BANK_EXPANSION,
];

/** Verified Free Study A1-A2 reusable Practice items (deduplicated against Core Practice & Assessment) */
export const CURATED_FREESTUDY_REUSE_PRACTICE_BANK: CuratedBankItem[] =
  buildFreeStudyReusablePracticeItems([
    ...CURATED_CORE_PRACTICE_BANK_A1_A2,
    ...FULL_CURATED_ASSESSMENT_BANK_A1_A2,
  ]);

/** Full Practice Bank = 130 Core Coach Practice + Verified Free Study Reuse */
export const CURATED_PRACTICE_BANK_A1_A2: CuratedBankItem[] = [
  ...CURATED_CORE_PRACTICE_BANK_A1_A2,
  ...CURATED_FREESTUDY_REUSE_PRACTICE_BANK,
];

export const ALL_CURATED_ITEMS_A1_A2: CuratedBankItem[] = [
  ...CURATED_PRACTICE_BANK_A1_A2,
  ...FULL_CURATED_ASSESSMENT_BANK_A1_A2,
];

