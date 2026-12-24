import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DeckPicker } from "../components/DeckPicker";
import { DECKS } from "../decks";
import { deckSearchCountLabel, filterDecks } from "../lib/deckSearch";

const sample = [
  { id: "a", title: "Scope & Closures", description: "Lexical scope and closures", book: "YDKJS" },
  { id: "b", title: "JS Basics", description: "Types, objects and arrays", book: "Classic decks" },
  {
    id: "c",
    title: "Async / Promises",
    description: "Promises and the event loop",
    book: "Classic decks",
  },
];

describe("filterDecks", () => {
  it("returns every deck for an empty or blank query", () => {
    expect(filterDecks(sample, "")).toEqual(sample);
    expect(filterDecks(sample, "   ")).toEqual(sample);
  });

  it("matches the title, ignoring case", () => {
    expect(filterDecks(sample, "ASYNC").map((d) => d.id)).toEqual(["c"]);
  });

  it("matches the description", () => {
    expect(filterDecks(sample, "event loop").map((d) => d.id)).toEqual(["c"]);
  });

  it("matches the book", () => {
    expect(filterDecks(sample, "ydkjs").map((d) => d.id)).toEqual(["a"]);
  });

  it("requires every word of the query to match", () => {
    expect(filterDecks(sample, "classic promises").map((d) => d.id)).toEqual(["c"]);
  });

  it("returns an empty list when nothing matches and does not mutate the input", () => {
    const copy = [...sample];
    expect(filterDecks(sample, "rust")).toEqual([]);
    expect(sample).toEqual(copy);
  });
});

describe("deckSearchCountLabel", () => {
  it("describes partial and full result counts", () => {
    expect(deckSearchCountLabel(2, 8)).toBe("2 of 8 decks");
    expect(deckSearchCountLabel(0, 8)).toBe("0 of 8 decks");
    expect(deckSearchCountLabel(8, 8)).toBe("Showing all 8 decks");
  });
});

describe("DeckPicker search", () => {
  const deckButtons = () =>
    screen.getAllByRole("button").filter((b) => b.classList.contains("deck-card"));

  it("shows all decks and no count before searching", () => {
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    expect(screen.getByLabelText("Search decks")).toBeInTheDocument();
    expect(deckButtons()).toHaveLength(DECKS.length);
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("filters decks while typing and announces the result count politely", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    await user.type(screen.getByLabelText("Search decks"), "promises");
    const shown = deckButtons();
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(DECKS.length);
    for (const b of shown) expect(b).toHaveTextContent(/promises/i);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveTextContent(`${shown.length} of ${DECKS.length} decks`);
  });

  it("shows an empty message when no deck matches, and restores the list when cleared", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    const input = screen.getByLabelText("Search decks");
    await user.type(input, "zzzz");
    expect(
      screen.queryAllByRole("button").filter((b) => b.classList.contains("deck-card")),
    ).toHaveLength(0);
    expect(screen.getByText(/No decks match “zzzz”/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(`0 of ${DECKS.length} decks`);
    await user.clear(input);
    expect(deckButtons()).toHaveLength(DECKS.length);
    expect(screen.queryByText(/No decks match/)).not.toBeInTheDocument();
  });

  it("starts the chosen deck from the filtered list", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    render(<DeckPicker decks={DECKS} best={{}} onStart={onStart} />);
    await user.type(screen.getByLabelText("Search decks"), "async");
    const first = deckButtons()[0]!;
    await user.click(first);
    expect(onStart).toHaveBeenCalledTimes(1);
  });
});
