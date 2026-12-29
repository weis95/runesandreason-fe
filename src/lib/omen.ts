import { chartFor, constellations, nodes } from './atlas';

export interface Omen {
  day: string;
  quest: number;
  options: number[];
  choice?: number;
  /** The quest was due for spaced review when the omen was drawn. */
  review?: boolean;
}

export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
}

function hash(text: string) {
  let value = 2166136261;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
  return value >>> 0;
}

/** One recall question a day, built only from quests the player has finished. */
export function omenFor(day: string, done: number[], due: number[] = []): Omen | undefined {
  // Boss quests combine several skills, so their names make poor answers.
  const known = done.filter((id) => !constellations.some((chart) => chart.boss === id));
  if (known.length < 3) return undefined;
  const order = (salt: string) => (a: number, b: number) =>
    hash(day + salt + a) - hash(day + salt + b) || a - b;
  // A quest due for review comes first; otherwise the day picks one at random.
  const quest = due.find((id) => known.includes(id)) ?? [...known].sort(order('quest'))[0];
  const near = (id: number) => Number(chartFor(id) !== chartFor(quest));
  const others = known
    .filter((id) => id !== quest && nodes[id].skill !== nodes[quest].skill)
    .sort((a, b) => near(a) - near(b) || order('other')(a, b))
    .slice(0, 2);
  return { day, quest, options: [quest, ...others].sort(order('place')) };
}

export function loadOmen(key: string, day: string): Omen | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Omen | null;
    if (
      saved?.day === day &&
      nodes[saved.quest] &&
      Array.isArray(saved.options) &&
      saved.options.every((id) => nodes[id]) &&
      saved.options.includes(saved.choice ?? -1)
    )
      return saved;
  } catch {}
  return undefined;
}
