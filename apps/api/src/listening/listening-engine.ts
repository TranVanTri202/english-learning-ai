import type { ListeningDifficultyApi } from "@english-learning/contracts";

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "am",
  "are",
  "was",
  "were",
  "in",
  "on",
  "at",
  "to",
  "of",
  "for",
  "and",
  "or",
  "but",
  "it",
  "he",
  "she",
  "we",
  "i",
  "by",
  "as",
]);

const CONTRACTIONS: Record<string, string> = {
  "don't": "do not",
  "doesn't": "does not",
  "didn't": "did not",
  "can't": "cannot",
  "won't": "will not",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "haven't": "have not",
  "hasn't": "has not",
  "hadn't": "had not",
  "wouldn't": "would not",
  "couldn't": "could not",
  "shouldn't": "should not",
  "i'm": "i am",
  "you're": "you are",
  "we're": "we are",
  "they're": "they are",
  "it's": "it is",
  "that's": "that is",
  "there's": "there is",
  "what's": "what is",
  "let's": "let us",
};

export function normalizeForListening(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  return cleaned
    .split(" ")
    .map((token) => CONTRACTIONS[token] ?? token)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isWordMatch(expected: string, actual: string): boolean {
  const normExpected = normalizeForListening(expected);
  const normActual = normalizeForListening(actual);
  return normExpected.length > 0 && normExpected === normActual;
}

export function selectBlankIndices(
  words: Array<{ orderIndex: number; word: string; normalizedWord: string }>,
  difficulty: ListeningDifficultyApi,
): number[] {
  if (difficulty === "HARD") {
    return words
      .filter((w) => w.normalizedWord.length > 0)
      .map((w) => w.orderIndex);
  }

  const ratio = difficulty === "EASY" ? 0.15 : 0.35;

  const eligible = words.filter(
    (w) => w.normalizedWord.length >= 3 && !STOP_WORDS.has(w.normalizedWord),
  );
  const pool =
    eligible.length > 0 ? eligible : words.filter((w) => w.normalizedWord.length > 0);

  if (pool.length === 0) return [];

  const targetCount = Math.max(1, Math.round(pool.length * ratio));
  // Deterministic ranking: longer / higher-value words first, then spread evenly
  const ranked = [...pool].sort((a, b) => {
    const lenDiff = b.normalizedWord.length - a.normalizedWord.length;
    if (lenDiff !== 0) return lenDiff;
    return a.orderIndex - b.orderIndex;
  });

  return ranked
    .slice(0, targetCount)
    .map((w) => w.orderIndex)
    .sort((a, b) => a - b);
}

export function evaluateDictation(
  expectedSentence: string,
  userText: string,
): { isCorrect: boolean; accuracyPercent: number } {
  const expectedWords = normalizeForListening(expectedSentence).split(" ").filter(Boolean);
  const userWords = normalizeForListening(userText).split(" ").filter(Boolean);

  if (expectedWords.length === 0) {
    return { isCorrect: false, accuracyPercent: 0 };
  }

  let matched = 0;
  const used = new Set<number>();
  for (let i = 0; i < expectedWords.length; i++) {
    if (userWords[i] === expectedWords[i] && !used.has(i)) {
      matched++;
      used.add(i);
    } else {
      const nearbyIdx = userWords.findIndex(
        (u, idx) => !used.has(idx) && Math.abs(idx - i) <= 2 && u === expectedWords[i],
      );
      if (nearbyIdx !== -1) {
        matched++;
        used.add(nearbyIdx);
      }
    }
  }

  const accuracyPercent = Math.round((matched / expectedWords.length) * 100);
  return {
    isCorrect: accuracyPercent === 100 && userWords.length === expectedWords.length,
    accuracyPercent,
  };
}
