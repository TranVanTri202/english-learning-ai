export * from "./coach-bank.types";
export * from "./a1-a2-curriculum.data";
export * from "./a1-a2-assessment-blueprint";
export * from "./a1-practice-bank.data";
export * from "./a2-practice-bank.data";
export * from "./a1-a2-assessment-bank.data";

import { CURATED_PRACTICE_BANK_A1 } from "./a1-practice-bank.data";
import { CURATED_PRACTICE_BANK_A2 } from "./a2-practice-bank.data";
import { CURATED_ASSESSMENT_BANK_A1_A2 } from "./a1-a2-assessment-bank.data";
import type { CuratedBankItem } from "./coach-bank.types";

export const CURATED_PRACTICE_BANK_A1_A2: CuratedBankItem[] = [
  ...CURATED_PRACTICE_BANK_A1,
  ...CURATED_PRACTICE_BANK_A2,
];

export const ALL_CURATED_ITEMS_A1_A2: CuratedBankItem[] = [
  ...CURATED_PRACTICE_BANK_A1_A2,
  ...CURATED_ASSESSMENT_BANK_A1_A2,
];
