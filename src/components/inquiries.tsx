import {
  appeal,
  blanket,
  cacheState,
  hearingAt,
  register,
  residue,
  type Inquiry,
} from '@/lib/inquiry';
import { useState } from 'react';
import { CraftBench } from './craft-bench';
import './inquiries.css';
import { Skiff, Valley } from './river-art';

type Props = { p: Inquiry; draft: number[]; edit: (d: number[]) => void };
const cells = Array.from({ length: 16 }, (_, i) => i);
const address = (v: number) => 'ABCD'[Math.floor(v / 4)] + (1 + (v % 4));
const initial: Partial<Record<Inquiry['mode'], number[]>> = {
  seating: [0, 2, 4, 0],
  canal: [0, 1, 2, 3, 4],
  patrol: [-1, -1, -1, -1],
  blind: [0, 1, 5],
  parallax: [1, 0, 0, 0, 0, 1],
  passage: [2, 2, 0, 5],
};

export function InquiryBench({ p, draft, edit }: Props) {
  const [active, select] = useState(0);
  const [picked, pick] = useState<number>();
  const [scrub, seek] = useState(1);
  const d = draft.length
    ? draft
    : p.mode === 'lineage'
      ? p.stories.map(() => -1)
      : (initial[p.mode] ?? (p.mode === 'overlay' ? [0, 0, 0, 0] : [0, 0, 0]));
  function set(i: number, n: number) {
    edit(d.map((v, k) => (k === i ? n : v)));
  }
  function knob(i: number, label: string, max: number, offset = 0) {
    return (
      <label className="case-knob" key={i}>
        {label} · {d[i] + offset}
        <input
          aria-label={label}
          data-inquiry={i}
          type="range"
          min={0}
          max={max}
          value={d[i]}
          onChange={(e) => set(i, Number(e.target.value))}
        />
      </label>
    );
  }
  switch (p.mode) {
    case 'flush': {
      const versions = cacheState(p, draft);
      const controls = [
        'Update A',
        'Update B',
        'Clear mill',
        'Clear school',
        'Read mill',
        'Read school',
      ];
      return (
        <>
          <p>
            Update a reader from the source. Clear a saved reply to make the next read fetch from
            the routed reader. A read with a saved reply always reuses it.
          </p>
          <svg viewBox="0 0 320 144" aria-hidden="true">
            <path d="M75 41V14H245V41" stroke="#cfac78" fill="none" strokeWidth="2" />
            <path
              d={'M' + (p.reader ? 245 : 75) + ' 52V81M75 112V81H245V112'}
              fill="none"
              stroke="#96d5b9"
              strokeWidth="3"
              strokeDasharray="5 4"
            />
            {versions.map((n, i) => (
              <g
                key={i}
                transform={
                  'translate(' + (75 + 170 * (i % 2)) + ' ' + (45 + 73 * Math.floor(i / 2)) + ')'
                }
              >
                <rect
                  x="-68"
                  y="-19"
                  width="136"
                  height="38"
                  rx="8"
                  fill={n === 4 ? '#265243' : '#372a27'}
                  stroke="#cca476"
                />
                <text y="6" textAnchor="middle" fill="#ffe2b7">
                  {['A', 'B', 'Mill', 'School'][i]} · {n ? 'v' + n : 'empty'}
                </text>
              </g>
            ))}
          </svg>
          <output>
            Source v4 · Reader {'AB'[p.reader]} →{' '}
            {draft.map((n) => controls[n]).join(' → ') || 'No requests'}
          </output>
          <div className="roots pipe-controls">
            {controls.map((s, i) => (
              <button
                key={i}
                data-cache={i}
                disabled={draft.length === 3}
                onClick={() => edit([...draft, i])}
              >
                {s}
              </button>
            ))}
          </div>
        </>
      );
    }
    case 'seating':
      return (
        <>
          <p>
            Run the same case twice in each row. Reverse the speaking order on the right. Watch
            which verdict follows the first speaker.
          </p>
          {[0, 2].map((start) => (
            <div key={start}>
              <strong>{start ? 'Control · ruling holds' : 'Order effect · ruling flips'}</strong>
              <div className="tent-pair hearings">
                {[start, start + 1].map((i) => {
                  const { first, last, winner } = hearingAt(p, d[i]);
                  return (
                    <div key={i}>
                      <button data-case={i} onClick={() => set(i, (d[i] + 2) % 6)}>
                        Next case · {Math.floor(d[i] / 2) + 1}
                      </button>
                      <button data-seat={i} onClick={() => set(i, d[i] ^ 1)}>
                        {first} ⇄ {last}
                      </button>
                      <output>Wins · {winner}</output>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </>
      );
    case 'silence': {
      const left = residue(p, d);
      return (
        <>
          <p>
            Reduce the four amber bars to zero. A bar below the line means you removed too much.
            Mint bars carry new callers.
          </p>
          <svg viewBox="0 0 300 135" role="img" aria-label={'Remaining beats ' + left.join(', ')}>
            <path d="M2 62H298" stroke="#dcbe8e" />
            {left.map((n, i) => (
              <g key={i} transform={'translate(' + (25 + 50 * i) + ' 62)'}>
                <rect
                  x="-15"
                  y={Math.min(-n * 10, 0)}
                  width="30"
                  height={Math.abs(n) * 10}
                  fill={i === 2 || i === 5 ? '#8fdac4' : '#eebb6f'}
                />
                <text textAnchor="middle" fill="#fff3c9" y={n > 0 ? -n * 10 - 5 : 19 - n * 10}>
                  {n}
                </text>
              </g>
            ))}
          </svg>
          <div>
            {p.tracks.map((t, i) =>
              knob(
                i,
                ['Ash copy', 'Choir', 'Practice'][i] +
                  ' · beats ' +
                  t.flatMap((n, j) => (n ? [j + 1] : [])).join(' + '),
                3,
              ),
            )}
          </div>
        </>
      );
    }
    case 'canal': {
      function swap(i: number, j: number) {
        const next = [...d];
        [next[i], next[j]] = [next[j], next[i]];
        edit(next);
        pick(undefined);
      }
      return (
        <>
          <p>
            Swap two gates by tapping them or drag one onto another. The ferry travels as far as the
            open locks allow.
          </p>
          <div className="charter-locks">
            {d.map((id, i) => {
              const open = d
                .slice(0, i + 1)
                .every((n, j) => p.locks[n][0] === (j ? p.locks[d[j - 1]][1] : 'Boat'));
              return (
                <button
                  key={id}
                  data-gate={i}
                  aria-pressed={picked === i}
                  draggable
                  onDragStart={(e) => {
                    pick(i);
                    e.dataTransfer.setData('application/x-lock', String(i));
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (picked !== undefined) swap(picked, i);
                  }}
                  onDragEnd={() => pick(undefined)}
                  onClick={() => (picked === undefined ? pick(i) : swap(picked, i))}
                >
                  <b>{open ? '≈' : '×'}</b>
                  <span>{p.locks[id][0]}</span> → <span>{p.locks[id][1]}</span>
                </button>
              );
            })}
          </div>
        </>
      );
    }
    case 'patrol': {
      const camps = [0, 2].map((i) => (d[i] < 0 ? -10 : d[i] + 4 * d[i + 1]));
      return (
        <>
          <p>
            Place two tents on open ground. Each hears the four neighboring squares, never
            diagonals. Select a tent to move it.
          </p>
          <div className="tent-pair">
            {camps.map((v, i) => (
              <button key={i} aria-pressed={active === i} onClick={() => select(i)}>
                Tent {i + 1} · {v < 0 ? 'Pack' : address(v)}
              </button>
            ))}
          </div>
          <div className="patrol-field">
            {cells.map((v) => {
              const village = p.names[p.villages.indexOf(v)],
                heard = blanket(camps, v);
              return (
                <button
                  key={v}
                  data-camp={v}
                  disabled={!!village || camps.includes(v)}
                  aria-label={address(v) + ' ' + (village ?? 'ground')}
                  data-heard={heard}
                  onClick={() => {
                    const next = [...d];
                    next.splice(active * 2, 2, v % 4, Math.floor(v / 4));
                    edit(next);
                    select(1 - active);
                  }}
                >
                  {village
                    ? (heard ? '✓ ' : '') + village
                    : camps.includes(v)
                      ? '△ ' + (1 + camps.indexOf(v))
                      : address(v)}
                </button>
              );
            })}
          </div>
        </>
      );
    }
    case 'blind':
      return (
        <>
          <p>
            Splice two windows from the six voices. Train on at least two different voices starting
            at 1. Test on at least two distinct voices heard neither in training nor rehearsal.
            Rehearsed · {p.seen.join(', ')}
          </p>
          <div className="blind-tape">
            {p.roll.map((s, i) => {
              const train = i <= d[0],
                test = i >= d[1] && i <= d[2];
              const conflict =
                test &&
                (train ||
                  p.seen.includes(s) ||
                  p.roll.slice(0, d[0] + 1).includes(s) ||
                  p.roll.slice(d[1], i).includes(s));
              return (
                <div key={i} data-conflict={conflict}>
                  <small>{i + 1}</small>
                  <strong>{s}</strong>
                  {conflict ? 'Echo' : train ? 'Train' : test ? 'Test' : 'Seal'}
                </div>
              );
            })}
          </div>
          <div>{['Train through', 'Start test', 'End test'].map((s, i) => knob(i, s, 5, 1))}</div>
        </>
      );
    case 'parallax':
      return (
        <>
          <p>
            Change the scene with the controls below each window. Watch what the oracle reports.
          </p>
          <div className="tent-pair">
            {[0, 3].map((i) => (
              <div key={i}>
                <svg viewBox="0 0 180 128" aria-hidden="true">
                  <g transform={d[i] ? 'translate(180 0) scale(-1 1)' : ''}>
                    <path fill="#283341" d="M0 0H180V128H0Z" />
                    <circle fill="#f3d996" cx="139" cy="27" r="13" />
                    <path fill="#42565c" d="M0 70L56 2L121 72L160 45L180 69V91H0Z" />
                    <path fill="#57828a" d="M0 80H180V128H0Z" />
                    <path fill="#242425" d="M0 57L114 101L0 123Z" />
                    <path stroke="#e8c486" strokeWidth="3" d="M35 90V23" />
                    <path fill={d[i + 1] ? '#75c6ff' : '#fe776a'} d="M37 24L116 39L37 54Z" />
                  </g>
                </svg>
                {[
                  ['West', 'East'],
                  ['Red', 'Blue'],
                  ['Bank?', 'Safe?'],
                ].map((labels, j) => (
                  <button data-toggle={i + j} key={j} onClick={() => set(i + j, 1 - d[i + j])}>
                    ↻ {labels[d[i + j]]}
                  </button>
                ))}
                <output>Oracle · {d[i + 2] ? 'Wait' : d[i] ? 'East' : 'West'}</output>
              </div>
            ))}
          </div>
        </>
      );
    case 'passage': {
      const times = p.bells.map((n, i) => n + d[i % 2] - 2);
      const x = 42 + 316 * Math.max(0, Math.min(1, (scrub - d[2]) / Math.max(1, d[3] - d[2])));
      return (
        <>
          <p>
            The sixth bell sounded at both piers together. Correct their clocks, then place the
            start and end of the crossing. Scrub through the route to check the timing.
          </p>
          <svg viewBox="0 0 400 148" aria-hidden="true">
            <Valley />
            <Skiff x={x} y={112} />
          </svg>
          <label className="case-knob">
            Replay · bell {6 + scrub} ·{' '}
            {scrub < d[2] ? 'Moored' : scrub >= d[3] ? 'Landed' : 'Under way'}
            <input
              type="range"
              min={0}
              max={5}
              value={scrub}
              onChange={(e) => seek(Number(e.target.value))}
            />
          </label>
          <div className="tent-pair">
            {['Dock', 'Quay'].map((place, i) => (
              <div key={place}>
                <strong>{place}</strong>
                <p>
                  Sixth bell · {times[i]}
                  <br />
                  {i ? 'Mara ashore' : 'Boat 7 left'} · {times[i + 2]}
                </p>
                {knob(i, place + ' offset', 4, -2)}
                {knob(i + 2, i ? 'Arrival' : 'Departure', 5, 6)}
              </div>
            ))}
          </div>
        </>
      );
    }
    case 'lineage':
      return (
        <>
          <p>
            Choose an original witness. Touch every account that started with them. A secondhand
            copy never adds a vote.
          </p>
          <div className="roots">
            {p.sources.map((s, i) => (
              <button key={i} data-source={i} aria-pressed={active === i} onClick={() => select(i)}>
                {s} · {d.filter((n) => n === i).length}
              </button>
            ))}
          </div>
          <div className="family-tree">
            {p.stories.map((name, i) => (
              <button
                key={i}
                data-leaf={i}
                data-parent={d[i]}
                onClick={() => set(i, d[i] === active ? -1 : active)}
              >
                {name}
                <strong>← {p.sources[d[i]] ?? '?'}</strong>
              </button>
            ))}
          </div>
        </>
      );
    case 'overlay':
      return (
        <>
          <p>
            Align old brass marks with the mint outlines. Slide across an edge to wrap around. The
            tower is a triangle, the pier a square and the mill a circle.
          </p>
          <svg
            viewBox="0 0 216 216"
            className="survey-glass"
            role="img"
            aria-label={p.old
              .map(
                (v, i) =>
                  ['Tower', 'Pier', 'Mill'][i] +
                  ' ' +
                  address(register(v, d)) +
                  ' to ' +
                  address(p.survey[i]),
              )
              .join(', ')}
          >
            {cells.map((v) => (
              <rect
                key={v}
                x={(v % 4) * 54 + 2}
                y={Math.floor(v / 4) * 54 + 2}
                width="50"
                height="50"
                fill="#243736"
                stroke="#62817b"
              />
            ))}
            {[p.survey, p.old.map((v) => register(v, d))].map((points, k) => (
              <g
                key={k}
                stroke={k ? '#ffcd81' : '#9ef2ce'}
                strokeWidth={3}
                fill={k ? '#e1ba76' : 'none'}
              >
                {points.map((v, i) => (
                  <g
                    key={i}
                    transform={
                      'translate(' +
                      ((v % 4) * 54 + 27) +
                      ' ' +
                      (Math.floor(v / 4) * 54 + 27) +
                      ') scale(' +
                      (k ? 0.57 : 1) +
                      ')'
                    }
                  >
                    {i === 0 ? (
                      <path d="M0 -19L18 15H-18Z" />
                    ) : i === 1 ? (
                      <rect x="-16" y="-16" width="32" height="32" />
                    ) : (
                      <circle r="17" />
                    )}
                  </g>
                ))}
              </g>
            ))}
          </svg>
          <div className="roots">
            {['Rotate ↻', 'East →', 'South ↓'].map((name, i) => (
              <button key={i} data-nudge={i} onClick={() => set(i, (d[i] + 1) % 4)}>
                {name}
              </button>
            ))}
          </div>
          {knob(3, 'Charter', 3, 1)}
        </>
      );
    case 'appeal': {
      const free = p.staff - d.reduce((a, b) => a + b, 0);
      return (
        <>
          <output>{free} reviewers free · arrows mark the old scores</output>
          {appeal(p, d).map((score, i) => (
            <div className="review-funds" key={i}>
              <strong>
                {['Upper', 'Greywake', 'Quay'][i]} · {score}% / {p.before[i]}% · +{p.gain[i]} per
                reviewer
              </strong>
              <div>
                <i style={{ width: score + '%' }} />
                <b style={{ left: p.before[i] + '%' }}>▼</b>
              </div>
              <button
                aria-label={'Remove reviewer ' + (i + 1)}
                disabled={!d[i]}
                onClick={() => set(i, d[i] - 1)}
              >
                −
              </button>
              <span>{d[i]}</span>
              <button
                aria-label={'Assign reviewer ' + (i + 1)}
                data-fund={i}
                disabled={!free}
                onClick={() => set(i, d[i] + 1)}
              >
                +
              </button>
            </div>
          ))}
        </>
      );
    }
    default:
      return <CraftBench p={p} draft={draft} edit={edit} />;
  }
}
