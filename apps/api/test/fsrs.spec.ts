import { scheduleFsrs } from "../src/review/fsrs";

describe("FSRS Scheduler", () => {
  const now = new Date("2026-11-26T00:00:00.000Z");

  it("schedules longer intervals for GOOD/EASY than AGAIN on new cards", () => {
    const base = {
      stability: 0,
      difficulty: 5,
      reps: 0,
      lapses: 0,
      state: "NEW" as const,
      lastReviewedAt: null,
    };

    const again = scheduleFsrs(base, "AGAIN", now);
    const good = scheduleFsrs(base, "GOOD", now);
    const easy = scheduleFsrs(base, "EASY", now);

    expect(again.scheduledDays).toBeLessThan(good.scheduledDays);
    expect(good.scheduledDays).toBeLessThan(easy.scheduledDays);
    expect(easy.nextDueAt.getTime()).toBeGreaterThan(good.nextDueAt.getTime());
  });

  it("increments lapses and reduces stability on AGAIN for review cards", () => {
    const res = scheduleFsrs(
      {
        stability: 10,
        difficulty: 5,
        reps: 3,
        lapses: 0,
        state: "REVIEW",
        lastReviewedAt: new Date("2026-11-16T00:00:00.000Z"),
      },
      "AGAIN",
      now,
    );

    expect(res.lapses).toBe(1);
    expect(res.state).toBe("RELEARNING");
    expect(res.stability).toBeLessThan(10);
  });
});
