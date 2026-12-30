import { nodes } from '@/lib/atlas';
import './engagement.css';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';

type Props = {
  completed: number[];
  principleTotal: number;
  explained?: number[];
  missed?: number[];
  due: number[];
  review: (id: number) => void;
};

/** Keep the most useful practice in sight even on a fully completed save. */
export function JournalPractice({
  completed,
  principleTotal,
  explained,
  missed = [],
  due,
  review,
}: Props) {
  const available = new Set(completed);
  const items = [
    ...new Set([...missed, ...due, ...completed.filter((id) => !explained?.includes(id))]),
  ].filter((id) => available.has(id));
  if (!completed.length)
    return (
      <p className="journal-empty">Complete your first quest to practice its question here.</p>
    );
  const row = (id: number) => {
    const retry = missed.includes(id);
    return (
      <button type="button" className="secondary" key={id} onClick={() => review(id)}>
        <QuestRune id={id} size={24} />
        <span>
          {nodes[id].title}
          <small data-retry={retry || undefined}>
            {explained &&
              (retry ? 'Try again · ' : due.includes(id) ? 'Due for review · ' : 'Unanswered · ')}
            {nodes[id].skill}
          </small>
        </span>
        <Sigil name="arrow" size={16} />
      </button>
    );
  };
  return (
    <section className="journal-principles" aria-label="Principles">
      {explained && (
        <strong>
          {explained.length} of {principleTotal} principles understood
        </strong>
      )}
      {items.length > 0 ? (
        <>
          <p>Choose a question to try again without replaying the quest.</p>
          {items.slice(0, 3).map(row)}
          {items.length > 3 && (
            <details>
              <summary>
                {items.length - 3} more {items.length === 4 ? 'question' : 'questions'}
              </summary>
              {items.slice(3).map(row)}
            </details>
          )}
        </>
      ) : (
        <p>You’re caught up. Select any completed star to practice again.</p>
      )}
    </section>
  );
}
