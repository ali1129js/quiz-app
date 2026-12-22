import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QuestionCard } from "../components/QuestionCard";
import { resolveAnswerShortcut } from "../lib/questionShortcuts";
import type { Question } from "../types";

const sampleQuestion: Question = {
  id: "q1",
  prompt: "Which keyword declares a block-scoped constant?",
  options: ["var", "let", "const", "static"],
  answerIndex: 2,
  explanation: "const creates a block-scoped read-only binding.",
  source: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const",
};

describe("questionShortcuts (QUIZ-18)", () => {
  it("resolves 1-4 and A-D (case-insensitive) within option bounds", () => {
    expect(resolveAnswerShortcut("1", 4)).toBe(0);
    expect(resolveAnswerShortcut("4", 4)).toBe(3);
    expect(resolveAnswerShortcut("5", 4)).toBeNull();
    expect(resolveAnswerShortcut("a", 4)).toBe(0);
    expect(resolveAnswerShortcut("C", 4)).toBe(2);
    expect(resolveAnswerShortcut("d", 3)).toBeNull();
    expect(resolveAnswerShortcut("Enter", 4)).toBeNull();
  });

  it("supports A-D and 1-4 selection plus Enter advance and visible hint in QuestionCard", () => {
    const onAnswer = vi.fn();
    const onNext = vi.fn();
    const { rerender } = render(
      <QuestionCard
        question={sampleQuestion}
        number={1}
        selected={null}
        isLast={false}
        onAnswer={onAnswer}
        onNext={onNext}
      />,
    );

    expect(screen.getByText(/press 1–4 or A–D to answer, Enter for next/i)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "c" });
    expect(onAnswer).toHaveBeenCalledWith(2);

    rerender(
      <QuestionCard
        question={sampleQuestion}
        number={1}
        selected={2}
        isLast={false}
        onAnswer={onAnswer}
        onNext={onNext}
      />,
    );

    fireEvent.keyDown(window, { key: "Enter" });
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
