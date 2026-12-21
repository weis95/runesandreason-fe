import { useState } from 'react';
import './seal-register.css';

const imprints = ['11010100', '01100110', '10011100'];
const originals = ['11010100', '01101110', '10011100'];
const notches = [
  'North',
  'North-east',
  'East',
  'South-east',
  'South',
  'South-west',
  'West',
  'North-west',
];

export function SealRegister({ page }: { page: number }) {
  const [angle, turn] = useState(0);
  const offset = (angle + [2, 6, 4][page]) % 8;
  const seal = imprints[page];
  const register = originals[page];
  const misses = notches.filter((_, i) => seal[(i + 8 - offset) % 8] !== register[i]);
  return (
    <div className="under-light">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="77" fill="#141f26" stroke="#ad8c5f" />
        <circle
          cx="80"
          cy="80"
          r="67"
          fill="#632922"
          stroke="#d57e53"
          strokeWidth="3"
          strokeDasharray="1 3"
        />
        <circle cx="80" cy="80" r="35" fill="#782f23" stroke="#e0a267" />
        {notches.map((_, i) => (
          <g key={i} transform={'rotate(' + i * 45 + ' 80 80)'}>
            <circle
              cx="80"
              cy="24"
              r="8"
              fill={register[i] === '1' ? '#ffde98' : '#301e21'}
              stroke="#e4b976"
            />
            {seal[(i + 8 - offset) % 8] === '1' && <path d="M75 41L80 34L85 41Z" fill="#9fedda" />}
          </g>
        ))}
        <path d="M80 10l-6 -7h12Z" fill="#ffe195" />
        <path d="M80 47l-6 10h12Z" fill="#9fedda" transform={'rotate(' + offset * 45 + ' 80 80)'} />
        <path
          fill="none"
          stroke="#e7b578"
          strokeWidth="3"
          d={
            [
              'M56 80Q80 52 104 80Q80 108 56 80ZM80 73a7 7 0 1 1-1 0',
              'M62 95V75L80 60L98 75V95ZM75 95V80H85V95',
              'M57 83H103L94 93H66ZM80 83V60L97 77H80',
            ][page]
          }
        />
      </svg>
      <div>
        <p>
          Turn the inner seal until its arrow points up. Each mint tooth should face a gold stud.
        </p>
        <button onClick={() => turn((angle + 2) % 8)}>Turn seal ↻</button>
        <output>
          {offset
            ? 'Arrow · ' + notches[offset]
            : misses.length
              ? 'Missing tooth · ' + misses.join(', ')
              : 'Every tooth matches the register.'}
        </output>
      </div>
    </div>
  );
}
