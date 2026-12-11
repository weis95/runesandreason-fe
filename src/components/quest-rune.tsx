import { constellations } from '@/lib/atlas';

// Angular crowns inspired by the sixteen Viking-age rune forms, redrawn to
// share a joining point at (12, 16) with each constellation's lower carving.
const crowns = [
  'M12 16V2m0 7 8-7m-8 12 7-6',
  'M5 15V3l13 6v7l-6-4v4',
  'M12 16V2m0 2 7 5-7 5',
  'M12 16V2m0 2-8 6m8-1-6 5',
  'M12 16V2l8 5-8 4 8 5',
  'M12 16V2m0 11 8-9',
  'M12 16V2M5 4l14 10M5 14 19 4',
  'M12 16V2M4 5l15 8',
  'M12 16V2',
  'M12 16V2M4 13l16-9',
  'M12 16V2m0 9L5 4m7 7 7-7',
  'M6 3v8l12-6v10l-6-4v5',
  'M12 16V2L4 9m8-7 8 7',
  'M12 16V2l7 4-7 3 8 4-8 3',
  'M12 16V2l8 7',
  'M12 16V2m0 5-7 7m7-7 7 7',
];

const feet = [
  'M12 16v6',
  'M12 16v6l7-5',
  'M12 16v6l-7-5',
  'M12 16v3l-5 4m5-4 5 4',
  'M12 16l5 4-5 3-5-3z',
  'M12 16v7m0-4 7-4m-7 4-7-4',
  'M12 16l-5 5h10',
];

const carvings = new Map(
  constellations.flatMap((chart, realm) =>
    chart.quests.map(({ id }, index) => [id, crowns[index] + feet[realm]] as const),
  ),
);

export function QuestRune({ id, size = 18 }: { id: number; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 26" fill="none">
      <path
        d={carvings.get(id)}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
