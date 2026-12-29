import { afterEach, expect, it } from 'vitest';
import { constellations, nodes } from './atlas';
import { bossWatch } from './boss-watch';
import { clearMergedGuest, loadGuest, loadMarks, saveGuestQuest } from './guest-progress';
import { markFor } from './marks';
import { dayKey, loadOmen, omenFor } from './omen';
import { rewardsFor } from './rewards';

afterEach(() => localStorage.clear());

it('grades mistakes and help, and reserves the vow for a clean run', () => {
  expect(markFor(0, false)).toBe(3);
  expect(markFor(0, true)).toBe(2);
  expect(markFor(1, false)).toBe(2);
  expect(markFor(2, false)).toBe(1);
  expect(markFor(0, false, true)).toBe(4);
  expect(markFor(1, false, true)).toBe(2);
});
it('keeps the best guest mark and clears it after a merge', () => {
  saveGuestQuest(0, undefined, false, false, 3);
  saveGuestQuest(0, undefined, true, false, 1);
  expect(loadMarks()).toEqual({ 0: 3 });
  clearMergedGuest(loadGuest());
  expect(loadMarks()).toEqual({});
  saveGuestQuest(0);
  expect(loadMarks()).toEqual({ 0: 1 });
});
it('reveals boss tactics by progress and counts only scouts that were not recalled', () => {
  expect(bossWatch(0, [], [])).toMatchObject({ known: 0, toNext: 3, target: 4, shield: false });
  expect(bossWatch(0, [0, 1, 2], [])).toMatchObject({ known: 1, toNext: 2 });
  expect(bossWatch(0, [0, 1, 2, 6], [1])).toMatchObject({ scouts: [0, 2, 6], shield: false });
  expect(bossWatch(0, [0, 1, 2, 3, 4, 6, 7], [])).toMatchObject({ known: 3, shield: true });
  for (const chart of constellations) expect(bossWatch(chart.root, [], []).tactics).toHaveLength(3);
});
it('describes a reward for every quest', () => {
  nodes.forEach((_, id) => expect(rewardsFor(id).length).toBeGreaterThan(0));
  expect(rewardsFor(1).map((r) => r.label)).toEqual(['Memory rune', 'The Whisper Vault', 'Scout']);
});
it('builds a stable daily omen from finished quests only', () => {
  const done = [0, 1, 2, 3, 5, 6];
  expect(omenFor('2026-12-29', [0, 1, 5])).toBeUndefined();
  const quests = new Set<number>();
  for (let day = 1; day <= 28; day++) {
    const omen = omenFor(dayKey(new Date(2026, 1, day)), done)!;
    expect(omen).toEqual(omenFor(omen.day, [...done].reverse()));
    expect(new Set(omen.options).size).toBe(3);
    expect(omen.options).toContain(omen.quest);
    expect(omen.options).not.toContain(5);
    expect(omen.options.every((id) => done.includes(id))).toBe(true);
    quests.add(omen.quest);
  }
  expect(quests.size).toBeGreaterThan(2);
});
it('ignores a stale or damaged omen', () => {
  localStorage.setItem('omen', '{"day":"2026-12-28","quest":0,"options":[0,1,2],"choice":0}');
  expect(loadOmen('omen', '2026-12-29')).toBeUndefined();
  expect(loadOmen('omen', '2026-12-28')?.choice).toBe(0);
  localStorage.setItem('omen', '{"day":"2026-12-28","quest":999}');
  expect(loadOmen('omen', '2026-12-28')).toBeUndefined();
});
