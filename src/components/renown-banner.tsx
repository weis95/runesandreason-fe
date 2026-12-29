import { rankFor } from '@/lib/renown';
import './engagement.css';
import { Sigil } from './sigil';

/** Shown after a first clear: a rank-up, the next rank, and today's watch. */
export function RenownBanner({
  before,
  after,
  watch,
  grew,
}: {
  before: number;
  after: number;
  watch: number;
  grew: boolean;
}) {
  const was = rankFor(before);
  const rank = rankFor(after);
  const promoted = rank.index > was.index;
  return (
    <section className={'renown' + (promoted ? ' promoted' : '')} aria-label="Renown">
      <div className="renown-rank">
        <Sigil name="star" size={promoted ? 30 : 22} />
        <div>
          <small>{promoted ? 'New rank' : 'Rank'}</small>
          <strong>{rank.title}</strong>
        </div>
      </div>
      {rank.next && (
        <div className="renown-next">
          <span>
            {rank.next.stars - after} {rank.next.stars - after === 1 ? 'star' : 'stars'} to{' '}
            {rank.next.title}
          </span>
          <i>
            <b style={{ width: rank.progress * 100 + '%' }} />
          </i>
        </div>
      )}
      {watch > 0 && (
        <p className="renown-watch" data-grew={grew || undefined}>
          <Sigil name="clock" size={15} />
          {watch === 1 ? 'Watch begun · come back tomorrow to keep it lit' : watch + '-day watch'}
          {grew && watch > 1 ? ' · kept alive' : ''}
        </p>
      )}
    </section>
  );
}
