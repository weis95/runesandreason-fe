import { dayKey } from './omen';

const ranks = [
  { stars: 0, title: 'Apprentice Stargazer' },
  { stars: 3, title: 'Lamplighter' },
  { stars: 8, title: 'Chartwright' },
  { stars: 24, title: 'Wayfinder' },
  { stars: 48, title: 'Star Warden' },
  { stars: 80, title: 'Archivist of the Skies' },
  { stars: 104, title: 'Keeper of the Seven Skies' },
];

export function rankFor(stars: number) {
  const index = ranks.findLastIndex((rank) => stars >= rank.stars);
  const next = ranks[index + 1];
  return {
    index,
    title: ranks[index].title,
    next,
    progress: next ? (stars - ranks[index].stars) / (next.stars - ranks[index].stars) : 1,
  };
}

export interface Watch {
  last: string;
  count: number;
  best: number;
}

function previousDay(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

/** A daily watch grows once per calendar day of play and resets after a missed day. */
export function extendWatch(watch: Watch | undefined, day: string): Watch {
  if (watch?.last === day) return watch;
  const count = watch?.last === previousDay(day) ? watch.count + 1 : 1;
  return { last: day, count, best: Math.max(count, watch?.best ?? 0) };
}

/** The streak to show today: a watch from yesterday is still alive until the day ends. */
export function liveWatch(watch: Watch | undefined, day: string) {
  if (!watch || (watch.last !== day && watch.last !== previousDay(day))) return 0;
  return watch.count;
}

export function loadWatch(key: string): Watch | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Watch | null;
    if (
      saved &&
      /^\d{4}-\d{2}-\d{2}$/.test(saved.last) &&
      Number.isInteger(saved.count) &&
      Number.isInteger(saved.best) &&
      saved.count > 0
    )
      return saved;
  } catch {}
  return undefined;
}

export function saveWatch(key: string, watch: Watch) {
  try {
    localStorage.setItem(key, JSON.stringify(watch));
  } catch {}
}
