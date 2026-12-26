import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DeckPicker } from "../components/DeckPicker";
import { DECKS } from "../decks";
import { filterDecksNotPerfect } from "../lib/deckSearch";

const [first, second, third] = DECKS;
// first is below 100%, third is at 100%, second and the rest were never finished.
const best = {
  [first!.id]: { score: 3, total: 5 },
  [third!.id]: { score: 5, total: 5 },
};
const missed = { [second!.id]: ["m1"] };

const shownTitles = () =>
  screen.queryAllByRole("button").flatMap((b) => {
    const t = b.querySelector(".deck-title");
    return t ? [t.textContent] : [];
  });

const checkbox = () => screen.getByRole("checkbox", { name: "Only decks not at 100%" });
const notTriedCheckbox = () => screen.getByRole("checkbox", { name: "Only decks not tried yet" });
const missedCheckbox = () =>
  screen.getByRole("checkbox", { name: "Only decks with missed questions" });
const status = () => screen.getByRole("status");

describe("filterDecksNotPerfect (QUIZ-29)", () => {
  it("keeps decks with no best score or a best score below 100%", () => {
    const decks = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(
      filterDecksNotPerfect(decks, {
        a: { score: 1, total: 2 },
        c: { score: 2, total: 2 },
      }).map((d) => d.id),
    ).toEqual(["a", "b"]);
    expect(filterDecksNotPerfect(decks, {})).toHaveLength(3);
  });

  it("does not mutate the input", () => {
    const decks = [{ id: "a" }, { id: "b" }];
    const copy = [...decks];
    filterDecksNotPerfect(decks, { a: { score: 2, total: 2 } });
    expect(decks).toEqual(copy);
  });
});

describe("DeckPicker not-at-100% filter (QUIZ-29)", () => {
  it("sits beside the not-tried filter and is off by default", () => {
    render(<DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />);
    expect(checkbox()).not.toBeChecked();
    expect(notTriedCheckbox().closest("label")?.nextElementSibling).toBe(
      checkbox().closest("label"),
    );
    expect(shownTitles()).toHaveLength(DECKS.length);
  });

  it("shows decks with no best score or below 100% and keeps the polite count in sync", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />);
    await user.click(checkbox());
    expect(shownTitles()).toEqual(DECKS.filter((d) => d.id !== third!.id).map((d) => d.title));
    expect(shownTitles()).toContain(first!.title);
    expect(status()).toHaveTextContent(DECKS.length - 1 + " of " + DECKS.length + " decks");

    await user.click(checkbox());
    expect(shownTitles()).toHaveLength(DECKS.length);
    expect(status()).toBeEmptyDOMElement();
  });

  it("combines with the deck search and the other deck filters", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />);
    await user.click(checkbox());
    await user.type(screen.getByRole("searchbox", { name: "Search decks" }), first!.title);
    expect(shownTitles()).toEqual([first!.title]);

    await user.clear(screen.getByRole("searchbox", { name: "Search decks" }));
    await user.click(notTriedCheckbox());
    expect(shownTitles()).toEqual(
      DECKS.filter((d) => d.id !== first!.id && d.id !== third!.id).map((d) => d.title),
    );

    await user.click(notTriedCheckbox());
    await user.click(missedCheckbox());
    expect(shownTitles()).toEqual([second!.title]);
  });

  it("shows 'Every deck is at 100%.' when nothing matches and no search is active", async () => {
    const user = userEvent.setup();
    const allPerfect = Object.fromEntries(DECKS.map((d) => [d.id, { score: 4, total: 4 }]));
    render(<DeckPicker decks={DECKS} best={allPerfect} missedByDeck={{}} onStart={vi.fn()} />);
    await user.click(checkbox());
    expect(shownTitles()).toEqual([]);
    expect(screen.getByText("Every deck is at 100%.")).toBeInTheDocument();
    expect(status()).toHaveTextContent("0 of " + DECKS.length + " decks");
  });

  it("uses the search empty message when a search is active", async () => {
    const user = userEvent.setup();
    const allPerfect = Object.fromEntries(DECKS.map((d) => [d.id, { score: 4, total: 4 }]));
    render(<DeckPicker decks={DECKS} best={allPerfect} missedByDeck={{}} onStart={vi.fn()} />);
    await user.click(checkbox());
    await user.type(screen.getByRole("searchbox", { name: "Search decks" }), "zzzz");
    expect(screen.queryByText("Every deck is at 100%.")).toBeNull();
    expect(screen.getByText(/No decks match/)).toBeInTheDocument();
  });

  it("is not saved across mounts", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />,
    );
    await user.click(checkbox());
    expect(checkbox()).toBeChecked();
    unmount();
    render(<DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />);
    expect(checkbox()).not.toBeChecked();
  });
});
