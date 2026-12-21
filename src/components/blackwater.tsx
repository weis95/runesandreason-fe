import { shuffle, type TrialProps } from '@/lib/atlas';
import { useState } from 'react';
import { Sigil } from './sigil';

const routes = ['North', 'South'];
const crossings = [
  { tide: 'Low', safe: 1, order: [1, 0, 2] },
  { tide: 'High', safe: 0, order: [2, 1, 0] },
  { tide: 'Rising', safe: 1, order: [0, 2, 1] },
];

function seats(mask: number) {
  return 3 - Number(!!(mask & 1)) - Number(!!(mask & 2));
}

export function River({
  north,
  landed,
  crash,
  distance = 0,
  saved,
}: {
  north: boolean;
  landed: boolean;
  crash: boolean;
  distance?: number;
  saved?: number;
}) {
  const total = saved === undefined ? 1 : 6;
  const safe = saved ?? Number(landed);
  const route = north
    ? 'M89 83 C170 83 175 28 300 28 S430 83 511 83'
    : 'M89 83 C170 83 175 138 300 138 S430 83 511 83';
  return (
    <div className="blackwater">
      <svg viewBox="0 0 600 166" aria-hidden="true">
        <defs>
          <linearGradient id="river-water" x2=".8" y2="1">
            <stop stopColor="#132429" />
            <stop offset=".48" stopColor="#25444a" />
            <stop offset="1" stopColor="#0d1d23" />
          </linearGradient>
          <linearGradient id="river-stone" x2=".8" y2="1">
            <stop stopColor="#4d5852" />
            <stop offset=".48" stopColor="#273533" />
            <stop offset="1" stopColor="#0d171c" />
          </linearGradient>
          <radialGradient id="lamp">
            <stop stopColor="#ffde8d" />
            <stop offset="1" stopColor="#ffad38" stopOpacity="0" />
          </radialGradient>
          <pattern id="river-foam" width="70" height="28" patternUnits="userSpaceOnUse">
            <path
              d="M2 5q6 2 14 0m4 0h3m8 16q9 -2 17 0m7 -11h7M6 25h5"
              stroke="#92bbba"
              fill="none"
              strokeOpacity=".24"
            />
          </pattern>
          <g id="river-pine">
            <path d="M0 -26l-5 12h2l-5 9h3l-5 6H9L5 -6h3l-5 -9h2Z" fill="#101c1d" />
            <path d="M0 -24l-4 10h2l-4 8h2" stroke="#849181" opacity=".55" fill="none" />
          </g>
          <g id="river-torch">
            <circle r="13" fill="url(#lamp)" />
            <path d="M-1.6 2Q-4 -1 0 -6Q4 0 1.6 2Z" fill="#ffe2a1" />
          </g>
        </defs>
        <rect width="600" height="166" fill="url(#river-water)" />
        <rect width="600" height="166" fill="url(#river-foam)" />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? 'translate(600 0) scale(-1 1)' : undefined}>
            <path
              d="M0 0H63l-6 28 -12 7 11 14 -6 18 10 16 -9 19 -16 8 10 13 -4 20 15 34H0Z"
              fill="url(#river-stone)"
              stroke="#6b857d"
            />
            {Array.from({ length: 14 }, (_, k) => (
              <use
                key={k}
                href="#river-pine"
                x={5 + ((k * 29 + side * 7) % 41)}
                y={k < 9 ? (k * 17) % 47 : 145 + (((k + side) * 23) % 38)}
              />
            ))}
            <path d="M0 83H72" stroke="#b8996f" strokeWidth="10" strokeDasharray="4 1" />
            <path d="M0 78H72 M0 88H72" stroke="#6a5540" strokeWidth="2" />
            <use href="#river-torch" x="68" y="74" />
            {Array.from({ length: side ? safe : total - safe }, (_, i) => (
              <g
                key={i}
                transform={'translate(' + (10 + (i % 3) * 12) + ' ' + (i < 3 ? 72 : 105) + ')'}
              >
                {side === 1 && <circle cy="-4" r="13" fill="url(#lamp)" />}
                <path d="M-4 0L-3 -8Q0 -14 3 -8L4 0Z" fill="#dfc591" stroke="#1b2525" />
                <circle cy="-7" r="1.6" fill="#302b24" />
              </g>
            ))}
          </g>
        ))}
        <g transform="translate(300 91)">
          <path
            d="M-45 8L-26 -13L2 -18L28 -14L47 10L32 20L-9 27L-42 17Z"
            fill="none"
            stroke="#abcac144"
          />
          <path
            d="M-40 8L-21 -10L4 -17L26 -9L41 9L26 18L-9 22L-36 14Z"
            fill="url(#river-stone)"
            stroke="#94a391"
          />
          <use href="#river-pine" x="-14" y="5" />
          <use href="#river-pine" x="19" y="6" />
          <path d="M-8 9L-6 -20H7L10 9Z" fill="#122125" stroke="#859389" />
          <path d="M-6 -19V-28H7V-19ZM-10 -28L0 -41L11 -28Z" fill="#111e20" stroke="#839189" />
          <path d="M0 -38V-46L10 -43L0 -42" stroke="#c6a168" fill="#c6a168" />
          <use href="#river-torch" y="-22" />
        </g>
        <g fill="none" strokeDasharray="3 6" strokeLinecap="round">
          <path
            d="M89 83 C170 83 175 28 300 28 S430 83 511 83 M89 83 C170 83 175 138 300 138 S430 83 511 83"
            stroke="#92b9b8"
            opacity=".5"
          />
          <path d={route} stroke={crash ? '#f78760' : '#f1cb89'} strokeWidth="2" />
        </g>
        <g
          className="skiff"
          style={{
            offsetPath: 'path("' + route + '")',
            offsetDistance: crash ? '50%' : landed ? '100%' : distance + '%',
          }}
        >
          <path
            d="M-15 -4Q-4 -9 14 0Q-4 9 -15 4Z"
            fill="#2c1f17"
            stroke="#f3cb86"
            strokeWidth="1.5"
          />
          <path d="M-10 -8L-4 8M-10 8L-4 -8" stroke="#f1d8a8" />
          <use href="#river-torch" x="8" />
        </g>
      </svg>
      {saved === undefined ? (
        <strong>
          {crash
            ? 'Grounded on the reef'
            : landed
              ? 'Across safely'
              : distance
                ? 'Following the signal'
                : 'At the dock'}
        </strong>
      ) : (
        <>
          <span>North</span>
          <span>South</span>
          <strong>{6 - saved} waiting</strong>
          <strong>{saved} safe</strong>
        </>
      )}
    </div>
  );
}

export function Ferry({ finish, onMistake, onSound, runes = [], attempt }: TrialProps) {
  const [schedule] = useState(() => (attempt ? shuffle([0, 1, 2]) : [0, 1, 2]));
  const [mask, setMask] = useState(0);
  const [log, setLog] = useState<number[]>([]);
  const [result, setResult] = useState<'ready' | 'landed' | 'reef'>('ready');
  const landed = result === 'landed',
    crash = result === 'reef';
  const n = log.length - Number(landed);
  const wave = crossings[schedule[n]];
  const saved = log.reduce((total, x) => total + seats(x), 0);
  const first = wave.order.find((i) => !(mask & i))!;
  const route = first ? 1 - wave.safe : wave.safe;
  const full = log.length === 3;
  function cross() {
    if (first) {
      setResult('reef');
      onMistake?.(
        first === 1
          ? 'The reef moved with the tide. Check when the Watch wrote that report.'
          : 'The Prior sent the boat into the reef. Check who wrote the first report.',
      );
    } else {
      setResult('landed');
      setLog([...log, mask]);
      onSound?.('seal');
    }
  }
  function rewind() {
    setMask(log.at(-1) ?? 0);
    setLog(log.slice(0, -1));
    setResult('ready');
  }
  return (
    <>
      <River north={route === 0} landed={landed} crash={crash} saved={saved} />
      {landed && (
        <p className="wire">
          {
            [
              '“The lookout is still on the ridge.”',
              '“All seven bells rang. Why is that light still burning?”',
              '“Mara, it was Senn who saw it first. Ask him about the old village.”',
            ][n]
          }
        </p>
      )}
      <div className="passengers" aria-label="Passengers ashore">
        {['Iris', 'Ren', 'Asha', 'Orren', 'Senn', 'Seat six'].map((name, i) => (
          <span key={name} data-safe={saved > i}>
            <svg viewBox="0 0 36 38" aria-hidden="true">
              <circle cx="18" cy="10" r="6" fill="currentColor" />
              <path d="M6 34L10 21Q18 14 26 21L31 34Z" fill="currentColor" />
            </svg>
            {name}
          </span>
        ))}
      </div>
      <div className="ferry-deck">
        <div>
          <h4>
            Bell {n + 1} of 3 · {wave.tide} tide
          </h4>
          {wave.order.map((flag) => (
            <div
              key={flag}
              className={
                'report-row' + (mask & flag ? ' blocked' : first === flag ? ' active' : '')
              }
            >
              <span>{mask & flag ? '×' : first === flag ? '➜' : ''}</span>
              <span>{flag === 2 ? 'The Prior' : 'East Watch'}</span>
              <span>{flag === 1 ? crossings[schedule[(n + 2) % 3]].tide : wave.tide}</span>
              <span>{routes[flag ? 1 - wave.safe : wave.safe]}</span>
            </div>
          ))}
        </div>
        <div>
          <h4>Ward runes</h4>
          <div className="relics">
            {['Current tide only', 'East Watch only'].map((label, i) => (
              <button
                key={i}
                disabled={landed}
                aria-pressed={!!(mask & (1 << i))}
                onClick={() => {
                  setResult('ready');
                  setMask(mask ^ (1 << i));
                }}
              >
                <Sigil name={i ? 'lock' : 'clock'} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p role="status">
        {crash
          ? 'The ferry struck the reef. Adjust the wards and ring again.'
          : full
            ? saved === 6
              ? 'All six made it home. The abbey lights its fires.'
              : 'Too few seats. Leave off a ward when the first report is already sound.'
            : landed
              ? saved + ' safe. The next tide is turning.'
              : routes[route] +
                ' passage · ' +
                seats(mask) +
                ' aboard' +
                (runes.includes(4) && first ? ' · Doubt senses the reef.' : '')}
      </p>
      <div className="encounter-controls">
        {log.length > 0 && (landed || runes.includes(2)) && (
          <button className="encounter-utility" onClick={rewind}>
            {landed ? 'Rewind crossing' : 'Echo · Undo crossing'}
          </button>
        )}
        {full ? (
          saved === 6 ? (
            <button
              className="gold"
              onClick={() => finish(crossings.map((_, tide) => log[schedule.indexOf(tide)]))}
            >
              Land the pilgrims
            </button>
          ) : (
            <button
              className="gold"
              onClick={() => {
                setLog([]);
                setMask(0);
                setResult('ready');
              }}
            >
              Restart voyage
            </button>
          )
        ) : landed ? (
          <button className="gold" onClick={() => setResult('ready')}>
            Next crossing
          </button>
        ) : (
          <button className="gold" onClick={cross}>
            Ring the bell
          </button>
        )}
      </div>
    </>
  );
}
