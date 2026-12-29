import { chartFor, missingRequirements, nodes, pathsOpenedBy } from '@/lib/atlas';
import { markNames, type Marks } from '@/lib/marks';
import { chartLayout, pathState, unlockedBy } from '@/lib/progression';
import type { CSSProperties } from 'react';
import './progression.css';
import { MarkPips } from './quest-mark';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';

interface ChartProps {
  selected: number;
  done: number[];
  next?: number;
  /** Quests completed since the player last saw the map. */
  earned?: number[];
  marks?: Marks;
  /** Mastered quests due for review. Their stars dim until the omen relights them. */
  fading?: number[];
  select: (id: number) => void;
}

export function Constellation({
  selected,
  done,
  next,
  earned = [],
  marks = {},
  fading = [],
  select,
}: ChartProps) {
  const chart = chartFor(selected);
  const { stars, paths } = chartLayout(chart);
  const opened = unlockedBy(earned, done);
  const lit = stars.filter((star) => done.includes(star.id)).length / stars.length;
  const glow = { '--lit': lit } as CSSProperties;
  const links = (layout: 'wide' | 'narrow') =>
    paths.map(({ from, to }) => (
      <line
        key={from.id + '-' + to.id}
        x1={from[layout][0]}
        y1={from[layout][1]}
        x2={to[layout][0]}
        y2={to[layout][1]}
        style={{ transformOrigin: `${from[layout][0]}px ${from[layout][1]}px` }}
        className={
          'star-path ' +
          pathState(from.id, to.id, done) +
          (earned.includes(from.id) && opened.includes(to.id) ? ' drawing' : '')
        }
      />
    ));
  const node = (id: number, className: string, style?: CSSProperties) => (
    <ChartNode
      key={id}
      id={id}
      done={done}
      selected={selected}
      select={select}
      next={next === id}
      mark={marks[id]}
      className={[
        className,
        earned.includes(id) && done.includes(id) && 'just-earned',
        opened.includes(id) && 'just-opened',
        fading.includes(id) && 'fading',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
    />
  );
  if (chart.root !== 0) {
    return (
      <div className="realm-chart-shell">
        <div className="map guild-star-chart" style={glow}>
          <span className="departing-tree" aria-hidden="true" />
          <ChartSky seed={chart.root} lit={lit} />
          <div className="realm-stars">
            {(['wide', 'narrow'] as const).map((layout) => (
              <svg
                key={layout}
                className={'realm-paths ' + layout}
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {links(layout)}
              </svg>
            ))}
            {stars.map((star) =>
              node(star.id, 'guild-star' + (star.id === chart.boss ? ' boss-star' : ''), {
                '--wide-x': star.wide[0] + '%',
                '--wide-y': star.wide[1] + '%',
                '--narrow-x': star.narrow[0] + '%',
                '--narrow-y': star.narrow[1] + '%',
              } as CSSProperties),
            )}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="map" style={glow}>
      <span className="departing-tree" aria-hidden="true" />
      <ChartSky lit={lit} />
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
        >
          {links('narrow')}
        </svg>
        <svg className="links" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {links('wide')}
        </svg>
        {nodes.slice(0, 8).map((_, id) => node(id, 'n' + id))}
      </div>
    </div>
  );
}

function ChartNode({
  id,
  selected,
  done,
  select,
  next,
  mark,
  className,
  style,
}: Omit<ChartProps, 'next' | 'earned' | 'marks'> & {
  mark?: number;
  id: number;
  next: boolean;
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
        complete ? 'complete' : !available && 'locked',
        next && 'next',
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
      {next && (
        <span className="next-mark" aria-hidden="true">
          Next
        </span>
      )}
      {complete && mark && <MarkPips mark={mark} />}
      <span className="node-name">{nodes[id].title}</span>
      <span id={'chart-state-' + id} className="sr-only">
        {complete
          ? 'Mastered' + (mark ? '. ' + markNames[mark] + ' mark' : '')
          : next
            ? 'Next quest'
            : available
              ? 'Available'
              : 'Prerequisite needed'}
        {className?.includes('fading') && '. Fading. Review this question in the quest journal.'}
        {gateway && '. ' + gateway}
      </span>
    </button>
  );
}

function ChartSky({ seed = 0, lit }: { seed?: number; lit: number }) {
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
          opacity={i < lit * 115 ? 1 : 0.3 + (i % 5) * 0.08}
        />
      ))}
    </svg>
  );
}
