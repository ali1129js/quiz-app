import type { Deck } from "../types";
import type { BestScores, MissedByDeck } from "../storage";

export interface DeckProgress {
  /** Number of decks shown in the picker. */
  totalDecks: number;
  /** Decks that have a stored best score. */
  withBest: number;
  /** Decks whose best score is a perfect score. */
  perfect: number;
  /** Missed questions saved for practice, across the shown decks. */
  missedSaved: number;
}

function hasBest(entry: BestScores[string] | undefined): entry is { score: number; total: number } {
  return (
    entry !== undefined &&
    Number.isFinite(entry.score) &&
    Number.isFinite(entry.total) &&
    entry.total > 0
  );
}

/** Overall progress across the decks in the picker, read from saved best scores and missed questions. */
export function computeDeckProgress(
  decks: readonly Pick<Deck, "id">[],
  best: BestScores,
  missedByDeck: MissedByDeck,
): DeckProgress {
  let withBest = 0;
  let perfect = 0;
  let missedSaved = 0;
  for (const deck of decks) {
    const b = best[deck.id];
    if (hasBest(b)) {
      withBest += 1;
      if (b.score >= b.total) perfect += 1;
    }
    const ids = missedByDeck[deck.id];
    if (Array.isArray(ids)) missedSaved += new Set(ids).size;
  }
  return { totalDecks: decks.length, withBest, perfect, missedSaved };
}

export function missedSavedLabel(count: number): string {
  return count === 1 ? "1 missed question saved" : `${count} missed questions saved`;
}
