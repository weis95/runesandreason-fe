import { chartFor, missingRequirements, nodes, pathsOpenedBy } from '@/lib/atlas';
import type { CSSProperties } from 'react';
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
  const chart = chartFor(selected);
  if (chart.root !== 0) {
    const stars = chart.quests.map(({ id }, index) => {
      const tier = Math.ceil(index / 2);
      const end = id === chart.root || id === chart.boss;
      const side = index % 2 ? -1 : 1;
      const spread = tier % 2 ? 17 : 35;
      return {
        id,
        wide: [6 + tier * 11, end ? 48 : 48 + side * spread],
        narrow: [end ? 50 : 50 + side * (tier % 2 ? 25 : 19), 4 + tier * 11.25],
      };
    });
    return (
      <div className="realm-chart-shell">
        <div className="map guild-star-chart">
          <span className="departing-tree" aria-hidden="true" />
          <ChartSky seed={chart.root} />
          <div className="realm-stars">
            {(['wide', 'narrow'] as const).map((layout) => (
              <svg
                key={layout}
                className={'realm-paths ' + layout}
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {stars.flatMap((star) =>
                  nodes[star.id].requires.flatMap((id) => {
                    const parent = stars.find((s) => s.id === id);
                    return parent
                      ? [
                          <line
                            key={id + '-' + star.id}
                            x1={parent[layout][0]}
                            y1={parent[layout][1]}
                            x2={star[layout][0]}
                            y2={star[layout][1]}
                            className={done.includes(id) ? 'lit' : ''}
                          />,
                        ]
                      : [];
                  }),
                )}
              </svg>
            ))}
            {stars.map((star) => (
              <ChartNode
                key={star.id}
                id={star.id}
                done={done}
                selected={selected}
                select={select}
                className={'guild-star' + (star.id === chart.boss ? ' boss-star' : '')}
                style={
                  {
                    '--wide-x': star.wide[0] + '%',
                    '--wide-y': star.wide[1] + '%',
                    '--narrow-x': star.narrow[0] + '%',
                    '--narrow-y': star.narrow[1] + '%',
                  } as CSSProperties
                }
              />
            ))}
          </div>
        </div>
      </div>
    );
  }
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
      <span className="departing-tree" aria-hidden="true" />
      <ChartSky />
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
        {nodes.slice(0, 8).map((_, id) => (
          <ChartNode
            key={id}
            id={id}
            done={done}
            selected={selected}
            select={select}
            className={'n' + id}
          />
        ))}
      </div>
    </div>
  );
}

function ChartNode({
  id,
  selected,
  done,
  select,
  className,
  style,
}: {
  id: number;
  selected: number;
  done: number[];
  select: (id: number) => void;
  className: string;
  style?: CSSProperties;
}) {
  const available = !missingRequirements(id, done).length;
  const complete = done.includes(id);
  const destinations = pathsOpenedBy(id)
    .map((path) => path.title)
    .join(', ');
  const gateway =
    destinations && (complete ? 'Path opened to ' : 'Opens a path to ') + destinations;
  return (
    <button
      type="button"
      title={gateway ? (complete ? '🔓 ' : '🔒 ') + gateway : undefined}
      aria-label={nodes[id].title}
      aria-describedby={'chart-state-' + id}
      aria-pressed={selected === id}
      style={style}
      className={[
        'node',
        className,
        selected === id && 'selected',
        available && 'available',
        complete && 'complete',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => select(id)}
    >
      <span className="orb">
        {gateway && (
          <svg className="gateway-triangle" aria-hidden="true" viewBox="0 0 64 58">
            <path d="M31 2h2l29 50-2 3H4l-2-3Z" fill="#322c22" stroke="currentColor" />
            <path d="m32 5 2 6-2 3-2-3ZM5 52l6-5-2 5Zm54 0h-4l-2-5Z" fill="currentColor" />
          </svg>
        )}
        <QuestRune id={id} size={26} />
        {complete ? (
          <i>✓</i>
        ) : (
          !available && (
            <i>
              <Sigil name="lock" size={9} />
            </i>
          )
        )}
      </span>
      <span className="node-name">{nodes[id].title}</span>
      <span id={'chart-state-' + id} className="sr-only">
        {complete ? 'Mastered' : available ? 'Available' : 'Prerequisite needed'}
        {gateway && '. ' + gateway}
      </span>
    </button>
  );
}

function ChartSky({ seed = 0 }: { seed?: number }) {
  return (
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
          cx={(seed * 23 + i * 173 + i * i * 13) % 799}
          cy={(seed * 13 + i * 47 + i * i * 7) % 299}
          r={i % 7 === 0 ? 1.4 : 0.7}
          fill={i % 3 === 0 ? '#ceac74' : '#9ba4ac'}
          opacity={0.35 + (i % 5) * 0.1}
        />
      ))}
    </svg>
  );
}
