import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Results } from "../components/Results";
import { escapeCsvCell, formatResultsCsv, resultsCsvFilename } from "../lib/resultsCsv";
import type { Deck, Question } from "../types";

const sampleQuestions: Question[] = [
  {
    id: "q1",
    prompt: 'What is "typeof null"?',
    options: ["null", "object, really", "undefined"],
    answerIndex: 1,
    explanation: "Historical quirk.",
    source: "https://developer.mozilla.org/",
  },
  {
    id: "q2",
    prompt: "=SUM(A1:A2) formula test",
    options: ["+1", "-2", "@cmd"],
    answerIndex: 0,
    explanation: "Formula cells must be neutralized.",
    source: "https://developer.mozilla.org/",
  },
];

const sampleDeck: Deck = {
  id: "basics",
  book: "Get Started",
  title: "Basics",
  description: "Basics deck",
  questions: sampleQuestions,
};

describe("resultsCsv", () => {
  it("escapes RFC 4180 quotes, commas, newlines, and neutralizes formula prefixes", () => {
    expect(escapeCsvCell('a, "b"\nc')).toBe('"a, ""b""\nc"');
    expect(escapeCsvCell("=1+1")).toBe("'=1+1");
    expect(escapeCsvCell("+cmd")).toBe("'+cmd");
    expect(escapeCsvCell("-cmd")).toBe("'-cmd");
    expect(escapeCsvCell("@sum")).toBe("'@sum");
    expect(escapeCsvCell("\tcell")).toBe("'\tcell");
  });

  it("formats question, chosen answer, correct answer, and right/wrong status", () => {
    const csv = formatResultsCsv({
      deck: sampleDeck,
      questions: sampleQuestions,
      answers: [1, 2],
    });
    const lines = csv.trim().split("\n");
    expect(lines[0]).toBe("Question,Chosen Answer,Correct Answer,Result");
    expect(lines[1]).toBe('"What is ""typeof null""?","object, really","object, really",Correct');
    expect(lines[2]).toBe("'=SUM(A1:A2) formula test,'@cmd,'+1,Wrong");
    expect(resultsCsvFilename("basics")).toBe("quiz-results-basics.csv");
  });
});

describe("Results Download CSV button", () => {
  it("triggers a CSV file download when clicked", () => {
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:csv");
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(
      <Results
        deck={sampleDeck}
        questions={sampleQuestions}
        answers={[1, 0]}
        best={undefined}
        isNewBest={false}
        onRestart={() => {}}
        onChooseDeck={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Download CSV" }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0]?.[0] as Blob;
    expect(blob.type).toContain("text/csv");
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:csv");

    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
    clickSpy.mockRestore();
  });
});
