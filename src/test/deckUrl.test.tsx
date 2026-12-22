import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import App from "../App";
import { readDeckIdFromSearch } from "../lib/deckUrl";

describe("readDeckIdFromSearch", () => {
  it("returns valid deck IDs and null for unknown or empty values", () => {
    expect(readDeckIdFromSearch("?deck=basics")).toBe("basics");
    expect(readDeckIdFromSearch("?deck=unknown-deck-999")).toBeNull();
    expect(readDeckIdFromSearch("")).toBeNull();
  });
});

describe("Direct deck deep link (?deck=)", () => {
  afterEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("opens directly into the deck specified by ?deck=<id>", () => {
    window.history.replaceState(null, "", "/?deck=basics");
    render(<App />);

    expect(screen.getByText(/Question 1 of/i)).toBeInTheDocument();
    expect(window.location.search).toBe("?deck=basics");
  });

  it("falls back to the deck picker when ?deck= is unknown", () => {
    window.history.replaceState(null, "", "/?deck=not-a-real-deck");
    render(<App />);

    expect(screen.getByRole("heading", { name: /Choose a deck/i })).toBeInTheDocument();
    expect(window.location.search).toBe("");
  });

  it("updates ?deck= when starting a deck and clears it when returning to decks", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /JS Basics/i }));
    expect(window.location.search).toBe("?deck=basics");

    await user.click(screen.getByRole("button", { name: /JS Quiz/i }));
    expect(window.location.search).toBe("");
  });
});
