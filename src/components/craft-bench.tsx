import {
  banner,
  cache,
  crane,
  flight,
  flood,
  glide,
  joins,
  lifts,
  net,
  pool,
  quill,
  ranges,
  rays,
  score,
  spans,
  stow,
  teeth,
  tiles,
  torches,
  type Craft,
} from '@/lib/craft';
import { useState } from 'react';
import './craft-bench.css';

type Props = { p: Craft; draft: number[]; edit: (moves: number[]) => void };
const series = (n: number) => Array.from({ length: n }, (_, i) => i);
const ink = ['#f1bf6d', '#86d1e7', '#e19594', '#9bdbb7'];
const names = 'ABCDE';
const address = (n: number) => names[Math.floor(n / 5)] + (1 + (n % 5));
const post = (i: number) => names[i];
const mean = (a: number, b: number) => (a + b) / 2;

export function CraftBench({ p, draft: m, edit }: Props) {
  const [active, choose] = useState(0);
  const limits = ranges[p.mode];
  const full = m.length === limits.length;
  const d = limits.map((_, i) => m[i] ?? (p.mode === 'drift' ? 2 : 0));
  const move = (i: number) => {
    if (!full) edit([...m, i]);
  };
  const set = (i: number, n: number) => edit(d.map((v, k) => (i === k ? n : v)));
  const slide = (label: string, i: number, offset = 0) => (
    <label className="craft-slider" key={i}>
      <span>
        {label} · {d[i] + offset}
      </span>
      <input
        aria-label={label}
        data-adjust={i}
        type="range"
        min={0}
        max={limits[i]}
        value={d[i]}
        onChange={(e) => set(i, Number(e.target.value))}
      />
    </label>
  );
  const moves = (labels: string[], blocked = (_i: number) => false) => (
    <div className="craft-keys">
      {labels.map((label, i) => (
        <button key={i} disabled={full || blocked(i)} data-move={i} onClick={() => move(i)}>
          {label}
        </button>
      ))}
    </div>
  );
  const trail = (labels: string[]) =>
    m.length ? <output>{m.map((n) => labels[n]).join(' → ')}</output> : null;
  switch (p.mode) {
    case 'dispatchers': {
      const log = torches(p, d);
      return (
        <>
          <p>
            One keeper always works. Tap a column to light up to two spares. Each spare costs one
            coal per beat and needs the previous beat lit to work. Match the longest queue, the
            final wait and the exact coal use.
          </p>
          <div className="torch-row">
            {log.map(({ queue, spare }, i) => (
              <button key={i} data-tooth={i} onClick={() => set(i, (d[i] + 1) % 3)}>
                <b>Beat {i + 1}</b>
                <span>+{p.calls[i]} calls</span>
                <svg aria-hidden="true" viewBox="0 0 64 54">
                  {[0, 1].map((n) => (
                    <g key={n} transform={'translate(' + (16 + n * 32) + ' 36)'}>
                      <path d="M-5 0L-2 16H2L5 0Z" fill="#c99f66" />
                      <path
                        d="M0 2Q-17-1-8-19Q-7-11-3-13Q5-20 1-33Q23-6 0 2"
                        fill={n < spare ? '#91dec9' : n < d[i] ? '#e7af60' : '#121f23'}
                      />
                    </g>
                  ))}
                </svg>
                <span>{d[i]} lit</span>
                <span>{spare} ready</span>
                <strong>{queue} wait</strong>
              </button>
            ))}
          </div>
          <output>
            Peak {Math.max(...log.map((n) => n.queue))} · waiting {log[3].queue} · coal{' '}
            {log[3].coal}
          </output>
        </>
      );
    }
    case 'drift':
    case 'cast': {
      const steering = p.mode === 'drift';
      const path = steering ? [[0, 0], ...glide(p, d).map(({ x }, i) => [i + 1, x])] : flight(p, d);
      const low = Math.min(-2, ...path.map((v) => v[1])),
        high = Math.max(9, ...path.map((v) => v[1]));
      const x = (v: number) => 22 + (v * 310) / (steering ? 4 : 40),
        y = (v: number) => 128 - (108 * (v - low)) / (high - low);
      const last = path.at(-1)!;
      return (
        <>
          <p>
            {steering
              ? 'Start at speed ' +
                p.speed +
                '. Each push changes speed first, then position. Brake with a negative push. Stop at the finish.'
              : 'Aim for the height at the arch, then the landing coordinates. The gust acts after the arch. Winds by beat · ' +
                p.wind.join(' / ')}
          </p>
          <svg className="craft-chart" viewBox="0 0 360 155" aria-hidden="true">
            {series(7).map((i) => (
              <path key={i} stroke="#304949" d={'M20 ' + (19 + 18 * i) + 'h320'} />
            ))}
            <path d={'M20 ' + y(0) + 'h320'} stroke="#b89960" />
            <path d={'M' + x(path[2][0]) + ' 14V135'} stroke="#f6ce8d" strokeDasharray="4 4" />
            <polyline
              fill="none"
              stroke="#88d5c1"
              strokeWidth="3"
              points={path.map(([a, b]) => x(a) + ',' + y(b)).join(' ')}
            />
            {path.map(([a, b], i) => (
              <g transform={'translate(' + x(a) + ' ' + y(b) + ')'} key={i}>
                <circle r={i === path.length - 1 ? 7 : 4} fill={i === 2 ? '#eabb70' : '#b8e3d3'} />
                <text y={b === high ? 20 : -8} textAnchor="middle">
                  {b}
                </text>
              </g>
            ))}
          </svg>
          <output>
            {steering
              ? 'Speed by step · ' +
                glide(p, d)
                  .map((t) => t.speed)
                  .join(' → ')
              : 'Arch ' + path[2][1] + ' · landing (' + last.join(', ') + ')'}
          </output>
          {steering ? (
            <div className="craft-pair">{d.map((_, i) => slide('Push ' + (i + 1), i, -2))}</div>
          ) : (
            <>
              {slide('Draw', 0)}
              {slide('Elevation', 1)}
              {slide('Late gust', 2, -2)}
            </>
          )}
        </>
      );
    }
    case 'keyway': {
      const heights = teeth(p, d);
      return (
        <>
          <p>
            File each tooth down to the target height. Each cut also lowers its right neighbor. Tap
            the tooth to cycle through zero, one and two cuts.
          </p>
          <div className="key-cut">
            {heights.map((n, i) => (
              <button
                key={i}
                data-tooth={i}
                onClick={() => set(i, (d[i] + 1) % 3)}
                aria-label={'Tooth ' + (i + 1) + ' · height ' + n + ' · cuts ' + d[i]}
              >
                <strong>{n}</strong>
                <i style={{ height: 10 + Math.max(0, n) * 14 }} />
                <span>{d[i] || '–'}</span>
              </button>
            ))}
          </div>
          <output>Height above · cuts below</output>
        </>
      );
    }
    case 'shelf': {
      const { books, hits } = cache(m);
      return (
        <>
          <p>
            Read every book at least once. Only the last three distinct books survive, oldest on the
            left. A repeat on the shelf is a hit and moves that book to the right.
          </p>
          <div className="book-case">
            {series(3).map((i) => (
              <b key={i} style={{ borderColor: ink[i] }}>
                {p.books[books[i]] ?? 'Empty'}
              </b>
            ))}
          </div>
          <output>
            {new Set(m).size} / {p.books.length} read · Hits {hits}
          </output>
          {moves(p.books)}
          {trail(p.books)}
        </>
      );
    }
    case 'banner': {
      const labels = spans.map(([i, size]) => 'Flip ' + (i + 1) + '–' + (i + size));
      return (
        <>
          <p>Turn a section of the banner over to reverse its flags. Use exactly three flips.</p>
          <div className="craft-flags">
            {banner(p, m).map((w, i) => (
              <b key={w}>
                <small>{i + 1}</small>
                {w}
              </b>
            ))}
          </div>
          {moves(labels)}
          {trail(labels)}
        </>
      );
    }
    case 'quill': {
      const { words, piles } = quill(p, m);
      return (
        <>
          <p>
            Pull the top slip from a tray to ink the next word. A decoy can cover a useful word.
            Step back to lift wet ink.
          </p>
          <div className="ink-roll">
            {words.join(' ') || '· · · · ·'}
            <i aria-hidden="true"> ▰</i>
          </div>
          <div className="slip-trays">
            {piles.map((pile, i) => (
              <button key={i} disabled={full || !pile.length} data-move={i} onClick={() => move(i)}>
                {pile.map((w, j) => (
                  <span key={j}>{w}</span>
                ))}
                {!pile.length && 'Empty'}
              </button>
            ))}
          </div>
        </>
      );
    }
    case 'beam': {
      const beams = rays(p, d);
      return (
        <>
          <p>
            Turn the five mirrors in place. Gold enters from the west, blue from the north. Count
            exits from the left or top.
          </p>
          <div className="craft-rays">
            <svg viewBox="0 0 300 300" aria-hidden="true">
              {series(4).map((i) => (
                <g key={i}>
                  <text x={60 + 60 * i} y="17">
                    {i + 1}
                  </text>
                  <text x={60 + 60 * i} y="296">
                    {i + 1}
                  </text>
                  <text x="12" y={65 + 60 * i}>
                    {i + 1}
                  </text>
                  <text x="288" y={65 + 60 * i}>
                    {i + 1}
                  </text>
                </g>
              ))}
              {beams.map(({ line }, i) => (
                <polyline
                  key={i}
                  stroke={ink[i]}
                  strokeWidth={5 - i * 2}
                  strokeDasharray={i ? '6 3' : undefined}
                  fill="none"
                  points={line.map(([x, y]) => [60 + x * 60, 60 + y * 60].join(',')).join(' ')}
                />
              ))}
            </svg>
            {p.mirrors.map((v, i) => (
              <button
                key={v}
                data-mirror={i}
                style={{ left: 10 + 20 * (v % 4) + '%', top: 10 + 20 * Math.floor(v / 4) + '%' }}
                onClick={() => set(i, 1 - d[i])}
                aria-label={'Mirror ' + (i + 1) + (d[i] ? ' falling' : ' rising')}
              >
                <i style={{ transform: 'rotate(' + (d[i] ? 45 : -45) + 'deg)' }} />
              </button>
            ))}
          </div>
          <output>
            Gold · {beams[0].exit}　Blue · {beams[1].exit}
          </output>
        </>
      );
    }
    case 'hold': {
      const stacks = stow(p, m)!;
      return (
        <>
          <p>
            Drop crates by their left edge. Each digit gives the height of one column of the crate.
            Wide crates bridge gaps. Match the skyline and trapped air.
          </p>
          <div className="hold-grid">
            {series(25).map((i) => {
              const box = stacks[i % 5][4 - Math.floor(i / 5)];
              return (
                <div key={i} style={{ background: ink[box] }}>
                  {box === -1 ? '×' : box === undefined ? '' : box + 1}
                </div>
              );
            })}
          </div>
          <output>
            Height · {stacks.map((s) => s.length).join(' ')}　Gaps ·{' '}
            {stacks.flat().filter((x) => x < 0).length}
          </output>
          <div className="crate-line">
            {p.blocks.map((s, i) => (
              <span key={i} data-current={i === m.length} style={{ color: ink[i] }}>
                {i + 1} · {s}
              </span>
            ))}
          </div>
          {moves(
            series(5).map((i) => '↓ ' + (i + 1)),
            (i) => !full && !stow(p, [...m, i]),
          )}
        </>
      );
    }
    case 'trawl':
    case 'breakwater': {
      const fishing = p.mode === 'trawl';
      const wet = fishing || !full ? [] : (flood(p, m) ?? []);
      const cells = fishing ? p.catch : p.ground;
      const sites = [m[0] + 5 * m[1], m[2] + 5 * m[3]];
      function place(v: number) {
        const next = m.length ? [...m] : [-1, -1, -1, -1];
        next[2 * active] = v % 5;
        next[2 * active + 1] = Math.floor(v / 5);
        edit(next);
        choose(1 - active);
      }
      return (
        <>
          <p>
            {fishing
              ? 'Place each net on the river. Each covers its center and four neighbors. Letters in a catch read from top left.'
              : 'Place two banks on open ground. Water spreads from the wave through every open neighbor except diagonals. Stone blocks the flow.'}
          </p>
          <div className="craft-keys">
            {(fishing ? ['Gold', 'Blue'] : ['Bank one', 'Bank two']).map((name, i) => (
              <button
                data-layer={i}
                aria-pressed={i === active}
                onClick={() => choose(i)}
                key={name}
              >
                {name} · {sites[i] >= 0 ? address(sites[i]) : 'Place'}
              </button>
            ))}
          </div>
          <div className="river-squares">
            {Array.from(cells).map((ch, i) => {
              const layer = fishing
                ? net(m.length ? m : [-1, -1, -1, -1], i)
                : wet.includes(i)
                  ? 2
                  : 0;
              const spot = sites.indexOf(i);
              return (
                <button
                  key={i}
                  data-square={i}
                  data-layered={layer}
                  data-at={spot >= 0}
                  disabled={!fishing && (ch !== '.' || sites[1 - active] === i)}
                  onClick={() => place(i)}
                  aria-label={
                    address(i) +
                    ' ' +
                    ch +
                    (fishing
                      ? [' outside', ' gold', ' blue', ' shared'][layer]
                      : layer
                        ? ' wet'
                        : ' dry')
                  }
                >
                  {ch === '#'
                    ? '▓'
                    : ch === '~'
                      ? '≈'
                      : ch === '.'
                        ? spot >= 0
                          ? fishing
                            ? '◎'
                            : '▰'
                          : layer && !fishing
                            ? '∿'
                            : '·'
                        : ch}
                </button>
              );
            })}
          </div>
          {fishing && <small>Split color · shared catch</small>}
        </>
      );
    }
    case 'beads':
      return (
        <>
          <p>
            Slide the beads to rebuild both rows. {p.labels[2]} counts the left column.{' '}
            {p.labels[3]} counts the diagonal from top left to bottom right.
          </p>
          {[0, 1].map((r) => (
            <div key={r}>
              <strong>
                {p.labels[r]} · {d[r * 2] + d[r * 2 + 1]}
              </strong>
              <div className="craft-pair">
                {[0, 1].map((c) => {
                  const i = 2 * r + c;
                  return (
                    <div className="abacus" key={i}>
                      <div>
                        {series(5).map((j) => (
                          <i
                            key={j}
                            style={{
                              left: 2 + j * 14 + (j < d[i] ? 0 : 26) + '%',
                              background: j < d[i] ? ink[r] : undefined,
                            }}
                          />
                        ))}
                      </div>
                      {slide(p.labels[r] + (c ? ' right' : ' left'), i)}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <output>
            {p.labels[2]} · {d[0] + d[2]}　{p.labels[3]} · {d[0] + d[3]}
          </output>
        </>
      );
    case 'rubric':
      return (
        <>
          <p>
            Give each rule a weight. Multiply by the marks in each row to rebuild the scores. A zero
            ignores that rule.
          </p>
          <div className="craft-table">
            <div className="score-head">
              <b>Case</b>
              {p.rules.map((label) => (
                <small key={label}>{label}</small>
              ))}
              <b>Sum</b>
            </div>
            {score(p, d).map((v, i) => (
              <div key={i}>
                <strong>{p.contestants[i]}</strong>
                {p.points[i].map((n, j) => (
                  <span key={j}>
                    {n} × {d[j]}
                  </span>
                ))}
                <b>{v}</b>
              </div>
            ))}
          </div>
          {p.rules.map((r, i) => slide(r, i))}
        </>
      );
    case 'pools': {
      const levels = pool(p, m)!;
      const labels = joins.map(([a, b]) => names[a] + ' + ' + names[b]);
      return (
        <>
          <p>
            Open three channels. Both sides settle at the mean. The other gauges keep their
            readings.
          </p>
          <div className="mix-bank">
            {levels.map((n, i) => (
              <div key={i}>
                {n}
                <i>
                  <span style={{ height: (100 * n) / Math.max(...p.values) + '%' }} />
                </i>
                {names[i]}
              </div>
            ))}
          </div>
          <div className="craft-keys">
            {joins.map(([a, b], i) => (
              <button
                key={i}
                data-move={i}
                onClick={() => move(i)}
                disabled={full || levels[a] === levels[b]}
              >
                {labels[i]} → {mean(levels[a], levels[b])}
              </button>
            ))}
          </div>
          {trail(labels)}
        </>
      );
    }
    case 'crane': {
      const posts = crane(p, m)!;
      const labels = lifts.map(([a, b]) => post(a) + ' → ' + post(b));
      return (
        <>
          <p>
            Lift the top case between posts in four moves. Read a stack from bottom to top. Each
            post holds three cases.
          </p>
          <div className="cargo-posts">
            {posts.map((s, i) => (
              <div key={i}>
                <strong>{post(i)}</strong>
                {Array.from(s).map((ch, j) => (
                  <i key={j}>{ch}</i>
                ))}
              </div>
            ))}
          </div>
          {moves(labels, (i) => !crane(p, [...m, i]))}
          {trail(labels)}
        </>
      );
    }
    case 'mosaic': {
      const labels = ['Upper left', 'Upper right', 'Lower left', 'Lower right'];
      return (
        <>
          <p>
            Each wheel turns its four tiles clockwise. Rebuild the three rows in order. Use exactly
            three turns.
          </p>
          <div className="tile-grid">
            {tiles(p, m).map((ch, i) => (
              <b style={{ color: ink['ABC'.indexOf(ch)] }} key={i}>
                {ch}
              </b>
            ))}
            {labels.map((label, i) => (
              <button
                key={i}
                data-move={i}
                disabled={full}
                aria-label={'Turn ' + label}
                style={{
                  left: (((i % 2) + 1) * 100) / 3 + '%',
                  top: ((Math.floor(i / 2) + 1) * 100) / 3 + '%',
                }}
                onClick={() => move(i)}
              >
                ↻
              </button>
            ))}
          </div>
          {trail(labels)}
        </>
      );
    }
  }
}
