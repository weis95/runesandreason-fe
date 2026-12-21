import type { Encounter } from '@/lib/atlas';
import { useState } from 'react';
import './first-workshops.css';

type Action = Encounter['actions'][number];
type Props = { frame: Encounter; choices: Action[]; onAction: (a: Action) => void };

export function TrialFire({ frame, choices, onAction }: Props) {
  const [index, focus] = useState(0);
  const [tested, keep] = useState<number[]>([]);
  const stats = frame.trials;
  if (!stats) return null;
  const { alarms, misses, penalty } = stats;
  const costs = alarms.map((n, i) => n + misses[i] * penalty);
  const peak = Math.max(...costs);
  return (
    <div className="trial-fire">
      <p>
        Sweep the flame across the same group of travelers. The red part of each column is the cost
        of missed curses. Gold is the cost of false alarms.
      </p>
      <div className="ember-chart">
        {choices.map((a, i) => (
          <div key={a.label} data-current={i === index}>
            {i === index || tested.includes(i) ? (
              <>
                <strong>{costs[i]}</strong>
                <i style={{ height: (70 * penalty * misses[i]) / peak + 'px' }} />
                <i style={{ height: (70 * alarms[i]) / peak + 'px' }} />
              </>
            ) : (
              <span>?</span>
            )}
            <small>{i + 1}</small>
          </div>
        ))}
      </div>
      <input
        aria-label="Test alarm threshold"
        type="range"
        min={0}
        max={choices.length - 1}
        value={index}
        onChange={(e) => {
          const n = Number(e.target.value);
          keep((old) => [...new Set([...old, index, n])]);
          focus(n);
        }}
      />
      <output>
        {alarms[index]} alarms + {misses[index]} misses × {penalty} = {costs[index]} embers
      </output>
      <button
        className="secondary"
        disabled={choices[index].active}
        onClick={() => onAction(choices[index])}
      >
        {choices[index].active ? 'Alarm set' : 'Set alarm'} · {index + 1}
      </button>
    </div>
  );
}

export function IndexMap({ choices, onAction }: Props) {
  const points: Record<string, [number, number]> = {
    Marsh: [55, 80],
    Charter: [172, 31],
    Winter: [172, 128],
    Annex: [303, 31],
    Toll: [303, 128],
    'Flood law': [436, 31],
  };
  const selected = choices
    .filter((a) => a.active)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const here = selected.at(-1)?.label.split(' → ')[1] ?? 'Marsh';
  const links = choices.map((a) => a.label.split(' → '));
  if (links.some(([from, to]) => !points[from] || !points[to])) return null;
  return (
    <div className="index-map">
      <p>
        Trace the route from the lit tablet. Tap a connected destination to extend it. Lift a link
        below to change course.
      </p>
      <div>
        <svg viewBox="0 0 492 160" preserveAspectRatio="none" aria-hidden="true">
          {links.map(([from, to], i) => (
            <line
              key={i}
              x1={points[from][0]}
              y1={points[from][1]}
              x2={points[to][0]}
              y2={points[to][1]}
              stroke={choices[i].active ? '#ecc581' : '#739a91'}
              strokeWidth={choices[i].active ? 6 : 3}
            />
          ))}
        </svg>
        {Object.entries(points).map(([v, [x, y]]) => {
          const next = choices.find((a) => !a.active && a.label === here + ' → ' + v);
          return (
            <button
              key={v}
              aria-label={'Travel to ' + v}
              aria-current={here === v ? 'step' : undefined}
              style={{ left: (x / 492) * 100 + '%', top: (y / 160) * 100 + '%' }}
              disabled={!next || next.disabled}
              onClick={() => next && onAction(next)}
            >
              {v}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Sockets({ choices, frame, onAction }: Props) {
  const selected = choices.filter((a) => a.active);
  const fire = frame.instrument === 'spire';
  return (
    <div
      className="bench-sockets"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('application/x-bench');
        const a = choices[Number(id)];
        if (id && a && !a.active && !a.disabled && !e.currentTarget.closest('fieldset:disabled'))
          onAction(a);
      }}
    >
      {Array.from({ length: frame.slots ?? 2 }, (_, i) => {
        const a = selected[i];
        return (
          <button
            key={i}
            disabled={!a}
            aria-label={a ? 'Remove ' + a.label : 'Empty socket ' + (i + 1)}
            onClick={() => a && onAction(a)}
          >
            <svg viewBox="0 0 92 52" aria-hidden="true">
              {fire ? (
                <>
                  <path
                    d="M7 48V25Q46-15 85 25V48Z"
                    fill="#121d22"
                    stroke="#a18258"
                    strokeWidth="4"
                  />
                  {a && (
                    <>
                      <path
                        d="M30 46Q18 32 36 21L39 30L49 7Q76 35 62 46Z"
                        fill={a.label.startsWith('Ash') ? '#cbbbf1' : '#df8341'}
                      />
                      <path d="M39 46Q30 38 47 26L56 46Z" fill="#ffdb88" />
                    </>
                  )}
                </>
              ) : (
                <>
                  <circle
                    cx="18"
                    cy="24"
                    r="13"
                    fill="none"
                    stroke={a ? '#e1bd7d' : '#7c8079'}
                    strokeWidth="6"
                  />
                  <path
                    d="M32 24H85M75 26V38M60 26V34"
                    fill="none"
                    stroke={a ? '#e1bd7d' : '#7c8079'}
                    strokeWidth="7"
                  />
                  {a?.label.includes('+') && (
                    <path d="M46 26V43" stroke="#e1bd7d" strokeWidth="7" />
                  )}
                </>
              )}
            </svg>
            <span>{a ? a.label.split(' · ')[0] + ' ×' : fire ? 'Light furnace' : 'Fit a key'}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Siege({
  choices,
  onAction,
  furnaces,
  gauges,
}: Pick<Props, 'choices' | 'onAction'> & {
  furnaces: NonNullable<Encounter['furnaces']>;
  gauges: NonNullable<Encounter['gauges']>;
}) {
  const [beats, advance] = useState(1);
  const [rate, fuel] = gauges;
  const ready = choices.filter((a) => a.active);
  const excess = Math.max(0, rate.target - rate.value);
  const queued = beats * excess;
  const ash = choices[4]?.active;
  function toggle(a: Action) {
    advance(1);
    onAction(a);
  }
  return (
    <div className="siege-yard">
      <p>
        Light two hearths. Run the bell forward to test the queue before you commit. Tap a flame to
        put it out.
      </p>
      <div className="fire-row">
        {choices.map((a, i) => (
          <button
            type="button"
            key={a.label}
            onClick={() => toggle(a)}
            aria-label={a.label}
            aria-pressed={a.active}
            disabled={a.disabled}
          >
            <svg viewBox="0 0 64 74" aria-hidden="true">
              <path
                d="M4 69V34Q4 5 32 5Q60 5 60 34V69Z"
                fill="#121d22"
                stroke="#a18258"
                strokeWidth="4"
              />
              <path d="M10 62H54M11 68H53" stroke="#db954d" strokeWidth="3" />
              {a.active && (
                <g style={{ transform: 'translateY(' + (30 - furnaces[i].rate) * 0.65 + 'px)' }}>
                  <path
                    d="M13 57Q6 34 22 28Q20 36 26 39Q40 24 31 11Q60 33 49 57Z"
                    fill={i === 4 ? '#b392f9' : '#e37b31'}
                  />
                  <path d="M23 57Q19 40 33 36Q32 42 39 40Q47 49 42 57Z" fill="#ffdb88" />
                </g>
              )}
            </svg>
            <b>{a.label.split(' · ')[0]}</b>
            <span>{furnaces[i].rate} / beat</span>
            <span>{furnaces[i].fuel} coal</span>
          </button>
        ))}
      </div>
      <div className="siege-run" aria-label="Queue rehearsal">
        {Array.from({ length: beats }, (_, i) => (
          <div key={i}>
            <span>Bell {i + 1}</span>
            <div>
              <i style={{ width: 100 * Math.min(1, rate.value / rate.target) + '%' }} />
            </div>
            <b>{excess * (i + 1)} left</b>
          </div>
        ))}
      </div>
      <output aria-live="polite">
        {ready.length < 2
          ? 'One fire cannot hold the gate.'
          : fuel.value > fuel.target
            ? 'Coal runs out before the next bell.'
            : queued
              ? 'The line grows by ' + excess + ' every bell.'
              : ash
                ? 'The gate holds. The school loses its heat.'
                : 'The gate holds. Ash stays with the school.'}
      </output>
      <button
        type="button"
        className="secondary"
        disabled={!ready.length}
        onClick={() => advance(beats === 4 ? 1 : beats + 1)}
      >
        {beats === 4 ? 'Restart rehearsal' : 'Sound another bell'}
      </button>
    </div>
  );
}
