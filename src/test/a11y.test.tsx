import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import App from "../App";
import { getDeck } from "../decks";

const basics = getDeck("basics")!;

// jsdom has no layout, so colour contrast cannot be judged here. Every other rule of these tags
// runs, and no rule is switched off to make the test pass.
const OPTIONS: axe.RunOptions = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
  rules: { "color-contrast": { enabled: false } },
};

async function violations(): Promise<string[]> {
  const results = await axe.run(document.body, OPTIONS);
  return results.violations.map(
    (v) => v.id + " (" + v.impact + "): " + v.nodes.map((n) => n.target.join(" ")).join(" | "),
  );
}

describe("axe: start, question and result screens (QUIZ-10)", () => {
  it("finds no violations on the start screen", async () => {
    render(<App />);
    expect(screen.getByRole("button", { name: /JS Basics/ })).toBeInTheDocument();
    expect(await violations()).toEqual([]);
  });

  it("finds no violations on a question before and after answering", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /JS Basics/ }));
    expect(screen.getByText(`Question 1 of ${basics.questions.length}`)).toBeInTheDocument();
    expect(await violations()).toEqual([]);

    const q = basics.questions[0]!;
    const wrongIndex = q.answerIndex === 0 ? 1 : 0;
    await user.click(screen.getByRole("button", { name: new RegExp(q.options[wrongIndex]!) }));
    expect(screen.getByRole("status")).toHaveTextContent(q.explanation);
    expect(await violations()).toEqual([]);
  });

  it("finds no violations on the result screen", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /JS Basics/ }));
    for (const [i, q] of basics.questions.entries()) {
      const pick = i === 0 ? (q.answerIndex + 1) % q.options.length : q.answerIndex;
      const opts = within(screen.getByRole("list")).getAllByRole("button");
      opts[pick]!.focus();
      await user.keyboard("{Enter}");
      await user.keyboard("{Enter}");
    }
    expect(screen.getByRole("heading", { name: /you scored/ })).toHaveFocus();
    expect(await violations()).toEqual([]);
  });

  it("reports a planted violation, so the check can fail", async () => {
    render(<img src="x.png" />);
    expect((await violations()).some((v) => v.startsWith("image-alt"))).toBe(true);
  });
});
