import { useEffect, useRef, useState } from "react";
import {
  copyResultText,
  downloadResultMarkdown,
  formatResultText,
  resultMarkdown,
} from "../lib/resultText";
import { downloadResultsCsv } from "../lib/resultsCsv";
import { buildMissedReview, reviewSummaryLabel, yourAnswerLabel } from "../lib/missedQuestions";
import { computeResultStats } from "../lib/resultStats";
import { score } from "../quiz";
import { sourceLinkText } from "../source";
import type { Deck, Question } from "../types";

interface Props {
  deck: Deck;
  questions: Question[];
  answers: (number | null)[];
  best: { score: number; total: number } | undefined;
  isNewBest: boolean;
  onRestart: () => void;
  onPracticeMissed?: () => void;
  onChooseDeck: () => void;
}

export function Results({
  deck,
  questions,
  answers,
  best,
  isNewBest,
  onRestart,
  onPracticeMissed,
  onChooseDeck,
}: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  // QUIZ-27: separate state for copying the Markdown version of the result.
  const [mdCopyState, setMdCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const mdTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (mdTimerRef.current !== null) window.clearTimeout(mdTimerRef.current);
    };
  }, []);
  useEffect(() => headingRef.current?.focus(), []);

  const total = questions.length;
  const s = score(questions, answers);
  const pct = Math.round((s / total) * 100);
  const review = buildMissedReview(questions, answers);
  const stats = computeResultStats(questions, answers);

  // QUIZ-27: copy exactly the Markdown that Download .md saves for this result.
  function handleCopyMarkdown() {
    void copyResultText(resultMarkdown({ deck, questions, answers })).then((ok) => {
      setMdCopyState(ok ? "copied" : "failed");
      if (mdTimerRef.current !== null) window.clearTimeout(mdTimerRef.current);
      mdTimerRef.current = window.setTimeout(() => setMdCopyState("idle"), 2000);
    });
  }

  return (
    <section className="card card-3d results" aria-labelledby="results-title">
      <h2 id="results-title" tabIndex={-1} ref={headingRef}>
        {deck.title}: you scored {s} / {total}
      </h2>
      <p className="big-score" aria-hidden="true">
        {pct}%
      </p>
      <dl className="results-stats" aria-label="Quiz summary stats">
        <div>
          <dt>Accuracy</dt>
          <dd>{stats.accuracyPct}%</dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd>
            {stats.correct}/{stats.total}
          </dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>{stats.longestStreak}</dd>
        </div>
        <div>
          <dt>First missed</dt>
          <dd>{stats.firstMissedIndex === null ? "None" : `Q${stats.firstMissedIndex}`}</dd>
        </div>
      </dl>
      {isNewBest ? (
        <p className="badge">🏆 New personal best!</p>
      ) : (
        best && (
          <p className="muted">
            Your best: {best.score}/{best.total}
          </p>
        )
      )}

      {review.length === 0 ? (
        <p>Perfect run, no missed questions. 🎉</p>
      ) : (
        <details className="review-details" open>
          <summary className="review-summary">
            <h3>{reviewSummaryLabel(review.length)}</h3>
          </summary>
          <ol className="review">
            {review.map(({ question, yourAnswer, correctAnswer }) => (
              <li key={question.id} className="review-card card-3d" tabIndex={0}>
                <p className="review-prompt">{question.prompt}</p>
                {question.code && (
                  <pre className="code">
                    <code>{question.code}</code>
                  </pre>
                )}
                <p className="review-wrong">
                  Your answer: {yourAnswer === null ? "—" : yourAnswerLabel({ yourAnswer })}
                </p>
                <p className="review-right">Correct: {correctAnswer}</p>
                <p className="explanation">{question.explanation}</p>
                <a className="source" href={question.source} target="_blank" rel="noreferrer">
                  {sourceLinkText(question.source)}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            void copyResultText(formatResultText({ deck, questions, answers })).then((ok) => {
              if (!ok) return;
              setCopied(true);
              if (timerRef.current !== null) window.clearTimeout(timerRef.current);
              timerRef.current = window.setTimeout(() => setCopied(false), 2000);
            });
          }}
        >
          {copied ? "Copied" : "Copy result"}
        </button>
        <button type="button" className="btn" onClick={handleCopyMarkdown}>
          {mdCopyState === "copied" ? "Copied" : "Copy as Markdown"}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => downloadResultMarkdown({ deck, questions, answers })}
        >
          Download .md
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => downloadResultsCsv({ deck, questions, answers })}
        >
          Download CSV
        </button>
        <button type="button" className="btn" onClick={() => window.print()}>
          Print
        </button>
        <span className="visually-hidden" role="status" aria-live="polite">
          {mdCopyState === "copied"
            ? "Result Markdown copied to clipboard"
            : mdCopyState === "failed"
              ? "Could not copy the result Markdown"
              : copied
                ? "Result copied to clipboard"
                : ""}
        </span>
        {review.length > 0 && onPracticeMissed ? (
          <button type="button" className="btn primary" onClick={onPracticeMissed}>
            Practice missed
          </button>
        ) : null}
        <button
          type="button"
          className={review.length > 0 && onPracticeMissed ? "btn" : "btn primary"}
          onClick={onRestart}
        >
          Restart deck
        </button>
        <button type="button" className="btn" onClick={onChooseDeck}>
          Choose another deck
        </button>
      </div>
    </section>
  );
}
