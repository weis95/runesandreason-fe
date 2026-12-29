import { nodes } from '@/lib/atlas';
import { regions, topicBridges } from '@/lib/world-tree';

/** Every star in the valley, lit where the holder earned it. */
export function CertificateSky({ quests }: { quests: number[] }) {
  const at = new Map(regions.flatMap((r) => r.stars.map((s) => [s.id, s] as const)));
  const lit = (id: number) => quests.includes(id);
  return (
    <svg
      className="cert-sky"
      viewBox="0 0 100 100"
      role="img"
      aria-label={quests.length + ' of 104 stars lit'}
    >
      <circle cx="50" cy="50" r="49" className="cert-ring" />
      <circle cx="50" cy="50" r="46.5" className="cert-ring thin" />
      {regions.map((r) =>
        r.stars.flatMap((s) =>
          nodes[s.id].requires.flatMap((p) => {
            const from = at.get(p);
            if (!from || !r.stars.some((x) => x.id === p)) return [];
            return (
              <line
                key={p + '-' + s.id}
                x1={from.x * 100}
                y1={from.y * 100}
                x2={s.x * 100}
                y2={s.y * 100}
                stroke={lit(p) && lit(s.id) ? r.tone : '#8a836f'}
                opacity={lit(p) && lit(s.id) ? 0.9 : 0.25}
                strokeWidth={lit(p) && lit(s.id) ? 0.35 : 0.18}
              />
            );
          }),
        ),
      )}
      {topicBridges.map(([a, b]) => (
        <line
          key={'b' + a + b}
          x1={at.get(a)!.x * 100}
          y1={at.get(a)!.y * 100}
          x2={at.get(b)!.x * 100}
          y2={at.get(b)!.y * 100}
          className="cert-bridge"
        />
      ))}
      {regions.map((r) =>
        r.stars.map((s) => (
          <circle
            key={s.id}
            cx={s.x * 100}
            cy={s.y * 100}
            r={r.chart.boss === s.id ? 1.15 : 0.62}
            fill={lit(s.id) ? r.tone : 'none'}
            stroke={r.tone}
            strokeWidth={0.2}
            opacity={lit(s.id) ? 1 : 0.4}
          />
        )),
      )}
    </svg>
  );
}
