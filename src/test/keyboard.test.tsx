import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { getDeck } from "../decks";

const basics = getDeck("basics")!;

beforeEach(() => {
  localStorage.clear();
});

describe("keyboard answering shortcuts (QUIZ-12)", () => {
  it("plays a whole deck with keys 1-4 and Enter", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /JS Basics/ }));

    for (const [i, q] of basics.questions.entries()) {
      expect(
        screen.getByText(`Question ${i + 1} of ${basics.questions.length}`),
      ).toBeInTheDocument();
      // Enter before answering should not advance
      await user.keyboard("{Enter}");
      expect(
        screen.getByText(`Question ${i + 1} of ${basics.questions.length}`),
      ).toBeInTheDocument();

      // Answer with 1-based number key
      await user.keyboard(String(q.answerIndex + 1));
      expect(screen.getByRole("status")).toHaveTextContent(/Correct/);

      // Pressing another number after answering should not change the answer
      const otherKey = String(((q.answerIndex + 1) % q.options.length) + 1);
      await user.keyboard(otherKey);
      expect(screen.getByRole("status")).toHaveTextContent(/Correct/);

      // Advance with Enter even when focus is moved to document.body
      (document.activeElement as HTMLElement | null)?.blur?.();
      await user.keyboard("{Enter}");
    }

    const total = basics.questions.length;
    expect(
      screen.getByRole("heading", { name: `JS Basics: you scored ${total} / ${total}` }),
    ).toBeInTheDocument();
  });

  it("ignores number keys with modifiers or when focus is in an input/textarea/select", async () => {
    const user = userEvent.setup();
    render(
      <>
        <App />
        <input aria-label="Scratch input" />
        <textarea aria-label="Scratch textarea" />
        <select aria-label="Scratch select">
          <option value="1">One</option>
        </select>
      </>,
    );
    await user.click(screen.getByRole("button", { name: /JS Basics/ }));

    // Modifier keys should be ignored
    fireEvent.keyDown(window, { key: "1", ctrlKey: true });
    fireEvent.keyDown(window, { key: "1", metaKey: true });
    fireEvent.keyDown(window, { key: "1", altKey: true });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    // Typing inside input / textarea / select should be ignored
    for (const label of ["Scratch input", "Scratch textarea", "Scratch select"]) {
      const el = screen.getByLabelText(label);
      el.focus();
      fireEvent.keyDown(el, { key: "1", bubbles: true });
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    }

    // Out-of-range key is ignored
    fireEvent.keyDown(window, { key: "5" });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
