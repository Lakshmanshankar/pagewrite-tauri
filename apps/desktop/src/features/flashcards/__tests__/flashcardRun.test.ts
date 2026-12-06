import { describe, expect, it } from "vitest";
import { answer, createRun, getCurrentCard, getRunSummary, isFinished } from "../flashcardRun.js";
import type { Flashcard } from "../types.js";

function makeCards(count: number): Flashcard[] {
  const now = "2026-01-01T00:00:00.000Z";
  return Array.from({ length: count }, (_, idx) => ({
    id: `card-${idx + 1}`,
    question: `Question ${idx + 1}`,
    answer: `Answer ${idx + 1}`,
    createdAt: now,
    updatedAt: now,
  }));
}

describe("flashcardRun", () => {
  it("handles empty lists as immediately finished", () => {
    const run = createRun([]);
    expect(isFinished(run)).toBe(true);
    expect(getCurrentCard(run)).toBeNull();
    expect(answer(run, "correct")).toBe(run);
    expect(getRunSummary(run)).toEqual({
      totalCards: 0,
      doneCount: 0,
      totalAttempts: 0,
      firstTryCorrect: 0,
      retriedCards: [],
    });
  });

  it("handles 1-card list with wrong then correct", () => {
    const cards = makeCards(1);
    let run = createRun(cards);

    expect(isFinished(run)).toBe(false);
    expect(getCurrentCard(run)?.id).toBe("card-1");

    run = answer(run, "wrong");
    expect(isFinished(run)).toBe(false);
    expect(getCurrentCard(run)?.id).toBe("card-1");

    run = answer(run, "correct");
    expect(isFinished(run)).toBe(true);
    expect(getCurrentCard(run)).toBeNull();

    const summary = getRunSummary(run);
    expect(summary.totalCards).toBe(1);
    expect(summary.totalAttempts).toBe(2);
    expect(summary.firstTryCorrect).toBe(0);
    expect(summary.retriedCards.map((c) => c.id)).toEqual(["card-1"]);
  });

  it("moves correct card to the end of the queue and skips done cards when they come around", () => {
    const cards = makeCards(3);
    let run = createRun(cards);

    expect(getCurrentCard(run)?.id).toBe("card-1");
    run = answer(run, "correct");
    expect(run.queue.map((c) => c.id)).toEqual(["card-2", "card-3", "card-1"]);
    expect(run.doneIds.has("card-1")).toBe(true);
    expect(isFinished(run)).toBe(false);

    expect(getCurrentCard(run)?.id).toBe("card-2");
    run = answer(run, "correct");
    // card-1 was at front after card-3? No: [card-3, card-1, card-2], so card-3 is next
    expect(getCurrentCard(run)?.id).toBe("card-3");
    expect(isFinished(run)).toBe(false);

    run = answer(run, "correct");
    expect(isFinished(run)).toBe(true);
    expect(getCurrentCard(run)).toBeNull();

    const summary = getRunSummary(run);
    expect(summary.totalAttempts).toBe(3);
    expect(summary.firstTryCorrect).toBe(3);
    expect(summary.retriedCards).toEqual([]);
  });

  it("reinserts wrong card a few positions later and finishes only when all cards are answered correctly", () => {
    const cards = makeCards(5);
    let run = createRun(cards, { reinsertOffset: 3 });

    // Answer card-1 wrong -> reinserted 3 cards ahead (after card-2, card-3, card-4)
    expect(getCurrentCard(run)?.id).toBe("card-1");
    run = answer(run, "wrong");
    expect(run.queue.map((c) => c.id)).toEqual(["card-2", "card-3", "card-4", "card-1", "card-5"]);
    expect(run.doneIds.size).toBe(0);

    // Answer card-2, card-3, card-4 correct
    run = answer(run, "correct");
    run = answer(run, "correct");
    run = answer(run, "correct");

    // card-1 should now be at the front, before card-5
    expect(getCurrentCard(run)?.id).toBe("card-1");
    expect(isFinished(run)).toBe(false);

    // Answer card-1 correct -> skips done cards (card-2, card-3, card-4) to reach card-5
    run = answer(run, "correct");
    expect(getCurrentCard(run)?.id).toBe("card-5");
    expect(isFinished(run)).toBe(false);

    // Answer card-5 correct -> finished
    run = answer(run, "correct");
    expect(isFinished(run)).toBe(true);

    const summary = getRunSummary(run);
    expect(summary.totalCards).toBe(5);
    expect(summary.totalAttempts).toBe(6);
    expect(summary.firstTryCorrect).toBe(4);
    expect(summary.retriedCards.map((c) => c.id)).toEqual(["card-1"]);
  });

  it("supports shuffling without mutating the input array", () => {
    const cards = makeCards(4);
    const originalIds = cards.map((c) => c.id);
    const run = createRun(cards, { shuffle: true, rng: () => 0.1 });

    expect(cards.map((c) => c.id)).toEqual(originalIds);
    expect(run.queue).toHaveLength(4);
    expect(new Set(run.queue.map((c) => c.id))).toEqual(new Set(originalIds));
  });
});
