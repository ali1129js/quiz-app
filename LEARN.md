# LEARN.md — Quiz App

A developer guide to how `quiz-app` loads JavaScript question decks, runs quiz sessions with keyboard shortcuts, persists versioned progress backups in `localStorage`, and checks accessibility with `axe-core`.

## Architecture at a glance

- **Entry & shell:** [src/main.tsx](src/main.tsx), [src/App.tsx](src/App.tsx), [src/index.css](src/index.css).
- **UI components:**
  - [src/components/DeckPicker.tsx](src/components/DeckPicker.tsx) — deck selection, score badges, and JSON backup export/import controls.
  - [src/components/QuestionCard.tsx](src/components/QuestionCard.tsx) — question prompt, choices, explanation, and keyboard hints.
  - [src/components/ProgressBar.tsx](src/components/ProgressBar.tsx) — live session progress indicator.
  - [src/components/Results.tsx](src/components/Results.tsx) — end-of-quiz score summary and retry actions.
  - [src/components/ThemeToggle.tsx](src/components/ThemeToggle.tsx) & [src/components/MotionToggle.tsx](src/components/MotionToggle.tsx) — light/dark theme and static/animated motion toggle (backed by [src/theme.ts](src/theme.ts)).

## Core modules & data

- **Types:** [src/types.ts](src/types.ts) defines deck, question, session, and persisted progress shapes.
- **Deck registry & data files:** [src/decks.ts](src/decks.ts) imports static JSON decks from `src/data/`:
  - [src/data/get-started.json](src/data/get-started.json), [src/data/basics.json](src/data/basics.json), [src/data/scope.json](src/data/scope.json), [src/data/lexical-scope.json](src/data/lexical-scope.json), [src/data/scope-closures.json](src/data/scope-closures.json), [src/data/types-grammar.json](src/data/types-grammar.json), [src/data/objects-classes.json](src/data/objects-classes.json), [src/data/async-promises.json](src/data/async-promises.json).
- **Quiz engine:** [src/quiz.ts](src/quiz.ts) handles deterministic/shuffled question ordering, answer checking, and score calculation.
- **Source attribution:** [src/source.ts](src/source.ts) formats and links question source references.
- **Storage & backup v1 (QUIZ-13):** [src/storage.ts](src/storage.ts) reads/writes `localStorage` safely and provides versioned JSON backup export and validated import without wiping valid records.

## Keyboard shortcuts & accessibility

- **Keyboard navigation (QUIZ-12):** Keys `1`–`4` select an answer option and `Enter` advances to the next question or results. Covered by [src/test/keyboard.test.tsx](src/test/keyboard.test.tsx).
- **Automated a11y checks (QUIZ-10):** [src/test/a11y.test.tsx](src/test/a11y.test.tsx) runs `axe-core` across the start screen, active question, and results screen.

## Running checks & tests

```bash
npm run lint          # ESLint
npm run format:check  # Prettier verification
npm run typecheck     # tsc -b
npm test              # Vitest suite
npm run build         # tsc -b && vite build
```

Test files under `src/test/`:

- [src/test/decks.test.ts](src/test/decks.test.ts) — deck schema and integrity checks.
- [src/test/quiz.test.ts](src/test/quiz.test.ts) — pure quiz engine logic.
- [src/test/storage.test.ts](src/test/storage.test.ts) — localStorage persistence and JSON backup export/import.
- [src/test/source.test.tsx](src/test/source.test.tsx) — source attribution rendering.
- [src/test/theme.test.tsx](src/test/theme.test.tsx) — theme switching and persistence.
- [src/test/keyboard.test.tsx](src/test/keyboard.test.tsx) — `1`–`4` and `Enter` shortcuts.
- [src/test/App.test.tsx](src/test/App.test.tsx) & [src/test/a11y.test.tsx](src/test/a11y.test.tsx) — full flows and `axe-core` checks.
