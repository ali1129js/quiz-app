import type { Question } from "../types";

export interface ResultStats {
  correct: number;
  total: number;
  accuracyPct: number;
  longestStreak: number;
  firstMissedIndex: number | null;
  firstMissedPrompt: string | null;
}

export function computeResultStats(
  questions: readonly Question[],
  answers: readonly (number | null)[],
): ResultStats {
  const total = questions.length;
  let correct = 0;
  let currentStreak = 0;
  let longestStreak = 0;
  let firstMissedIndex: number | null = null;
  let firstMissedPrompt: string | null = null;

  for (let i = 0; i < total; i += 1) {
    const q = questions[i];
    if (!q) continue;
    const isCorrect = answers[i] === q.answerIndex;
    if (isCorrect) {
      correct += 1;
      currentStreak += 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    } else {
      currentStreak = 0;
      if (firstMissedIndex === null) {
        firstMissedIndex = i + 1;
        firstMissedPrompt = q.prompt;
      }
    }
  }

  const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : 0;

  return {
    correct,
    total,
    accuracyPct,
    longestStreak,
    firstMissedIndex,
    firstMissedPrompt,
  };
}
