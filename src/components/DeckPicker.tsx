import { useId, useMemo, useRef, useState } from "react";
import type { Deck } from "../types";
import type { BestScores, MissedByDeck } from "../storage";
import { groupDecks } from "../decks";
import { computeDeckProgress, missedSavedLabel } from "../lib/deckProgress";
import {
  deckSearchCountLabel,
  filterDecks,
  filterDecksNotPerfect,
  filterDecksNotTried,
  filterDecksWithMissed,
} from "../lib/deckSearch";

export interface ResumeOffer {
  deckTitle: string;
  index: number;
  total: number;
}

interface Props {
  decks: readonly Deck[];
  best: BestScores;
  missedByDeck?: MissedByDeck;
  resume?: ResumeOffer | null;
  onResume?: () => void;
  onStart: (deckId: string, shuffled: boolean) => void;
  onPracticeMissed?: (deckId: string, shuffled: boolean) => void;
  onExportBackup?: () => void;
  onImportBackup?: (raw: string) => { ok: true } | { ok: false; error: string };
}

export function DeckPicker({
  decks,
  best,
  missedByDeck = {},
  resume,
  onResume,
  onStart,
  onPracticeMissed,
  onExportBackup,
  onImportBackup,
}: Props) {
  const [shuffled, setShuffled] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [onlyMissed, setOnlyMissed] = useState(false);
  // QUIZ-28: not saved; resets when the picker mounts.
  const [onlyNotTried, setOnlyNotTried] = useState(false);
  // QUIZ-29: not saved; resets when the picker mounts.
  const [onlyNotPerfect, setOnlyNotPerfect] = useState(false);

  const clearSearch = () => {
    setQuery("");
    searchInputRef.current?.focus();
  };
  const shuffleId = useId();
  const searchId = useId();
  const onlyMissedId = useId();
  const onlyNotTriedId = useId();
  const onlyNotPerfectId = useId();
  const backupInputId = useId();
  const progress = computeDeckProgress(decks, best, missedByDeck);
  const visibleDecks = useMemo(() => {
    const searched = filterDecks(decks, query);
    const withoutMissedFilter = onlyMissed
      ? filterDecksWithMissed(searched, missedByDeck)
      : searched;
    const withoutNotTriedFilter = onlyNotTried
      ? filterDecksNotTried(withoutMissedFilter, best)
      : withoutMissedFilter;
    return onlyNotPerfect
      ? filterDecksNotPerfect(withoutNotTriedFilter, best)
      : withoutNotTriedFilter;
  }, [decks, query, onlyMissed, onlyNotTried, onlyNotPerfect, missedByDeck, best]);
  const searching = query.trim() !== "";
  // QUIZ-26: the polite count also follows the missed-questions filter.
  // QUIZ-28: the polite count also follows the not-tried filter.
  // QUIZ-29: the polite count also follows the not-at-100% filter.
  const filtering = searching || onlyMissed || onlyNotTried || onlyNotPerfect;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !onImportBackup) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportBackup(String(reader.result ?? ""));
      if (result.ok) {
        setBackupNotice({ kind: "ok", text: "Progress backup imported." });
      } else {
        setBackupNotice({ kind: "error", text: result.error });
      }
    };
    reader.onerror = () => {
      setBackupNotice({ kind: "error", text: "Could not read backup file." });
    };
    reader.readAsText(file);
  };

  return (
    <section className="picker" aria-labelledby="picker-title">
      <h2 id="picker-title">Choose a deck</h2>
      <p className="muted">
        Test your understanding of core JavaScript concepts. Every answer comes with an explanation.
      </p>

      <dl className="deck-progress" aria-label="Overall progress">
        <div>
          <dt>Decks with a best score</dt>
          <dd>
            {progress.withBest} of {progress.totalDecks}
          </dd>
        </div>
        <div>
          <dt>Decks at 100%</dt>
          <dd>
            {progress.perfect} of {progress.totalDecks}
          </dd>
        </div>
        <div>
          <dt>Missed for practice</dt>
          <dd>{missedSavedLabel(progress.missedSaved)}</dd>
        </div>
      </dl>

      {resume && onResume ? (
        <div className="resume" role="region" aria-label="Unfinished quiz">
          <p>
            You have an unfinished quiz: {resume.deckTitle} (question {resume.index + 1} of{" "}
            {resume.total}).
          </p>
          <button type="button" className="btn primary" onClick={onResume}>
            Resume
          </button>
        </div>
      ) : null}

      <label className="toggle" htmlFor={shuffleId}>
        <input
          id={shuffleId}
          type="checkbox"
          checked={shuffled}
          onChange={(e) => setShuffled(e.target.checked)}
        />
        Shuffle questions and answers
      </label>
      <label className="toggle toggle-missed" htmlFor={onlyMissedId}>
        <input
          id={onlyMissedId}
          type="checkbox"
          checked={onlyMissed}
          onChange={(e) => setOnlyMissed(e.target.checked)}
        />
        Only decks with missed questions
      </label>
      <label className="toggle toggle-not-tried" htmlFor={onlyNotTriedId}>
        <input
          id={onlyNotTriedId}
          type="checkbox"
          checked={onlyNotTried}
          onChange={(e) => setOnlyNotTried(e.target.checked)}
        />
        Only decks not tried yet
      </label>
      <label className="toggle toggle-not-perfect" htmlFor={onlyNotPerfectId}>
        <input
          id={onlyNotPerfectId}
          type="checkbox"
          checked={onlyNotPerfect}
          onChange={(e) => setOnlyNotPerfect(e.target.checked)}
        />
        Only decks not at 100%
      </label>

      <div className="deck-search" role="search">
        <label htmlFor={searchId}>Search decks</label>
        <div className="deck-search-row">
          <input
            ref={searchInputRef}
            id={searchId}
            type="search"
            className="deck-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query !== "") {
                e.preventDefault();
                clearSearch();
              }
            }}
            placeholder="Title, topic or book"
            autoComplete="off"
          />
          {query !== "" ? (
            <button type="button" className="btn deck-search-clear" onClick={clearSearch}>
              Clear search
            </button>
          ) : null}
        </div>
        <p className="muted small deck-search-count" role="status" aria-live="polite">
          {filtering ? deckSearchCountLabel(visibleDecks.length, decks.length) : ""}
        </p>
      </div>

      {visibleDecks.length === 0 ? (
        <p className="deck-search-empty">
          {onlyNotTried
            ? "You have tried every deck."
            : onlyMissed
              ? "No decks have missed questions."
              : onlyNotPerfect && !searching
                ? "Every deck is at 100%."
                : "No decks match “" + query.trim() + "”. Try another title, topic or book."}
        </p>
      ) : (
        <div className="deck-groups">
          {groupDecks(visibleDecks).map((group) => (
            <section key={group.book} className="deck-group" aria-label={group.book}>
              <h3 className="group-title">{group.book}</h3>
              <ul className="deck-list">
                {group.decks.map((deck) => {
                  const b = best[deck.id];
                  const missedCount = missedByDeck[deck.id]?.length ?? 0;
                  return (
                    <li key={deck.id} className="deck-item">
                      <button
                        type="button"
                        className="deck-card card-3d"
                        onClick={() => onStart(deck.id, shuffled)}
                      >
                        <span className="deck-title">{deck.title}</span>
                        <span className="deck-desc">{deck.description}</span>
                        <span className="deck-meta">
                          {deck.questions.length} questions
                          {b ? ` · Best: ${b.score}/${b.total}` : ""}
                        </span>
                      </button>
                      {missedCount > 0 && onPracticeMissed ? (
                        <button
                          type="button"
                          className="btn practice-missed"
                          onClick={() => onPracticeMissed(deck.id, shuffled)}
                        >
                          Practice missed ({missedCount})
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
      {onExportBackup || onImportBackup ? (
        <section className="backup-panel" aria-label="Progress backup">
          <h3 className="group-title">Backup progress</h3>
          <p className="muted small">
            Save or restore your best scores, missed questions, and unfinished quiz as JSON.
          </p>
          <div className="backup-actions">
            {onExportBackup ? (
              <button type="button" className="btn" onClick={onExportBackup}>
                Export backup
              </button>
            ) : null}
            {onImportBackup ? (
              <>
                <input
                  ref={fileInputRef}
                  id={backupInputId}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  aria-label="Import progress backup JSON"
                  onChange={handleFileChange}
                />
                <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
                  Import backup
                </button>
              </>
            ) : null}
          </div>
          {backupNotice ? (
            <p
              className={backupNotice.kind === "error" ? "backup-msg error" : "backup-msg"}
              role={backupNotice.kind === "error" ? "alert" : "status"}
            >
              {backupNotice.text}
            </p>
          ) : null}
        </section>
      ) : null}

      <p className="muted small">
        Topics follow Kyle Simpson&apos;s{" "}
        <a href="https://github.com/getify/You-Dont-Know-JS/tree/2nd-ed">
          You Don&apos;t Know JS Yet
        </a>{" "}
        (2nd ed.). Questions and explanations are original; each links to the matching chapter for
        further reading.
      </p>
    </section>
  );
}
