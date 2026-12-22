import { useEffect, useRef } from "react";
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

const LETTERS = "ABCDEFGH";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

export function QuestionCard({ question, number, selected, isLast, onAnswer, onNext }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const answered = selected !== null;
  const correct = answered && selected === question.answerIndex;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (answered) nextRef.current?.focus();
  }, [answered]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      if (!answered && event.key >= "1" && event.key <= "4") {
        const index = Number(event.key) - 1;
        if (index >= 0 && index < question.options.length) {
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
  }, [answered, onAnswer, onNext, question.options.length]);

  const maxShortcut = Math.min(4, question.options.length);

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
                  {LETTERS[i]}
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

      <p className="shortcut-hint small">
        Keyboard: press 1–{maxShortcut} to answer, Enter for {isLast ? "results" : "next"}.
      </p>

      <div role="status" aria-live="polite">
        {answered && (
          <div className={`feedback ${correct ? "feedback-correct" : "feedback-wrong"}`}>
            <p className="feedback-title">
              {correct
                ? "✓ Correct!"
                : `✗ Not quite. The answer is ${LETTERS[question.answerIndex]}: ${question.options[question.answerIndex]}`}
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
    </article>
  );
}
