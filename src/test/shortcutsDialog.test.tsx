import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QuestionCard } from "../components/QuestionCard";
import { resolveHelpShortcut, SHORTCUT_HELP_ITEMS } from "../lib/questionShortcuts";
import type { Question } from "../types";

const sampleQuestion: Question = {
  id: "q-1",
  prompt: "What does typeof null return?",
  options: ["object", "null", "undefined", "boolean"],
  answerIndex: 0,
  explanation: "Historically typeof null returns 'object'.",
  source: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof",
};

describe("resolveHelpShortcut", () => {
  it("toggles on ? and closes on Escape", () => {
    expect(SHORTCUT_HELP_ITEMS.length).toBeGreaterThanOrEqual(4);
    expect(resolveHelpShortcut("?", false)).toBe("open");
    expect(resolveHelpShortcut("?", true)).toBe("close");
    expect(resolveHelpShortcut("Escape", true)).toBe("close");
    expect(resolveHelpShortcut("Escape", false)).toBeNull();
    expect(resolveHelpShortcut("1", false)).toBeNull();
  });
});

describe("QuestionCard shortcuts help dialog", () => {
  it("opens on ?, blocks answer keys while open, and closes on Escape returning focus", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(
      <QuestionCard
        question={sampleQuestion}
        number={1}
        selected={null}
        isLast={false}
        onAnswer={onAnswer}
        onNext={vi.fn()}
      />,
    );

    const helpBtn = screen.getByRole("button", { name: "Keyboard shortcuts (?)" });
    helpBtn.focus();
    await user.keyboard("?");
    expect(screen.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeInTheDocument();

    await user.keyboard("1");
    expect(onAnswer).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(helpBtn).toHaveFocus();
  });

  it("ignores ? while typing inside an input", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <input aria-label="Notes" />
        <QuestionCard
          question={sampleQuestion}
          number={1}
          selected={null}
          isLast={false}
          onAnswer={vi.fn()}
          onNext={vi.fn()}
        />
      </div>,
    );

    await user.click(screen.getByLabelText("Notes"));
    await user.keyboard("?");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
