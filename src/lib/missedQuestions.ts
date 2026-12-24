import { missed } from "../quiz";
import type { Question } from "../types";

export interface MissedQuestionReview {
  id: string;
  question: Question;
  /** The option text the user picked, or null when the question was not answered. */
  yourAnswer: string | null;
  correctAnswer: string;
}

export const UNANSWERED_LABEL = "Not answered";

/** Missed questions of a finished run with the user's answer and the correct answer as text. */
export function buildMissedReview(
  questions: readonly Question[],
  answers: readonly (number | null)[],
): MissedQuestionReview[] {
  return missed(questions, answers).map(({ question, answer }) => ({
    id: question.id,
    question,
    yourAnswer: answer === null ? null : (question.options[answer] ?? null),
    correctAnswer: question.options[question.answerIndex] ?? "",
  }));
}

export function yourAnswerLabel(review: Pick<MissedQuestionReview, "yourAnswer">): string {
  return review.yourAnswer ?? UNANSWERED_LABEL;
}

export function reviewSummaryLabel(count: number): string {
  return `Review missed questions (${count})`;
}
