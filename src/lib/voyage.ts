import type { Chimes } from './chimes';
import type { Incident } from './incident';
import type { NightWatch } from './night-watch';
export interface Decision {
  key: string;
  title: string;
  story: string;
  options: [string, string][];
  threshold?: number;
  forecasts?: { beats: number[]; budget: number; watch: string }[];
  boss?: number;
  partner?: { id: number; titles: string[] };
}
interface LinkScene {
  key: number;
  a: number;
  b: number;
  board: Incident;
  cleared: boolean;
}
export interface Rescue {
  river?: {
    work?: {
      key: 'repair' | 'divert';
      title: string;
      task: string;
      field: Chimes | { device: 'tow'; slots: 3; bank: string } | { device: 'relay'; slots: 4 };
    };
    night?: NightWatch;
    watchCosts?: { hearth: number; rigging: number; late: boolean; count: number };
    receipts?: [string, string][];
    calls: { name: string; message: string }[];
    heard: boolean;
    resolved: boolean;
    dilemma: boolean;
    bank?: string;
    keeper: string;
    status: string[];
    story: string[];
    tow: boolean;
    school: boolean;
    pilot: boolean;
  };
  saved?: string[];
  opportunities?: string[];
  pendingSupport?: boolean;
  launchBy?: number;
  budget: number;
  used: number;
  boats: number;
  turns: string[];
  dispatched?: string[];
  ending?: string;
  lost: boolean;
  actions: { key: string; label: string; cost: number }[];
  log: string[];
  report?: string;
  watch: string;
  duplicate: string;
}
export interface RecordEntry {
  keepsake?: { guild: number; speaker: string; object: string; lines: string[]; night: boolean };
  technical?: string;
  title: string;
  choice: string;
  result: string;
  lesson: string;
}
export interface Voyage {
  owner?: string;
  revision?: number;
  boat: string;
  choices: Record<string, number>;
  ending?: string;
  endings?: string[];
  decisions: Decision[];
  links: LinkScene[];
  finale?: Rescue;
  records: Record<number, RecordEntry[]>;
}
export type Order =
  | { type: 'choose'; key: string; value: number; boat?: string }
  | { type: 'bridge'; key: number; moves: number[] }
  | { type: 'rescue'; key: string; proof?: number[] };
export function pending(v: Voyage) {
  return (
    v.decisions.filter((d) => v.choices[d.key] === undefined).length +
    v.links.filter((l) => !l.cleared).length
  );
}
export function report(v: Voyage) {
  const key = v.finale
    ? 'The final rescue'
    : (v.decisions.find((d) => v.choices[d.key] === undefined)?.title ??
      v.links.find((l) => !l.cleared)?.board.title);
  return key ?? 'The eighth light';
}
export function news(v: Voyage) {
  if (v.ending) return 'Mara’s mother is home. Your crews can rehearse another route.';
  if (v.finale) return 'Three distress calls. Two boats. The eighth light is still burning.';
  const event = v.decisions
    .filter((d) => d.threshold !== undefined && v.choices[d.key] !== undefined)
    .at(-1);
  return (
    event?.options[v.choices[event.key]][1] ??
    'Seven bells sound the all-clear. An eighth light is still burning on the ridge.'
  );
}
