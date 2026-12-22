import { useId } from 'react';
import './river-art.css';

type Position = { x: number; y: number; scale?: number };

export function Lantern({ x, y, scale = 1, lit = true }: Position & { lit?: boolean }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      className={lit ? 'lamp-lit' : 'lamp-cold'}
    >
      <image href="/art/river/lantern.webp" x="-10" y="-16" width="20" height="30" />
    </g>
  );
}

// The waterline stays at the same local origin as the hull pitches. The wake
// and broken lantern reflections move with the current, independently of it.
export function Skiff({ x, y, scale = 1 }: Position) {
  const glow = useId();
  return (
    <g
      className="skiff river-skiff"
      style={{ transform: `translate(${x}px,${y}px) scale(${scale})` }}
    >
      <defs>
        <radialGradient id={glow}>
          <stop stopColor="#ffe99e" stopOpacity=".94" />
          <stop offset=".25" stopColor="#fe9d2b" stopOpacity=".44" />
          <stop offset="1" stopColor="#ee6815" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="translate(0 4)">
        <ellipse rx="23" ry="1.8" fill="#050808" opacity=".8" />
        {[-19, 19].map((left, i) => (
          <g key={left} transform={`translate(${left} 0)`}>
            <ellipse cy="3" rx="3.5" ry="7" fill={`url(#${glow})`} opacity=".53" />
            <path
              className="lamp-reflection"
              style={{ animationDelay: -i + 's' }}
              d="M-2 1h5m-6 1.4h4m-2 1.6h3m-3 1.4h1.7m-3 2h3m-1 2.4h1"
              fill="none"
              stroke="#ffd394"
              strokeWidth=".42"
            />
          </g>
        ))}
        <g className="skiff-pitch">
          <image href="/art/river/skiff.webp" x="-24" y="-23.6" width="48" height="24" />
          <g fill={`url(#${glow})`} className="deck-light">
            <circle cx="-19.8" cy="-9" r="5" />
            <circle cx="19.4" cy="-10" r="6.6" />
          </g>
        </g>
        <g fill="none" strokeLinecap="round" strokeWidth=".33" stroke="#e0e9df" opacity=".74">
          <path
            d="M-24 .4q4-.8 7-.2t6 .3m2-.1l5 .2M10 .5q7-.3 10-1.4l1 .1 1-.7 2 .3"
            opacity=".57"
          />
          <path
            className="bow-wave"
            d="M-32 .8l4 .2m3-.2q5 .4 9 .3m-7 1.4l6-.4M14 1q5-.3 7-1l1 .1 2-1m-13 3.3l4-.3 2 .1"
          />
          <path
            className="bow-wave"
            style={{ animationDelay: '-1.4s' }}
            d="M-25 3l7-.6m1 .1l4-.5m-16-.5l4 .3m4-.4l3 .2m21 1.8l8-.9m2 .2l2-.1 2-.3m-6 1.2h4"
          />
        </g>
      </g>
    </g>
  );
}

type Water = 'first-light' | 'moonrise' | 'flood';

function Shore({ light, height }: { light: Water; height: number }) {
  return (
    <image
      className="river-shore"
      href={`/art/river/${light}.webp`}
      width="400"
      height={height}
      preserveAspectRatio="xMidYMin slice"
    />
  );
}

export function Valley({
  night = false,
  tide,
  height = 160,
  shaded = false,
}: {
  night?: boolean;
  tide?: 'flood' | 'ebb';
  height?: number;
  shaded?: boolean;
}) {
  const id = useId();
  const flood = tide === 'flood';
  const dark = flood || night;
  const light = dark ? 'moonrise' : 'first-light';
  // A 400 x 160 painting. Taller boards crop an equal strip off each bank.
  const fit = height / 160;
  return (
    <g className="river-valley" data-tide={tide} aria-hidden="true" pointerEvents="none">
      <defs>
        <radialGradient id={id + '-mist'}>
          <stop stopColor="#e9f4f3" stopOpacity=".22" />
          <stop offset="1" stopColor="#e9f4f3" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + '-glow'}>
          <stop stopColor="#fff5c3" />
          <stop offset=".21" stopColor="#ffba48" stopOpacity=".6" />
          <stop offset="1" stopColor="#fc7604" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shore light={tide ? 'flood' : light} height={height} />
      {tide === 'ebb' && (
        <g className="ebb">
          <Shore light="first-light" height={height} />
        </g>
      )}
      <g transform={`translate(200 0) scale(${fit}) translate(-200 0)`}>
        <g fill={`url(#${id}-mist)`}>
          <ellipse className="river-mist" cx="184" cy="82" rx="79" ry="7" />
          <ellipse
            className="river-mist"
            style={{ animationDelay: '-9s' }}
            cx="285"
            cy="85"
            rx="102"
            ry="4"
          />
        </g>
        <g fill={`url(#${id}-glow)`} className="deck-light">
          <circle cx={flood ? 55 : 69} cy="71" r="7" />
          <circle cx={flood ? 100 : 102} cy="73" r="6" />
        </g>
        {[dark ? 264 : 310, 103].map((x, i) => (
          <g
            key={x}
            transform={`translate(${x} ${i ? 102 : 91})`}
            stroke={i || !dark ? '#ffe1a1' : '#f1ffff'}
            fill="none"
            strokeLinecap="round"
          >
            {[0, 1, 2].map((n) => (
              <path
                className="river-glint"
                style={{ animationDelay: -(n * 1.3 + i) + 's' }}
                key={n}
                transform={`translate(0 ${n * 4})`}
                strokeWidth=".42"
                opacity=".35"
                d={`M-3 ${n * 4}h4m1 1h2m-11 5h5m3 2h5m-8 6h3m-10 4h6m4 8h7m-14 3h6m-15 9h8m9 6h11`}
              />
            ))}
          </g>
        ))}
      </g>
      {shaded && <rect width="400" height={height} fill="#090f12" opacity=".43" />}
    </g>
  );
}

export function Crossing({
  low,
  held,
  released,
}: {
  low: boolean;
  held: boolean;
  released: boolean;
}) {
  const rope = held ? 'M55 81Q59 99 81 110' : 'M55 81Q87 112 146 117';
  const description = low
    ? released
      ? 'The ferry crosses at dawn.'
      : 'The landing steps emerge at dawn.'
    : held
      ? 'The ferry is moored in the flood.'
      : 'The flooded river pulls the ferry away from the landing.';
  return (
    <svg viewBox="0 0 400 160" role="img" aria-label={description}>
      <Valley tide={low ? 'ebb' : 'flood'} />
      {!low && (
        <g fill="none" className="moor-line">
          <path d={rope} stroke="#1b1610" strokeWidth="1.4" />
          <path d={rope} stroke="#dbba80" strokeWidth=".68" />
        </g>
      )}
      <Skiff
        x={released ? 336 : held ? 112 : 180}
        y={released ? 113 : held ? 110 : 117}
        scale={1.96}
      />
    </svg>
  );
}
