import { nodes } from '@/lib/atlas';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';
export function Constellation({
  selected,
  done,
  select,
}: {
  selected: number;
  done: number[];
  select: (id: number) => void;
}) {
  const paths = [
    'M80 144L260 48',
    'M80 144L260 144',
    'M80 144L260 240',
    'M260 48L525 48',
    'M260 144L525 48',
    'M260 48L525 144',
    'M260 144L525 144',
    'M260 240L525 240',
    'M525 48L720 144',
    'M525 144L720 144',
    'M525 240L720 144',
  ];
  return (
    <div className="map">
      <svg
        className="sky"
        aria-hidden="true"
        viewBox="0 0 800 300"
        preserveAspectRatio="xMidYMid slice"
      >
        <g fill="none" stroke="#97815a" opacity=".15">
          <circle cx="400" cy="148" r="192" />
          <circle cx="400" cy="148" r="185" />
          <circle cx="400" cy="148" r="136" />
          <ellipse cx="400" cy="148" rx="325" ry="80" transform="rotate(-18 400 148)" />
          <path d="M0 148h800M400 0v300" />
        </g>
        {Array.from({ length: 115 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 173 + i * i * 13) % 799}
            cy={(i * 47 + i * i * 7) % 299}
            r={i % 7 === 0 ? 1.4 : 0.7}
            fill={i % 3 === 0 ? '#ceac74' : '#9ba4ac'}
            opacity={0.35 + (i % 5) * 0.1}
          />
        ))}
      </svg>
      <div className="map-chapters">
        <span>I · Foundations</span>
        <span>II · Inner Archive</span>
      </div>
      <div className="nodes">
        <svg
          className="mobile-links"
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M50 9L17 34 M50 9V34 M50 9L83 34"
            stroke="#97815a"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M17 34V61 M50 34V61 M17 34L50 61 M50 34L17 61 M83 34V61 M17 61L50 87 M50 61V87 M83 61L50 87"
            stroke="#77776b"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <svg className="links" aria-hidden="true" viewBox="0 0 800 288" preserveAspectRatio="none">
          {paths.map((d, i) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={i < 3 ? '#8f774b' : '#505351'}
              strokeWidth="1.2"
              strokeDasharray={i < 3 ? '' : '4 5'}
            />
          ))}
        </svg>
        {nodes.slice(0, 8).map((node, id) => {
          const available = node.requires.every((p) => done.includes(p));
          return (
            <button
              key={id}
              aria-pressed={selected === id}
              aria-label={node.title}
              className={
                'node n' +
                id +
                (id === selected ? ' selected' : '') +
                (available ? ' available' : '') +
                (done.includes(id) ? ' complete' : '')
              }
              onClick={() => select(id)}
            >
              <span className="orb">
                <QuestRune id={id} size={26} />
                {done.includes(id) ? (
                  <i>✓</i>
                ) : !available ? (
                  <i>
                    <Sigil name="lock" size={9} />
                  </i>
                ) : null}
              </span>
              <span className="node-name">{node.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
