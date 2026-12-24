import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DeckPicker } from "../components/DeckPicker";
import { DECKS } from "../decks";
import { computeDeckProgress, missedSavedLabel } from "../lib/deckProgress";
import type { Deck } from "../types";

const decks: Pick<Deck, "id">[] = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

describe("computeDeckProgress", () => {
  it("is all zeros when nothing is saved", () => {
    expect(computeDeckProgress(decks, {}, {})).toEqual({
      totalDecks: 4,
      withBest: 0,
      perfect: 0,
      missedSaved: 0,
    });
  });

  it("counts decks with a best score, perfect decks and missed questions", () => {
    const progress = computeDeckProgress(
      decks,
      {
        a: { score: 10, total: 10 },
        b: { score: 7, total: 10 },
        c: { score: 5, total: 5 },
      },
      { a: ["q1", "q2"], c: ["q9"] },
    );
    expect(progress).toEqual({ totalDecks: 4, withBest: 3, perfect: 2, missedSaved: 3 });
  });

  it("ignores saved data for decks that are not shown", () => {
    const progress = computeDeckProgress(
      decks,
      { gone: { score: 3, total: 3 } },
      { gone: ["x"], b: ["y", "y"] },
    );
    expect(progress.withBest).toBe(0);
    expect(progress.perfect).toBe(0);
    expect(progress.missedSaved).toBe(1);
  });

  it("does not count a best score with a zero total", () => {
    expect(computeDeckProgress(decks, { a: { score: 0, total: 0 } }, {}).withBest).toBe(0);
  });

  it("labels the missed count in singular and plural", () => {
    expect(missedSavedLabel(1)).toBe("1 missed question saved");
    expect(missedSavedLabel(0)).toBe("0 missed questions saved");
    expect(missedSavedLabel(4)).toBe("4 missed questions saved");
  });
});

describe("DeckPicker progress strip", () => {
  it("shows overall progress before the deck list", () => {
    const [first, second, third] = DECKS;
    render(
      <DeckPicker
        decks={DECKS}
        best={{
          [first!.id]: { score: first!.questions.length, total: first!.questions.length },
          [second!.id]: { score: 1, total: second!.questions.length },
        }}
        missedByDeck={{ [second!.id]: ["m1", "m2"], [third!.id]: ["m3"] }}
        onStart={vi.fn()}
      />,
    );
    const list = screen.getByLabelText("Overall progress");
    expect(within(list).getByText("Decks with a best score").nextElementSibling).toHaveTextContent(
      `2 of ${DECKS.length}`,
    );
    expect(within(list).getByText("Decks at 100%").nextElementSibling).toHaveTextContent(
      `1 of ${DECKS.length}`,
    );
    expect(within(list).getByText("Missed for practice").nextElementSibling).toHaveTextContent(
      "3 missed questions saved",
    );
    const firstCard = screen.getAllByRole("button")[0]!;
    expect(list.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows zeros for a fresh start", () => {
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    const list = screen.getByLabelText("Overall progress");
    expect(within(list).getByText("Decks with a best score").nextElementSibling).toHaveTextContent(
      `0 of ${DECKS.length}`,
    );
    expect(within(list).getByText("Missed for practice").nextElementSibling).toHaveTextContent(
      "0 missed questions saved",
    );
  });
});
