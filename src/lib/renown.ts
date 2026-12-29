import { dayKey } from './omen';
import type { Watch } from './watch';

export type { Watch };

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

const maxEmbers = 2;
export const emptyWatch = (): Watch => ({ count: 0, best: 0, embers: maxEmbers, review: {} });

function shift(day: string, days: number) {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}
function gap(a: string, b: string) {
  const at = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((at(b) - at(a)) / 86400000);
}

export function keepWatch(watch: Watch, today: string, gold = false) {
  const out = { ...watch };
  let spent = 0;
  if (watch.last === today) {
    // Already kept today.
  } else if (!watch.last) {
    out.count = 1;
  } else if (gap(watch.last, today) >= 1) {
    const missed = gap(watch.last, today) - 1;
    if (missed === 0) out.count = watch.count + 1;
    else if (missed <= watch.embers) {
      spent = missed;
      out.embers = watch.embers - missed;
      out.count = watch.count + 1;
    } else {
      out.count = 1;
      out.embers = maxEmbers;
    }
  }
  if (!watch.last || watch.last < today) out.last = today;
  let earned = false;
  if (
    gold &&
    out.last === today &&
    out.embers < maxEmbers &&
    (!watch.kindled || watch.kindled < today)
  ) {
    out.embers += 1;
    out.kindled = today;
    earned = true;
  }
  out.best = Math.max(out.best, out.count);
  return { watch: out, spent, earned };
}

export function liveWatch(watch: Watch | undefined, today: string) {
  if (!watch?.last) return 0;
  return gap(watch.last, today) - 1 <= watch.embers ? watch.count : 0;
}

export function schedule(watch: Watch, quest: number, today: string, correct: boolean): Watch {
  const previous = watch.review[quest]?.[1] ?? 1;
  const next = correct ? Math.min(previous * 2 + (previous === 1 ? 1 : 0), 120) : 1;
  return { ...watch, review: { ...watch.review, [quest]: [shift(today, next), next] } };
}

export function enrol(watch: Watch, quest: number, today: string): Watch {
  if (watch.review[quest]) return watch;
  return { ...watch, review: { ...watch.review, [quest]: [shift(today, 3), 3] } };
}

/** Quests whose review day has come. Their stars fade until the omen relights them. */
export function dueReviews(watch: Watch | undefined, today: string, done: number[]) {
  return Object.entries(watch?.review ?? {})
    .filter(([id, [day]]) => day <= today && done.includes(Number(id)))
    .sort((a, b) => a[1][0].localeCompare(b[1][0]) || Number(a[0]) - Number(b[0]))
    .map(([id]) => Number(id));
}

const day = /^\d{4}-\d{2}-\d{2}$/;
export function loadWatch(key: string): Watch | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Watch> | null;
    if (!saved || (saved.last !== undefined && !day.test(saved.last))) return undefined;
    if (!Number.isInteger(saved.count) || !Number.isInteger(saved.best)) return undefined;
    const review: Watch['review'] = {};
    for (const [id, entry] of Object.entries(saved.review ?? {}))
      if (Array.isArray(entry) && day.test(String(entry[0])) && Number.isInteger(entry[1]))
        review[id] = [String(entry[0]), Number(entry[1])];
    return {
      kindled:
        typeof saved.kindled === 'string' && day.test(saved.kindled) ? saved.kindled : undefined,
      last: saved.last,
      count: saved.count!,
      best: saved.best!,
      // Saves from before embers start with a full bank.
      embers: Number.isInteger(saved.embers)
        ? Math.min(Math.max(saved.embers!, 0), maxEmbers)
        : maxEmbers,
      review,
    };
  } catch {}
  return undefined;
}

export function saveWatch(key: string, watch: Watch) {
  try {
    localStorage.setItem(key, JSON.stringify(watch));
  } catch {}
}
