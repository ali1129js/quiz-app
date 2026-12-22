import type { Deck, Question } from "../types";

export interface ResultsCsvInput {
  deck: Deck;
  questions: Question[];
  answers: (number | null)[];
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: string): string {
  const safe = FORMULA_PREFIX.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

export function formatResultsCsv({ questions, answers }: ResultsCsvInput): string {
  const rows: string[] = ["Question,Chosen Answer,Correct Answer,Result"];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q) continue;
    const chosenIdx = answers[i] ?? null;
    const chosen = chosenIdx !== null ? (q.options[chosenIdx] ?? "") : "";
    const correct = q.options[q.answerIndex] ?? "";
    const result =
      chosenIdx === null ? "Unanswered" : chosenIdx === q.answerIndex ? "Correct" : "Wrong";

    rows.push([q.prompt, chosen, correct, result].map(escapeCsvCell).join(","));
  }

  return `${rows.join("\n")}\n`;
}

export function resultsCsvFilename(deckId: string): string {
  const slug = deckId
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  return `quiz-results-${slug || "deck"}.csv`;
}

export function downloadResultsCsv(input: ResultsCsvInput): void {
  const csv = formatResultsCsv(input);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = resultsCsvFilename(input.deck.id);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
