import { expect, it } from 'vitest';
import { constellations, nodes } from './atlas';
import {
  chartLayout,
  leadsTo,
  pathState,
  questsBefore,
  starState,
  unlockedBy,
} from './progression';

it('reports only quests that the latest completion made playable', () => {
  expect(unlockedBy([0], [0])).toEqual([1, 2, 6, 11]);
  // The Ossuary Index and the Vigil of Ash need both the wax and the ferry.
  expect(unlockedBy([1], [0, 1])).toEqual([9]);
  expect(unlockedBy([2], [0, 1, 2])).toEqual([3, 4]);
  expect(unlockedBy([], [0, 1, 2])).toEqual([]);
});
it('collects unlocks from several quests finished before returning to the map', () => {
  expect(unlockedBy([1, 2], [0, 1, 2])).toEqual([3, 4, 9]);
});
it('counts every unfinished ancestor on the way to a boss', () => {
  expect(questsBefore(5, [])).toBe(7);
  expect(questsBefore(5, [0, 1, 2])).toBe(4);
  expect(questsBefore(5, [0, 1, 2, 3, 4, 6, 7])).toBe(0);
});
it('describes star and path states', () => {
  expect([0, 1, 3].map((id) => starState(id, [0]))).toEqual(['complete', 'available', 'locked']);
  expect(pathState(0, 1, [0, 1])).toBe('traveled');
  expect(pathState(1, 3, [0, 1, 2])).toBe('open');
  expect(pathState(1, 3, [0, 1])).toBe('closed');
  expect(leadsTo(1)).toEqual([3, 4]);
});
it('places every quest and draws every prerequisite inside its constellation', () => {
  for (const chart of constellations) {
    const { stars, paths } = chartLayout(chart);
    const ids = chart.quests.map((q) => q.id);
    expect(stars.map((s) => s.id)).toEqual(ids);
    expect(paths).toHaveLength(
      ids.flatMap((id) => nodes[id].requires.filter((parent) => ids.includes(parent))).length,
    );
  }
});
