import { nodes } from '@/lib/atlas';
import { bossWatch } from '@/lib/boss-watch';
import type { Marks } from '@/lib/marks';
import './engagement.css';
import { QuestRune } from './quest-rune';

export function BossWatch({
  selected,
  done,
  flares,
  marks,
  weak = [],
  onReview,
}: {
  selected: number;
  done: number[];
  flares: number[];
  marks: Marks;
  /** Quests whose principle the player has explained wrongly, most missed first. */
  weak?: number[];
  onReview?: (quest: number) => void;
}) {
  const watch = bossWatch(selected, done, flares, weak);
  const defeated = done.includes(watch.boss);
  const gold = [...watch.quests, watch.boss].filter((id) => (marks[id] ?? 0) >= 3).length;
  const missing = watch.target - watch.scouts.length;
  return (
    <section className="boss-watch" aria-labelledby="boss-watch-title">
      <header>
        <QuestRune id={watch.boss} size={30} />
        <h3 id="boss-watch-title">{nodes[watch.boss].title}</h3>
        <span>
          {gold} / {watch.quests.length + 1} gold marks
        </span>
      </header>
      <div className="scout-line">
        <span className="scout-lamps" aria-hidden="true">
          {watch.quests.map((id) => (
            <i
              key={id}
              data-state={
                watch.scouts.includes(id) ? 'lit' : done.includes(id) ? 'recalled' : 'dark'
              }
            />
          ))}
        </span>
        <p>
          {watch.scouts.length} {watch.scouts.length === 1 ? 'scout' : 'scouts'} ahead ·{' '}
          {watch.shield
            ? 'Boss shield ready · protects one life. Gold still requires a flawless run.'
            : missing + ' more for a shield that saves one life'}
        </p>
      </div>
      <ol>
        {watch.tactics.map((tactic, i) => (
          <li
            key={tactic}
            data-known={defeated || i < watch.known}
            hidden={!defeated && i > watch.known}
          >
            {defeated || i < watch.known
              ? tactic
              : i === watch.known
                ? 'Next warning in ' + watch.toNext + (watch.toNext === 1 ? ' quest' : ' quests')
                : 'Unknown attack'}
          </li>
        ))}
      </ol>
      {watch.weakSpot !== undefined && !defeated && (
        <p className="boss-weak-spot">
          <strong>{nodes[watch.boss].title} has noticed a gap.</strong> The opening question will
          test {nodes[watch.weakSpot].skill.toLowerCase()} in {nodes[watch.weakSpot].title}. Solve
          it now to avoid the challenge, or answer in the fight to earn a shield.{' '}
          {onReview && (
            <button type="button" className="boss-review" onClick={() => onReview(watch.weakSpot!)}>
              Review {nodes[watch.weakSpot].title}
            </button>
          )}
        </p>
      )}
    </section>
  );
}
