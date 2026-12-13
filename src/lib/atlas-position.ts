import { nodes } from './atlas';

export interface AtlasPosition {
  quest: number;
  view: 'constellation' | 'world';
  playing: boolean;
}

export function positionKey(owner?: string) {
  return 'rune-and-reason.position.' + (owner ?? 'guest');
}

export function loadPosition(owner?: string): AtlasPosition | null {
  try {
    const saved = JSON.parse(localStorage.getItem(positionKey(owner)) ?? 'null');
    if (
      !saved ||
      !Number.isInteger(saved.quest) ||
      !nodes[saved.quest] ||
      !['world', 'constellation'].includes(saved.view) ||
      typeof saved.playing !== 'boolean'
    )
      return null;
    return saved;
  } catch {
    return null;
  }
}
export function savePosition(position: AtlasPosition, owner?: string) {
  try {
    localStorage.setItem(positionKey(owner), JSON.stringify(position));
  } catch {}
}
