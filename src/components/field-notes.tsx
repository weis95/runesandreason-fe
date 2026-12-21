import type { Incident } from '@/lib/incident';
import { useState } from 'react';

type Observe = (values: number[]) => void;
function Urn({
  symbols,
  length,
  observe,
}: {
  symbols: string[];
  length: number;
  observe: Observe;
}) {
  const [draws, record] = useState<string[]>([]);
  function draw() {
    const indices = Array.from({ length }, () => Math.floor(Math.random() * symbols.length));
    const row = indices.map((k) => symbols[k]).join(' ');
    observe(indices);
    record([row, ...draws.slice(0, 1)]);
  }
  return (
    <div className="work-sample">
      <small>Available · {symbols.join(' ')}</small>
      <div aria-live="polite">
        {draws.map((row, i) => (
          <div className="sample-run" key={i}>
            {row}
          </div>
        ))}
      </div>
      <button onClick={draw}>{draws.length ? 'Draw again' : 'Draw ' + length + ' runes'}</button>
    </div>
  );
}
function Testimony({ names, line, observe }: { names: string[]; line: string; observe: Observe }) {
  const [active, choose] = useState(0);
  return (
    <div className="work-sample">
      <small>Move the sentence</small>
      {names.map((name, i) => (
        <button
          key={i}
          aria-pressed={i === active}
          onClick={() => {
            choose(i);
            if (i === 1) observe([1]);
          }}
        >
          {name} boarded. {i === active ? line : '…'}
        </button>
      ))}
      <div role="status">
        Likely reading · {names[active]} steered. Check the original records below.
      </div>
    </div>
  );
}

export function FieldNotes({
  board: b,
  draft,
  open,
  observe,
}: {
  observe: Observe;
  board: Incident;
  draft: number[];
  open: number;
}) {
  const demo = b.demonstration;
  if (!demo) return null;
  const latest = draft.at(-1);
  const run =
    b.kind === 'experiment' && !draft.includes(-1)
      ? draft[0] * b.settings[1].length + draft[1]
      : b.kind === 'compare'
        ? latest
        : undefined;
  const measured =
    run !== undefined && (b.kind === 'experiment' || b.kind === 'compare')
      ? b.readings[run]
      : undefined;
  switch (demo.kind) {
    case 'voices':
      return (
        <div className="work-sample">
          <small>
            {measured
              ? measured[0] + ' of ' + demo.total + ' recognized'
              : 'Ten unfamiliar speakers'}
          </small>
          <div className="speakers">
            {Array.from({ length: demo.total }, (_, i) => (
              <i key={i} data-heard={measured && i < measured[0]} />
            ))}
          </div>
        </div>
      );
    case 'urn':
      return measured ? (
        <Urn
          observe={observe}
          key={run}
          symbols={demo.symbols.slice(0, measured[0])}
          length={measured[1]}
        />
      ) : null;
    case 'mix': {
      if (run === undefined) return null;
      const w = demo.weights[run];
      const value = w.reduce((n, x, i) => n + x * demo.values[i], 0);
      return (
        <div className="work-sample" role="status">
          <small>Attention · weighted values</small>
          {w.map((x, i) => (
            <div key={i} className="mix-row">
              <span>{demo.keys[i]}</span>
              <progress max="1" value={x} />
              <span>
                {(100 * x).toFixed(1)}% × {demo.values[i]}
              </span>
            </div>
          ))}
          <strong>Combined warning · {value.toFixed(2)}</strong>
        </div>
      );
    }
    case 'speaker':
      return <Testimony observe={observe} names={demo.captains} line={demo.line} />;
    case 'timeline': {
      const time = demo.times[run ?? 0];
      return (
        <div className="work-sample">
          <small>{run === undefined ? 'Original trace' : 'Live trace'} · seconds</small>
          <div className="trace-time">
            {time.map((t, i) => (t > 0 ? <span key={i} style={{ flex: t }} /> : null))}
          </div>
          {demo.stages.map((s, i) => (
            <span key={s}>
              {s} {time[i]}s{' '}
            </span>
          ))}
        </div>
      );
    }
    case 'scroll':
      return latest === undefined || !measured ? null : (
        <div className="work-sample">
          <small>
            {measured[1]} tokens · {measured[0]} missed exceptions in 20
          </small>
          <div className="scroll-track">
            <i style={{ left: demo.positions[latest] + '%' }} />
          </div>
        </div>
      );
    case 'prefix': {
      if (b.kind !== 'mask') return null;
      const mismatch = demo.next.findIndex((t, i) => t !== b.items[i]);
      return (
        <div className="work-sample">
          <small>Second message · reuse preview</small>
          <div className="word-test">
            {demo.next.map((t, i) => (
              <span key={i} data-ok={draft.includes(i) ? i < mismatch : undefined}>
                {t}
              </span>
            ))}
          </div>
          {draft.some((i) => i >= mismatch)
            ? 'A selected position depends on the changed word.'
            : draft.length + ' positions reused.'}
          <div className="prefix-clock">
            <progress value={demo.next.length - draft.length} max={demo.next.length} />
            {demo.next.length - draft.length} beats to recompute ·{' '}
            {draft.length < mismatch
              ? 'Boat leaves before the answer.'
              : draft.some((i) => i >= mismatch)
                ? 'The pilot hears the old order.'
                : 'The warning reaches the boat.'}
          </div>
        </div>
      );
    }
    case 'flags':
      return (
        <div className="work-sample">
          <small>
            Chart · {demo.directions[open]} view · {demo.colors[open]} flag
          </small>
          <svg role="img" aria-label="Lookout flag beside the river" viewBox="0 0 320 60">
            <g
              transform={
                demo.directions[open] === 'East' ? 'translate(320 0) scale(-1 1)' : undefined
              }
            >
              <path d="M0 50 L64 21 L127 43 L217 18 L320 48V60H0Z" fill="#46625a" />
              <path d="M120 43 Q200 45 179 60H137Q163 50 120 43" fill="#91bfc9" />
              <path d="M221 5V34" stroke="#f3d9ac" strokeWidth="2" />
              <path
                d="M222 5L257 10L222 19Z"
                fill={demo.colors[open] === 'red' ? '#ff8b76' : '#74acff'}
              />
            </g>
          </svg>
        </div>
      );
    case 'recall': {
      const found = demo.relevant.filter((i) => i < demo.top && draft.includes(i)).length;
      return (
        <div className="work-sample">
          <small>Recall at {demo.top}</small>
          <div className="mix-row">
            <span>
              {found} / {demo.relevant.length}
            </span>
            <progress max={demo.relevant.length} value={found} />
            <span>{Math.round((100 * found) / demo.relevant.length)}%</span>
          </div>
          {draft.some((i) => i >= demo.top) && 'That tablet falls outside the reading window.'}
        </div>
      );
    }
  }
}
