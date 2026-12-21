import { useId } from 'react';
export function Skiff({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g
      className="skiff"
      style={{ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')' }}
    >
      <ellipse cy={5} rx={18} ry={3} fill="#b9ece2" opacity=".27" />
      <path fill="#d2955b" stroke="#382a26" d="M-17 0H17L10 6H-11Z" />
      <path stroke="#ebcc91" d="M0 -25V0M-17 -1H17" />
      <path d="M-2 -23Q-18 -9 -12 -3H-2ZM2 -19L14 -4H2Z" fill="#fff0bd" />
      <path d="M1 -26L12 -24L1 -21Z" fill="#e68647" />
    </g>
  );
}

export function Valley({ night = false }: { night?: boolean }) {
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={night ? '#101e31' : '#27495b'} />
          <stop offset=".46" stopColor={night ? '#67718a' : '#d99d69'} />
          <stop offset="1" stopColor="#172834" />
        </linearGradient>
        <linearGradient id={id + 'w'} x2=".24" y2="1">
          <stop stopColor="#82b3aa" />
          <stop offset=".4" stopColor="#355f69" />
          <stop offset="1" stopColor="#132e3b" />
        </linearGradient>
      </defs>
      <path d="M0 0H400V180H0Z" fill={'url(#' + id + ')'} />
      {Array.from({ length: 27 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 79) % 400}
          cy={(i * 31) % 49}
          r={i % 3 === 0 ? 1 : 0.5}
          fill="#f3deb7"
        />
      ))}
      <circle cx="268" cy="33" r="20" fill="#fdd897" opacity=".12" />
      <circle cx="268" cy="33" r="13" fill="#fff2c5" />
      <path
        fill="#495362"
        d="M0 50L60 23L107 62L184 10L225 55L247 39L311 68L364 20L400 46V111H0Z"
      />
      <path
        fill="#ebd6b7"
        opacity=".63"
        d="M145 36L184 10L207 36L185 23L180 30L172 24Z M343 39L364 20L386 36L363 29Z"
      />
      <path fill="#203841" d="M0 16L74 57L189 70L274 79L330 45L400 24V112H0Z" />
      <path fill={'url(#' + id + 'w)'} d="M0 68Q145 59 210 73T400 66V180H0Z" />
      <path
        fill="#172f34"
        d="M0 58Q50 53 131 77L64 88L0 84ZM400 49L255 78L323 86L400 79ZM0 151L93 172L220 180H0ZM400 145L285 180H400Z"
      />
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          d={'M' + ((i * 83) % 376) + ' ' + (87 + ((i * 7) % 86)) + 'h' + ((i % 5) * 4 + 7)}
          stroke={i % 4 ? '#bce3d6' : '#f1cd96'}
          strokeWidth={i % 3 ? 0.8 : 1.6}
          opacity=".35"
          className="waterline"
        />
      ))}
      {[12, 25, 78, 112, 283, 373, 389].map((x, i) => (
        <path
          key={x}
          transform={
            'translate(' + x + ' ' + (x < 120 ? 68 : 65) + ') scale(' + (i % 2 ? 0.7 : 1) + ')'
          }
          d="M0 -36L-7 -18H-4L-11 -7H-7L-14 3H14L7 -7H11L4 -18H7Z"
          fill="#14282d"
        />
      ))}
      {[51, 329, 353].map((x, i) => (
        <g key={x} transform={'translate(' + x + ' ' + (i === 1 ? 52 : 64) + ')'}>
          <path fill="#16292c" d="M-11 5V-21L0 -39L11 -21V5Z" />
          <path stroke="#f8d585" strokeWidth="4" d="M-4 -15v8 M4 -15v8" />
          <path fill="#b97353" d="M-15 -19L0 -40L15 -19Z" />
        </g>
      ))}
    </g>
  );
}
