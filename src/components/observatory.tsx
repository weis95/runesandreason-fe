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
  questOrder,
  shuffle,
  type Account,
  type Encounter,
  type Lesson,
} from '@/lib/atlas';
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
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { openPrivacyChoices } from './analytics-consent';
import { Constellation } from './constellation';
import { DeathView } from './death-view';
import { MasteryRecord } from './mastery-record';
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
          'Your last incorrect answer ended this attempt. Review the AI learning goal before returning.',
      }
    : null;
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
  const [wounded, setWounded] = useState(false);
  const wounds = useRef(new Set<string>());
  const [guildTarget, setGuildTarget] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    interacted = useRef(false),
    invite = useRef(false),
    resumeAfterAuth = useRef(false),
    deathLock = useRef(false);
  const currentChart = chartFor(selected);
  const audio = useObservatoryAudio(
    selected === currentChart.boss && panel === 'quest' ? 'boss' : 'ambient',
    panel === 'quest' ? currentChart.root : 0,
  );
  const done = account?.completed ?? guest.flatMap((v, i) => (v === -1 ? [] : [questOrder[i]]));
  const atlasCount = done.filter((id) => questOrder.includes(id)).length;
  const completionDates = account ? (account.completionDates ?? {}) : guestDates;
  const deathCounts = Object.fromEntries(
    nodes.map((_, id) => [id, (account?.deathCounts?.[id] ?? 0) + (guestDeaths[id]?.length ?? 0)]),
  );
  const node = nodes[selected];
  const previous = missingRequirements(selected, done);
  const inGuild = currentChart.root !== 0;
  const next = inGuild ? nextStar(currentChart, done) : nextQuest(done);
  const phase = lesson?.encounter?.phase;
  const isDead = death !== null;

  async function sendBugReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBugStatus('');
    setBusy(true);
    try {
      await api('feedback', { message: bugMessage, ...(bugEmail ? { email: bugEmail } : {}) });
      setBugMessage('');
      setBugEmail('');
      setBugStatus('Report received. Thank you for helping us improve the observatory.');
    } catch (issue) {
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
      select(nextQuest(questOrder.filter((_, i) => local[i] >= 0)) ?? 0);
      try {
        const result = await api<{ account: Account | null; paymentPending?: boolean }>('me');
        if (!active) return;
        setAccount(result.account);
        const pending = pendingDeath(
          result.account,
          result.account?.id ? loadGuestDeaths(result.account.id) : deaths,
        );
        if (pending && !interacted.current) {
          deathLock.current = true;
          select(pending.quest);
          setDeath(pending);
          setPanel('quest');
        } else if (result.account && !interacted.current)
          select(nextQuest(result.account.completed) ?? 5);
        if (
          result.account &&
          new URLSearchParams(location.search).get('guild') === 'returned' &&
          !interacted.current
        ) {
          setPanel('billing');
          setMapView('world');
          try {
            const id = Number(sessionStorage.getItem('laerred.guild-destination'));
            if (chartFor(id).root !== 0) select(id);
            sessionStorage.removeItem('laerred.guild-destination');
          } catch {}
          window.history.replaceState(null, '', location.pathname);
        }
        setPaymentPending(!!result.paymentPending);
      } catch {
        const pending = pendingDeath(null, deaths);
        if (pending && !interacted.current) {
          deathLock.current = true;
          select(pending.quest);
          setDeath(pending);
          setPanel('quest');
        }
        if (active)
          setStorageNotice('Account sync is unavailable. You can still explore the outer halls.');
      } finally {
        const requested = new URLSearchParams(location.search).get('constellation');
        const chart = constellations.find((c) => String(c.root) === requested);
        if (active && chart && !interacted.current && !deathLock.current) {
          select(chart.root);
          setMapArrival(chart.root);
          setMapView('world');
        }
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
    void api<{ account: Account }>('reconcile', {})
      .then(({ account: verified }) => {
        if (!active) return;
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
  }, [paymentPending, paymentRetry]);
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
    setMapArrival(arrival);
    setMapView(view);
    if (view === 'world') return;
    if (!questOrder.includes(selected)) select(nextQuest(done) ?? 5);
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
  function woundKey(id: number, learner = account) {
    return saveKey + '.wound.' + (learner?.id ?? learner?.name ?? 'guest') + '.' + id;
  }
  function heal(id: number) {
    const key = woundKey(id);
    wounds.current.delete(key);
    try {
      sessionStorage.removeItem(key);
    } catch {}
    setWounded(false);
  }
  function exploreQuest(id: number) {
    interacted.current = true;
    select(id);
  }
  function selectQuest(id: number) {
    if (deathLock.current) return;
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
    select(id);
    if (!learner?.paid && !accessGuild(id)) return;
    const key = woundKey(id, learner);
    try {
      if (sessionStorage.getItem(key)) wounds.current.add(key);
    } catch {}
    setWounded(wounds.current.has(key));
    if (missingRequirements(id, learner?.completed ?? done).length > 0) return;
    const localLesson = freeLessons[questOrder.indexOf(id)];
    setLesson(localLesson ?? null);
    open('quest');
    if (!localLesson)
      await run(async () => {
        const loaded = await api<Lesson>('quest/' + id);
        if (retry && id === 5)
          loaded.encounter = await api<Encounter>('quest/5/play', {
            moves: [],
            order: shuffle(lesson?.encounter?.order ?? [0, 1, 2, 3, 4]),
          });
        if (retry && loaded.encounter?.actions.every((action) => action.submit))
          loaded.encounter.actions = shuffle(loaded.encounter.actions);
        setLesson(loaded);
      });
  }
  function die(reason: string) {
    if (deathLock.current) return;
    const key = woundKey(selected);
    if (!wounds.current.has(key)) {
      wounds.current.add(key);
      try {
        sessionStorage.setItem(key, '1');
      } catch {}
      setWounded(true);
      setFeedback(reason);
      audio.play('miss');
      return;
    }
    heal(selected);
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
                0: 'The sequence does not match an AI request trace. Identify the question, the retrieved rule, and the generated answer separately.',
                1: 'The context is missing relevant evidence or contains unnecessary text. The model needs both the current situation and the applicable rule.',
                2: 'Compare the expected decision under each retrieved rule while keeping flood tide fixed.',
                6: 'The selected document is not the untrusted source. Check signature verification, not the appearance of its crest.',
                5: 'Your decision did not follow the verified rule. Review the evidence and expected outcome before trying again.',
              } as Record<number, string>
            )[selected] ||
            'This answer does not satisfy the task. Review the evidence and learning goal before trying again.',
        );
        return;
      }
      heal(selected);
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
        setFeedback(explanation || lesson?.lesson || '');
        return;
      }
      audio.play(correct ? 'win' : 'miss');
      setWon(correct);
      setFeedback(
        correct
          ? explanation || lesson?.lesson || ''
          : explanation ||
              (
                {
                  0: 'Start with the traveler’s question. Find the rule the bell received, then place its spoken answer last.',
                  1: 'The bell needs the water level and today’s crossing rule. Select a slip again to remove it.',
                  2: 'Compare both ledgers at flood tide.',
                  6: 'The register verifies this notice. Inspect the other signers.',
                } as Record<number, string>
              )[selected] ||
              'Try the encounter again.',
      );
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
        select(destination ?? 5);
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
            <Sigil name="star" size={36} />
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
          <button className="profile" onClick={() => changeScreen(() => open('account'))}>
            {account?.name ?? 'Guest'}
            <span className="profile-chevron" aria-hidden="true" />
          </button>
        </div>
      </header>
      <main className="shell">
        {mapView !== 'world' && (
          <section className="hero">
            <div className="hero-content">
              <div className="overline">
                <span className="rule" />
                The Observatory
              </div>
              <h1>The Inference Atlas</h1>
              <p>
                Learn how AI uses evidence. Trace the drowned bell’s false prophecy through the
                archive, and face the Hollow Prior at the last crossing.
              </p>
              <div className="hero-meta">
                <span>
                  <Sigil name="atlas" />8 quests
                </span>
                <span>
                  <Sigil name="clock" />
                  About 45 min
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
              {mapView === 'world' ? 'Connected skill paths' : 'Course progression'}
            </div>
            <h2>{mapView === 'world' ? 'World map' : 'Skill constellation'}</h2>
          </div>
          <div className="meter">
            <span>
              <b>
                {mapView === 'world' ? done.length + ' / ' + nodes.length : atlasCount + ' / 8'}
              </b>{' '}
              quests complete
            </span>
            <div>
              <i
                style={{
                  width:
                    (mapView === 'world' ? done.length / nodes.length : atlasCount / 8) * 100 + '%',
                }}
              />
            </div>
          </div>
        </div>
        <div className={'atlas-layout' + (mapView === 'world' ? ' world-layout' : '')}>
          <section className="chart" aria-label="Interactive skill tree">
            {mapView === 'world' ? (
              <WorldMap
                key={mapArrival ?? 'sky'}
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
              </div>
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
        <footer>
          {audioControls}
          <Link href="/constellations">Constellation guides</Link>
          <Link href="/about">About &amp; pricing</Link>
          <span>
            <Sigil name="atlas" size={15} /> The Inference Atlas
          </span>
          <button onClick={() => changeScreen(() => open('bug'))}>
            Report a bug <Sigil name="arrow" size={15} />
          </button>
          <button onClick={openPrivacyChoices}>Privacy choices</button>
          <button onClick={() => changeScreen(() => open('seal'))}>
            View mastery seal <Sigil name="arrow" size={15} />
          </button>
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
                <h2 id="dialog-title" tabIndex={-1}>
                  <QuestRune id={selected} size={30} /> {node.title}
                </h2>
                {!won && (
                  <div className={'health-pips' + (wounded ? ' wounded' : '')} role="status">
                    <span aria-hidden="true">◆ {wounded ? '◇' : '◆'}</span> Health {wounded ? 1 : 2}{' '}
                    / 2
                  </div>
                )}
                <p className="quest-deaths">Deaths in this quest: {deathCounts[selected]}</p>
                {lesson ? (
                  <>
                    <p className="learning-goal">
                      <strong>AI learning goal</strong>
                      {node.objective}
                    </p>
                    <blockquote>{lesson.evidence}</blockquote>
                    {!won && (
                      <>
                        <p>{lesson.instruction}</p>
                        {lesson.encounter ? (
                          <fieldset
                            disabled={busy || restoring}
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
                            <h4>{lesson.encounter.title}</h4>
                            {lesson.encounter.guidance && (
                              <p className="control-help">{lesson.encounter.guidance}</p>
                            )}
                            {lesson.encounter.lines?.map((line) => (
                              <p key={line}>{line}</p>
                            ))}
                            <div className="relics">
                              {lesson.encounter.actions.map((action) => (
                                <button
                                  key={action.label}
                                  aria-pressed={action.active}
                                  disabled={action.disabled}
                                  onClick={() => {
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
                                >
                                  {action.label}
                                </button>
                              ))}
                            </div>
                            {lesson.encounter.message && (
                              <p role="status">{lesson.encounter.message}</p>
                            )}
                          </fieldset>
                        ) : (
                          <QuestGame
                            onSound={audio.play}
                            id={selected}
                            busy={busy || restoring}
                            attempt={attempt}
                            onMistake={die}
                            finish={(moves) => void answer(moves)}
                          />
                        )}
                      </>
                    )}
                    {feedback && (
                      <p role="status" className={won ? 'success' : 'notice'}>
                        {won && <strong>Quest mastered. </strong>}
                        {feedback}
                      </p>
                    )}
                    {won &&
                      constellations
                        .filter((c) => nodes[c.root].requires.includes(selected))
                        .map((c) => (
                          <button
                            key={c.id}
                            className="secondary"
                            onClick={() => {
                              exploreQuest(c.root);
                              open(null);
                              showMap('world', c.root);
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
              {feedback && <p>{feedback}</p>}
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
                          exploreQuest(destination);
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
                  <p>{atlasCount} of 8 atlas quests saved to your account.</p>
                  <h3>Billing</h3>
                  <p>
                    {account.paid
                      ? 'Lantern Guild membership active.'
                      : 'No active guild membership.'}
                  </p>
                  <button className="secondary" onClick={() => changeScreen(() => open('billing'))}>
                    View billing
                  </button>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await api('logout', {});
                        setPaymentPending(false);
                        setAccount(null);
                        select(0);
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
              <div className="overline">Lantern Guild</div>
              <h2 id="dialog-title" tabIndex={-1}>
                Guild billing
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
                      const result = await api<{ url: string }>('checkout', {});
                      try {
                        sessionStorage.setItem('laerred.guild-destination', String(selected));
                      } catch {}
                      window.location.assign(result.url);
                    })
                  }
                >
                  {paymentPending ? 'Continue checkout' : 'Join the guild · €29'}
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
              <form className="bug-form" onSubmit={(event) => void sendBugReport(event)}>
                <label htmlFor="bug-message">What happened?</label>
                <textarea
                  id="bug-message"
                  required
                  minLength={10}
                  maxLength={3000}
                  value={bugMessage}
                  onChange={(event) => setBugMessage(event.target.value)}
                />
                <label htmlFor="bug-email">Email for a reply (optional)</label>
                <input
                  id="bug-email"
                  type="email"
                  maxLength={254}
                  value={bugEmail}
                  onChange={(event) => setBugEmail(event.target.value)}
                />
                {bugStatus && <p role="status">{bugStatus}</p>}
                <button
                  className="gold"
                  disabled={busy || bugMessage.trim().length < 10}
                  type="submit"
                >
                  Send report <Sigil name="arrow" />
                </button>
              </form>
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
