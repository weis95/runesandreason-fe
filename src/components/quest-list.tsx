import { nodes } from '@/lib/atlas';
import { starState } from '@/lib/progression';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';

type ListProps = {
  ids: number[];
  done: number[];
  selected?: number;
  next?: number;
  completionDates?: Record<number, string | null>;
  deathCounts?: Record<number, number>;
  onSelect: (id: number) => void;
};

export function QuestList({
  ids,
  done,
  selected,
  next,
  completionDates,
  deathCounts,
  onSelect,
}: ListProps) {
  return (
    <div className="quest-list">
      {ids.map((id) => {
        const state = starState(id, done);
        const date = completionDates?.[id];
        const deaths = deathCounts?.[id];
        const complete = state === 'complete';
        const locked = state === 'locked';
        return (
          <button
            type="button"
            key={id}
            data-state={id === next ? 'next' : state}
            aria-pressed={selected === undefined ? undefined : selected === id}
            onClick={() => onSelect(id)}
          >
            <QuestRune id={id} size={23} />
            <span>
              <strong>{nodes[id].title}</strong>
              <small>
                {complete && completionDates ? (
                  date ? (
                    <time dateTime={date}>
                      {new Date(date).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        timeZone: 'UTC',
                      })}
                    </time>
                  ) : (
                    'Date unavailable'
                  )
                ) : (
                  nodes[id].skill
                )}
                {!!deaths && <span> · Deaths: {deaths}</span>}
              </small>
            </span>
            <span className="quest-state">
              <Sigil name={complete ? 'check' : locked ? 'lock' : 'arrow'} size={17} />
              <span className={complete || locked ? 'sr-only' : undefined}>
                {complete ? 'Mastered' : locked ? 'Locked' : id === next ? 'Next' : 'Open'}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
