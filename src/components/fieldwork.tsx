import type { Field, Incident, Mission } from '@/lib/incident';
import { useId, useState } from 'react';
import './fieldwork.css';
import { Instruments } from './instruments';
import { PrintingPress, Sluice } from './workshop-tools';

import { Lantern, Skiff, Valley } from './river-art';

const centers = [
  [69, 56],
  [201, 48],
  [331, 56],
  [69, 145],
  [201, 132],
  [331, 145],
];
type FProps = { scene?: number; field: Field; draft: number[]; edit: (d: number[]) => void };
export function FieldGame({ scene, field: f, draft: d, edit }: FProps) {
  const [active, focus] = useState(0);
  const [scan, slide] = useState(0);
  const [seen, mark] = useState<number[]>([0]);
  const [test, run] = useState(false);
  const [trial, fire] = useState(0);
  const [drag, move] = useState<number>();
  const [cursor, point] = useState<number[]>();
  const [flip, swap] = useState(false);
  const [sail, steer] = useState<number[]>();
  const id = useId();
  if (f.device === 'work') return <Instruments work={f} draft={d} edit={edit} />;
  if (f.device === 'loom' && f.capacities) return <Sluice field={f} draft={d} edit={edit} />;
  if (f.device === 'lens' && f.press) return <PrintingPress field={f} draft={d} edit={edit} />;
  if (f.device === 'loom') {
    const positions = (i: number, n: number) => ((i + 0.5) * 100) / n;
    function connect(i: number, j: number) {
      const next = f.device === 'loom' ? f.from.map((_, k) => (k === i ? j : (d[k] ?? -1))) : [];
      edit(next);
      run(false);
      const target = next.indexOf(-1);
      focus(target < 0 ? i : target);
    }
    return (
      <section className="loom" data-night={scene === 22 && test && !!d.length}>
        <p>Drag a thread or tap its ends. Change a connection by wiring it again.</p>
        <div className="threads" style={{ minHeight: Math.max(f.from.length, f.to.length) * 60 }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {drag !== undefined && cursor && (
              <path
                d={'M35 ' + positions(drag, f.from.length) + 'L' + cursor.join(' ')}
                stroke="#ffe1a0"
                strokeDasharray="5 3"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
                fill="none"
              />
            )}
            {d.map((v, i) => {
              if (v < 0 || (drag === i && cursor)) return null;
              const a = positions(i, f.from.length),
                b = positions(v, f.to.length);
              return (
                <path
                  className={test ? 'electric' : ''}
                  key={i}
                  d={'M35 ' + a + 'C54 ' + a + ' 46 ' + b + ' 65 ' + b}
                  stroke={['#9bddca', '#ecc079', '#aea2ef', '#f49680'][i % 4]}
                  strokeWidth="3"
                  vectorEffect="non-scaling-stroke"
                  fill="none"
                />
              );
            })}
          </svg>
          <div>
            {f.from.map((name, i) => (
              <button
                key={i}
                aria-pressed={i === active}
                onClick={() => focus(i)}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  focus(i);
                  move(i);
                  point(undefined);
                }}
                onPointerMove={(e) => {
                  if (drag === undefined) return;
                  const rect = e.currentTarget.closest('.threads')!.getBoundingClientRect();
                  point([
                    (100 * (e.clientX - rect.left)) / rect.width,
                    (100 * (e.clientY - rect.top)) / rect.height,
                  ]);
                }}
                onPointerCancel={() => move(undefined)}
                onPointerUp={(e) => {
                  const hit = document
                    .elementFromPoint?.(e.clientX, e.clientY)
                    ?.closest('[data-socket]');
                  if (hit && e.currentTarget.closest('.threads')?.contains(hit))
                    connect(i, Number(hit.getAttribute('data-socket')));
                  move(undefined);
                }}
              >
                {name}
                <small>{f.to[d[i]] ?? 'Unwired'}</small>
              </button>
            ))}
          </div>
          <div>
            {f.to.map((name, i) => (
              <button
                key={i}
                data-socket={i}
                data-hot={drag !== undefined}
                onClick={() => connect(active, i)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="secondary"
          disabled={!d.length || d.includes(-1)}
          onClick={() => run(!test)}
        >
          {scene === 22
            ? test && d.length
              ? 'Relight the lamps'
              : 'Extinguish the lamps'
            : test
              ? 'Trace again'
              : 'Send a test pulse'}
        </button>
        <div role="status" className="signal-log">
          {test && d.length
            ? f.from.map((name, i) => (
                <div key={i}>
                  {name} → {f.pulse[d[i]]}
                </div>
              ))
            : f.from[active] + ' · ' + (f.pulse[d[active]] ?? 'Choose a destination')}
        </div>
      </section>
    );
  }
  if (f.device === 'dial') {
    const x = d[0] ?? 0,
      y = d[1] ?? 0;
    const reading = f.readings[x * f.marks[1].length + y];
    const pendulum = scene === 17;
    const pos = (n: number) => Math.max(14, Math.min(386, 200 + (n - 6) * 14));
    return (
      <section className="machine">
        <svg viewBox="0 0 400 180" role="img" aria-label={f.legend}>
          <Valley night={f.style === 'scale'} height={180} shaded />
          {pendulum ? (
            <g>
              <path d="M37 68Q200 260 363 68" fill="none" stroke="#f6ce89" strokeWidth="2" />
              <path d="M200 25V170" stroke="#f9da9a" strokeDasharray="4 4" />
              <text x="12" y="23">
                Error · {reading[0]}
              </text>
              <text x="255" y="23">
                Reversals · {reading[1]}
              </text>
              <g
                key={trial + '-' + x + '-' + y}
                className="swing"
                style={
                  {
                    '--first': (reading[1] === 2 ? -47 : reading[1] ? -16 : 24 + x * 3) + 'deg',
                    '--last': (reading[1] === 1 ? -1 : 1) * reading[0] * 4 + 'deg',
                  } as React.CSSProperties
                }
              >
                <path d="M200 24V157" stroke="#fcd9a1" strokeWidth="3" />
                <circle cx="200" cy="155" r="13" fill="#eac680" stroke="#7b4a1f" strokeWidth="4" />
              </g>
              <circle cx="200" cy="24" r="6" fill="#f3c885" />
            </g>
          ) : f.style === 'tower' ? (
            <>
              <Skiff x={340 - 36 * reading[1]} y={133} />
              <path d="M265 70V164" stroke="#fcce85" strokeDasharray="4 4" />
              {Array.from({ length: reading[0] }, (_, i) => (
                <circle key={i} cx={24 + 19 * i} cy="50" r="8" fill="#e1af55" stroke="#ffdda0" />
              ))}
              <text x="15" y="24">
                {reading[0]} coins · {reading[1]} beats
              </text>
            </>
          ) : f.style === 'race' ? (
            <>
              <path d="M20 110H380M20 160H380" stroke="#ead6ad" strokeDasharray="3 5" />
              <Skiff x={30 + (330 * 10) / reading[0]} y={102} />
              <Skiff x={250} y={152} />
              <text x="20" y="23">
                Your crew · {reading[0]} tenths
              </text>
              <text x="15" y="142">
                Deadline pace
              </text>
            </>
          ) : f.style === 'scale' ? (
            <>
              <path d="M200 45L181 150H219Z" fill="#99744b" />
              <g
                style={{
                  transform: 'rotate(' + (reading[1] - reading[0]) * 4 + 'deg)',
                  transformOrigin: '200px 72px',
                  transition: 'transform .4s',
                }}
              >
                <path
                  d="M64 72H336M64 72L30 124H98ZM336 72L302 124H370Z"
                  fill="none"
                  stroke="#eed5a3"
                  strokeWidth="3"
                />
                {[64, 336].map((a, i) => (
                  <g key={a}>
                    <path d={'M' + (a - 35) + ' 124q35 40 70 0Z'} fill="#ba914b" />
                    {Array.from({ length: reading[i] }, (_, j) => (
                      <circle key={j} cx={a + 10 * j - 6} cy="115" r="7" fill="#ffc177" />
                    ))}
                  </g>
                ))}
              </g>
              <text x="20" y="24">
                Missed · {reading[0]}
              </text>
              <text x="234" y="24">
                Stopped · {reading[1]}
              </text>
            </>
          ) : (
            <>
              <path d="M12 32Q200 270 388 32" stroke="#ffdda0" fill="#0c222ca6" strokeWidth="3" />
              <path d="M200 45V160" stroke="#faddab" strokeDasharray="4 5" />
              <text x="13" y="22">
                {f.units[0]} · {reading[0]}
              </text>
              {(() => {
                const n =
                  f.units[1] === 'Boats predicted'
                    ? reading[1]
                    : 6 + reading[0] * (reading[1] === 1 ? -1 : 1);
                const a = pos(n);
                return (
                  <circle
                    className="skiff"
                    r="9"
                    fill="#ffe59e"
                    stroke="#654420"
                    strokeWidth="2"
                    style={{
                      transform:
                        'translate(' + a + 'px,' + (151 - 119 * ((a - 200) / 188) ** 2) + 'px)',
                    }}
                  />
                );
              })()}
            </>
          )}
        </svg>
        {pendulum && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              fire(trial + 1);
              if (!d.length) edit([0, 0]);
            }}
          >
            Fire two steps again
          </button>
        )}
        <p>{f.legend}</p>
        {f.axes.map((axis, i) => (
          <label key={axis}>
            {axis} · <strong>{f.marks[i][d[i] ?? 0]}</strong>
            <input
              type="range"
              min="0"
              max={f.marks[i].length - 1}
              value={d[i] ?? 0}
              aria-valuetext={f.marks[i][d[i] ?? 0]}
              onChange={(e) => edit(i ? [x, Number(e.target.value)] : [Number(e.target.value), y])}
            />
          </label>
        ))}
        <div className="signal-log" role="status">
          {f.units.map((u, i) => (
            <div key={u}>
              {u} · {reading[i]} / limit {f.goals[i]}
            </div>
          ))}
        </div>
        {!d.length && !pendulum && (
          <button className="secondary" onClick={() => edit([0, 0])}>
            Test starting position
          </button>
        )}
      </section>
    );
  }
  const place = (i: number) => {
    if (d.includes(i)) edit(d.slice(0, d.indexOf(i)));
    else if (d.length < f.slots) edit([...d, i]);
  };
  if (f.device === 'lens') {
    const idx = Math.round(scan);
    const surface = f.sites[idx];
    function inspect(i: number) {
      slide(i);
      mark((old) => (old.includes(i) ? old : [...old, i]));
    }
    function scrub(e: React.PointerEvent<SVGSVGElement>) {
      const box = e.currentTarget.getBoundingClientRect();
      const w = Math.min(box.width, (box.height * 400) / 155);
      const position = (((e.clientX - box.left - (box.width - w) / 2) / w) * 400 - 32) / 336;
      inspect(
        Math.round(
          Math.min(1, Math.max(0, position)) * (f.device === 'lens' ? f.sites.length - 1 : 0),
        ),
      );
    }
    const trace = f.sites[0][0].startsWith('Beat ');
    return (
      <section className="lens">
        <svg
          viewBox="0 0 400 155"
          role="img"
          aria-label={
            trace
              ? 'Move the lantern along the timeline'
              : 'Move the lens to inspect the concealed ink'
          }
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            scrub(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) scrub(e);
          }}
        >
          {trace ? (
            <g>
              <Valley night shaded />
              <path d="M32 109H368" stroke="#fddc98" strokeWidth="3" />
              {f.sites.map(([label], i) => (
                <g
                  key={label}
                  transform={'translate(' + (32 + (i * 336) / (f.sites.length - 1)) + ' 110)'}
                >
                  <circle
                    r="7"
                    fill={d.includes(i) ? '#8afcd8' : i === idx ? '#ffe786' : '#715543'}
                  />
                  <text y="25" textAnchor="middle">
                    {label}
                  </text>
                </g>
              ))}
              <Skiff x={32 + (idx * 336) / (f.sites.length - 1)} y={97} />
            </g>
          ) : (
            <>
              <defs>
                <radialGradient id={id}>
                  <stop stopColor="#fff4cc" />
                  <stop offset="1" stopColor="#b99b62" />
                </radialGradient>
              </defs>
              {f.sites.map((_, i) => (
                <g
                  key={i}
                  transform={
                    'translate(' +
                    (32 + i * (336 / (f.sites.length - 1))) +
                    ' 50) rotate(' +
                    (i % 2 ? 4 : -5) +
                    ')'
                  }
                >
                  <rect
                    x="-24"
                    y="-35"
                    width="48"
                    height="74"
                    rx="3"
                    fill={seen.includes(i) ? '#b3976c' : '#81755d'}
                  />
                  <path
                    d="M-17 -20h33M-17 -12h25M-17 -4h33M-17 4h30"
                    fill="none"
                    stroke="#594037"
                    strokeWidth="2"
                  />
                  <circle cy="20" r="8" fill={d.includes(i) ? '#24554e' : '#983f32'} />
                </g>
              ))}
              <g
                className="skiff"
                style={{
                  transform: 'translate(' + (32 + (scan * 336) / (f.sites.length - 1)) + 'px,53px)',
                }}
              >
                <path d="M0 28L0 69" stroke="#ae8959" strokeWidth="10" />
                <circle r="29" stroke="#ebcc88" fill={'url(#' + id + ')'} strokeWidth="5" />
                <text y="6" textAnchor="middle">
                  {idx + 1}
                </text>
              </g>
            </>
          )}
        </svg>
        <label>
          {trace ? 'Scrub the timeline' : 'Slide the lens'} · {seen.length} / {f.sites.length}{' '}
          inspected
          <input
            type="range"
            min="0"
            max={f.sites.length - 1}
            aria-valuetext={surface[0]}
            value={scan}
            onChange={(e) => inspect(Number(e.target.value))}
          />
        </label>
        <div className="signal-log" role="status">
          <strong>{surface[0]}</strong>
          <p>
            {surface[1].includes('wins → ') || surface[1].includes('ruling → ')
              ? surface[1].split(' → ')[Number(flip)]
              : surface[1]}
          </p>
        </div>
        {(surface[1].includes('wins → ') || surface[1].includes('ruling → ')) && (
          <button aria-pressed={flip} onClick={() => swap(!flip)}>
            {flip ? 'Restore the chairs' : 'Swap the chairs'}
          </button>
        )}
        <button
          className="secondary"
          disabled={!d.includes(idx) && d.length === f.slots}
          onClick={() => place(idx)}
        >
          {d.includes(idx) ? 'Lift this seal' : 'Pin record ' + (idx + 1)}
        </button>
        <div className="signal-log">
          {d.map((v, i) => (
            <div key={v}>
              {i + 1} · {f.sites[v].join(' · ')}
            </div>
          ))}
        </div>
      </section>
    );
  }
  const at = d.at(-1),
    [x, y] = at === undefined ? [136, 103] : [centers[at][0], centers[at][1] - 22];
  function water(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [(400 * (e.clientX - r.left)) / r.width, (180 * (e.clientY - r.top)) / r.height];
  }
  return (
    <section className="wake">
      <p>
        Drag the boat to a port or tap it. Chart {f.slots} stops. Revisit a port to undo it and
        later stops.
      </p>
      <div className="pilot-map">
        <svg
          viewBox="0 0 400 180"
          preserveAspectRatio="none"
          aria-hidden="true"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            steer(water(e));
          }}
          onPointerMove={(e) => {
            if (sail) steer(water(e));
          }}
          onPointerCancel={() => steer(undefined)}
          onPointerUp={(e) => {
            if (!sail) return;
            const [a, b] = water(e);
            steer(undefined);
            const near = f.sites.findIndex(
              (_, i) => Math.abs(a - centers[i][0]) < 61 && Math.abs(b - centers[i][1]) < 36,
            );
            if (near >= 0) place(near);
          }}
        >
          <image
            width="400"
            height="180"
            preserveAspectRatio="xMidYMid slice"
            href="/art/river/blackwater.webp"
          />
          <rect
            width="400"
            height="180"
            fill={f.alarm && d.length >= f.alarm[0] ? '#4d170b77' : '#09101433'}
          />
          <polyline
            points={'136,103 ' + d.map((i) => centers[i].join(',')).join(' ')}
            stroke="#f2d89d"
            strokeWidth="3"
            strokeDasharray="4 4"
            fill="none"
          />
          <g
            className="pilot-boat"
            data-dragging={!!sail}
            style={{ transform: `translate(${sail?.[0] ?? x}px,${sail?.[1] ?? y}px)` }}
          >
            <image href="/art/river/ferry.webp" x="-26" y="-9" width="52" height="18" />
          </g>
        </svg>
        {f.sites.map(([label], i) => (
          <button
            key={i}
            aria-pressed={d.includes(i)}
            style={{ left: centers[i][0] / 4 + '%', top: centers[i][1] / 1.8 + '%' }}
            disabled={!d.includes(i) && d.length === f.slots}
            onClick={() => place(i)}
          >
            {d.includes(i) ? d.indexOf(i) + 1 + ' · ' : ''}
            {label}
          </button>
        ))}
      </div>
      {f.alarm && d.length >= f.alarm[0] && (
        <p className="flare" role="status">
          {f.alarm[1]}
        </p>
      )}
      <div className="signal-log" aria-live="polite">
        {d.map((v, i) => (
          <div key={v}>
            {i + 1} · {f.sites[v][1]}
          </div>
        ))}
      </div>
    </section>
  );
}

export function Pressure({ scene }: { scene: Mission }) {
  const c = scene.crisis;
  if (!c) return null;
  return (
    <aside className="pressure">
      <div>
        {c.people.map((p, i) => (
          <span key={p} data-urgent={c.urgent === i}>
            {p} · {c.count[i]} {c.urgent === i ? '· Waiting' : ''}
          </span>
        ))}
      </div>
      {c.debt && <p>{c.debt}</p>}
      <details>
        <summary>
          {c.speaker} · {c.guild}
        </summary>
        <p>{c.news}</p>
        <small>
          These marks track who benefited from your work. Even support keeps both banks on duty.
          Replaying a decision replaces its mark.
        </small>
      </details>
    </aside>
  );
}

export function Signal({ board: b, draft: d }: { board: Incident; draft: number[] }) {
  if (!b.live || b.kind === 'field' || b.kind === 'dispatch' || b.demonstration) return null;
  const n = d.filter((x) => x >= 0).length;
  const total = b.kind === 'sort' ? b.items.length : 'slots' in b ? b.slots : 2;
  const amount = n / total;
  const on = n > 0 && n === total;
  const reading =
    b.kind === 'compare'
      ? b.readings[d.at(-1)!]
      : b.kind === 'experiment' && on
        ? b.readings[d[0] * b.settings[1].length + d[1]]
        : null;
  const max = b.kind === 'compare' || b.kind === 'experiment' ? b.readings : [];
  const reaction =
    b.reactions?.[
      b.kind === 'experiment' && on ? d[0] * b.settings[1].length + d[1] : (d.at(-1) ?? -1)
    ];
  const words =
    b.kind === 'mask'
      ? [...d]
          .sort()
          .map((k) => b.items[k])
          .join(' ')
      : '';
  return (
    <div className="signal-scene">
      <svg viewBox="0 0 400 136" aria-hidden="true">
        <Valley night={!on} shaded={!!reading || b.kind === 'hearing' || b.kind === 'ward'} />
        {reading ? (
          <g>
            {reading.map((v, i) => (
              <g key={i}>
                <rect
                  x={26}
                  y={30 + i * 46}
                  width={348}
                  height="18"
                  rx="8"
                  fill="#121c21"
                  opacity=".8"
                />
                <rect
                  className="reading-beam"
                  x={28}
                  y={32 + i * 46}
                  width={Math.max(3, (344 * v) / Math.max(1, ...max.map((pair) => pair[i])))}
                  height="14"
                  rx="6"
                  fill={i ? '#eed39b' : '#8cd5cb'}
                />
              </g>
            ))}
          </g>
        ) : b.kind === 'hearing' || b.kind === 'ward' ? (
          b.cases.map((c, i) => {
            const gate =
              b.kind === 'hearing'
                ? Number(c[1]) >= d.at(-1)!
                : d.every((x) => Array.isArray(c[1]) && c[1].includes(x));
            return (
              <g
                key={i}
                style={{
                  transform:
                    'translate(' +
                    (40 + (310 * i) / (b.cases.length - 1)) +
                    'px,' +
                    (n && gate ? 54 : 91) +
                    'px)',
                }}
                className="skiff"
              >
                <Lantern x={0} y={-8} lit={!!n && gate} />
                <text textAnchor="middle" y="20">
                  {c[0].split(' ')[0]}
                </text>
              </g>
            );
          })
        ) : (
          <>
            <path d="M34 118Q200 92 364 118" stroke="#fce4b5" strokeDasharray="4 4" fill="none" />
            <Skiff x={34 + 330 * amount} y={118 - 13 * Math.sin(Math.PI * amount)} />
            {Array.from({ length: total }, (_, i) => (
              <circle
                cx={142 + (116 * (i + 1)) / (total + 1)}
                cy={31}
                r="5"
                fill={i < n ? '#ffe5a0' : '#29434a'}
                key={i}
              />
            ))}
          </>
        )}
      </svg>
      {reading && b.live === 99 && (
        <div className="trace-lamps" role="img" aria-label={10 - reading[1] + ' lanterns left'}>
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} data-lit={i >= reading[1]} />
          ))}
        </div>
      )}
      {reaction && n > 0 && (b.kind !== 'experiment' || on) && (
        <p role="status" className="field-report">
          {reaction}
        </p>
      )}
      {b.kind === 'sort' && b.live === 100 && d.some((i) => i >= 0) && (
        <div className="spoken">
          {b.bins.map((label, j) => (
            <p key={label}>
              {label} · {b.items.filter((_, k) => d[k] === j).join(' / ') || 'Sealed'}
            </p>
          ))}
        </div>
      )}
      {words && <div className="spoken">“{words}”</div>}
    </div>
  );
}
