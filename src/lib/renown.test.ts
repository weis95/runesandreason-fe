import { afterEach, expect, it } from 'vitest';
import { extendWatch, liveWatch, loadWatch, rankFor, saveWatch } from './renown';

afterEach(() => localStorage.clear());

it('names a rank and the progress to the next one', () => {
  expect(rankFor(0)).toMatchObject({ title: 'Apprentice Stargazer', progress: 0 });
  expect(rankFor(5)).toMatchObject({ title: 'Lamplighter', next: { stars: 8 }, progress: 0.4 });
  expect(rankFor(8).title).toBe('Chartwright');
  expect(rankFor(104)).toMatchObject({
    title: 'Keeper of the Seven Skies',
    next: undefined,
    progress: 1,
  });
});
it('grows the watch once a day, across months, and resets after a missed day', () => {
  let watch = extendWatch(undefined, '2026-12-30');
  expect(watch).toEqual({ last: '2026-12-30', count: 1, best: 1 });
  expect(extendWatch(watch, '2026-12-30')).toBe(watch);
  watch = extendWatch(watch, '2026-12-31');
  watch = extendWatch(watch, '2027-01-01');
  expect(watch).toEqual({ last: '2027-01-01', count: 3, best: 3 });
  expect(extendWatch(watch, '2027-01-03')).toEqual({ last: '2027-01-03', count: 1, best: 3 });
});
it('keeps yesterday’s watch alive until today ends', () => {
  const watch = { last: '2026-12-29', count: 4, best: 4 };
  expect(liveWatch(watch, '2026-12-29')).toBe(4);
  expect(liveWatch(watch, '2026-12-30')).toBe(4);
  expect(liveWatch(watch, '2026-12-31')).toBe(0);
});
it('ignores damaged saves', () => {
  saveWatch('w', { last: '2026-12-29', count: 2, best: 5 });
  expect(loadWatch('w')).toEqual({ last: '2026-12-29', count: 2, best: 5 });
  localStorage.setItem('w', '{"last":"x","count":2,"best":2}');
  expect(loadWatch('w')).toBeUndefined();
  localStorage.setItem('w', 'nope');
  expect(loadWatch('w')).toBeUndefined();
});
