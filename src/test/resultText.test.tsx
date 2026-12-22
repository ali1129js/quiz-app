import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Results } from "../components/Results";
import { copyResultText, formatResultText } from "../lib/resultText";
import type { Deck, Question } from "../types";

const deck: Deck = {
  id: "scope",
  book: "Scope & Closures",
  title: "Scope & Closures",
  description: "Lexical scope and closures.",
  questions: [],
};

const questions: Question[] = [
  {
    id: "q1",
    prompt: "What does let create?",
    options: ["Block scope", "Global scope"],
    answerIndex: 0,
    explanation: "let is block-scoped.",
    source: "https://example.com/let",
  },
  {
    id: "q2",
    prompt: "What is a closure?",
    options: ["A loop", "Function + lexical env"],
    answerIndex: 1,
    explanation: "Functions remember their lexical scope.",
    source: "https://example.com/closure",
  },
];

describe("resultText & Results Copy/Print", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("formats perfect and missed quiz results", () => {
    expect(formatResultText({ deck, questions, answers: [0, 1] })).toBe(
      "Scope & Closures: 2 / 2 (100%)\nPerfect run, no missed questions.",
    );
    expect(formatResultText({ deck, questions, answers: [0, 0] })).toBe(
      [
        "Scope & Closures: 1 / 2 (50%)",
        "Missed (1):",
        "- What is a closure? (Yours: A loop | Correct: Function + lexical env)",
      ].join("\n"),
    );
  });

  it("copies result to clipboard and triggers print on button clicks", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    render(
      <Results
        deck={deck}
        questions={questions}
        answers={[0, 0]}
        best={undefined}
        isNewBest={true}
        onRestart={() => {}}
        onChooseDeck={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Copy result" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain("Scope & Closures: 1 / 2 (50%)");
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Result copied to clipboard"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it("returns false when clipboard is unavailable", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    expect(await copyResultText("hello")).toBe(false);
  });
});
