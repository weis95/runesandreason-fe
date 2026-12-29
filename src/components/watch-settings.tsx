import { api } from '@/lib/atlas';
import type { Watch } from '@/lib/renown';
import { useState } from 'react';
import './engagement.css';

/** Opt-in evening reminder, sent only while a watch is lit and not yet kept. */
export function WatchSettings({
  owner,
  watch,
  onChange,
}: {
  owner: string | undefined;
  watch?: Watch;
  onChange: (w: Watch) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Shows the choice at once; the server's answer confirms or reverts it.
  const [pending, setPending] = useState<boolean>();
  const on = pending ?? !!watch?.remind;
  async function toggle() {
    setBusy(true);
    setError('');
    setPending(!on);
    try {
      const r = await api<{ rhythm: Watch }>('watch', {
        kind: 'remind',
        owner,
        remind: !on,
        // Minutes east of UTC, so 18:00 means the player's evening.
        offset: -new Date().getTimezoneOffset(),
      });
      onChange(r.rhythm);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setPending(undefined);
    }
  }
  return (
    <section className="watch-settings" aria-labelledby="watch-settings-title">
      <h3 id="watch-settings-title">Watch reminders</h3>
      <p>
        One email in your evening, only on days your watch is lit and not yet kept. Each email has a
        one-click stop link.
      </p>
      <label>
        <input type="checkbox" checked={on} disabled={busy} onChange={() => void toggle()} />
        Email me before my watch goes out
      </label>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
