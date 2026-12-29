import { constellations, nodes } from '@/lib/atlas';
import { QuestRune } from './quest-rune';

type Props = {
  paid: boolean;
  done: number[];
  completionDates: Record<number, string | null>;
  deathCounts: Record<number, number>;
  onSelect: (id: number) => void;
};

export function JournalHistory({ paid, done, completionDates, deathCounts, onSelect }: Props) {
  function entries(chart: (typeof constellations)[number]) {
    return (
      <div className="journal">
        {chart.quests.map(({ id: i }) => {
          const n = nodes[i];
          const date = completionDates[i];
          return (
            <button key={i} onClick={() => onSelect(i)}>
              <QuestRune id={i} />
              <span>{n.title}</span>
              <small className="journal-completion">
                <span>Deaths: {deathCounts[i]}</span>
                {done.includes(i) && (
                  <>
                    <span>Mastered</span>
                    {date ? (
                      <time dateTime={date}>
                        {new Date(date).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </time>
                    ) : (
                      <span>Date unavailable</span>
                    )}
                  </>
                )}
              </small>
            </button>
          );
        })}
      </div>
    );
  }
  if (!paid) return entries(constellations[0]);
  return (
    <section className="journal-chapters" aria-label="Quest history">
      {constellations.map((chart) => (
        <details key={chart.id} name="quest-history">
          <summary>
            <span>{chart.title}</span>
            <small>
              {chart.quests.filter(({ id }) => done.includes(id)).length} / {chart.quests.length}
            </small>
          </summary>
          {entries(chart)}
        </details>
      ))}
    </section>
  );
}
