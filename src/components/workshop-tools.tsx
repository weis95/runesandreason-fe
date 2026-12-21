import type { Field } from '@/lib/incident';
import { useState } from 'react';

type Controls = { draft: number[]; edit: (d: number[]) => void };
type Press = Extract<Field, { device: 'wake' | 'lens' }>;
type Wheel = Extract<Field, { device: 'loom' }>;

export function PrintingPress({ field, draft, edit }: Controls & { field: Press }) {
  const [moving, pick] = useState<number>();
  const [over, aim] = useState<number>();
  const [start, begin] = useState<{ x: number; y: number }>();
  function drop(value: number, index: number) {
    const next = Array.from({ length: field.slots }, (_, i) => draft[i] ?? -1);
    const old = next.indexOf(value);
    if (old >= 0) next[old] = next[index];
    next[index] = value;
    edit(next);
    pick(undefined);
  }
  function touch(value: number) {
    if (moving !== undefined) {
      if (moving === value) pick(undefined);
      else if (draft.includes(value)) drop(moving, draft.indexOf(value));
      else pick(value);
    } else if (draft.includes(value)) pick(value);
    else {
      const blank = Array.from({ length: field.slots }, (_, i) => draft[i] ?? -1).indexOf(-1);
      if (blank < 0) pick(value);
      else drop(value, blank);
    }
  }
  function strip(value: number) {
    const [stamp, text] = field.sites[value];
    return (
      <button
        type="button"
        className="slip"
        aria-pressed={moving === value}
        data-slip={value}
        key={value}
        onClick={(e) => {
          if (e.detail === 0) touch(value);
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          begin({ x: e.clientX, y: e.clientY });
        }}
        onPointerMove={(e) => {
          if (!start) return;
          if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) return;
          pick(value);
          const cell = document
            .elementFromPoint?.(e.clientX, e.clientY)
            ?.closest<HTMLElement>('[data-cell]');
          aim(cell ? Number(cell.dataset.cell) : undefined);
        }}
        onPointerCancel={() => {
          begin(undefined);
          aim(undefined);
          pick(undefined);
        }}
        onPointerUp={(e) => {
          if (!start) return;
          const cell = document
            .elementFromPoint?.(e.clientX, e.clientY)
            ?.closest<HTMLElement>('[data-cell]');
          if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) touch(value);
          else if (cell && e.currentTarget.closest('.press-bed')?.contains(cell))
            drop(value, Number(cell.dataset.cell));
          else pick(undefined);
          begin(undefined);
          aim(undefined);
        }}
      >
        <b>{stamp}</b>
        <span>{text}</span>
      </button>
    );
  }
  const selected = moving !== undefined && draft.includes(moving);
  return (
    <section className="press-bed">
      <p>
        Slide strips into the press or tap to load. Select a loaded strip to swap it with another.
      </p>
      <div className="press-frame">
        {Array.from({ length: field.slots }, (_, i) => (
          <div key={i} data-cell={i} data-target={over === i}>
            <strong>{i + 1}</strong>
            {draft[i] >= 0 ? (
              strip(draft[i])
            ) : (
              <button
                type="button"
                className="blank-slip"
                disabled={moving === undefined}
                onClick={() => moving !== undefined && drop(moving, i)}
              >
                Slot {i + 1}
              </button>
            )}
          </div>
        ))}
      </div>
      {moving !== undefined && (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            if (selected) edit(draft.map((k) => (k === moving ? -1 : k)));
            pick(undefined);
          }}
        >
          {selected ? 'Lift strip' : 'Cancel swap'}
        </button>
      )}
      <div className="type-case">
        {field.sites.map((_, i) => (draft.includes(i) ? null : strip(i)))}
      </div>
      <div role="status" className="signal-log">
        {moving !== undefined
          ? 'Moving · ' + field.sites[moving].join(' · ')
          : draft.length
            ? draft.map((k) => field.sites[k]?.[1] ?? '…').join(' / ')
            : 'The press is empty.'}
      </div>
    </section>
  );
}

export function Sluice({ field, draft, edit }: Controls & { field: Wheel }) {
  const [last, turn] = useState<number>();
  const limits = field.capacities!;
  const count = limits.map((_, i) => draft.filter((k) => k === i).length);
  const spill = count.findIndex((n, i) => n > limits[i]);
  const stream = last !== undefined ? draft[last] : undefined;
  function rotate(i: number, dir: number) {
    const n = limits.length;
    const next = field.from.map((_, j) => draft[j] ?? -1);
    next[i] = ((next[i] < 0 && dir < 0 ? 0 : next[i]) + dir + n) % n;
    turn(i);
    edit(next);
  }
  return (
    <section className="sluice">
      <p>Turn each valve to route one stream. Keep every reservoir within its capacity.</p>
      <div className="cisterns">
        {field.to.map((out, i) => (
          <div key={out} data-spill={count[i] > limits[i]}>
            <b>{out}</b>
            <svg viewBox="0 0 64 42" aria-hidden="true">
              <path d="M4 3H60V39H4Z" fill="#121c21" stroke="#ad9374" strokeWidth="2" />
              <rect
                x="6"
                y={37 - 31 * Math.min(1, count[i] / limits[i])}
                width="52"
                height={31 * Math.min(1, count[i] / limits[i])}
                fill={count[i] > limits[i] ? '#d97153' : '#53978f'}
              />
              {Array.from({ length: limits[i] }, (_, j) => (
                <path key={j} stroke="#ffe0a6" d={'M6 ' + (6 + (31 * j) / limits[i]) + 'h10'} />
              ))}
            </svg>
            {count[i]} / {limits[i]}
          </div>
        ))}
      </div>
      <div className="valves">
        {field.from.map((name, i) => (
          <div key={name}>
            <button type="button" onClick={() => rotate(i, -1)} aria-label={'Turn back · ' + name}>
              ‹
            </button>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle r="19" cx="24" cy="24" fill="#163034" stroke="#ad9374" strokeWidth="4" />
              <g
                style={{
                  transform:
                    'rotate(' + (draft[i] >= 0 ? (draft[i] * 360) / limits.length : -24) + 'deg)',
                }}
              >
                <path d="M24 7V41M7 24H41" stroke="#cda578" strokeWidth="4" />
                <path d="M24 2L30 14H18Z" fill={draft[i] >= 0 ? '#99ece2' : '#926247'} />
              </g>
              <circle r="6" cx="24" cy="24" fill="#f2d89d" />
            </svg>
            <button
              type="button"
              className="valve"
              onClick={() => rotate(i, 1)}
              aria-label={'Turn forward · ' + name}
            >
              <span>{name}</span>
              <strong>{field.to[draft[i]] ?? 'Closed'}</strong>
            </button>
            <button type="button" onClick={() => rotate(i, 1)} aria-label={'Next outlet · ' + name}>
              ›
            </button>
          </div>
        ))}
      </div>
      <div role="status" className="signal-log">
        {spill >= 0
          ? field.to[spill] + ' is overflowing. Reroute a stream.'
          : stream !== undefined && stream >= 0
            ? field.pulse[stream]
            : 'Open a valve to start the flow.'}
      </div>
    </section>
  );
}
