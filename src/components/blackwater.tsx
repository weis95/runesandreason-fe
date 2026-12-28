import { shuffle, type TrialProps } from '@/lib/atlas';
import { useState } from 'react';
import { Lantern } from './river-art';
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
  // The paths meet the two piers on the chart. A failed crossing runs
  // aground on the lighthouse island instead of stopping in open water.
  const course = (upper: boolean, grounded = false) => {
    const y = upper ? (grounded ? 58 : 33) : grounded ? 133 : 167;
    return `M127 100 C193 100 199 ${y} 300 ${y} S407 100 473 100`;
  };
  const route = course(north, crash);
  return (
    <div className="blackwater">
      <svg viewBox="0 0 600 200" aria-hidden="true">
        <image width="600" height="200" href="/art/river/blackwater.webp" />
        <g fill="none" strokeLinecap="round">
          <path
            d={course(!north)}
            stroke="#d3e2d9"
            strokeDasharray="1 9"
            opacity=".58"
            strokeWidth="1.75"
          />
          <path d={route} stroke="#060d11" opacity=".68" strokeWidth="3.8" />
          <path
            className="ferry-current"
            d={route}
            stroke={crash ? '#ff9467' : '#f8d69c'}
            strokeDasharray="5 6"
            strokeWidth="2"
          />
        </g>
        <circle className="deck-light" cx="304" cy="72" r="5" fill="#ffda8b" />
        <g
          className="skiff"
          style={{
            offsetPath: 'path("' + route + '")',
            offsetDistance: crash ? '50%' : landed ? '100%' : distance + '%',
            // The boat is drawn around (0, 0), not the centre of the SVG viewport.
            offsetAnchor: '0px 0px',
          }}
        >
          <ellipse rx="25" ry="9" stroke="#bbdcdc" strokeWidth=".7" fill="#0b181e" opacity=".6" />
          <image href="/art/river/ferry.webp" x="-26" y="-9" width="52" height="18" />
          {crash && (
            <circle className="reef-impact" r="26" fill="none" stroke="#ff9764" strokeWidth="1.6" />
          )}
        </g>
        {[total - safe, safe].map((count, side) => (
          <g key={side} transform={`translate(${side ? 548 : 52} 100)`}>
            {Array.from({ length: count }, (_, i) => (
              <Lantern key={i} x={((i % 3) - 1) * 17} y={i < 3 ? -25 : 24} scale={0.79} />
            ))}
          </g>
        ))}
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

export function Ferry({ renderHelp, finish, onMistake, onSound, runes = [], attempt }: TrialProps) {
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
          ? 'The East Watch wrote that report for a different tide. Compare the tide beside the arrow with the one above the list.'
          : 'The arrow points to the Prior’s report. Which ward would let only reports from the East Watch through?',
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
      {renderHelp?.(schedule[n])}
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
              <Lantern x={18} y={19} scale={1.16} lit={saved > i} />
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
              : 'You used too many seats for wards. Rewind to a crossing where you can turn one off without changing the report the arrow points to.'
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
