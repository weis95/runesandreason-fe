import { markNames, nextMark } from '@/lib/marks';
import './engagement.css';

export function MarkPips({ mark }: { mark: number }) {
  return (
    <span className="mark-pips" data-mark={mark} aria-hidden="true">
      {mark >= 4 ? '✦' : '●'.repeat(mark)}
    </span>
  );
}

export function MarkResult({
  mark,
  best,
  story,
  busy,
  replay,
}: {
  mark: number;
  best: number;
  /** A replay of this quest also replaces a recorded decision. */
  story: boolean;
  busy: boolean;
  replay: () => void;
}) {
  const goal = nextMark(best);
  return (
    <section className="mark-result" data-mark={mark} aria-label="Quest mark">
      <MarkPips mark={mark} />
      <div>
        <strong>
          {mark === 4 ? 'Keeper’s Vow fulfilled' : markNames[mark] + ' mark'}
          {best > mark && ' · Best: ' + markNames[best]}
        </strong>
        {goal && <p>{goal}</p>}
        {goal && story && <p>A replay replaces the decision you just recorded.</p>}
        {goal && (
          <button type="button" className="secondary" disabled={busy} onClick={replay}>
            Replay for {markNames[best + 1]}
          </button>
        )}
      </div>
    </section>
  );
}
