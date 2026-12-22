import { missed, score } from "../quiz";
import type { Deck, Question } from "../types";

export interface ResultTextInput {
  deck: Deck;
  questions: Question[];
  answers: (number | null)[];
}

/** Pure plain-text formatter for a finished quiz result. */
export function formatResultText({ deck, questions, answers }: ResultTextInput): string {
  const total = questions.length;
  const s = score(questions, answers);
  const pct = total === 0 ? 0 : Math.round((s / total) * 100);
  const wrong = missed(questions, answers);

  const lines = [`${deck.title}: ${s} / ${total} (${pct}%)`];
  if (wrong.length === 0) {
    lines.push("Perfect run, no missed questions.");
  } else {
    lines.push(`Missed (${wrong.length}):`);
    for (const { question, answer } of wrong) {
      const picked = answer === null ? "—" : question.options[answer];
      const right = question.options[question.answerIndex];
      lines.push(`- ${question.prompt} (Yours: ${picked} | Correct: ${right})`);
    }
  }
  return lines.join("\n");
}

/** Copies plain text via navigator.clipboard.writeText. */
export async function copyResultText(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
