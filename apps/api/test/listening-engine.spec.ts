import {
  evaluateDictation,
  isWordMatch,
  normalizeForListening,
  selectBlankIndices,
} from "../src/listening/listening-engine";

describe("ListeningEngine", () => {
  it("normalizes punctuation, case, whitespace, and contractions", () => {
    expect(normalizeForListening("  It’s   a great,  day! ")).toBe("it is a great day");
    expect(isWordMatch("Reshaping.", "  reshaping ")).toBe(true);
    expect(isWordMatch("don't", "do not")).toBe(true);
  });

  it("selects more blanks as difficulty increases and avoids stop-words", () => {
    const words = [
      { orderIndex: 0, word: "Artificial", normalizedWord: "artificial" },
      { orderIndex: 1, word: "intelligence", normalizedWord: "intelligence" },
      { orderIndex: 2, word: "is", normalizedWord: "is" },
      { orderIndex: 3, word: "quietly", normalizedWord: "quietly" },
      { orderIndex: 4, word: "reshaping", normalizedWord: "reshaping" },
      { orderIndex: 5, word: "everyday", normalizedWord: "everyday" },
      { orderIndex: 6, word: "work.", normalizedWord: "work" },
    ];

    const easy = selectBlankIndices(words, "EASY");
    const normal = selectBlankIndices(words, "NORMAL");
    const hard = selectBlankIndices(words, "HARD");

    expect(easy.length).toBeLessThanOrEqual(normal.length);
    expect(normal.length).toBeLessThanOrEqual(hard.length);
    expect(hard).toHaveLength(words.length); // HARD masks all words
    expect(normal).not.toContain(2); // "is" stop-word skipped in EASY/NORMAL
  });

  it("evaluates dictation deterministically with contractions", () => {
    const res = evaluateDictation(
      "It's quietly reshaping everyday work.",
      "it is quietly reshaping everyday work",
    );
    expect(res.isCorrect).toBe(true);
    expect(res.accuracyPercent).toBe(100);
  });
});
