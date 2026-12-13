const shapes: Record<string, React.ReactNode> = {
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
