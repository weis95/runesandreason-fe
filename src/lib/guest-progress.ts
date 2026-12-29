import { guestMarkers, nodes, questOrder } from './atlas';
export const saveKey = 'laerred.atlas.v1';
export const blankGuest = guestMarkers.map(() => -1);
export interface DeathEvent {
  event: string;
  at: string;
}
const keyFor = (i: number) => saveKey + '.quest.' + i;
export function loadGuest() {
  try {
    let legacy: unknown;
    try {
      legacy = JSON.parse(localStorage.getItem(saveKey) ?? 'null');
    } catch {
      legacy = null;
    }
    const markers = guestMarkers.map((q, i) =>
      localStorage.getItem(keyFor(i)) === '1' || (Array.isArray(legacy) && legacy[i] === q)
        ? q
        : -1,
    );
    return markers[0] === -1 ? [...blankGuest] : markers;
  } catch {
    return [...blankGuest];
  }
}
export function loadGuestDates(): Record<number, string | null> {
  const completed = loadGuest();
  const dates: Record<number, string | null> = {};
  completed.forEach((marker, i) => {
    if (marker < 0) return;
    let value: string | null = null;
    try {
      const stored = localStorage.getItem(keyFor(i) + '.completedAt');
      if (
        stored &&
        Number.isFinite(Date.parse(stored)) &&
        new Date(stored).toISOString() === stored
      )
        value = stored;
    } catch {}
    dates[questOrder[i]] = value;
  });
  return dates;
}
export function loadAsh() {
  try {
    return localStorage.getItem(saveKey + '.ash') === '1';
  } catch {
    return false;
  }
}
export function loadFlares() {
  try {
    return questOrder.filter((_, i) => localStorage.getItem(keyFor(i) + '.flare') === '1');
  } catch {
    return [];
  }
}
export function loadMarks(): Record<number, number> {
  const marks: Record<number, number> = {};
  try {
    loadGuest().forEach((marker, i) => {
      if (marker < 0) return;
      const mark = Number(localStorage.getItem(keyFor(i) + '.mark'));
      marks[questOrder[i]] = [2, 3, 4].includes(mark) ? mark : 1;
    });
  } catch {}
  return marks;
}
export function saveGuestQuest(
  i: number,
  completedAt = new Date().toISOString(),
  flare = false,
  ash = false,
  mark = 1,
) {
  if (questOrder[i] === 5) localStorage.setItem(saveKey + '.ash', ash ? '1' : '0');
  if (loadGuest()[i] < 0) localStorage.setItem(keyFor(i) + '.completedAt', completedAt);
  localStorage.setItem(keyFor(i) + '.flare', flare ? '1' : '0');
  const best = Math.max(mark, Number(localStorage.getItem(keyFor(i) + '.mark')) || 1);
  localStorage.setItem(keyFor(i) + '.mark', String(best));
  localStorage.setItem(keyFor(i), '1');
  return loadGuest();
}
export function clearMergedGuest(submitted: number[]) {
  submitted.forEach((v, i) => {
    if (v >= 0) {
      if (questOrder[i] === 5) localStorage.removeItem(saveKey + '.ash');
      localStorage.removeItem(keyFor(i));
      localStorage.removeItem(keyFor(i) + '.flare');
      localStorage.removeItem(keyFor(i) + '.mark');
      localStorage.removeItem(keyFor(i) + '.completedAt');
    }
  });
  localStorage.removeItem(saveKey);
}
function deathPrefix(owner?: string) {
  return saveKey + (owner ? '.account.' + owner : '') + '.death.';
}
export function loadGuestDeaths(owner?: string): Record<number, DeathEvent[]> {
  const deaths: Record<number, DeathEvent[]> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(deathPrefix(owner))) continue;
      try {
        const value = JSON.parse(localStorage.getItem(key) ?? 'null');
        const event = key.slice(deathPrefix(owner).length);
        if (
          !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(event) ||
          !(owner
            ? Number.isInteger(value?.quest) && nodes[value.quest]
            : questOrder.includes(value?.quest)) ||
          typeof value.at !== 'string' ||
          !Number.isFinite(Date.parse(value.at)) ||
          Date.parse(value.at) > Date.now() + 60000 ||
          new Date(value.at).toISOString() !== value.at
        )
          continue;
        (deaths[value.quest] ??= []).push({ event, at: value.at });
      } catch {}
    }
  } catch {}
  return deaths;
}
export function saveGuestDeath(quest: number, death: DeathEvent, owner?: string) {
  localStorage.setItem(deathPrefix(owner) + death.event, JSON.stringify({ quest, at: death.at }));
}
export function clearGuestDeaths(deaths: Record<number, DeathEvent[]>, owner?: string) {
  for (const events of Object.values(deaths))
    for (const death of events) localStorage.removeItem(deathPrefix(owner) + death.event);
}
