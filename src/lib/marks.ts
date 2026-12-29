export type Mark = 1 | 2 | 3 | 4;
export type Marks = Record<number, number>;

export const markNames: Record<number, string> = {
  1: 'Bronze',
  2: 'Silver',
  3: 'Gold',
  4: 'Keeper’s Vow',
};

export function markFor(mistakes: number, helped: boolean, vow = false): Mark {
  if (vow && !mistakes && !helped) return 4;
  if (!mistakes && !helped) return 3;
  return mistakes <= 1 ? 2 : 1;
}

export function nextMark(mark: number) {
  if (mark >= 4) return undefined;
  if (mark === 3) return 'Take the Keeper’s Vow on a replay: no runes, notes, help or mistakes.';
  return mark === 2
    ? 'Gold needs no mistakes and no call for help.'
    : 'Silver allows one mistake. Gold needs no mistakes and no call for help.';
}
