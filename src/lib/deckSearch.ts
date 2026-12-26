import type { Deck } from "../types";

type SearchableDeck = Pick<Deck, "title" | "description" | "book">;

function normalise(text: string): string {
  return text.trim().toLocaleLowerCase();
}

/**
 * QUIZ-24: filter decks whose title, description or book contains every word of the query.
 * Matching ignores case and surrounding spaces. An empty query returns every deck, in order.
 */
export function filterDecks<T extends SearchableDeck>(decks: readonly T[], query: string): T[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...decks];
  return decks.filter((deck) => {
    const haystack = normalise(`${deck.title} ${deck.description} ${deck.book}`);
    return words.every((word) => haystack.includes(word));
  });
}

/** Polite status text for the number of decks a search shows. */
export function deckSearchCountLabel(shown: number, total: number): string {
  if (shown === total) return `Showing all ${total} decks`;
  return `${shown} of ${total} decks`;
}

/** QUIZ-26: keeps only decks whose saved missed list is not empty. Does not mutate the input. */
export function filterDecksWithMissed<T extends Pick<Deck, "id">>(
  decks: readonly T[],
  missedByDeck: Readonly<Record<string, readonly string[] | undefined>>,
): T[] {
  return decks.filter((deck) => (missedByDeck[deck.id]?.length ?? 0) > 0);
}

/** QUIZ-28: keeps only decks with no saved best score (never finished). Does not mutate the input. */
export function filterDecksNotTried<T extends Pick<Deck, "id">>(
  decks: readonly T[],
  best: Readonly<Record<string, unknown>>,
): T[] {
  return decks.filter((deck) => best[deck.id] === undefined);
}

/**
 * QUIZ-29: keeps decks with no saved best score or a best score below 100%.
 * Does not mutate the input.
 */
export function filterDecksNotPerfect<T extends Pick<Deck, "id">>(
  decks: readonly T[],
  best: Readonly<Record<string, { score: number; total: number } | undefined>>,
): T[] {
  return decks.filter((deck) => {
    const b = best[deck.id];
    return b === undefined || b.score < b.total;
  });
}
