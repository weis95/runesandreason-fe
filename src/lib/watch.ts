/** Mirrors laerred-be/src/course/rhythm.ts so guests and accounts play by the same rules. */
export interface Watch {
  last?: string;
  count: number;
  best: number;
  embers: number;
  review: Record<string, [string, number]>;
  remind?: boolean;
  offset?: number;
  /** The last day a gold mark or a first answer rekindled an ember. */
  kindled?: string;
}
