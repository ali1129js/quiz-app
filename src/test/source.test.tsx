import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QuestionCard } from "../components/QuestionCard";
import { Results } from "../components/Results";
import { sourceLinkText, sourceName } from "../source";
import type { Deck, Question } from "../types";

const YDKJS = "https://github.com/getify/You-Dont-Know-JS/blob/2nd-ed/scope-closures/ch1.md";
const MDN = "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises";
const OTHER = "https://example.com/some-article";

function question(source: string): Question {
  return {
    id: "q1",
    prompt: "Which one is right?",
    options: ["A one", "B two"],
    answerIndex: 0,
    explanation: "Because.",
    source,
  };
}

const deck: Deck = { id: "d", book: "Test", title: "Test deck", description: "", questions: [] };

describe("sourceLinkText", () => {
  it("names the source the URL points to", () => {
    expect(sourceName(YDKJS)).toBe("You Don't Know JS Yet");
    expect(sourceName(MDN)).toBe("MDN");
    expect(sourceName(OTHER)).toBeNull();
    expect(sourceName("not a url")).toBeNull();
    expect(sourceName("https://evil.example/github.com/getify/You-Dont-Know-JS")).toBeNull();
    expect(sourceLinkText(YDKJS)).toBe("Further reading: You Don't Know JS Yet");
    expect(sourceLinkText(MDN)).toBe("Further reading: MDN");
    expect(sourceLinkText(OTHER)).toBe("Further reading");
  });
});

describe.each([
  [YDKJS, "Further reading: You Don't Know JS Yet"],
  [MDN, "Further reading: MDN"],
  [OTHER, "Further reading"],
])("link text for %s", (source, text) => {
  it("is the same on the question card and in the results review", () => {
    const q = question(source);
    const { unmount } = render(
      <QuestionCard
        question={q}
        number={1}
        selected={0}
        isLast={false}
        onAnswer={() => undefined}
        onNext={() => undefined}
      />,
    );
    const cardLink = screen.getByRole("link", { name: text + "(opens in a new tab)" });
    expect(cardLink).toHaveAttribute("href", source);
    unmount();

    render(
      <Results
        deck={deck}
        questions={[q]}
        answers={[1]}
        best={undefined}
        isNewBest={false}
        onRestart={() => undefined}
        onChooseDeck={() => undefined}
      />,
    );
    const reviewLink = screen.getByRole("link", { name: text + "(opens in a new tab)" });
    expect(reviewLink).toHaveAttribute("href", source);
  });
});
