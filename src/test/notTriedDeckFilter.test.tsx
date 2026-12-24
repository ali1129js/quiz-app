import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DeckPicker } from "../components/DeckPicker";
import { DECKS } from "../decks";
import { filterDecksNotTried } from "../lib/deckSearch";

const [first, second, third] = DECKS;
// first and third have a saved best score; second and the rest were never finished.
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

const checkbox = () => screen.getByRole("checkbox", { name: "Only decks not tried yet" });
const missedCheckbox = () =>
  screen.getByRole("checkbox", { name: "Only decks with missed questions" });
const status = () => screen.getByRole("status");

describe("filterDecksNotTried (QUIZ-28)", () => {
  it("keeps only decks with no saved best score", () => {
    const decks = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(filterDecksNotTried(decks, { a: { score: 1, total: 2 } }).map((d) => d.id)).toEqual([
      "b",
      "c",
    ]);
    expect(filterDecksNotTried(decks, {})).toHaveLength(3);
  });

  it("does not mutate the input", () => {
    const decks = [{ id: "a" }, { id: "b" }];
    filterDecksNotTried(decks, { a: {} });
    expect(decks).toHaveLength(2);
  });
});

describe("DeckPicker not-tried filter (QUIZ-28)", () => {
  it("sits next to the missed-questions filter and is off by default", () => {
    render(<DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />);
    expect(checkbox()).not.toBeChecked();
    expect(missedCheckbox().closest("label")?.nextElementSibling).toBe(checkbox().closest("label"));
    expect(shownTitles()).toHaveLength(DECKS.length);
  });

  it("shows only decks with no saved best score and keeps the polite count in sync", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />);
    await user.click(checkbox());
    expect(shownTitles()).toEqual(
      DECKS.filter((d) => d.id !== first!.id && d.id !== third!.id).map((d) => d.title),
    );
    expect(status()).toHaveTextContent(DECKS.length - 2 + " of " + DECKS.length + " decks");

    await user.click(checkbox());
    expect(shownTitles()).toHaveLength(DECKS.length);
    expect(status()).toBeEmptyDOMElement();
  });

  it("combines with the deck search and the missed-questions filter", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={best} missedByDeck={missed} onStart={vi.fn()} />);
    await user.click(checkbox());
    await user.type(screen.getByRole("searchbox", { name: "Search decks" }), second!.title);
    expect(shownTitles()).toEqual([second!.title]);
    expect(status()).toHaveTextContent("1 of " + DECKS.length + " decks");

    await user.clear(screen.getByRole("searchbox", { name: "Search decks" }));
    await user.click(missedCheckbox());
    expect(shownTitles()).toEqual([second!.title]);

    await user.clear(screen.getByRole("searchbox", { name: "Search decks" }));
    await user.type(screen.getByRole("searchbox", { name: "Search decks" }), first!.title);
    expect(shownTitles()).toEqual([]);
    expect(screen.getByText("You have tried every deck.")).toBeInTheDocument();
  });

  it("shows the empty message when every deck has been tried", async () => {
    const user = userEvent.setup();
    const allBest = Object.fromEntries(DECKS.map((d) => [d.id, { score: 1, total: 2 }]));
    render(<DeckPicker decks={DECKS} best={allBest} missedByDeck={{}} onStart={vi.fn()} />);
    await user.click(checkbox());
    expect(shownTitles()).toEqual([]);
    expect(screen.getByText("You have tried every deck.")).toBeInTheDocument();
    expect(status()).toHaveTextContent("0 of " + DECKS.length + " decks");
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
