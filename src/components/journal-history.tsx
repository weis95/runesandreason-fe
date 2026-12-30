import { constellations, nodes } from '@/lib/atlas';
import { useRef, useState } from 'react';
import { QuestList } from './quest-list';
import { Sigil } from './sigil';

type Props = {
  paid: boolean;
  done: number[];
  completionDates: Record<number, string | null>;
  deathCounts: Record<number, number>;
  onSelect: (id: number) => void;
};

export function JournalHistory({ paid, ...list }: Props) {
  const [query, search] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const charts = paid ? constellations : constellations.slice(0, 1);
  const term = query.trim().toLowerCase();
  const matches = charts.flatMap((chart) =>
    chart.quests
      .map((q) => q.id)
      .filter((id) =>
        [chart.title, nodes[id].title, nodes[id].skill].some((text) =>
          text.toLowerCase().includes(term),
        ),
      ),
  );
  const totalDeaths = Object.values(list.deathCounts).reduce((total, count) => total + count, 0);
  return (
    <section className="journal-history" aria-label="Quest history">
      <div className="journal-search">
        <Sigil name="search" />
        <input
          ref={input}
          type="search"
          aria-label="Search quests"
          placeholder="Find a quest or skill"
          value={query}
          onChange={(event) => search(event.currentTarget.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              search('');
              input.current?.focus();
            }}
          >
            <Sigil name="close" />
          </button>
        )}
      </div>
      <div className="journal-count" role="status">
        {term ? (
          matches.length === 0 ? (
            'No matching quests. Try a different name or skill.'
          ) : (
            matches.length + (matches.length === 1 ? ' match' : ' matches')
          )
        ) : (
          <>
            <span>
              {list.done.length} of {paid ? nodes.length : constellations[0].quests.length}{' '}
              completed
            </span>
            {totalDeaths > 0 && <span>Total deaths: {totalDeaths}</span>}
          </>
        )}
      </div>
      {term || !paid ? (
        <QuestList {...list} ids={matches} />
      ) : (
        <div className="journal-chapters">
          {charts.map((chart) => (
            <details key={chart.id} name="quest-history">
              <summary>
                <span>{chart.title}</span>
                <small>
                  {chart.quests.filter(({ id }) => list.done.includes(id)).length} /{' '}
                  {chart.quests.length}
                </small>
              </summary>
              <QuestList {...list} ids={chart.quests.map((q) => q.id)} />
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
