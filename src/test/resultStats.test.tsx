import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Results } from "../components/Results";
import { computeResultStats } from "../lib/resultStats";
import type { Deck, Question } from "../types";

const QUESTIONS: Question[] = [
  {
    id: "q1",
    prompt: "First question?",
    options: ["A", "B"],
    answerIndex: 0,
    explanation: "Because A.",
    source: "https://developer.mozilla.org/",
  },
  {
    id: "q2",
    prompt: "Second question?",
    options: ["A", "B"],
    answerIndex: 1,
    explanation: "Because B.",
    source: "https://developer.mozilla.org/",
  },
  {
    id: "q3",
    prompt: "Third question?",
    options: ["A", "B"],
    answerIndex: 0,
    explanation: "Because A.",
    source: "https://developer.mozilla.org/",
  },
  {
    id: "q4",
    prompt: "Fourth question?",
    options: ["A", "B"],
    answerIndex: 1,
    explanation: "Because B.",
    source: "https://developer.mozilla.org/",
  },
];

const DECK: Deck = {
  id: "js",
  title: "JavaScript",
  description: "JS basics",
  book: "MDN",
  questions: QUESTIONS,
};

describe("computeResultStats", () => {
  it("computes accuracy, streak, and first missed question", () => {
    const stats = computeResultStats(QUESTIONS, [0, 0, 0, 1]);
    expect(stats).toEqual({
      correct: 3,
      total: 4,
      accuracyPct: 75,
      longestStreak: 2,
      firstMissedIndex: 2,
      firstMissedPrompt: "Second question?",
    });
  });

  it("handles a perfect run and empty questions", () => {
    expect(computeResultStats(QUESTIONS, [0, 1, 0, 1])).toEqual({
      correct: 4,
      total: 4,
      accuracyPct: 100,
      longestStreak: 4,
      firstMissedIndex: null,
      firstMissedPrompt: null,
    });
    expect(computeResultStats([], [])).toEqual({
      correct: 0,
      total: 0,
      accuracyPct: 0,
      longestStreak: 0,
      firstMissedIndex: null,
      firstMissedPrompt: null,
    });
  });
});

describe("Results summary stats bar", () => {
  it("renders accuracy, score, best streak, and first missed in Results", () => {
    render(
      <Results
        deck={DECK}
        questions={QUESTIONS}
        answers={[0, 0, 0, 1]}
        best={undefined}
        isNewBest={false}
        onRestart={vi.fn()}
        onChooseDeck={vi.fn()}
      />,
    );
    const bar = screen.getByLabelText("Quiz summary stats");
    expect(bar).toHaveTextContent("75%");
    expect(bar).toHaveTextContent("3/4");
    expect(bar).toHaveTextContent("2");
    expect(bar).toHaveTextContent("Q2");
  });
});
