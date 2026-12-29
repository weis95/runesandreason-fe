import { afterEach, expect, it } from 'vitest';
import {
  dueReviews,
  emptyWatch,
  enrol,
  keepWatch,
  liveWatch,
  loadWatch,
  rankFor,
  saveWatch,
  schedule,
} from './renown';

afterEach(() => localStorage.clear());

it('names a rank and the progress to the next one', () => {
  expect(rankFor(0)).toMatchObject({ title: 'Apprentice Stargazer', progress: 0 });
  expect(rankFor(5)).toMatchObject({ title: 'Lamplighter', next: { stars: 8 }, progress: 0.4 });
  expect(rankFor(104)).toMatchObject({ title: 'Keeper of the Seven Skies', next: undefined });
});
it('grows the watch daily, across months, and spends embers on missed days', () => {
  let { watch } = keepWatch(emptyWatch(), '2026-12-30');
  expect(watch).toMatchObject({ last: '2026-12-30', count: 1, embers: 2 });
  ({ watch } = keepWatch(watch, '2026-12-31'));
  ({ watch } = keepWatch(watch, '2027-01-01'));
  expect(watch.count).toBe(3);
  const skipped = keepWatch(watch, '2027-01-03');
  expect(skipped).toMatchObject({ spent: 1, watch: { count: 4, embers: 1 } });
  expect(keepWatch(watch, '2027-01-05').watch).toMatchObject({ count: 1, embers: 2, best: 3 });
});
it('rekindles an ember with gold and keeps a watch alive while embers cover the gap', () => {
  const low = { ...emptyWatch(), last: '2026-12-01', count: 4, best: 4, embers: 1 };
  expect(keepWatch(low, '2026-12-01', true)).toMatchObject({ earned: true, watch: { embers: 2 } });
  expect(liveWatch(low, '2026-12-03')).toBe(4);
  expect(liveWatch(low, '2026-12-04')).toBe(0);
});
it('schedules reviews like the server and lists the due ones in order', () => {
  let w = enrol(emptyWatch(), 3, '2026-12-01');
  w = enrol(w, 1, '2026-11-30');
  expect(w.review[3]).toEqual(['2026-12-04', 3]);
  expect(dueReviews(w, '2026-12-04', [1, 3])).toEqual([1, 3]);
  expect(dueReviews(w, '2026-12-04', [3])).toEqual([3]);
  w = schedule(w, 3, '2026-12-04', true);
  expect(w.review[3]).toEqual(['2026-12-10', 6]);
  expect(schedule(w, 3, '2026-12-10', false).review[3]).toEqual(['2026-12-11', 1]);
});
it('loads old saves with a full ember bank and ignores damaged ones', () => {
  localStorage.setItem('w', '{"last":"2026-12-29","count":2,"best":5}');
  expect(loadWatch('w')).toMatchObject({ count: 2, embers: 2, review: {} });
  saveWatch('w', { ...emptyWatch(), last: '2026-12-29', count: 1, best: 1, embers: 0 });
  expect(loadWatch('w')?.embers).toBe(0);
  localStorage.setItem('w', '{"last":"x","count":2,"best":2}');
  expect(loadWatch('w')).toBeUndefined();
});
