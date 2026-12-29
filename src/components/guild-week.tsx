import { api } from '@/lib/atlas';
import { useEffect, useState } from 'react';
import './engagement.css';

interface Week {
  start: string;
  stars: number;
  goal: number;
  mine?: number;
}

/** A shared weekly goal: every player's stars count toward one lantern. */
export function GuildWeek({ refresh }: { refresh: number }) {
  const [week, setWeek] = useState<Week>();
  useEffect(() => {
    let live = true;
    api<Week>('guild-week')
      .then((w) => {
        // A missing or malformed total hides the panel instead of breaking the page.
        if (live && Number.isFinite(w?.stars) && Number.isFinite(w?.goal) && w.goal > 0) setWeek(w);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [refresh]);
  if (!week) return null;
  const share = Math.min(week.stars / week.goal, 1);
  return (
    <section className="guild-week" aria-labelledby="guild-week-title">
      <div className="overline">This week in the observatory</div>
      <h3 id="guild-week-title">
        {week.stars >= week.goal ? 'The great lantern is lit' : 'Light the great lantern'}
      </h3>
      <div
        className="guild-meter"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={week.goal}
        aria-valuenow={Math.min(week.stars, week.goal)}
        aria-label="Stars lit this week by all players"
      >
        <b style={{ width: share * 100 + '%' }} />
      </div>
      <p>
        {week.stars.toLocaleString('en-GB')} of {week.goal.toLocaleString('en-GB')} stars lit by
        every player since Monday
        {week.mine ? ' · ' + week.mine + ' of them yours' : ''}.
      </p>
    </section>
  );
}
