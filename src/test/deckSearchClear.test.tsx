import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DeckPicker } from "../components/DeckPicker";
import { DECKS } from "../decks";

const deckButtons = () =>
  screen.queryAllByRole("button").filter((b) => b.classList.contains("deck-card"));

describe("DeckPicker clear search (QUIZ-25)", () => {
  it("shows no Clear search button while the search box is empty", () => {
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
  });

  it("shows Clear search beside the box once it has text", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    const input = screen.getByLabelText("Search decks");
    await user.type(input, "promises");
    const clear = screen.getByRole("button", { name: "Clear search" });
    expect(input.nextElementSibling).toBe(clear);
  });

  it("clears the query with the button, shows all decks again and returns focus to the input", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    const input = screen.getByLabelText<HTMLInputElement>("Search decks");
    await user.type(input, "zzzz");
    expect(deckButtons()).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(input.value).toBe("");
    expect(deckButtons()).toHaveLength(DECKS.length);
    expect(screen.queryByText(/No decks match/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
    expect(input).toHaveFocus();
  });

  it("clears the query with Escape in the search input and keeps focus there", async () => {
    const user = userEvent.setup();
    render(<DeckPicker decks={DECKS} best={{}} onStart={vi.fn()} />);
    const input = screen.getByLabelText<HTMLInputElement>("Search decks");
    await user.type(input, "promises");
    expect(deckButtons().length).toBeLessThan(DECKS.length);
    await user.keyboard("{Escape}");
    expect(input.value).toBe("");
    expect(deckButtons()).toHaveLength(DECKS.length);
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
    expect(input).toHaveFocus();
  });
});
