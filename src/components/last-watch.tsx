import { ring, type Chimes } from '@/lib/chimes';
import { useState } from 'react';
import './last-watch.css';
import { Skiff, Valley } from './river-art';

type Station = { moves: number[]; edit: (m: number[]) => void };
const drums = [
  [
    { label: 'Dock', id: 0 },
    { label: 'Hill', id: 3 },
  ],
  [
    { label: 'Full', id: 1 },
    { label: 'Flash', id: 5 },
  ],
  [
    { label: 'West', id: 4 },
    { label: 'East', id: 2 },
  ],
  [
    { label: 'Hill', id: 3 },
    { label: 'Dock', id: 0 },
  ],
];
const names = ['Watch', 'Code', 'Pier', 'Echo'];

export function SignalDrums({ moves, edit }: Station) {
  const setting = drums.map((pair, i) => Number(moves[i] === pair[1].id));
  const labels = drums.map((pair, i) => pair[setting[i]].label);
  function crank(i: number) {
    edit(drums.map((pair, j) => pair[j < i ? setting[j] : 1 - setting[j]].id));
  }
  return (
    <div className="last-watch">
      <p>
        Set the watch, code, pier and echo. Each crank flips its drum and every drum to its right.
        Turn at least once to raise the lamp. The returning echo must reach the other watch.
      </p>
      <svg aria-hidden="true" viewBox="0 0 360 112">
        <path d="M10 58H350" stroke="#997d51" strokeWidth="8" />
        {labels.map((label, i) => (
          <g key={i} transform={'translate(' + (45 + 90 * i) + ' 57)'}>
            <rect x="-36" y="-49" width="72" height="98" rx="8" fill="#211914cc" stroke="#ad8751" />
            <g
              className="lamp-drum"
              style={{ transform: 'rotate(' + (setting[i] ? 180 : 0) + 'deg)' }}
            >
              <image href="/art/river/dial.webp" x="-35" y="-35" width="70" height="70" />
              <path d="M-23 0A23 23 0 0 1 23 0" fill={moves.length ? '#ffd790' : '#8c7865'} />
              <circle cy="-40" r="4" fill="#f3d9a0" />
            </g>
            <rect x="-32" y="-13" width="64" height="26" rx="2" fill="#191c1e" stroke="#a78b63" />
            <text fill="#fff3cd" textAnchor="middle" y="6" fontSize="18">
              {label}
            </text>
          </g>
        ))}
      </svg>
      <div className="cranks">
        {names.map((name, i) => (
          <button key={i} aria-label={'Turn ' + name + ' · ' + labels[i]} onClick={() => crank(i)}>
            ↻ {name}
          </button>
        ))}
      </div>
      <output>
        {moves.length
          ? labels.join(' → ') +
            (moves[0] === moves[3] ? ' · Echo loops back on itself' : ' · Both watches lit')
          : 'Lamp lowered'}
      </output>
    </div>
  );
}

export function ThrowLine({ bank, moves, edit }: Station & { bank: string }) {
  const [witness = -1, sight = -1, aim = -1] = moves;
  const known = witness >= 0 && sight >= 0;
  function aimFrom(w: number, s: number) {
    edit([w, s, w >= 0 && s >= 0 && aim < 0 ? 2 : aim]);
  }
  const drift = Number(witness === 0) - Number(sight === 5);
  const target = bank === 'east' ? 4 : 1;
  const landing = aim + drift;
  const xpos = (v: number) => 75 + 50 * v;
  const start = witness === 0 ? 322 : 78;
  const hit = known && aim >= 0 && landing === target;
  const origin = 'M' + start + ' 149';
  return (
    <div className="last-watch">
      <svg viewBox="0 0 400 180" aria-hidden="true">
        <Valley night height={180} shaded />
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i}>
            <path d={'M' + xpos(i) + ' 81v31'} stroke="#fbebbf" strokeDasharray="3 4" />
            <text x={xpos(i)} y="72" textAnchor="middle" fill="#fff3cf" fontSize="16">
              {i + 1}
            </text>
          </g>
        ))}
        <Skiff x={xpos(target)} y={107} scale={1.3} />
        {witness >= 0 && <circle cx={start} cy="149" r="6" fill="#ebcb8c" />}
        {known && aim >= 0 && (
          <>
            <path d={origin + ' L' + xpos(aim) + ' 100'} stroke="#fff4e3" strokeDasharray="3 6" />
            <path
              d={origin + ' Q' + xpos(aim) + ' 12 ' + xpos(landing) + ' 100'}
              fill="none"
              stroke="#fdd794"
              strokeWidth="3"
            />
            <ellipse
              cx={xpos(landing)}
              cy="102"
              rx="22"
              ry="9"
              stroke={hit ? '#9ffbd4' : '#ffc398'}
              strokeWidth="4"
              fill="none"
            />
          </>
        )}
      </svg>
      <p>
        Pick one witness and one sighting from the account above. Slide your aim to allow for the
        current. The dotted line shows your aim and the rope shows where it lands.
      </p>
      <div className="watch-pair">
        <button aria-pressed={witness === 0} onClick={() => aimFrom(0, sight)}>
          School · Senn
        </button>
        <button aria-pressed={witness === 3} onClick={() => aimFrom(3, sight)}>
          Mill · Mara
        </button>
        <button aria-pressed={sight === 2} onClick={() => aimFrom(witness, 2)}>
          Judge · court
        </button>
        <button aria-pressed={sight === 5} onClick={() => aimFrom(witness, 5)}>
          Family · bend
        </button>
      </div>
      <label>
        Cast towards post {aim < 0 ? '—' : aim + 1}
        <input
          aria-label="Rope aim"
          type="range"
          min={0}
          max={5}
          value={aim < 0 ? 2 : aim}
          disabled={!known}
          onChange={(e) => edit([witness, sight, Number(e.target.value)])}
        />
      </label>
      <output>
        {known
          ? 'Skiff at ' +
            (target + 1) +
            ' · ' +
            (drift === 0
              ? 'Still water'
              : drift > 0
                ? 'Drifts one post east'
                : 'Drifts one post west') +
            (aim < 0
              ? ' · Adjust your aim'
              : hit
                ? ' · Rope over bow'
                : ' · Falls ' + (landing < target ? 'west' : 'east') + ' of bow')
          : 'Choose a witness and a bearing to measure the current.'}
      </output>
    </div>
  );
}

export function LandingBook({ receipts, moves, edit }: Station & { receipts: [string, string][] }) {
  const [active, select] = useState(0);
  function stamp(i: number) {
    const next = moves.filter((v) => v !== i);
    if (next.length === moves.length && next.length < 2) next.push(i);
    edit(next);
  }
  return (
    <div className="last-watch">
      <div className="return-slips">
        {receipts.map(([place, note], i) => (
          <button key={i} aria-label={place} aria-pressed={active === i} onClick={() => select(i)}>
            {place}
            <small>
              {note.split(' · ')[0]} {moves.includes(i) ? '✓' : ''}
            </small>
          </button>
        ))}
      </div>
      <div className="return-ink" aria-live="polite">
        {receipts[active][1]}
      </div>
      <button
        disabled={moves.length === 2 && !moves.includes(active)}
        onClick={() => stamp(active)}
      >
        {moves.includes(active) ? 'Lift seal' : 'Witness this return'}
      </button>
      <div className="watch-pair">
        {[0, 1].map((i) => (
          <button key={i} disabled={moves[i] === undefined} onClick={() => stamp(moves[i])}>
            {moves[i] === undefined ? 'Empty seal' : '× ' + receipts[moves[i]][0]}
          </button>
        ))}
      </div>
    </div>
  );
}

export function BellTower({ field, moves, edit }: Station & { field: Chimes }) {
  const heard = ring(field.echo, moves);
  const echo = moves.at(-1) ?? field.echo;
  return (
    <div className="last-watch">
      <p>
        Match all four numbers. Add your strike to the echo. If the total reaches four, subtract
        four. Rest adds zero. Your strike becomes the next echo, even after a rest.
      </p>
      <div className="chime-call">
        {field.call.map((note, i) => (
          <div key={i} data-hit={heard[i] === note}>
            {['Watch', 'Code', 'Pier', 'Hush'][i]}
            <b>{note}</b>
            <span>
              {heard[i] === undefined ? '–' : (heard[i] === note ? '✓ ' : '× ') + heard[i]}
            </span>
          </div>
        ))}
      </div>
      <output aria-live="polite">
        {moves.length < 4
          ? 'Echo ' + echo + ' · need ' + field.call[moves.length]
          : heard.every((n, i) => n === field.call[i])
            ? 'Quiet. The landing answers.'
            : 'A note is off. Lift the last strike to try again.'}
      </output>
      <div className="cranks">
        {[0, 1, 2, 3].map((n) => (
          <button
            key={n}
            data-strike={n}
            disabled={moves.length === 4}
            onClick={() => edit([...moves, n])}
          >
            <svg aria-hidden="true" viewBox="0 0 70 70">
              <g
                fill={moves.at(-1) === n ? '#9ae0cf' : '#ecc583'}
                transform={'translate(35 37) scale(' + (0.72 + n * 0.09) + ')'}
              >
                <image href="/art/river/bell.webp" x="-34" y="-34" width="68" height="68" />
                <circle r="12" cy="1" stroke="#6b4c23" />
                <text fill="#1b2b31" textAnchor="middle" y="9" fontSize="24">
                  {n}
                </text>
              </g>
            </svg>
            {n ? 'Strike ' + n : 'Rest'}
          </button>
        ))}
      </div>
      <button disabled={!moves.length} onClick={() => edit(moves.slice(0, -1))}>
        Lift last strike
      </button>
    </div>
  );
}
