import { describe, expect, it } from 'vitest';
// The server's rules, imported straight from the API source so the two cannot drift apart.
import * as server from '../../../laerred-be/src/course/rhythm';
import { emptyWatch, enrol, keepWatch, liveWatch, schedule } from './renown';

const start = { ...emptyWatch(), last: '2026-12-28', count: 4, best: 6, embers: 1 };
const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-02', '2027-03-28'];

describe('watch rules match the server', () => {
  for (const day of days)
    for (const gold of [false, true])
      it(`keeps the watch on ${day}${gold ? ' with gold' : ''}`, () => {
        const mine = keepWatch(start, day, gold);
        const theirs = server.keepWatch(server.rhythmSchema.parse(start), day, gold);
        const pick = (w: {
          last?: string;
          count: number;
          best: number;
          embers: number;
          kindled?: string;
        }) => [w.last, w.count, w.best, w.embers, w.kindled ?? null];
        expect([...pick(mine.watch), mine.spent, mine.earned]).toEqual([
          ...pick(theirs.rhythm),
          theirs.spent,
          theirs.earned,
        ]);
        expect(liveWatch(start, day)).toBe(server.liveCount(server.rhythmSchema.parse(start), day));
      });
  it('schedules reviews the same way', () => {
    let mine = enrol(emptyWatch(), 3, '2026-12-01');
    let theirs = server.enrol(server.rhythmSchema.parse({}), 3, '2026-12-01');
    for (const [day, correct] of [
      ['2026-12-04', true],
      ['2026-12-10', true],
      ['2026-12-22', false],
    ] as const) {
      mine = schedule(mine, 3, day, correct);
      theirs = server.schedule(theirs, 3, day, correct);
      expect(mine.review).toEqual(theirs.review);
    }
  });
});
