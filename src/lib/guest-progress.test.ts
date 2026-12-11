import { beforeEach, expect, it } from 'vitest';
import {
  clearGuestDeaths,
  clearMergedGuest,
  loadGuest,
  loadGuestDates,
  loadGuestDeaths,
  saveGuestDeath,
  saveGuestQuest,
  saveKey,
} from './guest-progress';
beforeEach(() => localStorage.clear());
it('retains independently completed branches and reads older browser saves', () => {
  localStorage.setItem(saveKey, '[1,-1,-1,-1]');
  saveGuestQuest(1);
  saveGuestQuest(3);
  expect(loadGuest()).toEqual([1, 2, -1, 3, -1, -1, -1, -1]);
});
it('preserves first completion dates on replay and clears transferred dates', () => {
  saveGuestQuest(0, '2026-12-10T08:00:00.000Z');
  saveGuestQuest(0, '2026-12-11T08:00:00.000Z');
  expect(loadGuestDates()).toEqual({ 0: '2026-12-10T08:00:00.000Z' });
  clearMergedGuest(loadGuest());
  expect(loadGuestDates()).toEqual({});
  expect(localStorage.getItem(saveKey + '.quest.0.completedAt')).toBeNull();
});
it('keeps legacy completion dates unknown and ignores corrupt dates', () => {
  localStorage.setItem(saveKey, '[1,2,-1,-1]');
  localStorage.setItem(saveKey + '.quest.1.completedAt', 'not a date');
  saveGuestQuest(0);
  expect(loadGuestDates()).toEqual({ 0: null, 1: null });
});
it('keeps death events separate from completion and clears only transferred events', () => {
  const first = { event: '1d875754-0b3a-4183-8306-d5d046a7e2e1', at: new Date().toISOString() };
  const second = { event: '1d875754-0b3a-4183-8306-d5d046a7e2e2', at: first.at };
  saveGuestDeath(0, first);
  const transferred = loadGuestDeaths();
  saveGuestDeath(0, second);
  expect(loadGuest()).toEqual(Array(8).fill(-1));
  expect(loadGuestDeaths()[0]).toHaveLength(2);
  clearGuestDeaths(transferred);
  expect(loadGuestDeaths()).toEqual({ 0: [second] });
});

it('isolates pending guild deaths by account and clears only the delivered event', () => {
  const owner = 'keeper',
    other = 'scribe',
    event = { event: '1d875754-0b3a-4183-8306-d5d046a7e2e1', at: new Date().toISOString() };
  saveGuestDeath(59, event, owner);
  expect(loadGuestDeaths()).toEqual({});
  expect(loadGuestDeaths(other)).toEqual({});
  expect(loadGuestDeaths(owner)).toEqual({ 59: [event] });
  clearGuestDeaths({ 59: [event] }, other);
  expect(loadGuestDeaths(owner)).toEqual({ 59: [event] });
  clearGuestDeaths({ 59: [event] }, owner);
  expect(loadGuestDeaths(owner)).toEqual({});
});
