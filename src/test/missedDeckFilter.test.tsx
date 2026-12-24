import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DeckPicker } from "../components/DeckPicker";
import { DECKS } from "../decks";
import { filterDecksWithMissed } from "../lib/deckSearch";

const [first, second, third] = DECKS;
const missed = { [second!.id]: ["m1", "m2"], [third!.id]: ["m3"], [first!.id]: [] };

const shownTitles = () =>
  screen.queryAllByRole("button").flatMap((b) => {
    const t = b.querySelector(".deck-title");
    return t ? [t.textContent] : [];
  });

const checkbox = () => screen.getByRole("checkbox", { name: "Only decks with missed questions" });
const status = () => screen.getByRole("status");

describe("filterDecksWithMissed (QUIZ-26)", () => {
  it("keeps only decks whose missed list is not empty", () => {
    const decks = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(filterDecksWithMissed(decks, { a: [], b: ["q1"] }).map((d) => d.id)).toEqual(["b"]);
    expect(filterDecksWithMissed(decks, {})).toEqual([]);
  });
});

describe("DeckPicker missed-questions filter (QUIZ-26)", () => {
  it("sits next to the shuffle option and is off by default", () => {
    render(<DeckPicker decks={DECKS} best={{}} missedByDeck={missed} onStart={vi.fn()} />);
    expect(checkbox()).not.toBeChecked();
    const shuffleLabel = screen
      .getByRole("checkbox", { name: "Shuffle questions and answers" })
      .closest("label");
    expect(shuffleLabel?.nextElementSibling).toBe(checkbox().closest("label"));
    expect(shownTitles()).toHaveLength(DECKS.length);
  });

  it("shows only decks with a non-empty missed list and keeps the polite count in sync", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} missedByDeck={missed} onStart={vi.fn()} />);
    await user.click(checkbox());
    expect(shownTitles()).toEqual([second!.title, third!.title]);
    expect(status()).toHaveTextContent("2 of " + DECKS.length + " decks");

    await user.click(checkbox());
    expect(shownTitles()).toHaveLength(DECKS.length);
    expect(status()).toBeEmptyDOMElement();
  });

  it("combines with the deck search", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} missedByDeck={missed} onStart={vi.fn()} />);
    await user.click(checkbox());
    await user.type(screen.getByRole("searchbox", { name: "Search decks" }), second!.title);
    expect(shownTitles()).toEqual([second!.title]);
    expect(status()).toHaveTextContent("1 of " + DECKS.length + " decks");

    await user.clear(screen.getByRole("searchbox", { name: "Search decks" }));
    await user.type(screen.getByRole("searchbox", { name: "Search decks" }), first!.title);
    expect(shownTitles()).toEqual([]);
    expect(screen.getByText("No decks have missed questions.")).toBeInTheDocument();
  });

  it("shows the empty message when no deck has missed questions", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} missedByDeck={{}} onStart={vi.fn()} />);
    await user.click(checkbox());
    expect(shownTitles()).toEqual([]);
    expect(screen.getByText("No decks have missed questions.")).toBeInTheDocument();
    expect(status()).toHaveTextContent("0 of " + DECKS.length + " decks");
  });
});
