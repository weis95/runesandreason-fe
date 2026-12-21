export type NightWatch = {
  kind: 'hearth' | 'rigging';
  title: string;
  cause: string;
  cost: number;
  weather: number[];
  // Heat starts at two. For a line, each pair is a safe horizontal interval.
  openings: [number, number][];
  supply: number;
};

export function simulateWatch(plan: NightWatch, moves: number[]) {
  const heat = plan.kind === 'hearth';
  let at = 2,
    used = 0;
  const levels = plan.weather.map((wind, i) => {
    const move = moves[i] ?? (heat ? 0 : 2);
    used += heat ? move : Math.abs(move - 2);
    at += heat ? move * 2 - wind : move - 2 + wind;
    const [low, high] = plan.openings[i];
    return { at, ok: at >= low && at <= high };
  });
  return {
    levels,
    used,
    success:
      moves.length === 4 &&
      moves.every((m) => Number.isInteger(m) && m >= 0 && m <= (heat ? 3 : 4)) &&
      used <= plan.supply &&
      levels.every((l) => l.ok),
  };
}
