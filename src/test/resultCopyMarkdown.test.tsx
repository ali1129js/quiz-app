import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Results } from "../components/Results";
import { DECKS } from "../decks";
import { resultMarkdown } from "../lib/resultText";

const deck = DECKS[0]!;
const questions = deck.questions.slice(0, 2);
const answers = [
  questions[0]!.answerIndex,
  (questions[1]!.answerIndex + 1) % questions[1]!.options.length,
];

function stubClipboard(writeText: ReturnType<typeof vi.fn> | undefined) {
  Object.defineProperty(navigator, "clipboard", {
    value: writeText ? { writeText } : undefined,
    configurable: true,
  });
}

function renderResults() {
  render(
    <Results
      deck={deck}
      questions={questions}
      answers={answers}
      best={undefined}
      isNewBest={false}
      onRestart={() => {}}
      onChooseDeck={() => {}}
    />,
  );
}

const mdButton = () => screen.getByRole("button", { name: /^Copy as Markdown$|^Copied$/ });

describe("QUIZ-27 Copy as Markdown on Results", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("sits next to Copy result and copies exactly resultMarkdown for this result", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    renderResults();
    const copyResult = screen.getByRole("button", { name: "Copy result" });
    const btn = screen.getByRole("button", { name: "Copy as Markdown" });
    expect(copyResult.nextElementSibling).toBe(btn);

    fireEvent.click(btn);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toBe(resultMarkdown({ deck, questions, answers }));
    expect(writeText.mock.calls[0]?.[0]).toContain("## Missed questions (1)");
    await waitFor(() => expect(btn.textContent).toBe("Copied"));
    expect(screen.getByRole("status")).toHaveTextContent("Result Markdown copied to clipboard");
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(copyResult.textContent).toBe("Copy result");
  });

  it("shows Copied for 2 seconds and then returns to Copy as Markdown", async () => {
    vi.useFakeTimers();
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    renderResults();
    const btn = screen.getByRole("button", { name: "Copy as Markdown" });
    await act(async () => {
      fireEvent.click(btn);
    });
    expect(btn.textContent).toBe("Copied");
    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(btn.textContent).toBe("Copied");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(btn.textContent).toBe("Copy as Markdown");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("announces a failure politely when the clipboard refuses", async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    renderResults();
    fireEvent.click(mdButton());
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Could not copy the result Markdown"),
    );
    expect(mdButton().textContent).toBe("Copy as Markdown");
  });

  it("announces a failure when the clipboard is unavailable", async () => {
    stubClipboard(undefined);
    renderResults();
    fireEvent.click(mdButton());
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Could not copy the result Markdown"),
    );
  });

  it("keeps the plain Copy result announcement working", async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    renderResults();
    fireEvent.click(screen.getByRole("button", { name: "Copy result" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Result copied to clipboard"),
    );
  });
});
