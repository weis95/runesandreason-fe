import { api } from '@/lib/atlas';
import type { FamiliarReport, FamiliarView } from '@/lib/familiars';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * Loads a player's familiars, ticks their timers against the server clock and
 * notices when an errand returns: a toast, a "(1)" in the tab title and a chime.
 */
export function useFamiliars(
  owner: string | undefined,
  onReturn: (title: string) => void,
  onBank?: (embers: number) => void,
) {
  const [view, setView] = useState<{ owner: string; data: FamiliarView }>();
  const active = useRef(owner);
  const request = useRef(0);
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const announced = useRef(new Set<string>());
  const notify = useRef(onReturn);
  useEffect(() => {
    notify.current = onReturn;
  });

  const receive = useCallback(
    (data: FamiliarView) => {
      if (!owner || active.current !== owner || !Array.isArray(data?.slots) || !data.now) return;
      // Invalidate outstanding refreshes when a send or collection has superseded them.
      request.current++;
      const time = Date.now();
      setNow(time);
      setSkew(Date.parse(data.now) - time);
      setView({ owner, data });
    },
    [owner],
  );

  const load = useCallback(async () => {
    if (!owner) return;
    const id = ++request.current;
    try {
      const v = await api<FamiliarView>('familiars');
      if (request.current === id) receive(v);
    } catch {}
  }, [owner, receive]);

  useEffect(() => {
    active.current = owner;
    announced.current = new Set();
    if (!owner) return;
    void load();
    const refresh = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      active.current = undefined;
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [owner, load]);

  // A signed-out page shows nothing, even if the last player's view is still in state.
  const current = owner && view?.owner === owner ? view.data : undefined;
  const running = useMemo(() => current?.slots.filter((s) => s.running) ?? [], [current]);
  const serverNow = now + skew;
  // The page wakes only when the next familiar is due, not every second.
  // Countdown text ticks inside its own small component (useClock).
  const nextEnd = running
    .map((s) => Date.parse(s.running!.endsAt))
    .filter((end) => end > serverNow)
    .sort((a, b) => a - b)[0];
  useEffect(() => {
    if (nextEnd === undefined) return;
    const id = setTimeout(
      () => setNow(Date.now()),
      Math.max(nextEnd - (Date.now() + skew), 0) + 50,
    );
    return () => clearTimeout(id);
  }, [nextEnd, skew]);
  const returned = useMemo(
    () => running.filter((s) => Date.parse(s.running!.endsAt) <= serverNow),
    [running, serverNow],
  );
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
    const strip = () => document.title.replace(/^\(\d+\) /, '');
    document.title = (returned.length ? '(' + returned.length + ') ' : '') + strip();
    // Signing out, leaving the page or collecting removes the count from the tab title.
    return () => {
      document.title = strip();
    };
  }, [returned.length]);

  async function send(slot: number, errand: string, choice: number, hours: number) {
    const v = await api<FamiliarView>('familiars/send', { slot, errand, choice, hours, owner });
    receive(v);
  }
  async function collect(slot: number) {
    const r = await api<{ report: FamiliarReport; view: FamiliarView }>('familiars/collect', {
      slot,
      owner,
    });
    receive(r.view);
    if (owner && active.current === owner && r.report.rewards.bank !== undefined)
      onBank?.(r.report.rewards.bank);
    return r.report;
  }
  return { view: current, skew, serverNow, returned: returned.length, send, collect, reload: load };
}

/** A one-second clock for countdown text, kept local so only that text re-renders. */
export function useClock(skew: number, active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now + skew;
}
