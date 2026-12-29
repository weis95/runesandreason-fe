interface FamiliarOffer {
  id: string;
  title: string;
  brief: string;
  options: string[];
  durations: number[];
  retry: boolean;
}
export interface FamiliarSlot {
  slot: number;
  name: string;
  awake: boolean;
  wakesAt: number;
  running?: {
    title: string;
    instruction: string;
    hours: number;
    startedAt: string;
    endsAt: string;
    ready: boolean;
  };
  offer?: FamiliarOffer;
}
export interface FamiliarView {
  now: string;
  trust: number;
  slots: FamiliarSlot[];
  log: { title: string; success: boolean; result: string; at: string }[];
  total: number;
}
export interface FamiliarReport {
  title: string;
  success: boolean;
  instruction: string;
  result: string;
  why: string;
  flaw?: string;
  sound?: string;
  rewards: { ember: boolean; bank?: number; points: number; trust: boolean };
}

export const durationLabels: Record<number, string> = {
  0.25: 'Quick · 15 min',
  3: 'Long · 3 hours',
  9: 'Overnight · 9 hours',
};
export const durationRewards: Record<number, string> = {
  0.25: 'Trust',
  3: 'Trust · restores a spent ember',
  9: 'Trust · restores a spent ember',
};

export function remaining(ms: number) {
  if (ms <= 0) return 'Returned';
  const m = Math.ceil(ms / 60000);
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60);
  return h + ' h ' + String(m % 60).padStart(2, '0') + ' min';
}
