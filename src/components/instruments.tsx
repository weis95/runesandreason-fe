import {
  covers,
  directions,
  distance,
  evaluate,
  layers,
  logicPair,
  movesOfWater,
  numbers,
  operators,
  outcomeFor,
  rotate,
  splice,
  transfer,
  truth,
  walk,
  waveform,
  type Puzzle,
  type Work,
} from '@/lib/puzzle';
import { useEffect, useRef, useState } from 'react';
import { InquiryBench } from './inquiries';
import './instruments.css';
import { Lantern } from './river-art';

type Props = { work: Work; draft: number[]; edit: (d: number[]) => void };
export const verbs: Record<Puzzle['mode'], string> = {
  dispatchers: 'Light torches',
  drift: 'Steer',
  keyway: 'File key',
  shelf: 'Recall',
  banner: 'Flip',
  quill: 'Transcribe',
  beam: 'Reflect',
  hold: 'Stow',
  trawl: 'Cast nets',
  breakwater: 'Raise banks',
  beads: 'Recount',
  rubric: 'Set weights',
  pools: 'Equalize',
  crane: 'Hoist',
  cast: 'Launch',
  mosaic: 'Turn tiles',
  flush: 'Purge',
  seating: 'Seat witnesses',
  silence: 'Filter echoes',
  canal: 'Open locks',
  patrol: 'Make camp',
  blind: 'Splice',
  parallax: 'Test flags',
  passage: 'Reconstruct',
  lineage: 'Trace sources',
  overlay: 'Align maps',
  appeal: 'Reassign',
  cross: 'Cross',
  ice: 'Slide',
  pour: 'Decant',
  switch: 'Exchange',
  scale: 'Balance',
  signal: 'Synchronize',
  circuit: 'Restore',
  logic: 'Program',
  cut: 'Split',
  prism: 'Rotate',
  echo: 'Play',
  census: 'Deduce',
  sorter: 'Filter',
  survey: 'Locate',
  shift: 'Schedule',
  veil: 'Redact',
};
const method = (i: number, n: number) => (n === 1 ? 'Target' : i ? 'Ridge' : 'Mill');
const keys = ['A', 'B', 'C', 'D'];
const cells = Array.from({ length: 16 }, (_, i) => i);
const marks = ['◆', '●', '▲', '✦'];
const ink = ['#e9b86c', '#87cbbb', '#d7a1bb', '#bdd0fb'];
function Sequence({
  p,
  draft: d,
  edit,
}: Omit<Props, 'work'> & { p: Extract<Puzzle, { mode: 'echo' }> }) {
  const [beat, tick] = useState(-1);
  useEffect(() => {
    if (beat < 0) return;
    const timer = setTimeout(() => tick(beat + 1 >= p.call.length ? -1 : beat + 1), 650);
    return () => clearTimeout(timer);
  }, [beat, p.call.length]);
  return (
    <>
      <p>
        Listen with your eyes. Reverse reads the call backwards. Shift moves every note one key to
        the right for up or left for down, wrapping at the ends.
      </p>
      <div className="bell-row">
        {p.notes.map((note, i) => (
          <button
            key={note}
            data-tone={i}
            data-glow={beat >= 0 ? p.call[beat] === i : d.at(-1) === i}
            disabled={d.length >= p.call.length || beat >= 0}
            onClick={() => edit([...d, i])}
          >
            <svg viewBox="0 0 56 74" aria-hidden="true">
              <path stroke="#bf9558" strokeWidth="2" d="M28 0V10" />
              <image href="/art/river/bell.webp" x="0" y="6" width="56" height="65" />
              <circle cx="28" cy="35" r="11" fill={ink[i]} stroke="#291f13" strokeWidth="2" />
              <text x="28" y="40" textAnchor="middle">
                {marks[i]}
              </text>
            </svg>
            {note}
          </button>
        ))}
      </div>
      <button className="listen-again" disabled={beat >= 0} onClick={() => tick(0)}>
        Show the call
      </button>
      <output>
        {beat >= 0
          ? p.notes[p.call[beat]]
          : 'Your reply · ' + (d.map((n) => p.notes[n]).join(' · ') || '—')}
      </output>
      <details>
        <summary>Keep the original call visible</summary>
        {p.call.map((k) => p.notes[k]).join(' · ')}
      </details>
    </>
  );
}

function Expedition({
  p,
  draft: d,
  edit,
  limit,
}: Omit<Props, 'work'> & { limit: number; p: Extract<Puzzle, { mode: 'ice' | 'cross' }> }) {
  const ice = p.mode === 'ice',
    map = (ice ? p.grid : p.terrain).join('');
  const { trail, at } = walk(p, d);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const canMove = (i: number) =>
    d.length < limit && !'AB'.includes(map[at]) && walk(p, [...d, i]).valid;
  const labels: Record<string, string> = {
    dispatchers: 'Light torches',
    drift: 'Steer',
    keyway: 'File key',
    shelf: 'Recall',
    banner: 'Flip',
    quill: 'Transcribe',
    beam: 'Reflect',
    hold: 'Stow',
    trawl: 'Cast nets',
    breakwater: 'Raise banks',
    beads: 'Recount',
    rubric: 'Set weights',
    pools: 'Equalize',
    crane: 'Hoist',
    cast: 'Launch',
    mosaic: 'Turn tiles',
    '#': 'rock',
    S: 'start',
    '*': 'pickup',
    '+': 'brake',
    '.': 'clear',
    '0': 'even',
    '1': 'odd',
  };
  const xy = (i: number) => [(i % 4) * 58 + 29, Math.floor(i / 4) * 58 + 29];
  return (
    <>
      <p>
        Swipe or use the arrows. Collect the star and reach a letter.{' '}
        {ice
          ? 'Slide until you hit a wall, a brass brake or an exit.'
          : 'Step once per beat. Numbered stones open only on odd or even beats. Never use a stone twice.'}
      </p>
      <div className="ice-grid">
        <svg
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary || e.currentTarget.closest('fieldset:disabled'))
              return;
            gesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => {
            gesture.current = null;
          }}
          onPointerUp={(e) => {
            const start = gesture.current;
            gesture.current = null;
            if (!start || start.id !== e.pointerId || e.currentTarget.closest('fieldset:disabled'))
              return;
            const x = e.clientX - start.x,
              y = e.clientY - start.y;
            if (Math.max(Math.abs(x), Math.abs(y)) < 16) return;
            const i = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0;
            if (canMove(i)) edit([...d, i]);
          }}
          viewBox="0 0 232 232"
          role="img"
          aria-label={cells
            .map(
              (i) =>
                keys[Math.floor(i / 4)] +
                (1 + (i % 4)) +
                ' ' +
                (i === at ? 'here' : (labels[map[i]] ?? map[i])),
            )
            .join(', ')}
        >
          <image
            href="/art/river/blackwater.webp"
            width="232"
            height="232"
            preserveAspectRatio="xMidYMid slice"
          />
          {cells.map((i) => {
            const [x, y] = xy(i),
              s = map[i];
            return (
              <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
                <rect
                  x="-27"
                  y="-27"
                  width="54"
                  height="54"
                  rx="3"
                  fill={s === '#' ? '#151413' : ice ? '#365863bb' : '#203e37cc'}
                  stroke={s === 'A' || s === 'B' ? '#ffc46d' : '#b8e4de88'}
                />
                {s === '#' ? (
                  <svg
                    x="-24"
                    y="-24"
                    width="48"
                    height="48"
                    viewBox="242 42 116 116"
                    overflow="hidden"
                  >
                    <image href="/art/river/blackwater.webp" width="600" height="200" />
                  </svg>
                ) : (
                  <path
                    stroke="#a3d8e166"
                    strokeWidth="2"
                    d={ice ? 'M-19 6L5-15M-7 12L19-9' : 'M-20 12Q-13 8 0 12T20 12'}
                    fill="none"
                  />
                )}
                <text textAnchor="middle" y="5" style={{ fontSize: s === '*' ? 29 : 15 }}>
                  {s === '*'
                    ? '★'
                    : s === '+'
                      ? '⊕'
                      : s === '1'
                        ? 'Odd'
                        : s === '0'
                          ? 'Even'
                          : s === '.' || s === '#'
                            ? ''
                            : s}
                </text>
              </g>
            );
          })}
          <polyline
            fill="none"
            stroke="#f7cf8a"
            strokeWidth="4"
            strokeDasharray="5 5"
            points={trail.map((i) => xy(i).join(',')).join(' ')}
          />
          <g
            className="expedition-marker"
            style={{ transform: 'translate(' + xy(at).join('px,') + 'px)' }}
          >
            <circle r="22" fill="#141817" stroke="#edba6d" strokeWidth="1.5" />
            <Lantern x={0} y={0} scale={1.35} />
          </g>
        </svg>
        <div>
          {directions.map((name, i) => (
            <button
              key={name}
              data-move={i}
              aria-label={name}
              onClick={() => edit([...d, i])}
              disabled={!canMove(i)}
            >
              {['↑', '→', '↓', '←'][i]}
            </button>
          ))}
        </div>
      </div>
      <output>
        {keys[Math.floor(at / 4)]}
        {1 + (at % 4)} · {trail.includes(map.indexOf('*')) ? '★ recovered' : '☆ still missing'} ·{' '}
        {ice ? 'Sliding' : 'Next beat ' + (d.length + 1)}
      </output>
    </>
  );
}

function Decant({
  p,
  draft: d,
  edit,
  limit,
}: Omit<Props, 'work'> & { limit: number; p: Extract<Puzzle, { mode: 'pour' }> }) {
  const [source, lift] = useState<number>();
  const fill = transfer(p.tanks, d)!;
  return (
    <>
      <p>
        Select a jug, then its destination. Liquid flows until the source is empty or the receiver
        is full. Match the amounts in A, B and C.
      </p>
      <div className="flasks">
        {p.tanks.map((capacity, i) => {
          const level = fill[i] * 9;
          return (
            <button
              key={i}
              data-jug={i}
              aria-pressed={source === i}
              disabled={
                d.length >= limit ||
                (source === undefined ? !fill[i] : source !== i && fill[i] === capacity)
              }
              onClick={() => {
                if (source === undefined) lift(i);
                else {
                  if (source !== i && fill[source])
                    edit([...d, movesOfWater.findIndex(([a, b]) => a === source && b === i)]);
                  lift(undefined);
                }
              }}
            >
              <svg viewBox="0 0 80 135" aria-hidden="true">
                <path
                  d={
                    'M12 124V' +
                    (120 - capacity * 9) +
                    'l-6-8H74L68 ' +
                    (120 - capacity * 9) +
                    'V124Z'
                  }
                  fill="#172c34"
                  stroke="#dec698"
                  strokeWidth="3"
                />
                <rect
                  x="15"
                  y={120 - level}
                  width="50"
                  height={level}
                  fill={ink[i]}
                  opacity=".85"
                />
                {Array.from({ length: capacity }, (_, k) => (
                  <path
                    key={k}
                    d={'M15 ' + (120 - 9 * k) + 'h10'}
                    stroke="#fff6df"
                    strokeWidth="2"
                  />
                ))}
                <path d="M57 42V112" stroke="#ffffff47" strokeWidth="3" />
              </svg>
              <b>{keys[i]}</b> {fill[i]} / {capacity}
            </button>
          );
        })}
      </div>
      <output>
        {source !== undefined
          ? 'Pour from ' + keys[source] + ' into…'
          : d.map((k) => movesOfWater[k].map((i) => keys[i]).join('→')).join(' · ') ||
            'All liquid starts in A.'}
      </output>
    </>
  );
}

function Switchyard({
  p,
  draft: d,
  edit,
}: Omit<Props, 'work'> & { p: Extract<Puzzle, { mode: 'switch' }> }) {
  const rows = layers(p.names, p.pairs, d);
  const x = (i: number) => 36 + 76 * i;
  return (
    <>
      <p>
        Throw a lever to exchange the two tracks it spans. Watch the colored lines travel from the
        top to the receiving desks.
      </p>
      <div className="switchyard">
        <svg viewBox="0 0 304 280" aria-label="Exchange tracks" role="img">
          {rows.map((row, i) =>
            row.map((name, j) => {
              const post = rows[i + 1]?.indexOf(name) ?? j;
              return (
                <g key={name + i}>
                  {i === 0 && (
                    <text x={x(j)} y="16" textAnchor="middle">
                      {name}
                    </text>
                  )}
                  {i < 5 ? (
                    <path
                      d={
                        'M' +
                        x(j) +
                        ' ' +
                        (i * 46 + 23) +
                        'c0 20 ' +
                        (x(post) - x(j)) +
                        ' 26 ' +
                        (x(post) - x(j)) +
                        ' 46'
                      }
                      stroke={ink[p.names.indexOf(name)]}
                      fill="none"
                      strokeWidth="5"
                    />
                  ) : (
                    <text x={x(j)} y="273" textAnchor="middle">
                      {name}
                    </text>
                  )}
                  {p.pairs[i]?.includes(j) && (
                    <circle cx={x(j)} cy={i * 46 + 23} r="5" fill="#f3d9ad" />
                  )}
                </g>
              );
            }),
          )}
        </svg>
        <div>
          {p.pairs.map(([a, b], i) => (
            <button
              key={i}
              data-lever={i}
              aria-pressed={!!d[i]}
              onClick={() => edit(p.pairs.map((_, j) => (i === j ? Number(!d[i]) : (d[j] ?? 0))))}
            >
              {a + 1} ⇄ {b + 1}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function Mechanism({ work, draft, edit }: Props) {
  const p = work.puzzle;
  const d = Array.from(
    { length: work.slots },
    (_, i) => draft[i] ?? (p.mode === 'logic' || p.mode === 'census' ? -1 : 0),
  );
  const set = (i: number, v: number) => edit(d.map((k, j) => (i === j ? v : k)));
  const toggle = (i: number) => set(i, 1 - d[i]);
  const [layer, select] = useState(0);
  const rows = (s: string) =>
    Array.from(s, (v, i) => (
      <i key={i} data-lit={v === '1'}>
        {v}
      </i>
    ));
  switch (p.mode) {
    default:
      return <InquiryBench p={p} draft={draft} edit={edit} />;
    case 'cross':
    case 'ice':
      return <Expedition limit={work.slots} p={p} draft={draft} edit={edit} />;
    case 'pour':
      return <Decant limit={work.slots} p={p} draft={draft} edit={edit} />;
    case 'switch':
      return <Switchyard p={p} draft={d} edit={edit} />;
    case 'echo':
      return <Sequence p={p} draft={draft} edit={edit} />;
    case 'prism':
      return (
        <>
          <p>
            Rotate the rings. Read the two gold windows from top to bottom. Turning a ring moves
            both columns.
          </p>
          <div className="rune-rings">
            {p.rings.map((s, i) => (
              <div key={i}>
                <button
                  onClick={() => set(i, (d[i] + s.length - 1) % s.length)}
                  aria-label={'Back on ring ' + (i + 1)}
                >
                  ‹
                </button>
                {Array.from(rotate(s, d[i]), (v, j) => (
                  <b key={j} data-window={j === 0 || j === 2}>
                    {v}
                  </b>
                ))}
                <button
                  data-ring={i}
                  onClick={() => set(i, (d[i] + 1) % s.length)}
                  aria-label={'Advance ring ' + (i + 1)}
                >
                  ›
                </button>
              </div>
            ))}
          </div>
        </>
      );
    case 'scale': {
      const weights = (side: number) => p.weights.filter((_, i) => d[i] === side);
      const total = (side: number) => weights(side).reduce((a, b) => a + b, 0);
      const tilt = Math.max(-28, Math.min(28, (total(2) - total(1)) * 4));
      return (
        <>
          <p>
            Place weights on the left or right pan. The heavier side drops. Park unused weights in
            the middle.
          </p>
          <svg
            className="balance-beam"
            viewBox="0 0 360 160"
            aria-label={'Left ' + total(1) + ' right ' + total(2)}
            role="img"
          >
            <path d="M142 152L180 26L218 152Z" fill="#604e39" stroke="#d2af77" />
            <path
              d={'M70 ' + (40 - tilt) + 'L290 ' + (40 + tilt)}
              stroke="#f6cf94"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="180" cy="40" r="10" fill="#d2a162" stroke="#372920" strokeWidth="4" />
            {[1, 2].map((side) => (
              <g
                key={side}
                transform={
                  'translate(' +
                  (side === 1 ? 70 : 290) +
                  ' ' +
                  (side === 1 ? 40 - tilt : 40 + tilt) +
                  ')'
                }
              >
                <path d="M-55 56L0 0L55 56" fill="none" stroke="#9e9d86" strokeWidth="2" />
                <path d="M-55 56H55Q0 109-55 56Z" fill="#bd925a" stroke="#eacb8b" />
                {weights(side).map((w, j) => (
                  <rect
                    key={w}
                    x={-10 + (j - (weights(side).length - 1) / 2) * 21}
                    y={55 - w * 3}
                    width="20"
                    height={w * 3}
                    fill={ink[side]}
                    rx="3"
                  />
                ))}
                <text x="0" textAnchor="middle" y="75">
                  {total(side)}
                </text>
              </g>
            ))}
          </svg>
          {p.weights.map((w, i) => (
            <div key={w} className="load-pan">
              <b>{w}</b>
              {['Left', 'Park', 'Right'].map((name, k) => (
                <button
                  key={k}
                  data-pan={i + '-' + [1, 0, 2][k]}
                  aria-label={name + ' weight ' + w}
                  aria-pressed={d[i] === [1, 0, 2][k]}
                  onClick={() => set(i, [1, 0, 2][k])}
                >
                  {name}
                </button>
              ))}
            </div>
          ))}
        </>
      );
    }
    case 'circuit': {
      const lights = evaluate(p, d);
      return (
        <>
          <p>
            Match the five lamps. Each lever flips every lamp marked on its brass plate. Two pulses
            on the same lamp cancel.
          </p>
          <div className="lights">
            {Array.from(lights, (v, i) => (
              <b data-lit={v === '1'} key={i}>
                {i + 1}
                <small>{v === '1' ? 'On' : 'Off'}</small>
              </b>
            ))}
          </div>
          <div className="breaker-panel">
            {p.links.map((links, i) => (
              <button key={i} data-breaker={i} aria-pressed={!!d[i]} onClick={() => toggle(i)}>
                <i />{' '}
                {numbers(links)
                  .map((k) => k + 1)
                  .join(' · ')}
              </button>
            ))}
          </div>
        </>
      );
    }
    case 'signal': {
      const waves = waveform(p.waves, d);
      return (
        <>
          <p>
            Slide the recordings past one another. Each crest adds one voice to that beat. Match the
            six counts.
          </p>
          <div className="wave-bank">
            {waves.map((wave, i) => (
              <label key={i}>
                <svg viewBox="0 0 300 48" role="img" aria-label={wave.join(' ')}>
                  {wave.map((n, k) => (
                    <g key={k} transform={'translate(' + k * 50 + ' 0)'}>
                      <path d="M0 0V48" stroke="#95785866" />
                      <path
                        d={n ? 'M0 39Q13 39 18 24T25 6Q30 6 35 23T50 39' : 'M0 39H50'}
                        stroke={ink[i]}
                        fill="none"
                        strokeWidth="4"
                      />
                    </g>
                  ))}
                </svg>
                <input
                  aria-label={'Offset ' + (i + 1)}
                  data-knob={i}
                  type="range"
                  min="0"
                  max="5"
                  value={d[i]}
                  onChange={(e) => set(i, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
          <div className="pulse-total">{rows(evaluate(p, d))}</div>
        </>
      );
    }
    case 'shift': {
      const times = cells.slice(0, 8);
      const busy = (i: number, t: number) => t >= d[i] && t < d[i] + p.duration[i];
      const overlap = (t: number) =>
        p.jobs.filter((_, i) => busy(i, t)).length + Number(p.closed === t) > 1;
      return (
        <>
          <p>
            Slide jobs along the clock. Each beat fits one job. Leave the barred beat empty. The end
            time is the first beat after the last job.
          </p>
          <div className="schedule-clock">
            <div>
              {times.map((t) => (
                <b key={t}>{t === p.closed ? '×' : t}</b>
              ))}
            </div>
            {p.jobs.map((name, i) => (
              <label key={name}>
                {name} · start {d[i]} · end {d[i] + p.duration[i]}
                <span>
                  {times.map((t) => (
                    <i
                      key={t}
                      data-clash={overlap(t)}
                      style={{
                        background: t === p.closed ? '#744631' : busy(i, t) ? ink[i] : '#344348',
                      }}
                    >
                      {t === p.closed ? '×' : overlap(t) ? '!' : ''}
                    </i>
                  ))}
                </span>
                <input
                  aria-label={name + ' starts'}
                  data-knob={i}
                  type="range"
                  min="0"
                  max="5"
                  value={d[i]}
                  onChange={(e) => set(i, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
        </>
      );
    }
    case 'census':
      return (
        <>
          <p>
            Place one mark per column. A blocked square is impossible. No row may repeat in
            neighboring columns. Match the row totals in order.
          </p>
          <div className="tally-board">
            {p.names.map((name, i) => (
              <div
                key={name}
                style={{
                  gridTemplateColumns:
                    'minmax(0,1.65fr) repeat(' + p.blocked.length + ', minmax(0,1fr))',
                }}
              >
                <span>
                  {name}
                  <b>{d.filter((v) => v === i).length}</b>
                </span>
                {p.blocked.map((s, j) => (
                  <button
                    key={j}
                    data-tally={j + '-' + i}
                    aria-pressed={d[j] === i}
                    disabled={s.includes(String(i))}
                    aria-label={name + ' column ' + (j + 1)}
                    onClick={() => set(j, d[j] === i ? -1 : i)}
                  >
                    {s.includes(String(i)) ? '×' : d[j] === i ? '✦' : '·'}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      );
    case 'logic': {
      const active = d.includes(-1) ? undefined : truth(d);
      return (
        <>
          <p>
            Each column is a case. 1 means yes and 0 means no. Pick a test for each pair, then
            combine the two results. AND needs both, OR needs at least one, XOR needs exactly one.
          </p>
          {['A + B', 'B + C', 'Combine'].map((name, i) => (
            <div className="gate-set" key={name}>
              <strong>{name}</strong>
              {operators.map((op, k) => (
                <button
                  key={op}
                  data-logic={i + '-' + k}
                  aria-label={name + ' ' + op}
                  aria-pressed={d[i] === k}
                  onClick={() => set(i, k)}
                >
                  {op}
                </button>
              ))}
            </div>
          ))}
          <p>{p.sensors.map((label, i) => keys[i] + ' · ' + label).join('  /  ')}</p>
          <p>
            Match the Out row to {work.goals.length > 1 ? 'either target' : 'the target'} across all
            eight columns.
          </p>
          <div className="logic-table">
            {['A', 'B', 'C'].map((key, i) => (
              <div key={key}>
                <b>{key}</b>
                {rows(
                  cells
                    .slice(0, 8)
                    .map((n) => (n >> (2 - i)) & 1)
                    .join(''),
                )}
              </div>
            ))}
            {([0, 1] as const).map((i) => (
              <div key={i}>
                <b>{i ? 'B + C' : 'A + B'}</b>
                {rows(d[i] < 0 ? '--------' : logicPair(i, d[i]).join(''))}
              </div>
            ))}
            <div>
              <b>Out</b>
              {rows(active?.join('') ?? '--------')}
            </div>
            {work.goals.map((goal, i) => (
              <div key={goal}>
                <b>{method(i, work.goals.length)}</b>
                {rows(goal)}
              </div>
            ))}
          </div>
        </>
      );
    }
    case 'cut':
      return (
        <>
          <p>
            Tap the seams to split or join the line. Every piece must be a legal stamp. Use exactly
            the target number.
          </p>
          <div className="cut-block">
            {p.strip.map((text, i) => (
              <span key={i}>
                {i > 0 && (
                  <button
                    aria-label={'Cut ' + i}
                    data-seam={i - 1}
                    aria-pressed={!!d[i - 1]}
                    onClick={() => toggle(i - 1)}
                  >
                    {d[i - 1] ? '│' : '┊'}
                  </button>
                )}
                {text}
              </span>
            ))}
          </div>
          <p>Legal stamps · {p.lexicon.join(' / ')}</p>
          <div className="imprint">
            {splice(p.strip, d).map((s, i) => (
              <b key={i} data-error={!p.lexicon.includes(s)}>
                {s}
                {!p.lexicon.includes(s) ? ' ×' : ''}
              </b>
            ))}
          </div>
        </>
      );
    case 'sorter':
      return (
        <>
          <p>
            Engage filters to stop records with those tags. Keep exactly the numbered records in
            your target.
          </p>
          <div className="filter-bank">
            {p.tags.map((tag, i) => (
              <button key={tag} data-filter={i} aria-pressed={!!d[i]} onClick={() => toggle(i)}>
                {tag}
              </button>
            ))}
          </div>
          <div className="sort-stream">
            {p.signs.map((s, i) => (
              <div key={i} data-blocked={evaluate(p, d)[i] === '0'}>
                <span>{i + 1}</span> {p.tags.filter((_, j) => s[j] === '1').join(' · ')}
                <b>{evaluate(p, d)[i] === '1' ? '→ Keep' : '× Stop'}</b>
              </div>
            ))}
          </div>
        </>
      );
    case 'survey': {
      const points = [d[0] + 4 * d[1], d[2] + 4 * d[3]];
      return (
        <>
          <p>
            Locate both marks. The three distances count horizontal and vertical steps from each
            beacon in order. Diagonal steps count twice.
          </p>
          <div className="map-keys">
            {points.map((pos, i) => (
              <button key={i} aria-pressed={layer === i} onClick={() => select(i)}>
                Mark {i + 1} · {p.beacons.map((b) => distance(pos, b)).join('')}
              </button>
            ))}
          </div>
          <div className="beacon-map">
            {cells.map((n) => (
              <button
                key={n}
                aria-label={'Place at ' + keys[n % 4] + (1 + Math.floor(n / 4))}
                data-point={n}
                aria-pressed={points[layer] === n}
                onClick={() => {
                  edit(
                    d.map((v, i) =>
                      Math.floor(i / 2) !== layer ? v : i % 2 ? Math.floor(n / 4) : n % 4,
                    ),
                  );
                  select(1 - layer);
                }}
              >
                {p.beacons.includes(n)
                  ? '✦' + (1 + p.beacons.indexOf(n))
                  : keys[n % 4] + (1 + Math.floor(n / 4))}
                <b>{points.flatMap((v, i) => (v === n ? [i + 1] : [])).join('+')}</b>
              </button>
            ))}
          </div>
        </>
      );
    }
    case 'veil': {
      const [horizontal, vertical] = covers(d);
      return (
        <>
          <p>
            Slide the two bars over every red ×. Read the remaining letters from left to right, top
            to bottom. Bars can cross.
          </p>
          <div className="ink-grid">
            {cells.map((n) => (
              <b
                key={n}
                data-mask={horizontal.includes(n) || vertical.includes(n)}
                data-risk={p.privateInk[n] === '1'}
              >
                {p.privateInk[n] === '1' ? '×' : p.stamps[n]}
              </b>
            ))}
          </div>
          <div className="mask-controls">
            {['Across · X', 'Across · Y', 'Down · X', 'Down · Y'].map((axis, i) => (
              <label key={axis}>
                {axis}
                <input
                  data-knob={i}
                  type="range"
                  min="0"
                  max={[1, 3, 3, 1][i]}
                  value={d[i]}
                  onChange={(e) => set(i, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
          <p>
            Visible ·{' '}
            {Array.from(p.stamps)
              .filter((_, i) => !horizontal.includes(i) && !vertical.includes(i))
              .join('')}
          </p>
        </>
      );
    }
  }
}
function readout(p: Puzzle, value: string) {
  switch (p.mode) {
    case 'circuit':
    case 'sorter': {
      const active = Array.from(value, (v, i) => (v === '1' ? i + 1 : null)).filter(Boolean);
      return (
        (p.mode === 'circuit' ? 'Lamps on · ' : 'Keep records · ') + (active.join(', ') || 'None')
      );
    }
    case 'signal':
      return 'Voices per beat · ' + Array.from(value).join(' · ');
    case 'logic':
      return Array.from(value).join(' ');
    case 'survey':
      return value
        .split(' / ')
        .map((group, i) => (i ? 'Second' : 'First') + ' · ' + Array.from(group).join(', '))
        .join(' / ');
    case 'scale':
      return value
        .replace(/(\d+) loaded/, '$1 weights')
        .replace(/(\d+) (left|right)/, '$2 heavier by $1');
    case 'census':
      return value
        .split(' · ')
        .map((n, i) => p.names[i] + ' ' + n)
        .join(' · ');
    case 'shift':
      return value.replace(' first · end ', ' first · finish at beat ');
    default:
      return value;
  }
}

export function Instruments(props: Props) {
  const { work: w, draft: d, edit } = props;
  const p = w.puzzle;
  const result = d.length === w.slots && !d.includes(-1) ? evaluate(p, d) : '';
  const reached = outcomeFor(w, d);
  const path = [
    'ice',
    'cross',
    'pour',
    'echo',
    'flush',
    'shelf',
    'banner',
    'quill',
    'hold',
    'pools',
    'crane',
    'mosaic',
  ].includes(p.mode);
  const goals = p.mode === 'echo' ? p.rules : w.goals;
  return (
    <section className="instrument" data-mode={p.mode}>
      {p.mode !== 'logic' && (goals.length > 1 || path) && (
        <p className="plan-note">
          {goals.length > 1 && 'Match either target. Your result decides which route you take. '}
          {path && <>Use exactly {w.slots} moves. You can step back before committing.</>}
        </p>
      )}
      {p.mode !== 'logic' && (
        <div className="objectives">
          {goals.map((g, i) => (
            <strong key={i} data-matched={i === reached}>
              {method(i, goals.length)} · {readout(p, g)}
            </strong>
          ))}
        </div>
      )}
      <Mechanism {...props} />
      <div className="rig-state" role="status">
        {path && (
          <button type="button" disabled={!d.length} onClick={() => edit(d.slice(0, -1))}>
            Step back
          </button>
        )}
        <span>
          {path
            ? d.length + ' / ' + w.slots + ' moves'
            : result
              ? 'Reading · ' + readout(p, result)
              : !d.length
                ? 'Try the controls to see your result.'
                : d.includes(-1) || d.length < w.slots
                  ? 'Complete each choice to see your result.'
                  : 'No valid result yet. Check the rules above.'}
          {reached >= 0
            ? ' · ' + method(reached, goals.length) + ' reached'
            : path && d.length === w.slots
              ? ' · Missed target. Step back to try another route.'
              : ''}
        </span>
      </div>
    </section>
  );
}
