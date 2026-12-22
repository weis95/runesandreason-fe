import { useId } from 'react';
import './instrument-art.css';

export function Fire({
  width,
  height,
  ash = false,
}: {
  width: number;
  height: number;
  ash?: boolean;
}) {
  return (
    <g className={ash ? 'ash-fire' : 'live-fire'}>
      <image
        className="coal-light"
        href="/art/river/flame.webp"
        x={-width / 2}
        y={-height}
        width={width}
        height={height}
        preserveAspectRatio="none"
      />
      {[0, 1, 2].map((n) => (
        <circle
          key={n}
          className="cinder"
          cx={(n - 1) * width * 0.23}
          cy={-height * 0.6}
          r={width / 75}
          fill={ash ? '#d9b8ff' : '#ffce73'}
          style={{ animationDelay: -0.61 * n + 's' }}
        />
      ))}
    </g>
  );
}

// Reserve a consistent footprint for the instrument. Fuel affects the burn
// inside the opening, so a change in heat never moves the label or grate.
export function Furnace({
  size,
  heat,
  ash = false,
}: {
  size: number;
  heat: number;
  ash?: boolean;
}) {
  return (
    <g transform={`scale(${size / 80})`}>
      <image href="/art/river/hearth.webp" x="-40" y="-70" width="80" height="80" />
      {heat > 0 && <Fire width={53} height={Math.min(1, heat) * 46 + 7} ash={ash} />}
    </g>
  );
}

export function SignalFlag({ blue }: { blue: boolean }) {
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={id} x2="1" y2=".11">
          <stop stopColor="#130909" stopOpacity=".48" />
          <stop offset=".18" stopColor="#fff5ce" stopOpacity=".36" />
          <stop offset=".51" stopColor="#23121b" stopOpacity=".56" />
          <stop offset=".72" stopColor="#ffdc9e" stopOpacity=".3" />
          <stop offset="1" stopColor="#241211" stopOpacity=".36" />
        </linearGradient>
      </defs>
      <path d="M0 0V98" stroke="#181411" strokeWidth="5" />
      <path d="M-1 0V98" stroke="#a58050" strokeWidth="2" />
      <path d="M0-9L4-2L0 4L-4-2Z" fill="#f3ce88" stroke="#5b4528" />
      <path
        d="M1 1C20 -6 33 11 52 6Q66 1 82 8L65 20L80 37C44 30 55 42 23 32Q12 28 1 32Z"
        fill={blue ? '#247ae0' : '#cf3023'}
        stroke="#eec582"
        strokeWidth="1.3"
      />
      <path
        d="M1 1C20 -6 33 11 52 6Q66 1 82 8L65 20L80 37C44 30 55 42 23 32Q12 28 1 32Z"
        fill={'url(#' + id + ')'}
      />
      <path
        d="M9 5V27M19 5L21 13L28 16L21 18L19 26L17 18L11 15L17 13Z"
        stroke="#ebcc88"
        fill="#f6d696"
        strokeWidth=".8"
      />
    </g>
  );
}
