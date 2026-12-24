import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Results } from "../components/Results";
import { buildMissedReview, reviewSummaryLabel, yourAnswerLabel } from "../lib/missedQuestions";
import type { Deck, Question } from "../types";

const q = (id: string, prompt: string, answerIndex: number): Question => ({
  id,
  prompt,
  options: ["Alpha", "Beta", "Gamma"],
  answerIndex,
  explanation: "Because.",
  source: "https://developer.mozilla.org/en-US/",
});

const questions = [q("q1", "First?", 0), q("q2", "Second?", 1), q("q3", "Third?", 2)];
const deck: Deck = { id: "d", book: "Test", title: "Test deck", description: "", questions };

describe("missedQuestions (QUIZ-22)", () => {
  it("lists missed questions with your answer and the correct answer", () => {
    const review = buildMissedReview(questions, [0, 2, null]);
    expect(review.map((r) => r.id)).toEqual(["q2", "q3"]);
    expect(review[0]).toMatchObject({ yourAnswer: "Gamma", correctAnswer: "Beta" });
    expect(review[1]).toMatchObject({ yourAnswer: null, correctAnswer: "Gamma" });
    expect(yourAnswerLabel(review[1]!)).toBe("Not answered");
  });

  it("returns an empty list for a perfect run", () => {
    expect(buildMissedReview(questions, [0, 1, 2])).toEqual([]);
  });

  it("labels the summary with the missed count", () => {
    expect(reviewSummaryLabel(2)).toBe("Review missed questions (2)");
  });
});

describe("Results expandable review (QUIZ-22)", () => {
  const renderResults = (answers: (number | null)[]) =>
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

  it("shows the missed questions in an expandable section that can be collapsed", () => {
    renderResults([1, 2, 2]);
    const summary = screen.getByText("Review missed questions (2)");
    const details = summary.closest("details");
    expect(details).not.toBeNull();
    expect(details).toHaveAttribute("open");
    expect(screen.getByText("First?")).toBeInTheDocument();
    expect(screen.getAllByText("Your answer: Beta")).toHaveLength(1);

    fireEvent.click(summary);
    expect(details).not.toHaveAttribute("open");
    fireEvent.click(summary);
    expect(details).toHaveAttribute("open");
  });

  it("shows no review section for a perfect run", () => {
    renderResults([0, 1, 2]);
    expect(screen.queryByText(/Review missed questions/)).not.toBeInTheDocument();
    expect(screen.getByText(/Perfect run/)).toBeInTheDocument();
  });
});
