import { api } from '@/lib/atlas';
import { useEffect, useState, type FormEvent } from 'react';
import './engagement.css';

interface Board {
  period: 'week' | 'all';
  top: { place: number; name: string; points: number; you: boolean }[];
  you?: { name: string | null; points: number; place: number | null };
}

/** Opt-in board of chosen names. Points come only from server-graded stars and mark gains. */
export function Leaderboard({ signedIn, refresh }: { signedIn: boolean; refresh: number }) {
  const [period, setPeriod] = useState<'week' | 'all'>('all');
  const [board, setBoard] = useState<Board>();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [reload, bump] = useState(0);
  useEffect(() => {
    let live = true;
    api<Board>('board?period=' + period)
      .then((b) => live && Array.isArray(b?.top) && setBoard(b))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [period, refresh, reload]);
  async function save(name: string | null) {
    setError('');
    try {
      await api('board/name', { name });
      setEditing(false);
      bump((n) => n + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(String(new FormData(event.currentTarget).get('board-name') ?? ''));
  }
  const you = board?.you;
  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <div className="leaderboard-head">
        <h3 id="leaderboard-title">Hall of Stargazers</h3>
        <div role="group" aria-label="Period">
          {(['all', 'week'] as const).map((p) => (
            <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)}>
              {p === 'all' ? 'All time' : 'This week'}
            </button>
          ))}
        </div>
      </div>
      <p className="leaderboard-rule">
        One point per new star and one per mark tier gained. Only players who choose a name are
        listed.
      </p>
      {board && board.top.length === 0 && <p>No names yet. Be the first to take a place.</p>}
      {board && board.top.length > 0 && (
        <ol>
          {board.top.map((row) => (
            <li
              key={row.place + row.name}
              data-you={row.you || undefined}
              data-podium={row.place <= 3 ? row.place : undefined}
            >
              <span className="place">{row.place}</span>
              <span className="who">{row.name}</span>
              <span className="points">{row.points}</span>
            </li>
          ))}
        </ol>
      )}
      {signedIn && you && (
        <div className="leaderboard-you">
          {you.name && !editing ? (
            <>
              <p>
                Listed as <strong>{you.name}</strong>
                {you.place ? ' · place ' + you.place : ''} · {you.points}{' '}
                {you.points === 1 ? 'point' : 'points'}
              </p>
              <button type="button" className="secondary" onClick={() => setEditing(true)}>
                Change name
              </button>
              <button type="button" className="secondary" onClick={() => void save(null)}>
                Leave the board
              </button>
            </>
          ) : (
            <form onSubmit={submit}>
              <label>
                {you.name ? 'New public name' : 'Choose a public name to join'}
                <input
                  name="board-name"
                  defaultValue={you.name ?? ''}
                  minLength={3}
                  maxLength={20}
                  required
                  autoComplete="off"
                />
              </label>
              <small>Your account name and email are never shown. You can leave at any time.</small>
              <button className="secondary">{you.name ? 'Save name' : 'Join the board'}</button>
              {editing && (
                <button type="button" className="secondary" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              )}
            </form>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      )}
      {!signedIn && <p className="leaderboard-rule">Create an account to take a place.</p>}
    </section>
  );
}
