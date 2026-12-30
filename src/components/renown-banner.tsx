import { rankFor } from '@/lib/renown';
import './engagement.css';
import { Sigil } from './sigil';

/** Shown after a first clear: a rank-up, the next rank, today's watch and banked embers. */
export function RenownBanner({
  before,
  after,
  watch,
  grew,
  embers = 2,
  signedIn = false,
  note = '',
}: {
  before: number;
  after: number;
  watch: number;
  grew: boolean;
  embers?: number;
  signedIn?: boolean;
  note?: string;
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
        <div className="renown-watch" data-grew={grew || undefined}>
          <Sigil name="clock" size={15} />
          <span>
            {watch === 1
              ? 'Watch begun · a quest or an omen keeps it lit tomorrow'
              : watch + '-day watch' + (grew ? ' · kept alive' : '')}
          </span>
          <span className="embers" aria-label={embers + ' of 2 embers banked'}>
            {[0, 1].map((i) => (
              <i key={i} data-lit={i < embers || undefined} aria-hidden="true" />
            ))}
          </span>
        </div>
      )}
      {note && <p className="renown-note">{note}</p>}
      {watch > 0 && (
        <details className="ember-guide">
          <summary>
            {embers === 2 ? 'Ember bank full' : 'Ember bank'} · {embers} of 2
          </summary>
          <p>
            Two banked embers cover two missed days, one per day. The bank holds two. Extra embers
            don’t carry over.
          </p>
          <p>
            A new gold mark{signedIn ? ' or a correct first answer' : ''} can restore one spent
            ember per day{signedIn ? ' in total' : ''}.
          </p>
        </details>
      )}
    </section>
  );
}
