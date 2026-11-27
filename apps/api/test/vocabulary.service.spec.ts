import { normalizeVocabKey } from "../src/vocabulary/vocabulary.service";

describe("Vocabulary Normalization", () => {
  it("normalizes punctuation, case, and whitespace for deduplication", () => {
    expect(normalizeVocabKey("  Reshaping, ")).toBe("reshaping");
    expect(normalizeVocabKey("Take   into\taccount!")).toBe("take into account");
  });
});
