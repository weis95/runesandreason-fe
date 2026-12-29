import { api } from '@/lib/atlas';
import type { FamiliarReport, FamiliarView } from '@/lib/familiars';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads a player's familiars, ticks their timers against the server clock and
 * notices when an errand returns: a toast, a "(1)" in the tab title and a chime.
 */
export function useFamiliars(owner: string | undefined, onReturn: (title: string) => void) {
  const [view, setView] = useState<FamiliarView>();
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const announced = useRef(new Set<string>());
  const notify = useRef(onReturn);
  useEffect(() => {
    notify.current = onReturn;
  });

  const load = useCallback(async () => {
    if (!owner) return;
    try {
      const v = await api<FamiliarView>('familiars');
      // An unexpected response hides the familiars instead of breaking the page.
      if (!Array.isArray(v?.slots) || !v.now) return;
      // The server's clock decides when an errand is back; correct for this device's clock.
      setSkew(Date.parse(v.now) - Date.now());
      setView(v);
    } catch {}
  }, [owner]);

  useEffect(() => {
    announced.current = new Set();
    if (!owner) return;
    // State is set only after the request resolves, not during this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const refresh = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [owner, load]);

  // A signed-out page shows nothing, even if the last player's view is still in state.
  const current = owner ? view : undefined;
  const running = current?.slots.filter((s) => s.running) ?? [];
  const live = running.length > 0;
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [live]);

  const serverNow = now + skew;
  const returned = running.filter((s) => Date.parse(s.running!.endsAt) <= serverNow);
  useEffect(() => {
    for (const s of returned) {
      const key = s.slot + s.running!.endsAt;
      if (announced.current.has(key)) continue;
      announced.current.add(key);
      // Errands that were already back when the page opened are shown but not announced.
      if (!s.running!.ready) notify.current(s.name + ' is back: ' + s.running!.title);
    }
  }, [returned]);

  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, '');
    document.title = (returned.length ? '(' + returned.length + ') ' : '') + base;
  }, [returned.length]);

  async function send(slot: number, errand: string, choice: number, hours: number) {
    const v = await api<FamiliarView>('familiars/send', { slot, errand, choice, hours, owner });
    setSkew(Date.parse(v.now) - Date.now());
    setView(v);
  }
  async function collect(slot: number) {
    const r = await api<{ report: FamiliarReport; view: FamiliarView }>('familiars/collect', {
      slot,
      owner,
    });
    setView(r.view);
    return r.report;
  }
  return { view: current, serverNow, returned: returned.length, send, collect, reload: load };
}
