import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Results } from "../components/Results";
import { DECKS } from "../decks";
import { resultMarkdown } from "../lib/resultText";

const deck = DECKS[0]!;
const sampleQuestions = deck.questions.slice(0, 2);

describe("resultMarkdown export (QUIZ-17)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("formats a perfect run as Markdown", () => {
    const answers = sampleQuestions.map((q) => q.answerIndex);
    const md = resultMarkdown({ deck, questions: sampleQuestions, answers });
    expect(md).toContain(`# ${deck.title}`);
    expect(md).toContain("**Score:** 2 / 2 (100%)");
    expect(md).toContain("Perfect run");
  });

  it("includes missed questions and their correct answers", () => {
    const q0 = sampleQuestions[0]!;
    const q1 = sampleQuestions[1]!;
    const wrongIdx = (q1.answerIndex + 1) % q1.options.length;
    const md = resultMarkdown({
      deck,
      questions: sampleQuestions,
      answers: [q0.answerIndex, wrongIdx],
    });
    expect(md).toContain("**Score:** 1 / 2 (50%)");
    expect(md).toContain("## Missed questions (1)");
    expect(md).toContain(q1.prompt);
    expect(md).toContain(`Correct answer: ${q1.options[q1.answerIndex]}`);
  });

  it("downloads a .md file when clicking Download .md in Results", async () => {
    const blobParts: BlobPart[] = [];
    const OriginalBlob = globalThis.Blob;
    class CapturingBlob extends OriginalBlob {
      constructor(parts?: BlobPart[], options?: BlobPropertyBag) {
        super(parts, options);
        if (parts) blobParts.push(...parts);
      }
    }
    vi.stubGlobal("Blob", CapturingBlob);
    const createUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:quiz-md");
    const revokeUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const user = userEvent.setup();
    render(
      <Results
        deck={deck}
        questions={sampleQuestions}
        answers={[sampleQuestions[0]!.answerIndex, null]}
        best={undefined}
        isNewBest={false}
        onRestart={() => {}}
        onChooseDeck={() => {}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Download .md" }));
    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith("blob:quiz-md");
    const text = String(blobParts[0] ?? "");
    expect(text).toContain(`# ${deck.title}`);
    expect(text).toContain("**Score:** 1 / 2 (50%)");
    expect(text).toContain(sampleQuestions[1]!.prompt);
  });
});
