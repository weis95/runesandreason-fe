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

type SealProps = {
  page: number;
  turns: number;
  onTurn: () => void;
  checked: boolean;
  onCheck: () => void;
  duty: string;
};

export function SealRegister({ page, turns, onTurn, checked, onCheck, duty }: SealProps) {
  const rotation = turns * 2 + [2, 6, 4][page];
  const offset = rotation % 8;
  const seal = imprints[page];
  const register = originals[page];
  const misses = notches.filter((_, i) => seal[(i + 8 - offset) % 8] !== register[i]);
  return (
    <div className="under-light">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <image href="/art/river/dial.webp" width="160" height="160" />
        <circle cx="80" cy="80" r="44" fill="#551e18aa" stroke="#ad8c5f" />
        <circle cx="80" cy="80" r="35" fill="#321b19aa" stroke="#c58d56" />
        {notches.map((_, i) => (
          <g key={i} transform={'rotate(' + i * 45 + ' 80 80)'}>
            <circle
              cx="80"
              cy="24"
              r="8"
              fill={register[i] === '1' ? '#ffde98' : '#301e21'}
              stroke="#e4b976"
            />
            {register[i] === '1' && <circle cx="78" cy="22" r="3" fill="#fff3cd" />}
          </g>
        ))}
        {offset === 0 &&
          notches.map((name, i) => {
            const mismatch = misses.includes(name);
            if (!mismatch && register[i] !== '1') return null;
            return (
              <g key={name} transform={'rotate(' + i * 45 + ' 80 80)'}>
                <circle
                  className="seal-match"
                  cx="80"
                  cy="24"
                  r="9"
                  stroke={mismatch ? '#ff8b79' : '#95f5c2'}
                  strokeWidth="1.8"
                  fill={mismatch ? '#67221c' : '#194135'}
                />
                <path
                  transform={'rotate(' + -i * 45 + ' 80 24)'}
                  d={mismatch ? 'M76 20l8 8m0-8l-8 8' : 'M75 24l4 4 6-8'}
                  fill="none"
                  stroke="#fff4dd"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        <path d="M80 14l-6 -10h12Z" fill="#ffe195" stroke="#372916" />
        <g className="rotating-seal" style={{ transform: 'rotate(' + rotation * 45 + 'deg)' }}>
          {notches.map(
            (_, i) =>
              seal[i] === '1' && (
                <path
                  key={i}
                  transform={'rotate(' + i * 45 + ' 80 80)'}
                  d="M75 41L80 34L85 41Z"
                  fill="#9fedda"
                />
              ),
          )}
          <path d="M80 46l-7 9h5v6h4v-6h5Z" fill="#9fedda" />
        </g>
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
        <strong>
          {offset
            ? '1 · Compare the seal'
            : checked
              ? '3 · Decide what to send'
              : '2 · Check the signer'}
        </strong>
        <output data-mismatch={!offset && misses.length > 0}>
          {offset
            ? 'Arrow points ' + notches[offset].toLowerCase() + '.'
            : misses.length
              ? 'Missing mark · ' + misses.join(', ')
              : 'Every mark matches.'}
        </output>
        {offset !== 0 && (
          <p>Turn the arrow up to the gold marker. Each green point should meet a gold dot.</p>
        )}
        {checked ? (
          <p role="status">{duty}</p>
        ) : (
          <button type="button" onClick={offset ? onTurn : onCheck}>
            {offset ? 'Turn seal ↻' : 'Check signer’s duties'}
          </button>
        )}
      </div>
    </div>
  );
}
