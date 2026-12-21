import type { Incident } from '@/lib/incident';
import { useState } from 'react';
import './test-range.css';

type Bench<K extends 'experiment' | 'compare'> = {
  board: Extract<Incident, { kind: K }>;
  draft: number[];
  edit: (m: number[]) => void;
};

// Keep every measurement visible so players can change one variable at a time.
export function TrialMap({ board: b, draft, edit }: Bench<'experiment'>) {
  const [tested, mark] = useState<number[]>([]);
  const [rows, columns] = b.settings;
  const current = draft.includes(-1) ? -1 : draft[0] * columns.length + draft[1];
  function test(i: number) {
    if (i === current) return;
    edit([Math.floor(i / columns.length), i % columns.length]);
    if (!tested.includes(i)) mark((v) => [...v, i]);
  }
  return (
    <div className="trial-map">
      <p>
        Sweep across the tiles or tap to take readings. Each dot lights when its measure reaches the
        target.
      </p>
      <div
        className="sample-grid"
        style={{
          gridTemplateColumns: 'minmax(0,1.3fr) repeat(' + columns.length + ',minmax(0,1fr))',
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1 || e.currentTarget.closest('fieldset:disabled')) return;
          const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest('button');
          if (cell && e.currentTarget.contains(cell)) test(Number(cell.dataset.run));
        }}
      >
        <strong>
          {b.axes[0]} ↓<br />
          {b.axes[1]} →
        </strong>
        {columns.map((label) => (
          <strong key={label}>{label}</strong>
        ))}
        {rows.map((row, i) => (
          <div className="sample-line" key={row}>
            <strong>{row}</strong>
            {columns.map((col, j) => {
              const id = i * columns.length + j;
              const visited = tested.includes(id) || id === current;
              return (
                <button
                  key={col}
                  data-run={id}
                  aria-pressed={id === current}
                  onClick={() => test(id)}
                  onPointerDown={(e) => {
                    if (e.button === 0) test(id);
                  }}
                >
                  <span className="sample-name">
                    {row} · {col}
                  </span>
                  {visited
                    ? b.readings[id].map((n, k) => {
                        const pass = b.minimize[k] ? n <= b.limits[k] : n >= b.limits[k];
                        return (
                          <span key={k} data-hit={pass}>
                            {pass ? '●' : '○'} {n}
                          </span>
                        );
                      })
                    : '+'}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// Sweep a resource limit to reveal the exact point where each run becomes possible.
export function CostRace({ board: b, draft, edit }: Bench<'compare'>) {
  const [budget, set] = useState(0);
  const max = Math.max(b.limit, ...b.readings.map((r) => r[1]), 1);
  const peak = Math.max(1, ...b.readings.map((r) => r[0]));
  return (
    <div className="cost-race">
      <label>
        Release {b.units[1].toLowerCase()} · {budget} / {b.limit}{' '}
        {budget > b.limit ? '· Over budget' : ''}
        <input
          aria-label={b.units[1]}
          type="range"
          min={0}
          max={max}
          value={budget}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
      <small>
        Slide to fund the runs. You can try going over the limit. Test two lit lanes to compare
        their results.
      </small>
      {b.items.map((item, i) => {
        const [score, cost] = b.readings[i];
        const live = budget >= cost;
        return (
          <button
            key={item}
            aria-pressed={draft.at(-1) === i}
            disabled={!live}
            onClick={() => edit([...draft.filter((n) => n !== i).slice(-1), i])}
          >
            <span>
              {item} · {cost} {cost > b.limit ? '×' : ''}
            </span>
            <span className="lane-bar">
              <i style={{ width: (live ? (100 * score) / peak : 0) + '%' }} />
            </span>
            <strong>{live ? score : '—'}</strong>
          </button>
        );
      })}
    </div>
  );
}
