import { getDeck } from "../decks";

/** Reads and validates ?deck=<id> against known decks. Unknown IDs return null. */
export function readDeckIdFromSearch(search: string): string | null {
  const raw = new URLSearchParams(search).get("deck")?.trim() ?? "";
  if (!raw) return null;
  return getDeck(raw) ? raw : null;
}

/** Syncs ?deck=<id> using history.replaceState without pushing extra history entries. */
export function syncDeckParam(deckId: string | null): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  if (deckId) {
    params.set("deck", deckId);
  } else {
    params.delete("deck");
  }
  const qs = params.toString();
  const nextSearch = qs.length > 0 ? `?${qs}` : "";
  if (nextSearch === window.location.search) return;
  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  window.history.replaceState(window.history.state, "", nextUrl);
}
