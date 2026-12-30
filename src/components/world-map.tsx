import {
  chartDestination,
  chartFor,
  constellations,
  missingRequirements,
  nodes,
} from '@/lib/atlas';
import { pathState, starState } from '@/lib/progression';
import { regions, topicBridges } from '@/lib/world-tree';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GatewayDescription } from './gateway-description';
import './progression.css';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';
import { useSkyCamera } from './sky-camera';

const positions = Object.fromEntries(regions.flatMap((r) => r.stars.map((s) => [s.id, s])));
const dust = Array.from({ length: 240 }, (_, i) => ({
  x: (i * 173 + i * i * 13) % 1000,
  y: (i * 47 + i * i * 7) % 997,
  r: i % 7 === 0 ? 1.35 : 0.65,
}));
const place = (x: number, y: number) => ({ left: x * 100 + '%', top: y * 100 + '%' });

export function WorldMap({
  selected,
  done,
  select,
  member = false,
  begin,
  arrival,
  cameraKey,
  sharedCase,
  next,
}: {
  next?: number;
  sharedCase?: React.ReactNode;
  selected: number;
  done: number[];
  select: (id: number) => void;
  member?: boolean;
  begin: () => void;
  arrival?: number | null;
  cameraKey?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(1);
  useEffect(() => {
    const element = viewport.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setAspect(width / height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [initialCamera] = useState(() => {
    if (typeof arrival === 'number') return { ...positions[arrival], zoom: 3.7 };
    if (cameraKey) {
      try {
        const c = JSON.parse(localStorage.getItem(cameraKey) ?? 'null');
        if (c && [c.x, c.y, c.zoom].every(Number.isFinite) && c.zoom >= 1 && c.zoom <= 7) {
          return { x: Number(c.x), y: Number(c.y), zoom: Number(c.zoom) };
        }
      } catch {}
    }
  });
  const sky = useSkyCamera(viewport, initialCamera);
  const [query, setQuery] = useState('');
  const { camera } = sky;
  useEffect(() => {
    if (!cameraKey) return;
    function save() {
      try {
        localStorage.setItem(cameraKey!, JSON.stringify(camera));
      } catch {}
    }
    const timer = window.setTimeout(save, 150);
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [camera, cameraKey]);
  const blend = Math.min(1, Math.max(0, (camera.zoom - 1.25) / 1.5));
  const detail = blend >= 0.5;
  const selectedChart = chartFor(selected),
    node = nodes[selected];
  const missing = missingRequirements(selected, done);
  const gated = selectedChart.root !== 0 && !member;
  const matches = query.trim()
    ? nodes.flatMap((n, id) =>
        [n.title, n.skill, n.description, chartFor(id).title]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase())
          ? [id]
          : [],
      )
    : [];
  function focusQuest(id: number) {
    viewport.current?.focus({ preventScroll: true });
    setQuery('');
    select(id);
    sky.focus(positions[id], 4);
  }
  function visible(x: number, y: number) {
    return (
      Math.abs(x - camera.x) * camera.zoom <= 0.52 && Math.abs(y - camera.y) * camera.zoom <= 0.52
    );
  }
  return (
    <div className="celestial-atlas">
      <div className="sky-tools">
        <div>
          <div className="overline">{detail ? selectedChart.title : 'The charted heavens'}</div>
          <small>
            {constellations.length} constellations · {nodes.length} quests
          </small>
        </div>
        <div className="sky-search">
          <svg
            className="search-lens"
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="10" cy="10" r="6.5" />
            <path d="m15 15 6 6M10 6v8M6 10h8" />
          </svg>
          <input
            type="search"
            aria-label="Find a quest or AI topic"
            placeholder="Search quests or topics"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setQuery('');
            }}
          />
          {query.trim() && (
            <div className="sky-results">
              <small role="status">{matches.length} matching quests</small>
              {matches.map((id) => (
                <button key={id} onClick={() => focusQuest(id)}>
                  <QuestRune id={id} size={19} />
                  <strong>{nodes[id].title}</strong>
                  <small>
                    {nodes[id].skill} · {chartFor(id).title}
                  </small>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div
        className="celestial-window"
        role="region"
        aria-label="Constellation world map"
        tabIndex={0}
        ref={viewport}
        {...sky.events}
      >
        <div aria-hidden="true" className="ashen-horizon" />
        <div aria-hidden="true" className="sky-mist" />
        <div aria-hidden="true" className="ember-field">
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37 + 7) % 100) + '%',
                top: ((i * 29 + 19) % 100) + '%',
                animationDelay: -i * 2.7 + 's',
                animationDuration: 8 + (i % 6) * 1.5 + 's',
              }}
            />
          ))}
        </div>
        <div
          className={'celestial-plane' + (sky.animate ? ' sailing' : '')}
          style={
            {
              transform: `translate(${(0.5 - camera.x * camera.zoom) * 100}%,${(0.5 - camera.y * camera.zoom) * 100}%) scale(${camera.zoom})`,
              '--inverse': 1 / camera.zoom,
              '--overview-opacity': 1 - blend,
              '--detail-opacity': blend,
            } as CSSProperties
          }
        >
          <svg
            className="sky-engraving"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            role="group"
            aria-label="Quest paths"
          >
            {dust.map((s, i) => (
              <circle
                key={i}
                cx={s.x}
                cy={s.y}
                r={s.r / camera.zoom}
                fill={i % 3 ? '#aab5bc' : '#e0cba0'}
                opacity={0.4 + (i % 5) / 10}
              />
            ))}
            {topicBridges.map(([a, b]) => {
              const source = positions[a],
                target = positions[b];
              const highlighted = a === selected || b === selected;
              if (chartFor(a).root === 0 || !highlighted) return null;
              return (
                <line
                  key={a + '-' + b}
                  data-topic-bridge={a + '-' + b}
                  className={'topic-bridge' + (highlighted ? ' traced' : '')}
                  x1={source.x * 1000}
                  y1={source.y * 1000}
                  x2={target.x * 1000}
                  y2={target.y * 1000}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
            {regions.map(({ chart, stars, tone }) => (
              <g
                key={chart.id}
                stroke={tone}
                className={chart.id === selectedChart.id ? 'lit-tree' : undefined}
              >
                {stars.flatMap((s) =>
                  nodes[s.id].requires.map((id) => (
                    <line
                      key={id + '-' + s.id}
                      data-prerequisite={id + '-' + s.id}
                      className={chartFor(id).id !== chart.id ? 'gateway-path' : undefined}
                      x1={positions[id].x * 1000}
                      y1={positions[id].y * 1000}
                      x2={s.x * 1000}
                      y2={s.y * 1000}
                      strokeWidth={
                        { traveled: 3.2, open: 2.2, closed: 1.4 }[pathState(id, s.id, done)] /
                        camera.zoom
                      }
                      opacity={{ traveled: 1, open: 0.8, closed: 0.38 }[pathState(id, s.id, done)]}
                      vectorEffect="non-scaling-stroke"
                    />
                  )),
                )}
                <g className="sky-overview-runes" aria-hidden={detail}>
                  {stars.map((s) => {
                    const boss = s.id === chart.boss,
                      junction = nodes[s.id].requires.length > 1 || s.id === chart.root;
                    const radius =
                      (boss ? 11 : junction ? 8.3 : 5.7) / Math.max(1, camera.zoom / 1.5);
                    return (
                      <g
                        key={s.id}
                        data-quest-rune={s.id}
                        role="button"
                        aria-label={nodes[s.id].title}
                        tabIndex={detail || !visible(s.x, s.y) ? -1 : 0}
                        className={(detail ? '' : 'rune-target ') + starState(s.id, done)}
                        onClick={() => focusQuest(s.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            focusQuest(s.id);
                          }
                        }}
                        color={done.includes(s.id) ? '#14181c' : tone}
                        transform={`translate(${s.x * 1000} ${s.y * 1000})`}
                      >
                        <g transform={`scale(${1 / Math.sqrt(aspect)} ${Math.sqrt(aspect)})`}>
                          {boss && (
                            <path
                              d={`M0 ${-radius * 1.48}L${radius * 1.48} 0 0 ${radius * 1.48} ${-radius * 1.48} 0Z`}
                              fill="#17191c"
                              strokeWidth="1.5"
                            />
                          )}
                          {next === s.id && <circle r={radius * 1.5} className="next-ring" />}
                          <circle
                            r={radius}
                            fill={done.includes(s.id) ? tone : '#141a20'}
                            strokeWidth={junction || boss ? 2 : 1.35}
                          />
                          {(junction || boss) && (
                            <circle
                              r={radius * 0.76}
                              fill="none"
                              strokeOpacity=".53"
                              strokeWidth=".8"
                            />
                          )}
                          <g transform={`translate(${-radius * 0.88} ${-radius * 0.88})`}>
                            <QuestRune id={s.id} size={radius * 1.76} />
                          </g>
                        </g>
                      </g>
                    );
                  })}
                </g>
              </g>
            ))}
          </svg>
          {regions.map(({ chart, x, y, tone, stars }) => (
            <div key={chart.id}>
              <button
                disabled={detail || !visible(x, y)}
                aria-hidden={detail || !visible(x, y)}
                className="sky-realm"
                aria-label={chart.title}
                style={
                  {
                    '--label-x': x * 100 + '%',
                    top: y * 100 + '%',
                    '--tone': tone,
                  } as CSSProperties
                }
                onClick={() => {
                  const id = chartDestination(chart, done);
                  focusQuest(id);
                }}
              >
                <strong>{chart.title}</strong>
                <small>
                  {chart.root !== 0 &&
                    (!member || missingRequirements(chart.root, done).length > 0) && (
                      <Sigil name="lock" size={10} />
                    )}{' '}
                  {stars.filter((s) => done.includes(s.id)).length}/{stars.length} quests
                </small>
              </button>
              {stars
                .filter((s) => visible(s.x, s.y))
                .map((s) => (
                  <button
                    className={
                      'sky-star ' +
                      starState(s.id, done) +
                      (next === s.id ? ' next' : '') +
                      (selected === s.id ? ' picked' : '') +
                      (s.id === chart.boss ? ' final-star' : '')
                    }
                    style={
                      {
                        ...place(s.x, s.y),
                        '--tone': tone,
                      } as CSSProperties
                    }
                    key={s.id}
                    aria-label={nodes[s.id].title}
                    disabled={!detail}
                    aria-hidden={!detail}
                    aria-pressed={selected === s.id}
                    title={nodes[s.id].title}
                    onClick={() => select(s.id)}
                  >
                    <span className="rune-setting">
                      <QuestRune id={s.id} size={s.id === chart.boss ? 22 : 18} />
                      {(done.includes(s.id) ||
                        (chart.root !== 0 &&
                          (!member || missingRequirements(chart.root, done).length > 0))) && (
                        <i className="rune-mark">
                          <Sigil name={done.includes(s.id) ? 'check' : 'lock'} size={9} />
                        </i>
                      )}
                    </span>
                    <small>{nodes[s.id].title}</small>
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>
      <section className="sky-inspector" aria-label="Selected quest">
        <div>
          <div className="overline">
            {selectedChart.title} ·{' '}
            {done.filter((id) => selectedChart.quests.some((q) => q.id === id)).length}/
            {selectedChart.quests.length} mastered
          </div>
          <h3>
            <QuestRune id={selected} size={23} /> {node.title}
          </h3>

          <small>
            {node.skill} · {node.minutes} min
            {missing.length > 0
              ? ' · Requires ' + missing.map((id) => nodes[id].title).join(' and ')
              : ''}
          </small>
          <div className="tree-neighbors">
            {sharedCase}
            {topicBridges
              .filter((edge) => edge.includes(selected))
              .map(([a, b]) => {
                const id = a === selected ? b : a;
                return (
                  <button key={id} onClick={() => focusQuest(id)}>
                    {chartFor(a).root === 0 ? (
                      selected === a ? (
                        <GatewayDescription
                          destination={chartFor(b).title}
                          opened={done.includes(a)}
                        />
                      ) : (
                        'Gateway · ' + nodes[a].title
                      )
                    ) : (
                      'Related · ' + nodes[id].title
                    )}{' '}
                    <Sigil name="arrow" size={12} />
                  </button>
                );
              })}
          </div>
          <details className="quest-notes" key={selected}>
            <summary>Quest notes &amp; map key</summary>
            <p>{node.description}</p>
            <div className="tree-key">
              <span>Prerequisite</span>
              <span>Related topic</span>
              <span className="gateway-path-key">Constellation gateway</span>
              <span>Boss</span>
            </div>
          </details>
        </div>
        <button className="gold" disabled={!gated && !!missing.length} onClick={begin}>
          {gated
            ? 'Enter the guildhall'
            : done.includes(selected)
              ? 'Revisit quest'
              : missing.length
                ? 'Quest locked'
                : 'Begin quest'}{' '}
          <Sigil name={gated || missing.length ? 'lock' : 'arrow'} />
        </button>
      </section>
    </div>
  );
}
