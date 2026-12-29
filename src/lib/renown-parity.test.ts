import { describe, expect, it } from 'vitest';
import { emptyWatch, enrol, keepWatch, liveWatch, schedule } from './renown';

// Public outcomes from the API's rhythm.ts. The site also runs in a standalone checkout.
const start = { ...emptyWatch(), last: '2026-12-28', count: 4, best: 6, embers: 1 };
const cases = [
  // today, count, bank without gold, spent, bank with gold, live watch before play
  ['2026-12-27', 4, 1, 0, 1, 4],
  ['2026-12-28', 4, 1, 0, 2, 4],
  ['2026-12-29', 5, 1, 0, 2, 4],
  ['2026-12-30', 5, 0, 1, 1, 4],
  ['2026-12-31', 1, 2, 0, 2, 0],
  ['2027-01-02', 1, 2, 0, 2, 0],
  ['2027-03-28', 1, 2, 0, 2, 0],
] as const;

describe('watch rules match the server', () => {
  for (const [day, count, ordinary, spent, withGold, live] of cases)
    for (const gold of [false, true])
      it(`keeps the watch on ${day}${gold ? ' with gold' : ''}`, () => {
        const { watch, spent: used, earned } = keepWatch(start, day, gold);
        const embers = gold ? withGold : ordinary;
        expect(watch).toMatchObject({
          last: day < start.last ? start.last : day,
          count,
          best: 6,
          embers,
        });
        expect(used).toBe(spent);
        expect(earned).toBe(embers > ordinary);
        expect(watch.kindled).toBe(earned ? day : undefined);
        expect(liveWatch(start, day)).toBe(live);
      });
  it('schedules reviews from the most recent attempt', () => {
    let watch = enrol(emptyWatch(), 3, '2026-12-01');
    for (const [day, correct, due, gap] of [
      ['2026-12-04', true, '2026-12-10', 6],
      ['2026-12-10', true, '2026-12-22', 12],
      ['2026-12-22', false, '2026-12-23', 1],
      ['2026-12-23', true, '2026-12-26', 3],
    ] as const) {
      watch = schedule(watch, 3, day, correct);
      expect(watch.review[3]).toEqual([due, gap]);
    }
  });
});
