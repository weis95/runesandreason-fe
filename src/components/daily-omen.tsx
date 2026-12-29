import { nodes } from '@/lib/atlas';
import { dayKey, loadOmen, omenFor } from '@/lib/omen';
import { useEffect, useState } from 'react';
import './engagement.css';
import { QuestRune } from './quest-rune';

/** Mount with a key per player. Reads the date and storage, so render it on the client only. */
export function DailyOmen({
  storageKey,
  done,
  visit,
  onAnswer,
}: {
  storageKey: string;
  done: number[];
  /** Answering the omen counts as today's watch. */
  onAnswer?: () => void;
  visit: (id: number) => void;
}) {
  const [day, setDay] = useState(() => dayKey());
  const [answered, setAnswered] = useState(() => loadOmen(storageKey, day));
  useEffect(() => {
    // A tab left open overnight gets the new question when the player returns.
    const refresh = () => setDay(dayKey());
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const saved = answered?.day === day ? answered : undefined;
  const omen = saved ?? omenFor(day, done);
  if (!omen) return null;
  const { quest, options, choice } = omen;
  function choose(id: number) {
    const next = { ...omen!, choice: id };
    setAnswered(next);
    onAnswer?.();
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }
  return (
    <section className="daily-omen" aria-labelledby="daily-omen-title">
      <div className="overline">Today’s omen</div>
      <h3 id="daily-omen-title">Which skill does this describe?</h3>
      <p>{nodes[quest].objective}</p>
      <div className="omen-options" role="group" aria-label="Omen answers">
        {options.map((id) => (
          <button
            key={id}
            type="button"
            disabled={choice !== undefined}
            aria-pressed={choice === id}
            data-result={
              choice === undefined
                ? undefined
                : id === quest
                  ? 'right'
                  : choice === id
                    ? 'wrong'
                    : ''
            }
            onClick={() => choose(id)}
          >
            {nodes[id].skill}
          </button>
        ))}
      </div>
      <div role="status">
        {choice !== undefined && (
          <p>
            <strong>{choice === quest ? 'You remembered.' : 'Worth another look.'}</strong> You
            practiced {nodes[quest].skill} in {nodes[quest].title}. A new omen arrives tomorrow.
          </p>
        )}
      </div>
      {choice !== undefined && (
        <button type="button" className="secondary" onClick={() => visit(quest)}>
          <QuestRune id={quest} size={18} /> Show {nodes[quest].title}
        </button>
      )}
    </section>
  );
}
