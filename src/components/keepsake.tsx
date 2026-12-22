import type { RecordEntry } from '@/lib/voyage';
import { useState } from 'react';
import { Lantern, Skiff, Valley } from './river-art';

function Treasure({ index }: { index: number }) {
  return (
    <g
      transform="translate(200 80)"
      stroke="#ffdea0"
      strokeWidth="2"
      fill="#795333"
      strokeLinejoin="round"
    >
      <image href="/art/river/dial.webp" x="-43" y="-43" width="86" height="86" />
      {index === 0 && <path d="M-19 18Q6 10 5-18L23-10Q13 17 -19 18 M6-14L14-10 M-1 6L5 8L2 12" />}
      {index === 1 && <path d="M-13 22V-22L21-15L8-7L18-1L-13 4 M-5-16L-5-2" />}
      {index === 2 && <path d="M-20 1L-9-16L11-19L22 3L7 17H-13ZM0-11V10M-8-4L0 3L9-6" />}
      {index === 3 && (
        <g transform="rotate(32)">
          <circle cy="-12" r="9" />
          <path d="M0-3V12L6 20H15M3 16H11" />
        </g>
      )}
      {index === 4 && <Lantern x={0} y={0} scale={1.6} />}
      {index === 5 && (
        <g>
          <path d="M-13 2L-18 25L-6 19L-2 24L3 6L14 23L19 17L10 0" fill="#823326" />
          <circle cy="-5" r="16" fill="#a54330" />
          <path d="M-6 3V-13L7-5L-6 3" fill="none" />
        </g>
      )}
    </g>
  );
}

export function Keepsake({ item }: { item?: RecordEntry['keepsake'] }) {
  const [open, reveal] = useState(false);
  if (!item) return null;
  return (
    <aside className="keepsake">
      <button type="button" aria-expanded={open} onClick={() => reveal(!open)}>
        <svg viewBox="0 0 400 150" aria-hidden="true">
          <Valley night={item.night} />
          <Skiff x={item.night ? 330 : 70} y={128} scale={1.1} />
          <Treasure index={item.guild} />
        </svg>
        <span>
          {open ? 'Fold the note' : 'Inspect'} · {item.object}
        </span>
      </button>
      {open && (
        <div>
          <strong>{item.speaker}</strong>
          {item.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
    </aside>
  );
}
