import type { Watch } from './watch';

/** A "Why did that work?" prompt as the server sends it: no answer key. */
export interface ExplainPrompt {
  quest: number;
  question: string;
  choices: string[];
}
/** The server's verdict on a chosen reason. */
export interface ExplainVerdict {
  correct: boolean;
  /** Position of the right reason among the choices shown. */
  right: number;
  contrast?: string;
  reflection?: { question: string; answer: string; why: string };
  principle: string;
  ember: boolean;
  guard?: boolean;
  learned?: boolean;
  rhythm?: Watch;
  weak?: number[];
  explained?: number[];
}
