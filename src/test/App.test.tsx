import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { getDeck } from "../decks";
import { IN_PROGRESS_KEY, loadInProgress, loadMissedIds } from "../storage";

const lexical = getDeck("lexical-scope")!;
const basics = getDeck("basics")!;

describe("App", () => {
  it("lists all decks including Lexical Scope", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: /JS Basics/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Scope & Compilation/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Lexical Scope/ })).toBeInTheDocument();
  });

  it("starts the chosen deck and shows explanation + highlight after a wrong answer", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /Lexical Scope/ }));
    const q = lexical.questions[0]!;
    expect(
      screen.getByRole("heading", { name: new RegExp(q.prompt.replace(/[?]/g, "\\?")) }),
    ).toHaveFocus();
    expect(screen.getByText("Question 1 of 9")).toBeInTheDocument();

    const wrongIndex = q.answerIndex === 0 ? 1 : 0;
    const wrong = screen.getByRole("button", { name: new RegExp(q.options[wrongIndex]!) });
    await user.click(wrong);

    expect(wrong).toHaveClass("is-wrong");
    expect(screen.getByRole("button", { name: /correct answer/ })).toHaveClass("is-correct");
    expect(screen.getByRole("status")).toHaveTextContent(q.explanation);
    expect(screen.getByRole("button", { name: "Next question" })).toHaveFocus();
  });

  it("is fully keyboard operable and ends on a results screen with review + restart + best score", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /JS Basics/ }));

    for (const [i, q] of basics.questions.entries()) {
      // answer first one wrong, rest right
      const pick = i === 0 ? (q.answerIndex + 1) % q.options.length : q.answerIndex;
      const opts = within(screen.getByRole("list")).getAllByRole("button");
      opts[pick]!.focus();
      await user.keyboard("{Enter}");
      await user.keyboard("{Enter}"); // Next / See results has focus
    }

    const total = basics.questions.length;
    expect(
      screen.getByRole("heading", { name: `JS Basics: you scored ${total - 1} / ${total}` }),
    ).toHaveFocus();
    expect(screen.getByText("Review missed questions (1)")).toBeInTheDocument();
    expect(screen.getByText(basics.questions[0]!.prompt)).toBeInTheDocument();
    expect(screen.getByText(/New personal best/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Restart deck" }));
    expect(screen.getByText(`Question 1 of ${total}`)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /back to deck selection/ }));
    expect(screen.getByRole("button", { name: /JS Basics/ })).toHaveTextContent(
      `Best: ${total - 1}/${total}`,
    );
    expect(screen.queryByRole("button", { name: "Resume" })).not.toBeInTheDocument();
    expect(loadInProgress()).toBeNull();
  });

  it("offers Resume for an unfinished deck, restores progress, and clears on quit", async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.click(screen.getByRole("button", { name: /JS Basics/ }));
    const q = basics.questions[0]!;
    await user.click(screen.getByRole("button", { name: q.options[q.answerIndex]! }));
    await user.click(screen.getByRole("button", { name: "Next question" }));
    expect(screen.getByText(`Question 2 of ${basics.questions.length}`)).toBeInTheDocument();
    expect(loadInProgress()?.index).toBe(1);
    first.unmount();

    render(<App />);
    expect(screen.getByRole("region", { name: "Unfinished quiz" })).toHaveTextContent(/JS Basics/);
    expect(screen.getByRole("region", { name: "Unfinished quiz" })).toHaveTextContent(
      /question 2 of/,
    );
    await user.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.getByText(`Question 2 of ${basics.questions.length}`)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /back to deck selection/ }));
    expect(loadInProgress()).toBeNull();
    expect(screen.queryByRole("button", { name: "Resume" })).not.toBeInTheDocument();
    expect(localStorage.getItem(IN_PROGRESS_KEY)).toBeNull();
  });

  it("starts a practice run of missed questions only and keeps the store until they are right", async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.click(screen.getByRole("button", { name: /JS Basics/ }));

    for (const [i, q] of basics.questions.entries()) {
      const pick = i === 0 || i === 1 ? (q.answerIndex + 1) % q.options.length : q.answerIndex;
      const opts = within(screen.getByRole("list")).getAllByRole("button");
      await user.click(opts[pick]!);
      await user.click(screen.getByRole("button", { name: /Next question|See results/ }));
    }

    const total = basics.questions.length;
    expect(
      screen.getByRole("heading", { name: `JS Basics: you scored ${total - 2} / ${total}` }),
    ).toBeInTheDocument();
    expect(screen.getByText("Review missed questions (2)")).toBeInTheDocument();
    expect(loadMissedIds("basics")).toEqual([basics.questions[0]!.id, basics.questions[1]!.id]);

    await user.click(screen.getByRole("button", { name: "Practice missed" }));
    expect(screen.getByText("Question 1 of 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: new RegExp(basics.questions[0]!.prompt.replace(/[?]/g, "\\?")),
      }),
    ).toBeInTheDocument();

    // answer the first miss correctly, the second still wrong
    const firstQ = basics.questions[0]!;
    await user.click(screen.getByRole("button", { name: firstQ.options[firstQ.answerIndex]! }));
    await user.click(screen.getByRole("button", { name: "Next question" }));
    const secondQ = basics.questions[1]!;
    const wrong = (secondQ.answerIndex + 1) % secondQ.options.length;
    await user.click(screen.getByRole("button", { name: secondQ.options[wrong]! }));
    await user.click(screen.getByRole("button", { name: "See results" }));

    expect(
      screen.getByRole("heading", { name: "JS Basics: you scored 1 / 2" }),
    ).toBeInTheDocument();
    expect(loadMissedIds("basics")).toEqual([secondQ.id]);
    expect(screen.queryByText(/New personal best/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /back to deck selection/ }));
    first.unmount();

    render(<App />);
    expect(screen.getByRole("button", { name: /Practice missed \(1\)/ })).toBeInTheDocument();
    expect(loadMissedIds("basics")).toEqual([secondQ.id]);
  });
});
