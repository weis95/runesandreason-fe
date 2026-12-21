import { simulateWatch, type NightWatch } from '@/lib/night-watch';
import type { Order, Rescue } from '@/lib/voyage';
import { useState } from 'react';
import './night-watch.css';

type Levels = ReturnType<typeof simulateWatch>['levels'];
const watches = ['Dusk', 'First bell', 'Midnight', 'Before dawn'];
const signed = (n: number) => (n > 0 ? '+' + n : String(n));

function Hearth({ levels }: { levels: Levels }) {
  return (
    <svg viewBox="0 0 360 128" aria-hidden="true">
      <rect width="360" height="128" rx="8" fill="#16222d" />
      {levels.map(({ at, ok }, i) => {
        const h = Math.min(Math.max(0, at), 5) * 10;
        return (
          <g transform={'translate(' + (45 + i * 90) + ' 82)'} key={i}>
            <path
              d="M-39 6V-39L0-66L39-39V6Z"
              fill="#383130"
              stroke={ok ? '#94ddbc' : '#b27567'}
              strokeWidth={2}
            />
            <path d="M-30 6V-18a30 30 0 0 1 60 0V6Z" fill="#130f16" />
            {h > 0 && (
              <g transform={'scale(1 ' + h / 50 + ')'}>
                <path
                  d="M-16 0Q-25-10-12-34Q-10-20-4-29L4-51Q8-25 16-33Q30-9 16 0Z"
                  fill={ok ? '#e38042' : '#fc5841'}
                />
                <path d="M-7 0Q-12-12 0-27Q1-12 7-14L9 0Z" fill="#ffe2a6" />
              </g>
            )}
            <path d="M-19 0H19" stroke="#997555" strokeWidth="5" strokeLinecap="round" />
            <text y="29" textAnchor="middle" fill={ok ? '#a4e7c7' : '#ffc2ad'} fontSize="14">
              {at < 1 ? 'Out' : at > 4 ? 'Too hot' : !ok ? 'Cold' : 'Heat ' + at}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Lifeline({ levels, plan }: { levels: Levels; plan: NightWatch }) {
  const x = (n: number) => 105 + 42 * Math.max(-1, Math.min(n, 5));
  const y = (i: number) => 157 - i * 38;
  return (
    <svg viewBox="0 0 360 218" aria-hidden="true">
      <rect width="360" height="218" rx="8" fill="#13242d" />
      {[0, 1, 2, 3, 4].map((v) => (
        <g key={v}>
          <text x={x(v)} y="23" textAnchor="middle" fill="#f3deb6">
            {v + 1}
          </text>
          <path d={'M' + x(v) + ' 30V196'} stroke="#506566" strokeDasharray="3 4" />
        </g>
      ))}
      {plan.openings.map(([a, b], i) => (
        <g key={i} transform={'translate(0 ' + y(i) + ')'}>
          <text x="12" y="6" fill="#f4d293">
            {i + 1}
          </text>
          <path
            d={'M40 0H' + (x(a) - 14) + ' M' + (x(b) + 14) + ' 0H333'}
            stroke="#91634b"
            strokeWidth="10"
          />
          <rect
            x={x(a) - 13}
            y="-11"
            width={26 + x(b) - x(a)}
            height="22"
            rx="9"
            stroke="#8bd8c0"
            fill="#1e4543"
          />
        </g>
      ))}
      <polyline
        fill="none"
        stroke="#f8d48e"
        strokeWidth="3"
        points={[[x(2), 195], ...levels.map(({ at }, i) => [x(at), y(i)])]
          .map((v) => v.join(','))
          .join(' ')}
      />
      {levels.map(({ at, ok }, i) => (
        <circle
          key={i}
          cx={x(at)}
          cy={y(i)}
          r="7"
          stroke="#13242d"
          strokeWidth="2"
          fill={ok ? '#a6efc8' : '#ff9677'}
        />
      ))}
    </svg>
  );
}

export function NightDuty({
  plan,
  r,
  send,
  busy,
}: {
  plan: NightWatch;
  r: Rescue;
  send: (o: Order) => void;
  busy: boolean;
}) {
  const heat = plan.kind === 'hearth';
  const empty = () => Array<number>(4).fill(heat ? 0 : 2);
  const [moves, edit] = useState(empty);
  const { levels, success, used } = simulateWatch(plan, moves);
  const over = r.used + plan.cost + (r.river?.watchCosts?.count ?? 0) - r.budget;
  function adjust(i: number, n: number) {
    edit(moves.map((v, k) => (i === k ? v + n : v)));
  }
  return (
    <fieldset className="incident night-duty" disabled={busy}>
      <h4>{plan.title}</h4>
      <p>{plan.cause}</p>
      <p>
        {heat
          ? 'Start at heat 2. Each log adds 2 before the wind takes its share. Keep heat between 1 and 4 after every watch. Finish at 2 or above.'
          : 'Start at post 3. Rig from the bottom up. Wind and pull shift the rope together. Negative numbers pull left. Thread the green gaps and keep the last knot on its hook.'}
      </p>
      {heat ? <Hearth levels={levels} /> : <Lifeline levels={levels} plan={plan} />}
      <output>
        {plan.supply - used} {heat ? 'logs' : 'pulls'} left ·{' '}
        {success
          ? 'Ready for the night'
          : used > plan.supply
            ? 'Return some supplies'
            : 'Check each ' + (heat ? 'fire' : 'anchor')}
      </output>
      {moves.map((n, i) => {
        const [lo, hi] = plan.openings[i];
        const post = lo === hi ? String(lo + 1) : lo + 1 + '–' + (hi + 1);
        const name = heat ? watches[i] : 'Knot ' + (i + 1);
        return (
          <div key={i} className="night-row" data-safe={levels[i].ok}>
            <div>
              <strong>{name}</strong>
              <small>
                {heat
                  ? 'Cold −' + plan.weather[i] + ' · heat ' + levels[i].at
                  : 'Wind ' +
                    signed(plan.weather[i]) +
                    ' · post ' +
                    (levels[i].at + 1) +
                    ' / need ' +
                    post}{' '}
                {levels[i].ok ? '✓' : '×'}
              </small>
            </div>
            <button
              aria-label={(heat ? 'Remove log · ' : 'Pull left · ') + name}
              onClick={() => adjust(i, -1)}
              disabled={n === 0}
            >
              −
            </button>
            <b>{heat ? n : signed(n - 2)}</b>
            <button
              aria-label={(heat ? 'Add log · ' : 'Pull right · ') + name}
              onClick={() => adjust(i, 1)}
              disabled={n === (heat ? 3 : 4)}
            >
              +
            </button>
          </div>
        );
      })}
      <button className="secondary" onClick={() => edit(empty())}>
        Clear plan
      </button>
      {over > 0 && (
        <p role="status">
          You will be {over} {over === 1 ? 'beat' : 'beats'} short at the count. Rewind to save time
          or try a different guild plan.
        </p>
      )}
      <button
        className="gold incident-submit"
        disabled={!success}
        onClick={() => send({ type: 'rescue', key: 'night', proof: moves })}
      >
        {heat ? 'Set the fire watch' : 'Fasten the line'} · {plan.cost}{' '}
        {plan.cost === 1 ? 'beat' : 'beats'}
      </button>
    </fieldset>
  );
}
