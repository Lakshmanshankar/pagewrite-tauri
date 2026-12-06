import type { Flashcard } from "./types.js";

export type FlashcardAnswerResult = "correct" | "wrong";

export type CreateRunOptions = {
  shuffle?: boolean;
  reinsertOffset?: number;
  rng?: () => number;
};

export type FlashcardRunState = {
  queue: Flashcard[];
  doneIds: ReadonlySet<string>;
  retriedIds: ReadonlySet<string>;
  totalCards: number;
  totalAttempts: number;
  reinsertOffset: number;
  cardsById: ReadonlyMap<string, Flashcard>;
};

const DEFAULT_REINSERT_OFFSET = 3;

function shuffleCards(cards: readonly Flashcard[], rng: () => number): Flashcard[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j]!;
    copy[j] = temp!;
  }
  return copy;
}

function advancePastDoneCards(queue: Flashcard[], doneIds: ReadonlySet<string>): Flashcard[] {
  if (doneIds.size === 0 || queue.length === 0) {
    return queue;
  }
  const next = [...queue];
  let rotations = 0;
  while (rotations < next.length && doneIds.has(next[0]!.id)) {
    const doneCard = next.shift()!;
    next.push(doneCard);
    rotations++;
  }
  return next;
}

export function createRun(cards: readonly Flashcard[], options: CreateRunOptions = {}): FlashcardRunState {
  const { shuffle = false, reinsertOffset = DEFAULT_REINSERT_OFFSET, rng = Math.random } = options;
  const safeOffset = Math.max(1, Math.floor(reinsertOffset));
  const queue = shuffle ? shuffleCards(cards, rng) : [...cards];
  const cardsById = new Map(cards.map((card) => [card.id, card]));

  return {
    queue,
    doneIds: new Set<string>(),
    retriedIds: new Set<string>(),
    totalCards: cards.length,
    totalAttempts: 0,
    reinsertOffset: safeOffset,
    cardsById,
  };
}

export function isFinished(run: FlashcardRunState): boolean {
  return run.doneIds.size >= run.totalCards;
}

export function getCurrentCard(run: FlashcardRunState): Flashcard | null {
  if (isFinished(run) || run.queue.length === 0) {
    return null;
  }
  const front = run.queue[0];
  if (!front || run.doneIds.has(front.id)) {
    return null;
  }
  return front;
}

export function answer(run: FlashcardRunState, result: FlashcardAnswerResult): FlashcardRunState {
  if (isFinished(run) || run.queue.length === 0) {
    return run;
  }

  const [current, ...rest] = run.queue;
  if (!current) {
    return run;
  }

  const nextTotalAttempts = run.totalAttempts + 1;

  if (result === "correct") {
    const nextDoneIds = new Set(run.doneIds);
    nextDoneIds.add(current.id);
    const nextQueue = advancePastDoneCards([...rest, current], nextDoneIds);

    return {
      ...run,
      queue: nextQueue,
      doneIds: nextDoneIds,
      totalAttempts: nextTotalAttempts,
    };
  }

  const nextRetriedIds = new Set(run.retriedIds);
  nextRetriedIds.add(current.id);

  const insertIndex = Math.min(run.reinsertOffset, rest.length);
  const rawQueue = [...rest.slice(0, insertIndex), current, ...rest.slice(insertIndex)];
  const nextQueue = advancePastDoneCards(rawQueue, run.doneIds);

  return {
    ...run,
    queue: nextQueue,
    retriedIds: nextRetriedIds,
    totalAttempts: nextTotalAttempts,
  };
}

export function getRunSummary(run: FlashcardRunState) {
  const retriedCards: Flashcard[] = [];
  for (const id of run.retriedIds) {
    const card = run.cardsById.get(id);
    if (card) {
      retriedCards.push(card);
    }
  }
  const firstTryCorrect = Math.max(0, run.totalCards - run.retriedIds.size);

  return {
    totalCards: run.totalCards,
    doneCount: run.doneIds.size,
    totalAttempts: run.totalAttempts,
    firstTryCorrect,
    retriedCards,
  };
}
