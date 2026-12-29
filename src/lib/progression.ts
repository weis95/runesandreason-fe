import { chartFor, missingRequirements, nodes, type constellations } from './atlas';

type Chart = (typeof constellations)[number];
export type StarState = 'complete' | 'available' | 'locked';

export function starState(id: number, done: number[]): StarState {
  if (done.includes(id)) return 'complete';
  return missingRequirements(id, done).length ? 'locked' : 'available';
}

/** Unfinished quests that became playable because of the earned quests. */
export function unlockedBy(earned: number[], done: number[]) {
  const before = done.filter((id) => !earned.includes(id));
  return nodes.flatMap((_, id) =>
    starState(id, done) === 'available' && missingRequirements(id, before).length ? [id] : [],
  );
}

/** Quests in the same constellation that list this quest as a prerequisite. */
export function leadsTo(id: number) {
  return chartFor(id).quests.flatMap((q) => (nodes[q.id].requires.includes(id) ? [q.id] : []));
}

/** Unfinished quests that stand between the player and a quest. */
export function questsBefore(id: number, done: number[]) {
  const found = new Set<number>();
  const queue = [id];
  for (const current of queue) {
    for (const parent of missingRequirements(current, done)) {
      if (found.has(parent)) continue;
      found.add(parent);
      queue.push(parent);
    }
  }
  return found.size;
}

export function pathState(from: number, to: number, done: number[]) {
  if (done.includes(from) && done.includes(to)) return 'traveled';
  return done.includes(from) && starState(to, done) === 'available' ? 'open' : 'closed';
}

// Percent coordinates. The Atlas values match the .n0 to .n7 rules in globals.css.
const atlasStars: Record<number, { wide: [number, number]; narrow: [number, number] }> = {
  0: { wide: [10, 50], narrow: [50, 9] },
  1: { wide: [32.5, 16.667], narrow: [17, 34] },
  2: { wide: [32.5, 50], narrow: [50, 34] },
  6: { wide: [32.5, 83.333], narrow: [83, 34] },
  3: { wide: [65.625, 16.667], narrow: [17, 61] },
  4: { wide: [65.625, 50], narrow: [50, 61] },
  7: { wide: [65.625, 83.333], narrow: [83, 61] },
  5: { wide: [90, 50], narrow: [50, 87] },
};

export function chartLayout(chart: Chart) {
  const stars = chart.quests.map(({ id }, index) => {
    if (chart.root === 0) return { id, ...atlasStars[id] };
    const tier = Math.ceil(index / 2);
    const end = id === chart.root || id === chart.boss;
    const side = index % 2 ? -1 : 1;
    return {
      id,
      wide: [6 + tier * 11, end ? 48 : 48 + side * (tier % 2 ? 17 : 35)],
      narrow: [end ? 50 : 50 + side * (tier % 2 ? 25 : 19), 4 + tier * 11.25],
    };
  });
  const paths = stars.flatMap((to) =>
    nodes[to.id].requires.flatMap((id) => {
      const from = stars.find((star) => star.id === id);
      return from ? [{ from, to }] : [];
    }),
  );
  return { stars, paths };
}
