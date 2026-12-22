import { useCallback, useEffect, useRef, useState } from "react";
import {
  isEditableTarget,
  OPTION_LETTERS,
  resolveAnswerShortcut,
  resolveHelpShortcut,
  SHORTCUT_HELP_ITEMS,
} from "../lib/questionShortcuts";
import { sourceLinkText } from "../source";
import type { Question } from "../types";

interface Props {
  question: Question;
  number: number;
  selected: number | null;
  isLast: boolean;
  onAnswer: (optionIndex: number) => void;
  onNext: () => void;
}

export function QuestionCard({ question, number, selected, isLast, onAnswer, onNext }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const helpBtnRef = useRef<HTMLButtonElement>(null);
  const closeHelpRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const answered = selected !== null;
  const correct = answered && selected === question.answerIndex;

  const openHelp = useCallback((opener?: HTMLElement | null) => {
    returnFocusRef.current =
      opener ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : helpBtnRef.current);
    setHelpOpen(true);
  }, []);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
    const target = returnFocusRef.current ?? helpBtnRef.current;
    returnFocusRef.current = null;
    if (target && target.isConnected) {
      target.focus();
    }
  }, []);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (answered && !helpOpen) nextRef.current?.focus();
  }, [answered, helpOpen]);

  useEffect(() => {
    if (helpOpen) {
      closeHelpRef.current?.focus();
    }
  }, [helpOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === "Escape" && helpOpen) {
        event.preventDefault();
        closeHelp();
        return;
      }

      if (isEditableTarget(event.target)) return;

      const helpAction = resolveHelpShortcut(event.key, helpOpen);
      if (helpAction === "open") {
        event.preventDefault();
        openHelp();
        return;
      }
      if (helpAction === "close") {
        event.preventDefault();
        closeHelp();
        return;
      }

      if (helpOpen) return;

      if (!answered) {
        const index = resolveAnswerShortcut(event.key, question.options.length);
        if (index !== null) {
          event.preventDefault();
          onAnswer(index);
        }
        return;
      }

      if (answered && event.key === "Enter") {
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          (target.tagName === "A" || (target.tagName === "BUTTON" && target !== nextRef.current))
        ) {
          return;
        }
        event.preventDefault();
        onNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [answered, closeHelp, helpOpen, onAnswer, onNext, openHelp, question.options.length]);

  const maxShortcut = Math.min(4, question.options.length);
  const maxLetter = OPTION_LETTERS[maxShortcut - 1] ?? "D";

  return (
    <article className="card card-3d" aria-labelledby={`q-${question.id}`}>
      <h2 id={`q-${question.id}`} className="prompt" tabIndex={-1} ref={headingRef}>
        <span className="visually-hidden">Question {number}: </span>
        {question.prompt}
      </h2>
      {question.code && (
        <pre className="code" aria-label="Code sample">
          <code>{question.code}</code>
        </pre>
      )}

      <ul className="options" role="list">
        {question.options.map((option, i) => {
          const isAnswer = i === question.answerIndex;
          const isSelected = i === selected;
          let state = "";
          if (answered && isAnswer) state = "is-correct";
          else if (answered && isSelected) state = "is-wrong";
          return (
            <li key={option}>
              <button
                type="button"
                className={`option ${state}`}
                onClick={() => onAnswer(i)}
                disabled={answered}
                aria-pressed={isSelected}
              >
                <span className="letter" aria-hidden="true">
                  {OPTION_LETTERS[i]}
                </span>
                <span className="option-text">{option}</span>
                {answered && isAnswer && <span className="visually-hidden"> (correct answer)</span>}
                {answered && isSelected && !isAnswer && (
                  <span className="visually-hidden"> (your answer)</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div
        className="shortcut-hint small"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}
      >
        <p style={{ margin: 0 }}>
          Keyboard: press 1–{maxShortcut} or A–{maxLetter} to answer, Enter for{" "}
          {isLast ? "results" : "next"}.
        </p>
        <button
          ref={helpBtnRef}
          type="button"
          className="btn"
          aria-label="Keyboard shortcuts (?)"
          aria-haspopup="dialog"
          aria-expanded={helpOpen}
          onClick={() => openHelp(helpBtnRef.current)}
        >
          ?
        </button>
      </div>

      <div role="status" aria-live="polite">
        {answered && (
          <div className={`feedback ${correct ? "feedback-correct" : "feedback-wrong"}`}>
            <p className="feedback-title">
              {correct
                ? "✓ Correct!"
                : `✗ Not quite. The answer is ${OPTION_LETTERS[question.answerIndex]}: ${question.options[question.answerIndex]}`}
            </p>
            <p className="explanation">{question.explanation}</p>
            <p className="source">
              <a href={question.source} target="_blank" rel="noreferrer">
                {sourceLinkText(question.source)}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        )}
      </div>

      {answered && (
        <div className="actions">
          <button type="button" className="btn primary" onClick={onNext} ref={nextRef}>
            {isLast ? "See results" : "Next question"}
          </button>
        </div>
      )}

      {helpOpen && (
        <div
          className="shortcuts-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.45)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
            padding: "1rem",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeHelp();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quiz-shortcuts-title"
            className="card"
            style={{ maxWidth: 420, width: "100%", padding: "1.25rem" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
                marginBottom: "0.75rem",
              }}
            >
              <h3 id="quiz-shortcuts-title" style={{ margin: 0 }}>
                Keyboard shortcuts
              </h3>
              <button ref={closeHelpRef} type="button" className="btn" onClick={closeHelp}>
                Close
              </button>
            </div>
            <dl
              style={{
                display: "grid",
                gridTemplateColumns: "auto 1fr",
                gap: "0.5rem 1rem",
                margin: 0,
              }}
            >
              {SHORTCUT_HELP_ITEMS.map((item) => (
                <div key={item.keys} style={{ display: "contents" }}>
                  <dt>
                    <kbd>{item.keys}</kbd>
                  </dt>
                  <dd style={{ margin: 0 }}>{item.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </article>
  );
}
