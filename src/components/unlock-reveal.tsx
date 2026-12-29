import { chartFor, constellations, missingRequirements, nodes } from '@/lib/atlas';
import { chartLayout, leadsTo, pathState, starState, unlockedBy } from '@/lib/progression';
import { runes } from '@/lib/runes';
import { regions } from '@/lib/world-tree';
import { useEffect, useRef, type CSSProperties } from 'react';
import './progression.css';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';

/** Replays the moment a star is earned: it ignites, its paths extend, new stars appear. */
export function UnlockReveal({
  id,
  done,
  member = false,
}: {
  id: number;
  done: number[];
  member?: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    // The result heading takes focus for screen readers and scrolls past the reveal.
    const frame = requestAnimationFrame(() =>
      section.current?.scrollIntoView?.({ block: 'start' }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const chart = chartFor(id);
  const { stars, paths } = chartLayout(chart);
  const opened = unlockedBy([id], done);
  const lit = stars.filter((star) => done.includes(star.id)).length;
  const mastered = lit === stars.length;
  const waiting = leadsTo(id).find((child) => starState(child, done) === 'locked');
  const tone = regions.find((region) => region.chart.id === chart.id)?.tone;
  return (
    <section
      ref={section}
      className={'unlock-reveal' + (mastered ? ' mastered' : '')}
      style={{ '--realm-tone': tone } as CSSProperties}
      aria-label="Constellation progress"
    >
      <svg viewBox="0 0 300 100" aria-hidden="true">
        {paths.map(({ from, to }) => (
          <line
            key={from.id + '-' + to.id}
            x1={from.wide[0] * 3}
            y1={from.wide[1]}
            x2={to.wide[0] * 3}
            y2={to.wide[1]}
            style={{ transformOrigin: `${from.wide[0] * 3}px ${from.wide[1]}px` }}
            className={
              pathState(from.id, to.id, done) +
              (from.id === id && opened.includes(to.id) ? ' drawing' : '')
            }
          />
        ))}
        {stars.map((star) => {
          const earned = star.id === id;
          const fresh = opened.includes(star.id);
          const radius = earned || fresh ? 8.5 : star.id === chart.boss ? 6.5 : 5;
          return (
            <g key={star.id} transform={`translate(${star.wide[0] * 3} ${star.wide[1]})`}>
              {(earned || fresh) && (
                <circle r={radius} className={'burst ' + (earned ? 'earned' : 'fresh')} />
              )}
              <g
                className={[
                  'reveal-star',
                  starState(star.id, done),
                  earned && 'earned',
                  fresh && 'fresh',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <circle r={radius} />
                <g transform={`translate(${-radius * 0.75} ${-radius * 0.75})`}>
                  <QuestRune id={star.id} size={radius * 1.5} />
                </g>
              </g>
            </g>
          );
        })}
      </svg>
      <p className="reveal-count">
        <strong>
          {mastered
            ? 'Every star is lit'
            : opened.length > 1
              ? 'New paths opened'
              : opened.length
                ? 'New path opened'
                : 'Another star lit'}
        </strong>
        <span>
          {lit} of {stars.length} stars in {chart.title}
        </span>
      </p>
      {opened.length > 0 && (
        <ul>
          {opened.map((quest, index) => {
            const rune = runes.find((r) => r.id === quest);
            const realm = constellations.find((c) => c.root === quest && c.root !== 0);
            return (
              <li key={quest} style={{ '--order': index } as CSSProperties}>
                <QuestRune id={quest} size={22} />
                <span>
                  <strong>{realm ? realm.title : nodes[quest].title}</strong>
                  <small>
                    {realm
                      ? 'Constellation gateway' + (member ? '' : ' · Lantern Guild')
                      : quest === chart.boss
                        ? 'Boss quest'
                        : nodes[quest].skill + (rune ? ' · Earns the ' + rune.name + ' rune' : '')}
                  </small>
                </span>
                <Sigil name={realm && !member ? 'lock' : 'unlock'} size={17} />
              </li>
            );
          })}
        </ul>
      )}
      {waiting !== undefined && (
        <p className="reveal-waiting">
          {nodes[waiting].title} opens after{' '}
          {missingRequirements(waiting, done)
            .map((quest) => nodes[quest].title)
            .join(' and ')}
          .
        </p>
      )}
    </section>
  );
}
