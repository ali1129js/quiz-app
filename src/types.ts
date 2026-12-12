export interface Question {
  id: string;
  prompt: string;
  code?: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  /** "Further reading" link (a You Don't Know JS Yet chapter or an MDN page); see sourceLinkText. */
  source: string;
}

export interface Deck {
  id: string;
  /** Group shown in the deck picker. */
  book: string;
  title: string;
  description: string;
  questions: Question[];
}
