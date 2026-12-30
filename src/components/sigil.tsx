const shapes: Record<string, React.ReactNode> = {
  search: (
    <>
      <circle cx="10" cy="10" r="6.8" />
      <path d="m15 15 6 6" />
    </>
  ),
  list: <path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1" />,
  eye: (
    <>
      <path d="M2 12Q12 0 22 12Q12 24 2 12Z" />
      <circle cx="12" cy="12" r="3.3" />
      <path d="M12 2v3m0 14v3" />
    </>
  ),
  book: (
    <>
      <path d="M3 5q5-2 9 2 5-4 9-2v14q-5-2-9 1-4-3-9-1zM12 7v13M5 8l4 1m6 0 4-1" />
    </>
  ),
  gem: <path d="m12 2 9 10-9 10-9-10zM3 12h18M12 2l-4 10 4 10 4-10z" />,
  rings: (
    <>
      <circle cx="12" cy="12" r="7" />
      <ellipse cx="12" cy="12" rx="4" ry="11" transform="rotate(42 12 12)" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  scales: <path d="M12 3v17m-4 1h8M3 7l9-2 9 2M5 7l-4 8h8zm14 0-4 8h8z" />,
  star: (
    <>
      <path d="m12 1 2.5 8.5L22 12l-7.5 2.5L12 23l-2.5-8.5L2 12l7.5-2.5z" />
      <path d="m5 5 3 3m8 8 3 3M5 19l3-3m8-8 3-3" />
    </>
  ),
  atlas: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="m16 7-2 7-6 3 2-7zM12 1v3m0 16v3M1 12h3m16 0h3" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M16 10V6a4 4 0 0 1 7 0M12 14v3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4 21c0-9 16-9 16 0" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6v7l4 2" />
    </>
  ),
  pin: <path d="m14 3 7 7-3 1-4 4-1 5-9-9 5-1 4-4zM9 15l-6 6" />,
  clear: <path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  up: <path d="M12 20V4m-7 7 7-7 7 7" />,
  down: <path d="M12 4v16m-7-7 7 7 7-7" />,
  flare: (
    <path d="M13 2q2 5-2 9Q8 10 8 7c-8 9 0 15 4 15 6 0 11-7 4-15l-1 5q0-6-2-10ZM9 20q-1-3 3-6 5 5 1 8" />
  ),
  scroll: (
    <path d="M6 3h13a2 2 0 0 1 2 2v3h-4M7 16V5a2 2 0 0 0-4 0v2h4m12-4a2 2 0 0 0-2 2v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-1h9v1a3 3 0 0 0 3 3M10 8h4m-4 4h3" />
  ),
  rewind: <path d="M12 12 21 5v14zM3 12l9-7v14z" />,
  repeat: <path d="M4 10a8 8 0 1 1 2 8M4 4v6h6" />,
  switch: <path d="M3 8h17l-4-4M21 16H4l4 4" />,
  undo: <path d="M4 10h10a6 6 0 0 1 0 12h-2M4 10l5-5m-5 5 5 5" />,
  arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
  check: <path d="m4 12 5 5L20 6" />,
};
export function Sigil({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name] ?? shapes.star}
    </svg>
  );
}
