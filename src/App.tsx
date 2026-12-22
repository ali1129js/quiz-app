import { useEffect, useReducer, useState } from "react";
import { DECKS, getDeck } from "./decks";
import { readDeckIdFromSearch, syncDeckParam } from "./lib/deckUrl";
import {
  initialState,
  isCorrect,
  missed,
  questionsByIds,
  quizReducer,
  score,
  shuffleQuestions,
} from "./quiz";
import {
  clearInProgress,
  importProgressBackup,
  loadAllMissed,
  loadBestScores,
  loadInProgress,
  loadMissedIds,
  recordRunMisses,
  recordScore,
  saveInProgress,
  serializeProgressBackup,
  type BestScores,
  type InProgressRun,
  type MissedByDeck,
} from "./storage";
import type { Deck, Question } from "./types";
import { DeckPicker } from "./components/DeckPicker";
import { QuestionCard } from "./components/QuestionCard";
import { ProgressBar } from "./components/ProgressBar";
import { Results } from "./components/Results";
import { MotionToggle } from "./components/MotionToggle";
import { ThemeToggle } from "./components/ThemeToggle";

function toQuestion(question: InProgressRun["questions"][number]): Question {
  const next: Question = {
    id: question.id,
    prompt: question.prompt,
    options: question.options,
    answerIndex: question.answerIndex,
    explanation: question.explanation,
    source: question.source,
  };
  if (question.code !== undefined) next.code = question.code;
  return next;
}

function prepare(deck: Deck, shuffled: boolean) {
  return shuffled ? shuffleQuestions(deck.questions) : deck.questions;
}

function usableResume(run: InProgressRun | null): InProgressRun | null {
  if (!run || !getDeck(run.deckId)) return null;
  return run;
}

function initQuizState() {
  if (usableResume(loadInProgress())) return initialState;
  const deckId = readDeckIdFromSearch(window.location.search);
  if (!deckId) return initialState;
  const deck = getDeck(deckId);
  if (!deck) return initialState;
  return quizReducer(initialState, {
    type: "start",
    deckId: deck.id,
    shuffled: false,
    practice: false,
    questions: deck.questions,
  });
}

export default function App() {
  const [state, dispatch] = useReducer(quizReducer, undefined, initQuizState);
  const [best, setBest] = useState<BestScores>(() => loadBestScores());
  const [newBest, setNewBest] = useState(false);
  const [resume, setResume] = useState<InProgressRun | null>(() => usableResume(loadInProgress()));
  const [missedByDeck, setMissedByDeck] = useState<MissedByDeck>(() => loadAllMissed());

  useEffect(() => {
    syncDeckParam(state.status === "idle" ? null : state.deckId);
  }, [state]);

  useEffect(() => {
    if (state.status !== "playing") return;
    const run = {
      deckId: state.deckId,
      shuffled: state.shuffled,
      practice: state.practice,
      questions: state.questions,
      index: state.index,
      answers: state.answers,
    };
    saveInProgress(run);
    setResume(run);
  }, [state]);

  const start = (deckId: string, shuffled: boolean, practice = false) => {
    const deck = getDeck(deckId);
    if (!deck) return;
    const source = practice ? questionsByIds(deck, loadMissedIds(deckId)) : deck.questions;
    if (source.length === 0) return;
    setNewBest(false);
    dispatch({
      type: "start",
      deckId,
      shuffled,
      practice,
      questions: prepare({ ...deck, questions: source }, shuffled),
    });
  };

  const handleExportBackup = () => {
    const json = serializeProgressBackup();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "quiz-app-progress-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (raw: string): { ok: true } | { ok: false; error: string } => {
    const result = importProgressBackup(raw);
    if (!result.ok) return result;
    setBest(loadBestScores());
    setMissedByDeck(loadAllMissed());
    setResume(usableResume(loadInProgress()));
    return { ok: true };
  };

  const quit = () => {
    clearInProgress();
    setResume(null);
    dispatch({ type: "quit" });
  };

  const next = () => {
    if (state.status !== "playing") return;
    if (state.index === state.questions.length - 1 && state.answers[state.index] !== null) {
      const wrongIds = missed(state.questions, state.answers).map((m) => m.question.id);
      const rightIds = state.questions
        .filter((q, i) => isCorrect(q, state.answers[i] ?? null))
        .map((q) => q.id);
      recordRunMisses(state.deckId, wrongIds, rightIds);
      setMissedByDeck(loadAllMissed());
      if (!state.practice) {
        const isBest = recordScore(
          state.deckId,
          score(state.questions, state.answers),
          state.questions.length,
        );
        setNewBest(isBest);
        setBest(loadBestScores());
      } else {
        setNewBest(false);
      }
      clearInProgress();
      setResume(null);
    }
    dispatch({ type: "next" });
  };

  const deck = state.status === "idle" ? undefined : getDeck(state.deckId);
  const current = state.status === "playing" ? state.questions[state.index] : undefined;
  const resumeDeck = resume ? getDeck(resume.deckId) : undefined;

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <button
            type="button"
            className="brand"
            onClick={quit}
            aria-label="JS Quiz – back to deck selection"
          >
            <span aria-hidden="true">{"{ }"}</span> JS Quiz
          </button>
        </h1>
        <div className="header-right">
          {deck && <p className="deck-label">{deck.title}</p>}
          <div className="theme-tools">
            <ThemeToggle />
            <MotionToggle />
          </div>
        </div>
      </header>

      <main>
        {state.status === "idle" && (
          <DeckPicker
            decks={DECKS}
            best={best}
            missedByDeck={missedByDeck}
            onStart={start}
            onPracticeMissed={(deckId, shuffled) => start(deckId, shuffled, true)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            {...(resume && resumeDeck
              ? {
                  resume: {
                    deckTitle: resumeDeck.title,
                    index: resume.index,
                    total: resume.questions.length,
                  },
                  onResume: () =>
                    dispatch({
                      type: "resume",
                      deckId: resume.deckId,
                      shuffled: resume.shuffled,
                      questions: resume.questions.map(toQuestion),
                      index: resume.index,
                      answers: resume.answers,
                      practice: resume.practice,
                    }),
                }
              : {})}
          />
        )}

        {state.status === "playing" && (
          <>
            <ProgressBar
              current={state.index + 1}
              total={state.questions.length}
              score={score(state.questions, state.answers)}
            />
            {current && (
              <QuestionCard
                key={current.id}
                question={current}
                number={state.index + 1}
                selected={state.answers[state.index] ?? null}
                isLast={state.index === state.questions.length - 1}
                onAnswer={(optionIndex) => dispatch({ type: "answer", optionIndex })}
                onNext={next}
              />
            )}
          </>
        )}

        {state.status === "finished" && deck && (
          <Results
            deck={deck}
            questions={state.questions}
            answers={state.answers}
            best={best[deck.id]}
            isNewBest={newBest}
            onRestart={() => {
              setNewBest(false);
              dispatch({ type: "restart", questions: prepare(deck, state.shuffled) });
            }}
            onPracticeMissed={() => {
              const ids = missed(state.questions, state.answers).map((m) => m.question.id);
              const questions = questionsByIds(deck, ids);
              if (questions.length === 0) return;
              setNewBest(false);
              dispatch({
                type: "start",
                deckId: deck.id,
                shuffled: state.shuffled,
                practice: true,
                questions: prepare({ ...deck, questions }, state.shuffled),
              });
            }}
            onChooseDeck={quit}
          />
        )}
      </main>

      <footer className="app-footer">
        <a href="https://github.com/ali1129js/quiz-app">Source on GitHub</a>
      </footer>
    </div>
  );
}
