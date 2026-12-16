'use client';
import {
  api,
  chartDestination,
  chartFor,
  constellations,
  freeLessons,
  guestMarkers,
  guestSolutions,
  missingRequirements,
  nextStar,
  nodes,
  pathsOpenedBy,
  questOrder,
  shuffle,
  type Account,
  type Encounter,
  type Lesson,
} from '@/lib/atlas';
import { loadPosition, positionKey, savePosition } from '@/lib/atlas-position';
import { constellationPages } from '@/lib/constellation-pages';
import {
  blankGuest,
  clearGuestDeaths,
  clearMergedGuest,
  loadGuest,
  loadGuestDates,
  loadGuestDeaths,
  saveGuestDeath,
  saveGuestQuest,
  saveKey,
  type DeathEvent,
} from '@/lib/guest-progress';
import { regions } from '@/lib/world-tree';
import Image from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import { flushSync } from 'react-dom';
import { measureCampaign, openPrivacyChoices } from './analytics-consent';
import { Constellation } from './constellation';
import { DeathView } from './death-view';
import { GatewayDescription } from './gateway-description';
import { MasteryRecord } from './mastery-record';
import { EncounterActions, EncounterBriefing, QuestDebrief } from './quest-briefing';
import { QuestGame } from './quest-game';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';
import { useObservatoryAudio } from './use-observatory-audio';
import { WorldMap } from './world-map';

type Panel =
  'quest' | 'account' | 'invite' | 'journal' | 'seal' | 'billing' | 'crossroads' | 'bug' | null;
// Keep encounter input immediate. Capture outgoing screens only for deliberate navigation.
function changeScreen(update: () => void) {
  if (
    document.startViewTransition &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    document.startViewTransition(() => flushSync(update));
  } else update();
}
function nextQuest(completed: number[]) {
  return questOrder.find(
    (id) => !completed.includes(id) && nodes[id].requires.every((p) => completed.includes(p)),
  );
}
function pendingDeath(account: Account | null, events: Record<number, DeathEvent[]>) {
  const deadlines = Object.entries(account?.respawnAt ?? {}).map(([quest, respawnAt]) => ({
    quest: Number(quest),
    respawnAt,
  }));
  for (const [quest, deaths] of Object.entries(events))
    for (const event of deaths)
      deadlines.push({ quest: Number(quest), respawnAt: Date.parse(event.at) + 30000 });
  const pending = deadlines
    .filter((d) => d.respawnAt > Date.now())
    .sort((a, b) => b.respawnAt - a.respawnAt)[0];
  return pending
    ? {
        ...pending,
        reason:
          'Your last incorrect answer ended this attempt. Return with one health when the bell sounds.',
      }
    : null;
}

function woundKey(id: number, learner: Account | null) {
  return saveKey + '.wound.' + (learner?.id ?? learner?.name ?? 'guest') + '.' + id;
}
function restoreWound(wounds: Set<string>, key: string, fallen: boolean) {
  if (fallen) wounds.add(key);
  try {
    if (sessionStorage.getItem(key) || localStorage.getItem(key)) wounds.add(key);
  } catch {}
  return wounds.has(key);
}
type RavenRiddle = { id: string; question: string; expires: number };
const reportCooldown = 'rune-and-reason.report.cooldown';
const reportSeal = 'rune-and-reason.report.seal';

function startReportCooldown() {
  const until = Date.now() + 30 * 60 * 1000;
  try {
    localStorage.setItem(reportCooldown, String(until));
  } catch {
    /* The component keeps an in-memory deadline if storage is unavailable. */
  }
  return until;
}

function GuildEmblem() {
  return (
    <Image
      src="/art/lantern-guild-membership.jpg"
      width={64}
      height={64}
      alt=""
      className="guild-emblem"
    />
  );
}

export function Observatory() {
  const [guest, setGuest] = useState(blankGuest),
    [guestDates, setGuestDates] = useState<Record<number, string | null>>({}),
    [guestDeaths, setGuestDeaths] = useState<Record<number, DeathEvent[]>>({}),
    [account, setAccount] = useState<Account | null>(null),
    [selected, select] = useState(0),
    [mapArrival, setMapArrival] = useState<number | null>(null),
    [mapView, setMapView] = useState<'constellation' | 'world'>('constellation'),
    [panel, setPanel] = useState<Panel>(null),
    [death, setDeath] = useState<{ quest: number; respawnAt: number; reason: string } | null>(null),
    [attempt, setAttempt] = useState(0),
    [lesson, setLesson] = useState<Lesson | null>(null),
    [feedback, setFeedback] = useState(''),
    [won, setWon] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [login, setLogin] = useState(false),
    [restoring, setRestoring] = useState(true),
    [paymentPending, setPaymentPending] = useState(false),
    [storageNotice, setStorageNotice] = useState('');
  const [bugMessage, setBugMessage] = useState('');
  const [bugEmail, setBugEmail] = useState('');
  const [bugStatus, setBugStatus] = useState('');
  const focusFeedback = useCallback((element: HTMLParagraphElement | null) => {
    element?.focus();
  }, []);
  const [wounded, setWounded] = useState(false);
  const wounds = useRef(new Set<string>());
  const [guildTarget, setGuildTarget] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    interacted = useRef(false),
    invite = useRef(false),
    resumeAfterAuth = useRef(false),
    deathLock = useRef(false);
  const currentChart = chartFor(selected);
  const realmSlug = constellationPages.find((page) => page.chart.root === currentChart.root)!.slug;
  const scene = useRef<HTMLElement>(null);
  const lastRealm = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (restoring || mapView !== 'constellation') return;
    const previous = lastRealm.current;
    lastRealm.current = realmSlug;
    const shell = scene.current;
    if (
      !previous ||
      previous === realmSlug ||
      !shell?.animate ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;

    const oldBanner =
      previous === 'inference-atlas' ? '/art/observatory.jpg' : '/art/realms/' + previous + '.jpg';
    shell.style.setProperty('--departing-banner', `url('${oldBanner}')`);
    shell.style.setProperty('--departing-tree', `url('/art/skill-trees/${previous}.jpg')`);
    const fades = Array.from(
      shell.querySelectorAll('.departing-banner, .departing-tree'),
      (layer) =>
        layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in-out' }),
    );
    const runes = shell.querySelector('.realm-stars, .chart .nodes');
    const arrival = runes?.animate(
      [
        { opacity: 0.35, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 420, easing: 'ease-out' },
    );
    return () => {
      fades.forEach((fade) => fade.cancel());
      arrival?.cancel();
      shell.style.removeProperty('--departing-banner');
      shell.style.removeProperty('--departing-tree');
    };
  }, [realmSlug, mapView, restoring]);
  const isBoss = selected === currentChart.boss;
  const maxHealth = isBoss ? 2 : 1;
  const audio = useObservatoryAudio(
    isBoss && panel === 'quest' ? 'boss' : 'ambient',
    panel === 'quest' || mapView === 'constellation' ? currentChart.root : 0,
  );
  const done = account?.completed ?? guest.flatMap((v, i) => (v === -1 ? [] : [questOrder[i]]));
  const masteredCount = nodes.filter((_, id) => done.includes(id)).length;
  const clearedCount = constellations.filter(({ quests }) =>
    quests.every(({ id }) => done.includes(id)),
  ).length;
  const atlasCount = done.filter((id) => questOrder.includes(id)).length;
  const completionDates = account ? (account.completionDates ?? {}) : guestDates;
  const deathCounts = Object.fromEntries(
    nodes.map((_, id) => [id, (account?.deathCounts?.[id] ?? 0) + (guestDeaths[id]?.length ?? 0)]),
  );
  const node = nodes[selected];
  const destinations = pathsOpenedBy(selected);
  const previous = missingRequirements(selected, done);
  const inGuild = currentChart.root !== 0;
  const chartCount = currentChart.quests.filter((q) => done.includes(q.id)).length;
  const openPaths = constellations.filter(
    (c) => c.root !== 0 && !missingRequirements(c.root, done).length,
  );
  const focusChart = useRef(false);
  useEffect(() => {
    if (focusChart.current) {
      focusChart.current = false;
      document.getElementById('skill-chart-title')?.focus();
    }
  }, [currentChart.root]);
  function enterChart(chart: typeof currentChart) {
    const destination = chartDestination(chart, done);
    interacted.current = true;
    if (!accessGuild(destination)) return;
    focusChart.current = true;
    select(destination);
    setMapView('constellation');
    open(null);
  }
  const next = inGuild ? nextStar(currentChart, done) : nextQuest(done);
  const phase = lesson?.encounter?.phase;
  const isDead = death !== null;

  const [reportSent, setReportSent] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [riddle, setRiddle] = useState<RavenRiddle | null>(null);
  const [riddleAnswer, setRiddleAnswer] = useState('');
  const [riddleVersion, retryRiddle] = useState(0);
  const [riddleError, setRiddleError] = useState(false);
  useEffect(() => {
    function sync() {
      try {
        const until = Number(localStorage.getItem(reportCooldown));
        if (until > Date.now()) {
          setBlockedUntil(until);
          setPanel((current) => (current === 'bug' ? null : current));
        }
      } catch {
        /* In-memory cooldown still applies. */
      }
    }
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    if (!blockedUntil) return;
    const timer = window.setTimeout(
      () => setBlockedUntil(0),
      Math.max(0, blockedUntil - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [blockedUntil]);
  useEffect(() => {
    if (panel !== 'bug' || reportSent || blockedUntil || riddle) return;
    let active = true;
    async function load() {
      let saved: RavenRiddle | null = null;
      try {
        saved = JSON.parse(localStorage.getItem(reportSeal) ?? 'null');
      } catch {
        /* Storage is optional. */
      }
      const value =
        saved?.id && saved.question && saved.expires > Date.now()
          ? saved
          : await api<RavenRiddle>('feedback/riddle');
      if (!active) return;
      setRiddle(value);
      setRiddleError(false);
      try {
        localStorage.setItem(reportSeal, JSON.stringify(value));
      } catch {
        /* Use the current seal in memory. */
      }
    }
    void load().catch(() => {
      if (active) setRiddleError(true);
    });
    return () => {
      active = false;
    };
  }, [panel, reportSent, blockedUntil, riddle, riddleVersion]);

  function discardSeal() {
    setRiddle(null);
    setRiddleAnswer('');
    try {
      localStorage.removeItem(reportSeal);
    } catch {
      /* Storage is optional. */
    }
  }

  async function sendBugReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!riddle || busy) return;
    const fields = new FormData(event.currentTarget);
    const message = String(fields.get('message') ?? '').trim();
    const email = String(fields.get('email') ?? '').trim();
    const count = String(fields.get('count') ?? '').trim();
    if (!/^[0-9]{1,2}$/.test(count)) {
      setBugStatus('Enter a whole number from 0 to 99 for the raven keeper.');
      return;
    }
    setBugStatus('');
    setBusy(true);
    try {
      await api('feedback', {
        message,
        ...(email ? { email } : {}),
        riddle: riddle.id,
        answer: Number(count),
      });
      discardSeal();
      setBugMessage('');
      setBugEmail('');
      setReportSent(true);
      setBugStatus('Report received. Thank you for helping us improve the observatory.');
    } catch (issue) {
      if (issue instanceof Error && 'code' in issue) {
        if (issue.code === 'RIDDLE_WRONG') {
          setBlockedUntil(startReportCooldown());
          discardSeal();
          open(null);
          return;
        }
        if (issue.code === 'RIDDLE_EXPIRED') discardSeal();
      }
      setBugStatus(issue instanceof Error ? issue.message : 'The report could not be sent.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    function sync(event: StorageEvent) {
      if (event.key === null || event.key.startsWith(saveKey)) {
        setGuest(loadGuest());
        setGuestDates(loadGuestDates());
        const deaths = loadGuestDeaths();
        setGuestDeaths(deaths);
        const pending = pendingDeath(null, deaths);
        if (pending && !deathLock.current) {
          deathLock.current = true;
          select(pending.quest);
          setDeath(pending);
          setPanel('quest');
        }
      }
    }
    window.addEventListener('storage', sync);
    async function restore() {
      const local = loadGuest();
      setGuest(local);
      setGuestDates(loadGuestDates());
      const deaths = loadGuestDeaths();
      setGuestDeaths(deaths);
      const guestDone = questOrder.filter((_, i) => local[i] >= 0);
      select(nextQuest(guestDone) ?? 0);
      let learner: Account | null = null;
      try {
        const result = await api<{ account: Account | null; paymentPending?: boolean }>('me');
        if (!active) return;
        learner = result.account;
        setAccount(learner);
        setPaymentPending(!!result.paymentPending);
      } catch {
        if (!active) return;
        setStorageNotice('Account sync is unavailable. You can still explore the outer halls.');
      }
      try {
        if (interacted.current) return;
        const pending = pendingDeath(learner, learner?.id ? loadGuestDeaths(learner.id) : deaths);
        if (pending) {
          deathLock.current = true;
          select(pending.quest);
          setDeath(pending);
          setPanel('quest');
          return;
        }
        const url = new URL(location.href);
        if (learner && url.searchParams.get('guild') === 'returned') {
          setPanel('billing');
          setMapView('world');
          try {
            const id = Number(sessionStorage.getItem('laerred.guild-destination'));
            if (chartFor(id).root !== 0) {
              select(id);
              setMapArrival(id);
            }
            sessionStorage.removeItem('laerred.guild-destination');
          } catch {}
          url.searchParams.delete('guild');
          window.history.replaceState(window.history.state, '', url);
          return;
        }
        const chart = constellations.find(
          (c) => String(c.root) === url.searchParams.get('constellation'),
        );
        if (chart) {
          select(chart.root);
          setMapArrival(chart.root);
          setMapView('world');
          if (chart.root !== 0 && !learner?.paid) {
            setGuildTarget(chart.root);
            setLogin(false);
            setPanel(learner ? 'billing' : 'account');
          }
          url.searchParams.delete('constellation');
          window.history.replaceState(window.history.state, '', url);
          return;
        }
        const saved = loadPosition(learner?.id);
        const completed = learner?.completed ?? guestDone;
        if (!saved) {
          select(nextQuest(completed) ?? 5);
          return;
        }
        select(saved.quest);
        setMapView(saved.view);
        if (
          saved.playing &&
          (learner?.paid || questOrder.includes(saved.quest)) &&
          !missingRequirements(saved.quest, completed).length
        ) {
          const falls = learner?.deathCounts?.[saved.quest] ?? deaths[saved.quest]?.length ?? 0;
          setWounded(
            restoreWound(
              wounds.current,
              woundKey(saved.quest, learner),
              falls > 0 && !completed.includes(saved.quest),
            ),
          );
          setPanel('quest');
          const localLesson = freeLessons[questOrder.indexOf(saved.quest)];
          if (localLesson) setLesson(localLesson);
          else {
            const loaded = await api<Lesson>('quest/' + saved.quest);
            if (active && !interacted.current) setLesson(loaded);
          }
        }
      } catch {
        if (active) setError('Could not reopen this quest. Please try again.');
      } finally {
        if (active) setRestoring(false);
      }
    }
    void restore();
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
    };
  }, []);
  const owner = account?.id;
  useEffect(() => {
    if (!restoring)
      savePosition({ quest: selected, view: mapView, playing: panel === 'quest' && !won }, owner);
  }, [restoring, owner, selected, mapView, panel, won]);
  useEffect(() => {
    if (!owner) return;
    let active = true;
    async function replay() {
      for (const [quest, events] of Object.entries(loadGuestDeaths(owner))) {
        for (const event of events) {
          if (!active) return;
          try {
            const result = await api<{ account: Account }>('quest/' + quest + '/death', {
              owner,
              event: event.event,
              at: event.at,
            });
            if (result.account.id !== owner) return;
            clearGuestDeaths({ [quest]: [event] }, owner);
            if (!active) return;
            setAccount((current) =>
              current?.id === owner && current
                ? {
                    ...current,
                    deathCounts: {
                      ...current.deathCounts,
                      [quest]: Math.max(
                        current.deathCounts[Number(quest)] ?? 0,
                        result.account.deathCounts[Number(quest)] ?? 0,
                      ),
                    },
                  }
                : current,
            );
          } catch {
            return;
          }
        }
      }
    }
    void replay();
    const timer = window.setInterval(replay, 30000);
    window.addEventListener('online', replay);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('online', replay);
    };
  }, [owner]);
  const [paymentRetry, setPaymentRetry] = useState(0);
  useEffect(() => {
    if (!paymentPending) return;
    let active = true;
    void api<{ account: Account; paymentPending?: boolean }>('reconcile', {})
      .then(({ account: verified, paymentPending: pending }) => {
        if (!active || verified.id !== owner) return;
        if (pending === false) setPaymentPending(false);
        if (verified.paid) {
          setAccount((current) => (current ? { ...current, paid: true } : null));
          setPaymentPending(false);
          setStorageNotice('');
        }
      })
      .catch(() => {
        if (active)
          setStorageNotice('Your account is available. Guild payment verification is pending.');
      });
    return () => {
      active = false;
    };
  }, [owner, paymentPending, paymentRetry]);
  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal();
    else if (!panel && dialog.current?.open) dialog.current.close();
    if (panel && dialog.current) {
      dialog.current.scrollTop = 0;
      dialog.current.querySelector<HTMLElement>('#dialog-title')?.focus();
    }
  }, [panel, selected, isDead]);
  function open(p: Panel) {
    if (deathLock.current) return;
    setError('');
    setFeedback('');
    setWon(false);
    setPanel(p);
  }
  function showMap(view: 'constellation' | 'world', arrival: number | null = null) {
    interacted.current = true;
    setMapArrival(arrival);
    setMapView(view);
    if (view === 'world') return;
    if (chartFor(selected).root !== 0 && !account?.paid) select(nextQuest(done) ?? 5);
    document.getElementById('atlas')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  function accessGuild(id: number) {
    if (chartFor(id).root === 0 || account?.paid) return true;
    setGuildTarget(id);
    setLogin(false);
    open(account ? 'billing' : 'account');
    return false;
  }
  function heal(id: number) {
    const key = woundKey(id, account);
    wounds.current.delete(key);
    try {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    } catch {}
    setWounded(false);
  }
  function exploreQuest(id: number) {
    interacted.current = true;
    if (!accessGuild(id)) return;
    select(id);
  }
  function selectQuest(id: number) {
    if (deathLock.current || !accessGuild(id)) return;
    interacted.current = true;
    select(id);
    if (window.matchMedia('(max-width:650px)').matches)
      document.getElementById('selected-quest')?.scrollIntoView({ block: 'center' });
  }
  function close() {
    if (busy || deathLock.current) return;
    resumeAfterAuth.current = false;
    setGuildTarget(null);
    if (panel === 'quest' && won && next !== undefined) select(next);
    if (invite.current) {
      invite.current = false;
      open('invite');
    } else open(null);
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  async function start(id: number, learner = account, retry = false) {
    if (deathLock.current) return;
    interacted.current = true;
    if (!learner?.paid && !accessGuild(id)) return;
    select(id);
    const key = woundKey(id, learner);
    const falls = learner?.deathCounts?.[id] ?? guestDeaths[id]?.length ?? 0;
    setWounded(
      restoreWound(
        wounds.current,
        key,
        retry || (falls > 0 && !(learner?.completed ?? done).includes(id)),
      ),
    );
    if (missingRequirements(id, learner?.completed ?? done).length > 0) return;
    const localLesson = freeLessons[questOrder.indexOf(id)];
    setLesson(localLesson ?? null);
    open('quest');
    if (id === 0 && !done.includes(0)) measureCampaign('start');
    if (!localLesson)
      await run(async () => {
        const loaded = await api<Lesson>('quest/' + id);
        if (retry && id === 5)
          loaded.encounter = await api<Encounter>('quest/5/play', {
            moves: [],
            order: shuffle(lesson?.encounter?.order ?? [0, 1, 2, 3, 4]),
          });
        setLesson(loaded);
      });
  }
  function die(reason: string) {
    if (deathLock.current) return;
    const key = woundKey(selected, account);
    if (isBoss && !wounds.current.has(key)) {
      wounds.current.add(key);
      try {
        sessionStorage.setItem(key, '1');
      } catch {}
      setWounded(true);
      setLesson((current) =>
        current?.encounter?.message
          ? { ...current, encounter: { ...current.encounter, message: undefined } }
          : current,
      );
      setFeedback(reason);
      audio.play('miss');
      return;
    }
    try {
      localStorage.setItem(key, '1');
    } catch {}
    deathLock.current = true;
    interacted.current = true;
    const event = { event: crypto.randomUUID(), at: new Date().toISOString() };
    const quest = selected;
    setDeath({ quest, respawnAt: Date.parse(event.at) + 30000, reason });
    setWon(false);
    setFeedback('');
    if (account)
      setAccount({
        ...account,
        deathCounts: { ...account.deathCounts, [quest]: (account.deathCounts[quest] ?? 0) + 1 },
      });
    else setGuestDeaths((current) => ({ ...current, [quest]: [...(current[quest] ?? []), event] }));
    try {
      saveGuestDeath(quest, event, account?.id);
    } catch {
      setStorageNotice('Browser storage is unavailable. This death count cannot be saved locally.');
    }
    audio.play('death');
    if (account)
      void api<{ account: Account }>('quest/' + quest + '/death', {
        event: event.event,
        owner: account.id,
        at: event.at,
      })
        .then((result) => {
          if (result.account.id !== account.id) return;
          setAccount((current) =>
            current && current.id === account.id
              ? {
                  ...current,
                  deathCounts: {
                    ...current.deathCounts,
                    [quest]: Math.max(
                      current.deathCounts[quest] ?? 0,
                      result.account.deathCounts[quest] ?? 0,
                    ),
                  },
                }
              : current,
          );
          try {
            clearGuestDeaths({ [quest]: [event] }, account.id);
          } catch {}
          if (result.account.respawnAt?.[quest])
            setDeath((current) =>
              current && current.quest === quest
                ? { ...current, respawnAt: result.account.respawnAt[quest] }
                : current,
            );
        })
        .catch(() =>
          setStorageNotice(
            'Your death is saved on this device. Reconnect or sign in again to sync it.',
          ),
        );
  }
  function respawn() {
    if (!death) return;
    const quest = death.quest;
    deathLock.current = false;
    setDeath(null);
    setAttempt((current) => current + 1);
    void start(quest, account, true);
  }
  async function answer(moves: number[]) {
    if (deathLock.current) return;
    await run(async () => {
      let correct = false,
        explanation = '';
      const index = questOrder.indexOf(selected);
      if (account || !freeLessons[index]) {
        const result = await api<{
          correct: boolean;
          explanation?: string;
          account: Account | null;
        }>('quest/' + selected, { moves, order: lesson?.encounter?.order });
        correct = result.correct;
        explanation = result.explanation ?? '';
        if (account && !result.account)
          throw new Error('Your session expired. Sign in again to save this quest.');
        setAccount(result.account);
      } else {
        correct = JSON.stringify(moves) === JSON.stringify(guestSolutions[index]);
      }
      if (!correct) {
        die(
          explanation ||
            (
              {
                0: 'Start with the card that asks for a crossing. What did the bell read before it answered?',
                1: 'The keeper needs the present water level and the law that applies at that level.',
                2: 'Compare the expected decision under each retrieved rule while keeping flood tide fixed.',
                6: 'Read the register for each dispatch. Which signer could the keeper verify?',
                5: 'Your decision did not follow the verified rule. Review the evidence and expected outcome before trying again.',
              } as Record<number, string>
            )[selected] ||
            'Take another look at the evidence before your next attempt.',
        );
        return;
      }
      heal(selected);
      if (selected === 0 && !done.includes(0)) measureCampaign('complete');
      if (correct && !account) {
        const completedAt = new Date().toISOString();
        const updated = [...guest];
        updated[index] = guestMarkers[index];
        setGuest(updated);
        if (!done.includes(selected))
          setGuestDates((current) => ({ ...current, [selected]: completedAt }));
        try {
          const saved = saveGuestQuest(index, completedAt);
          setGuest(saved);
          setGuestDates(loadGuestDates());
          if (
            saved.filter((n) => n >= 0).length === 2 &&
            !localStorage.getItem(saveKey + '.invited')
          ) {
            invite.current = true;
            localStorage.setItem(saveKey + '.invited', '1');
          }
        } catch {
          setStorageNotice(
            'Browser storage is unavailable. Create an account to keep your progress.',
          );
        }
      }
      if (
        selected === currentChart.boss &&
        !done.includes(selected) &&
        currentChart.quests.every((q) => q.id === selected || done.includes(q.id))
      ) {
        audio.play('win');
        open('crossroads');
        setFeedback(explanation || lesson?.lesson || node.objective);
        return;
      }
      audio.play('win');
      setWon(true);
      setFeedback(explanation || lesson?.lesson || node.objective);
    });
  }
  function auth(form: FormData) {
    void run(async () => {
      const persisted = loadGuest();
      const persistedDates = loadGuestDates();
      const deaths = loadGuestDeaths();
      for (const [id, events] of Object.entries(guestDeaths).filter(([id]) =>
        questOrder.includes(Number(id)),
      ))
        deaths[Number(id)] = [
          ...(deaths[Number(id)] ?? []),
          ...events.filter(
            (event) => !deaths[Number(id)]?.some((saved) => saved.event === event.event),
          ),
        ];
      const submitted = guest.map((v, i) => (v >= 0 ? v : persisted[i]));
      const r = await api<{ account: Account; paymentPending?: boolean }>(
        'auth/' + (login ? 'login' : 'register'),
        {
          email: form.get('email'),
          password: form.get('password'),
          name: login ? undefined : form.get('name'),
          answers: submitted,
          completionDates: questOrder.map((id) => guestDates[id] ?? persistedDates[id] ?? null),
          deaths,
        },
      );
      setAccount(r.account);
      try {
        clearMergedGuest(submitted);
        clearGuestDeaths(deaths);
      } catch {}
      setGuest(loadGuest());
      setGuestDates(loadGuestDates());
      setGuestDeaths(loadGuestDeaths());
      setPaymentPending(!!r.paymentPending);
      setStorageNotice('');
      const pending = pendingDeath(r.account, {});
      if (pending) {
        deathLock.current = true;
        select(pending.quest);
        setDeath(pending);
        setPanel('quest');
        return;
      }
      if (guildTarget !== null) {
        const id = guildTarget;
        if (r.account.paid) {
          setGuildTarget(null);
          if (missingRequirements(id, r.account.completed).length === 0) await start(id, r.account);
          else {
            select(id);
            open(null);
            showMap('world');
          }
        } else open('billing');
        return;
      }
      const destination = nextQuest(r.account.completed);
      if (resumeAfterAuth.current) {
        resumeAfterAuth.current = false;
        if (destination === undefined) open('seal');
        else await start(destination, r.account);
      } else {
        const saved = loadPosition(r.account.id);
        select(saved?.quest ?? destination ?? 5);
        setMapView(saved?.view ?? 'constellation');
        setMapArrival(null);
        open(null);
      }
    });
  }
  const audioControls = (
    <div className="audio-tools" aria-label="Game audio">
      <button data-playing={audio.music} onClick={audio.toggleMusic}>
        Turn music {audio.music ? 'off' : 'on'}
      </button>
      <button data-playing={audio.effects} onClick={audio.toggleEffects}>
        Turn sound effects {audio.effects ? 'off' : 'on'}
      </button>
    </div>
  );
  return (
    <div className="app-shell">
      <header className="top">
        <div className="top-inner">
          <button
            className="brand"
            onClick={() => {
              open(null);
              window.scrollTo({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              });
            }}
          >
            <Image src="/icons/brand-rune.svg" width={36} height={36} alt="" />
            RUNE &amp; REASON
          </button>
          <nav aria-label="Course navigation">
            <button
              className={mapView === 'constellation' ? 'active' : ''}
              aria-current={mapView === 'constellation' ? 'page' : undefined}
              onClick={() => changeScreen(() => showMap('constellation'))}
            >
              <Sigil name="atlas" />
              Skill atlas
            </button>
            <button
              className={mapView === 'world' ? 'active' : ''}
              aria-current={mapView === 'world' ? 'page' : undefined}
              onClick={() => changeScreen(() => showMap('world'))}
            >
              <Sigil name="rings" />
              World map
            </button>
            <button onClick={() => changeScreen(() => open('journal'))}>
              <Sigil name="book" />
              Quest journal
            </button>
          </nav>
          <button
            className={account?.paid ? 'profile profile-member' : 'profile'}
            onClick={() => changeScreen(() => open('account'))}
          >
            {account?.paid ? (
              <GuildEmblem />
            ) : (
              <span className="traveler-mark" aria-hidden="true">
                <QuestRune id={0} size={19} />
              </span>
            )}
            <span className="profile-name">{account?.name ?? 'Guest'}</span>
            <span className="profile-chevron" aria-hidden="true" />
          </button>
        </div>
      </header>
      <main
        ref={scene}
        className="shell"
        style={
          {
            '--realm-landscape': `url('/art/realms/${realmSlug}.jpg')`,
            '--skill-tree-landscape': `url('/art/skill-trees/${realmSlug}.jpg')`,
            '--realm-tone': regions.find((region) => region.chart.root === currentChart.root)?.tone,
          } as CSSProperties
        }
      >
        {mapView !== 'world' && (
          <section className={'hero' + (inGuild ? ' guild-hero' : '')}>
            <span className="departing-banner" aria-hidden="true" />
            <div className="hero-content">
              <div className="overline">
                <span className="rule" />
                The Observatory
              </div>
              <h1>{currentChart.title}</h1>
              <p>
                {inGuild
                  ? currentChart.summary
                  : 'Learn how AI uses evidence. Trace the drowned bell’s false prophecy through the archive, and face the Hollow Prior at the last crossing.'}
              </p>
              <div className="hero-meta">
                <span>
                  <Sigil name="atlas" />
                  {currentChart.quests.length} quests
                </span>
                <span>
                  <Sigil name="clock" />
                  About{' '}
                  {inGuild
                    ? currentChart.quests.reduce((total, q) => total + nodes[q.id].minutes, 0)
                    : 45}{' '}
                  min
                </span>
                <button onClick={() => changeScreen(() => open('seal'))}>
                  <Sigil name="star" />
                  Mastery seal
                </button>
              </div>
            </div>
          </section>
        )}
        <div className="section-title" id="atlas">
          <div>
            <div className="overline">
              {mapView === 'world'
                ? 'Connected skill paths'
                : inGuild
                  ? currentChart.title
                  : 'Course progression'}
            </div>
            <h2 id="skill-chart-title" tabIndex={-1}>
              {mapView === 'world' ? 'World map' : 'Skill constellation'}
            </h2>
          </div>
          <div className="meter">
            <span>
              <b>
                {mapView === 'world'
                  ? done.length + ' / ' + nodes.length
                  : chartCount + ' / ' + currentChart.quests.length}
              </b>{' '}
              quests complete
            </span>
            <div>
              <i
                style={{
                  width:
                    (mapView === 'world'
                      ? done.length / nodes.length
                      : chartCount / currentChart.quests.length) *
                      100 +
                    '%',
                }}
              />
            </div>
          </div>
        </div>
        <div className={'atlas-layout' + (mapView === 'world' ? ' world-layout' : '')}>
          <section className="chart" aria-label="Interactive skill tree">
            {mapView === 'world' ? (
              <WorldMap
                key={(owner ?? 'guest') + '-' + (mapArrival ?? 'sky')}
                cameraKey={positionKey(owner) + '.camera'}
                arrival={mapArrival}
                begin={() => void start(selected)}
                member={!!account?.paid}
                selected={selected}
                done={done}
                select={exploreQuest}
              />
            ) : (
              <Constellation selected={selected} done={done} select={selectQuest} />
            )}
            {mapView === 'constellation' && (
              <div className="legend">
                <span>
                  <i />
                  Available
                </span>
                <span>
                  <i />
                  Prerequisite
                </span>
                {!inGuild && (
                  <span>
                    <b className="gateway-key" aria-hidden="true">
                      △
                    </b>{' '}
                    Constellation gateway
                  </span>
                )}
              </div>
            )}
            {mapView === 'constellation' && (inGuild || openPaths.length > 0) && (
              <nav className="constellation-gates" aria-label="Open constellation paths">
                <h3>{inGuild ? 'Path to the Atlas' : 'Paths opened by your quests'}</h3>
                {(inGuild ? [constellations[0]] : openPaths).map((chart) => (
                  <button type="button" key={chart.id} onClick={() => enterChart(chart)}>
                    <QuestRune id={chart.root} size={24} />
                    <span>
                      <strong>{chart.title}</strong>
                      <small>
                        {inGuild
                          ? 'Return to the crossing paths'
                          : 'Via ' + nodes[nodes[chart.root].requires[0]].title}
                      </small>
                    </span>
                    <Sigil name={chart.root !== 0 && !account?.paid ? 'lock' : 'arrow'} size={16} />
                  </button>
                ))}
              </nav>
            )}
          </section>
          {mapView !== 'world' && (
            <aside className="detail" id="selected-quest">
              <div className="overline">
                <QuestRune id={selected} size={16} />
                Selected quest
              </div>
              <div className="quest-num">
                {questOrder.includes(selected)
                  ? 'Quest ' + String(questOrder.indexOf(selected) + 1).padStart(2, '0') + ' / 08'
                  : 'Guild quest'}
              </div>
              <h3>{node.title}</h3>
              <p>{node.description}</p>
              {destinations.length > 0 && (
                <GatewayDescription
                  opened={done.includes(selected)}
                  destination={destinations.map((path) => path.title).join(', ')}
                />
              )}
              <div className="quest-meta">
                <span>
                  <Sigil name="clock" size={14} />
                  {node.minutes} min
                </span>
                <span>Deaths: {deathCounts[selected]}</span>
              </div>
              {previous.length > 0 && (
                <small>Requires {previous.map((i) => nodes[i].title).join(' and ')}.</small>
              )}
              <button
                className="gold"
                disabled={previous.length > 0 && (!inGuild || !!account?.paid)}
                onClick={() => void start(selected)}
              >
                {inGuild && !account?.paid
                  ? 'Enter the guildhall'
                  : done.includes(selected)
                    ? 'Revisit quest'
                    : previous.length
                      ? 'Quest locked'
                      : 'Begin quest'}
                <Sigil name={previous.length ? 'lock' : 'arrow'} />
              </button>
            </aside>
          )}
        </div>
        {storageNotice && <p role="status">{storageNotice}</p>}
        {paymentPending && (
          <button className="secondary" onClick={() => setPaymentRetry((i) => i + 1)}>
            Check guild payment
          </button>
        )}
        <details className="course-links">
          <summary>Explore the seven constellations</summary>
          <ul>
            {constellationPages.map(({ chart, slug }) => (
              <li key={slug}>
                <Link href={`/constellations/${slug}`}>
                  {chart.title} · {nodes[chart.root].skill}
                </Link>
              </li>
            ))}
          </ul>
        </details>
        <footer className="observatory-footer">
          {audioControls}
          <nav aria-label="Footer">
            <Link href="/constellations">Constellation guides</Link>
            <Link href="/about">About &amp; pricing</Link>
            {!blockedUntil && (
              <button
                onClick={() =>
                  changeScreen(() => {
                    setReportSent(false);
                    setBugStatus('');
                    open('bug');
                  })
                }
              >
                Report a bug <Sigil name="arrow" size={15} />
              </button>
            )}
            <button onClick={openPrivacyChoices}>Privacy choices</button>
            <button onClick={() => changeScreen(() => open('seal'))}>
              View mastery seal <Sigil name="arrow" size={15} />
            </button>
          </nav>
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          changeScreen(close);
        }}
        aria-labelledby="dialog-title"
      >
        <div
          className="dialog-inner"
          key={panel === 'quest' ? (isDead ? 'death' : selected) : panel}
        >
          <button
            aria-label="Close"
            className="close"
            disabled={busy || isDead}
            onClick={() => changeScreen(close)}
          >
            ×
          </button>
          {panel === 'quest' &&
            (death ? (
              <DeathView
                respawnAt={death.respawnAt}
                deaths={deathCounts[death.quest]}
                reason={death.reason}
                onRespawn={respawn}
              />
            ) : (
              <>
                <div className="overline">
                  {node.skill} ·{' '}
                  {questOrder.includes(selected)
                    ? 'Quest ' + (questOrder.indexOf(selected) + 1)
                    : 'Guild quest'}
                </div>
                <h2 id="dialog-title" tabIndex={-1} className="quest-title">
                  <QuestRune id={selected} size={30} /> <span>{node.title}</span>
                </h2>
                <div className="quest-vitals">
                  {!won && (
                    <div
                      className={'health-pips' + (isBoss && wounded ? ' wounded' : '')}
                      role="status"
                    >
                      <span aria-hidden="true">{isBoss ? (wounded ? '◆ ◇' : '◆ ◆') : '◆'}</span>{' '}
                      Health {wounded ? 1 : maxHealth} / {maxHealth}
                    </div>
                  )}
                  <p className="quest-deaths">Deaths in this quest: {deathCounts[selected]}</p>
                </div>
                {lesson ? (
                  <>
                    {!won && !phase && <blockquote>{lesson.evidence}</blockquote>}
                    {!won && feedback && (
                      <p role="status" className="notice" tabIndex={-1} ref={focusFeedback}>
                        {feedback}
                      </p>
                    )}
                    {!won && (
                      <>
                        {!phase && lesson.instruction && <p>{lesson.instruction}</p>}
                        {lesson.encounter ? (
                          <fieldset
                            aria-busy={busy || restoring}
                            aria-disabled={busy || restoring}
                            className="ritual"
                            aria-label="Quest encounter"
                          >
                            {phase !== undefined && selected === currentChart.boss && (
                              <div className={'boss-crest boss-' + selected} key={phase}>
                                {inGuild && <QuestRune id={selected} size={52} />}
                                <span
                                  aria-label={'Stage ' + (phase + 1) + ' of ' + (inGuild ? 2 : 5)}
                                >
                                  {Array.from({ length: inGuild ? 2 : 5 }, (_, n) => (
                                    <i key={n} className={n < phase ? 'broken' : ''} />
                                  ))}
                                </span>
                              </div>
                            )}
                            <EncounterBriefing frame={lesson.encounter} />
                            <EncounterActions
                              frame={lesson.encounter}
                              onAction={(action) => {
                                if (busy || restoring) return;
                                if (action.submit) {
                                  void answer(action.moves);
                                  return;
                                }
                                void run(async () => {
                                  const frame = await api<Encounter>(
                                    'quest/' + selected + '/play',
                                    { moves: action.moves, order: lesson.encounter?.order },
                                  );
                                  if (frame.failed) {
                                    die(
                                      frame.message ||
                                        'This answer does not match the evidence and evaluation rule.',
                                    );
                                    return;
                                  }
                                  audio.play(
                                    frame.phase !== undefined &&
                                      frame.phase > (lesson.encounter?.phase ?? 0)
                                      ? 'seal'
                                      : 'touch',
                                  );
                                  setFeedback('');
                                  setLesson({ ...lesson, encounter: frame });
                                });
                              }}
                            />
                          </fieldset>
                        ) : (
                          <QuestGame
                            onSound={audio.play}
                            id={selected}
                            busy={busy || restoring}
                            attempt={attempt}
                            onInteract={() => setFeedback('')}
                            onMistake={die}
                            finish={(moves) => void answer(moves)}
                          />
                        )}
                      </>
                    )}
                    {won && <QuestDebrief objective={node.objective} lesson={feedback} />}
                    {won &&
                      destinations.map((c) => (
                        <button
                          key={c.id}
                          className="secondary"
                          onClick={() => {
                            enterChart(c);
                          }}
                        >
                          Explore {c.title} <Sigil name="arrow" />
                        </button>
                      ))}
                    {won && (
                      <button
                        className="gold"
                        onClick={() => {
                          if (next === undefined) {
                            if (inGuild) {
                              open(null);
                              showMap('world');
                            } else open('seal');
                            return;
                          }
                          if (invite.current) {
                            invite.current = false;
                            select(next);
                            open('invite');
                          } else void start(next);
                        }}
                      >
                        {next === undefined
                          ? inGuild
                            ? 'Return to world map'
                            : 'Claim your mastery seal'
                          : 'Continue to ' + nodes[next].title}
                        <Sigil name="arrow" />
                      </button>
                    )}
                  </>
                ) : busy ? (
                  <p>Opening the archive…</p>
                ) : (
                  <button className="secondary" onClick={() => void start(selected)}>
                    Retry loading quest
                  </button>
                )}
              </>
            ))}
          {panel === 'crossroads' && (
            <section className="crossroads">
              <div className="crossroads-compass" aria-hidden="true">
                <Sigil name="atlas" size={72} />
              </div>
              <div className="overline">{currentChart.title} · Constellation mastered</div>
              <h2 id="dialog-title" tabIndex={-1}>
                {constellations.every((c) => c.quests.every((q) => done.includes(q.id)))
                  ? 'The heavens are charted'
                  : 'Which stars will you follow?'}
              </h2>
              {feedback && <QuestDebrief objective={node.objective} lesson={feedback} />}
              <p>
                {constellations.every((c) => c.quests.every((q) => done.includes(q.id)))
                  ? 'Every star bears your mark. Choose a constellation to revisit.'
                  : 'The last seal falls into place. Beyond the observatory, six lanterns trace the roads between worlds. Choose your next constellation.'}
              </p>
              <div className="crossroads-paths">
                {constellations
                  .filter((c) => c.id !== currentChart.id)
                  .map((c) => {
                    const count = c.quests.filter((q) => done.includes(q.id)).length;
                    return (
                      <button
                        key={c.id}
                        className="secondary"
                        onClick={() => {
                          const destination = chartDestination(c, done);
                          if (!accessGuild(destination)) return;
                          select(destination);
                          open(null);
                          showMap('world', destination);
                        }}
                      >
                        <QuestRune id={c.root} />
                        <strong>{c.title}</strong>
                        <small>{c.summary}</small>
                        <small>
                          {count === c.quests.length
                            ? 'Mastered'
                            : count + ' / ' + c.quests.length + ' mastered'}
                          {c.root !== 0 && !account?.paid ? ' · Guild' : ''}
                        </small>
                      </button>
                    );
                  })}
              </div>
              {done.includes(5) && (
                <button className="gold" onClick={() => changeScreen(() => open('seal'))}>
                  Claim your mastery seal
                </button>
              )}
            </section>
          )}
          {panel === 'invite' && (
            <>
              <div className="overline">Two quests mastered</div>
              <h2 id="dialog-title" tabIndex={-1}>
                Keep your progress
              </h2>
              <p>
                Your progress is saved in this browser. Create an account to keep it across devices.
              </p>
              <button
                className="gold"
                onClick={() => {
                  resumeAfterAuth.current = true;
                  setLogin(false);
                  open('account');
                }}
              >
                Create account
              </button>
              <button
                className="secondary"
                onClick={() => (next !== undefined ? void start(next) : open('seal'))}
              >
                Keep playing
              </button>
            </>
          )}
          {panel === 'account' && (
            <>
              <div className="overline">Learner account</div>
              <h2 id="dialog-title" tabIndex={-1}>
                {account ? account.name : login ? 'Welcome back' : 'Save your progress'}
              </h2>
              {account ? (
                <>
                  <div className="account-stats">
                    <div className="account-progress">
                      <label htmlFor="account-mastery">Quests mastered</label>
                      <span>
                        {masteredCount} of {nodes.length}
                      </span>
                      <progress id="account-mastery" value={masteredCount} max={nodes.length} />
                    </div>
                    <div className="account-progress">
                      <label htmlFor="account-constellations">Constellations cleared</label>
                      <span>
                        {clearedCount} of {constellations.length}
                      </span>
                      <progress
                        id="account-constellations"
                        value={clearedCount}
                        max={constellations.length}
                      />
                    </div>
                  </div>
                  <section className="account-guild">
                    <GuildEmblem />
                    <div>
                      <h3>{account.paid ? 'Lantern Guild member' : 'The Lantern Guild'}</h3>
                      {account.paid ? (
                        <p>Your lantern bears the guild seal.</p>
                      ) : (
                        <p>
                          Trace a whisper through a model, search the Echo Library, and face the
                          keepers of six guild constellations.
                        </p>
                      )}
                    </div>
                    {!account.paid && (
                      <button className="gold" onClick={() => changeScreen(() => open('billing'))}>
                        Join Lantern Guild <Sigil name="arrow" />
                      </button>
                    )}
                  </section>
                  <button
                    className="account-signout"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await api('logout', {});
                        setPaymentPending(false);
                        setAccount(null);
                        const saved = loadPosition();
                        select(saved?.quest ?? 0);
                        setMapView(saved?.view ?? 'constellation');
                        setMapArrival(null);
                        open(null);
                      })
                    }
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {login
                      ? 'Sign in to restore your atlas.'
                      : 'Create an account to carry your constellation across devices.'}
                  </p>
                  {guildTarget !== null && (
                    <p>
                      Register or sign in to join the Lantern Guild and enter this constellation.
                    </p>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      auth(new FormData(e.currentTarget));
                    }}
                  >
                    {!login && (
                      <label>
                        Certificate name
                        <input name="name" autoComplete="name" required maxLength={70} />
                      </label>
                    )}
                    <label>
                      Email
                      <input name="email" type="email" autoComplete="email" required />
                    </label>
                    <label>
                      Password · 10 characters minimum
                      <input
                        name="password"
                        type="password"
                        minLength={10}
                        maxLength={128}
                        autoComplete={login ? 'current-password' : 'new-password'}
                        required
                      />
                    </label>
                    {login && <Link href="/recover">Forgot your password?</Link>}
                    <button className="gold" disabled={busy || restoring}>
                      {login ? 'Sign in' : 'Create account'}
                    </button>
                  </form>
                  <button
                    className="secondary"
                    onClick={() => {
                      setLogin(!login);
                      setError('');
                    }}
                  >
                    {login ? 'Create an account' : 'Already registered? Sign in'}
                  </button>
                </>
              )}
            </>
          )}
          {panel === 'billing' && account && (
            <>
              <GuildEmblem />
              <h2 id="dialog-title" tabIndex={-1}>
                {account.paid ? 'Lantern Guild member' : 'Join Lantern Guild'}
              </h2>
              <p>
                {account.paid
                  ? 'Membership active. Clear each gateway quest in the Inference Atlas to enter its constellation.'
                  : 'Pay €29 once to join the guild. Each outer constellation opens when you clear its gateway quest.'}
              </p>
              {!account.paid && (
                <button
                  className="gold"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const result = await api<{ url: string } | { account: Account }>(
                        'checkout',
                        {},
                      );
                      if ('account' in result) {
                        setAccount(result.account);
                        setPaymentPending(false);
                        return;
                      }
                      try {
                        sessionStorage.setItem(
                          'laerred.guild-destination',
                          String(guildTarget ?? selected),
                        );
                      } catch {}
                      window.location.assign(result.url);
                    })
                  }
                >
                  {paymentPending ? 'Continue checkout' : 'Join Lantern Guild · €29'}
                </button>
              )}
              {paymentPending && (
                <button className="secondary" onClick={() => setPaymentRetry((i) => i + 1)}>
                  Verify payment
                </button>
              )}
            </>
          )}
          {panel === 'bug' && (
            <>
              <div className="overline">Send a raven</div>
              <h2 id="dialog-title" tabIndex={-1}>
                Report a bug
              </h2>
              <p>
                Tell us what went wrong. Your report is kept for up to 180 days; an email is
                optional.
              </p>
              {reportSent ? (
                <p role="status">{bugStatus}</p>
              ) : (
                <form
                  className="bug-form"
                  noValidate
                  onSubmit={(event) => void sendBugReport(event)}
                >
                  <label htmlFor="bug-message">What happened?</label>
                  <textarea
                    id="bug-message"
                    name="message"
                    required
                    minLength={10}
                    maxLength={3000}
                    value={bugMessage}
                    onChange={(event) => setBugMessage(event.target.value)}
                  />
                  <label htmlFor="bug-email">Email for a reply (optional)</label>
                  <input
                    id="bug-email"
                    name="email"
                    type="email"
                    maxLength={254}
                    value={bugEmail}
                    onChange={(event) => setBugEmail(event.target.value)}
                  />
                  <fieldset className="raven-riddle" disabled={busy}>
                    <legend>The raven keeper’s seal</legend>
                    {riddle ? (
                      <label>
                        {riddle.question}
                        <input
                          required
                          inputMode="numeric"
                          pattern="[0-9]{1,2}"
                          maxLength={2}
                          name="count"
                          placeholder="Your count"
                          value={riddleAnswer}
                          onChange={(e) => setRiddleAnswer(e.target.value)}
                        />
                      </label>
                    ) : (
                      <p role="status">
                        {riddleError
                          ? 'The keeper could not send a riddle.'
                          : 'The keeper is counting the flock…'}
                      </p>
                    )}
                    {!riddle && riddleError && (
                      <button
                        type="button"
                        className="encounter-utility"
                        onClick={() => retryRiddle((n) => n + 1)}
                      >
                        Retry loading seal
                      </button>
                    )}
                  </fieldset>
                  {bugStatus && <p role="status">{bugStatus}</p>}
                  <button className="gold" disabled={busy || !riddle} type="submit">
                    Send report <Sigil name="arrow" />
                  </button>
                </form>
              )}
            </>
          )}
          {panel === 'journal' && (
            <>
              <div className="overline">Course record</div>
              <h2 id="dialog-title" tabIndex={-1}>
                Quest journal
              </h2>
              <p>
                Total deaths:{' '}
                {Object.values(deathCounts).reduce((total, count) => total + count, 0)}
              </p>
              <div className="journal">
                {[
                  ...questOrder,
                  ...(account?.paid
                    ? constellations.slice(1).flatMap((r) => r.quests.map((q) => q.id))
                    : []),
                ].map((i) => {
                  const n = nodes[i];
                  return (
                    <button
                      key={n.title}
                      onClick={() => {
                        interacted.current = true;
                        select(i);
                        setMapArrival(i);
                        setMapView(chartFor(i).root === 0 ? 'constellation' : 'world');
                        open(null);
                        document.getElementById('atlas')?.scrollIntoView();
                      }}
                    >
                      <QuestRune id={i} />
                      <span>{n.title}</span>
                      <small className="journal-completion">
                        <span>Deaths: {deathCounts[i]}</span>
                        {done.includes(i) && (
                          <>
                            <span>Mastered</span>
                            {completionDates[i] ? (
                              <time dateTime={completionDates[i]}>
                                {new Date(completionDates[i]).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </time>
                            ) : (
                              <span>Date unavailable</span>
                            )}
                          </>
                        )}
                      </small>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {panel === 'seal' && (
            <>
              <div className="seal-icon">
                <Sigil name="star" size={64} />
              </div>
              <div className="overline">Certificate of mastery</div>
              <h2 id="dialog-title" tabIndex={-1}>
                The Inference Seal
              </h2>
              <p>Complete the eight Atlas quests and defeat the Hollow Prior to earn your seal.</p>
              <MasteryRecord completed={done} />
              {account?.seal ? (
                <a className="gold" href={'/certificate/' + account.seal}>
                  Open your certificate <Sigil name="arrow" />
                </a>
              ) : (
                <>
                  <p className="notice">{atlasCount} of 8 quests mastered</p>
                  {account && atlasCount === 8 && (
                    <button className="gold" onClick={() => void start(5)}>
                      Face the Hollow Prior to verify your seal
                    </button>
                  )}
                  {!account && done.length === 8 && (
                    <>
                      <p>You earned the Inference Seal. Your victory is saved in this browser.</p>
                      <button
                        className="gold"
                        onClick={() => {
                          resumeAfterAuth.current = true;
                          setLogin(false);
                          open('account');
                        }}
                      >
                        Save a named certificate
                      </button>
                    </>
                  )}
                </>
              )}
            </>
          )}
          {panel === 'quest' && (
            <details className="quest-audio">
              <summary>Sound settings</summary>
              {audioControls}
            </details>
          )}
          {error && (
            <p role="alert" className="notice">
              {error}
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
