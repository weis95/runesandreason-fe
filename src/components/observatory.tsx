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
  nextObjective,
  nextStar,
  nodes,
  pathsOpenedBy,
  questOrder,
  type Account,
  type Lesson,
} from '@/lib/atlas';
import { loadPosition, positionKey, savePosition } from '@/lib/atlas-position';
import { constellationPages } from '@/lib/constellation-pages';
import type { ExplainVerdict, ExplainPrompt as Prompt } from '@/lib/explain';
import {
  blankGuest,
  clearGuestDeaths,
  clearMergedGuest,
  loadAsh,
  loadFlares,
  loadGuest,
  loadGuestDates,
  loadGuestDeaths,
  loadMarks,
  saveGuestDeath,
  saveGuestQuest,
  saveKey,
  type DeathEvent,
} from '@/lib/guest-progress';
import { markNames, type Marks } from '@/lib/marks';
import { dayKey } from '@/lib/omen';
import { leadsTo, questsBefore, unlockedBy } from '@/lib/progression';
import {
  dueReviews,
  emptyWatch,
  enrol,
  keepWatch,
  liveWatch,
  loadWatch,
  rankFor,
  saveWatch,
  schedule,
  type Watch,
} from '@/lib/renown';
import { rewardsFor } from '@/lib/rewards';
import type { Order, Voyage } from '@/lib/voyage';
import { regions } from '@/lib/world-tree';
import Image from 'next/image';
import Link from 'next/link';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import { flushSync } from 'react-dom';
import './atlas-ui.css';
import { BossWatch } from './boss-watch';
import { CampaignPlay, RuneReward } from './campaign-play';
import { Constellation } from './constellation';
import { DailyOmen } from './daily-omen';
import { ExplainPrompt, ReviewQuestion } from './explain-prompt';
import { FamiliarLantern, FamiliarsPanel } from './familiars';
import { GatewayDescription } from './gateway-description';
import { GuildWeek } from './guild-week';
import { JournalHistory } from './journal-history';
import { JournalPractice } from './journal-practice';
import { Leaderboard } from './leaderboard';
import { MasteryRecord } from './mastery-record';
import { QuestDebrief } from './quest-briefing';
import { QuestList } from './quest-list';
import { MarkResult } from './quest-mark';
import { QuestRune } from './quest-rune';
import { RenownBanner } from './renown-banner';
import { Skiff, Valley } from './river-art';
import { ShareProgress } from './share-progress';
import { Sigil } from './sigil';
import { UnlockReveal } from './unlock-reveal';
import { useFamiliars } from './use-familiars';
import { useObservatoryAudio } from './use-observatory-audio';
import { ViewPicker } from './view-picker';
import {
  blackwater,
  DecisionCard,
  DispatchNote,
  Resolution,
  VoyageBanner,
  VoyagePanel,
  type Chapter,
} from './voyage';
import { WatchSettings } from './watch-settings';
import { WorldMap } from './world-map';

type Panel =
  | 'quest'
  | 'review'
  | 'account'
  | 'invite'
  | 'journal'
  | 'seal'
  | 'billing'
  | 'crossroads'
  | 'familiars'
  | 'voyage'
  | 'bug'
  | null;
// Keep encounter input immediate. Capture outgoing screens only for deliberate navigation.
function changeScreen(update: () => void) {
  if (
    document.startViewTransition &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    document.startViewTransition(() => flushSync(update));
  } else update();
}
const nextQuest = (completed: number[]) => nextStar(constellations[0], completed);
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
    [guestFlares, setGuestFlares] = useState<number[]>([]),
    [guestMarks, setGuestMarks] = useState<Marks>({}),
    [firstClear, setFirstClear] = useState(false),
    [runMark, setRunMark] = useState(1),
    [watch, setWatch] = useState<Watch>(),
    [watchGrew, setWatchGrew] = useState(false),
    [watchNote, setWatchNote] = useState(''),
    [calledIt, setCalledIt] = useState(false),
    // The quest whose "why did that work?" prompt is showing, if any.
    [explainFor, setExplainFor] = useState<Prompt | 'load' | null>(null),
    [leaderboard, setLeaderboard] = useState(false),
    [reviewId, setReviewId] = useState(0),
    [fromJournal, setFromJournal] = useState(false),
    [guestDates, setGuestDates] = useState<Record<number, string | null>>({}),
    [guestDeaths, setGuestDeaths] = useState<Record<number, DeathEvent[]>>({}),
    [account, setAccount] = useState<Account | null>(null),
    [selected, select] = useState(0),
    [journalView, setJournalView] = useState<'quests' | 'practice' | 'activity'>('quests'),
    [atlasView, setAtlasView] = useState<'map' | 'list'>('map'),
    [resultView, setResultView] = useState<'question' | 'lesson' | 'rewards' | 'paths'>('question'),
    [mapArrival, setMapArrival] = useState<number | null>(null),
    [mapView, setMapView] = useState<'constellation' | 'world'>('constellation'),
    [panel, setPanel] = useState<Panel>(null),
    [lesson, setLesson] = useState<Lesson | null>(null),
    [feedback, setFeedback] = useState(''),
    [won, setWon] = useState(false),
    [earned, setEarned] = useState<number[]>([]),
    [busy, setBusy] = useState(false),
    [checkingAnswer, setCheckingAnswer] = useState(false),
    [error, setError] = useState(''),
    [login, setLogin] = useState(false),
    [restoring, setRestoring] = useState(true),
    [paymentPending, setPaymentPending] = useState(false),
    [storageNotice, setStorageNotice] = useState('');
  const [chapter, setChapter] = useState<{ page?: Chapter; focus?: number }>({});
  const voyage = account?.paid ? account.voyage : undefined;
  const sharedCase = voyage?.links.find((l) => l.a === selected || l.b === selected);
  const introduction =
    voyage?.choices.tide0 === undefined
      ? voyage?.decisions.find((d) => d.key === 'tide0')
      : undefined;
  // Launching the boat replaces the setup form with a puzzle inside the same dialog.
  const launching = panel === 'quest' && !won && selected >= 8 && !!introduction;
  const [bugMessage, setBugMessage] = useState('');
  const [bugEmail, setBugEmail] = useState('');
  const [bugStatus, setBugStatus] = useState('');
  const [guildTarget, setGuildTarget] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    interacted = useRef(false),
    invite = useRef(false),
    resumeAfterAuth = useRef(false);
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
  const audio = useObservatoryAudio(
    isBoss && panel === 'quest' ? 'boss' : 'ambient',
    panel === 'quest' || mapView === 'constellation' ? currentChart.root : 0,
  );
  const [toast, setToast] = useState<{ owner?: string; message: string }>();
  const familiarToast = toast?.owner === account?.id ? toast?.message : undefined;
  const familiars = useFamiliars(
    account?.id,
    (message) => {
      setToast({ owner: account?.id, message });
      audio.play('unlock');
    },
    (embers) => {
      setAccount((a) =>
        a && a.id === account?.id && a.rhythm ? { ...a, rhythm: { ...a.rhythm, embers } } : a,
      );
    },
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
    if (panel === null) setEarned([]);
    select(destination);
    setMapView('constellation');
    open(null);
  }
  const bossDistance = questsBefore(currentChart.boss, done);
  const following = leadsTo(selected);
  const next = inGuild ? nextStar(currentChart, done) : nextQuest(done);
  const objective = account?.paid ? nextObjective(done, selected) : nextQuest(done);
  const bossPlan = voyage?.decisions.find(
    (d) => d.boss === selected && voyage.choices[d.key] === undefined,
  );
  const allLit = clearedCount === constellations.length;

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
        setGuestFlares(loadFlares());
        setGuestMarks(loadMarks());
        setGuestDates(loadGuestDates());
        const deaths = loadGuestDeaths();
        setGuestDeaths(deaths);
      }
    }
    window.addEventListener('storage', sync);
    async function restore() {
      // Discard identifiers left by older versions without reading or sending them.
      try {
        localStorage.removeItem('rune-reason.visitor.v1');
        localStorage.removeItem('rune-reason.analytics-consent.v1');
        localStorage.removeItem('rune-reason.campaign-consent.v1');
        sessionStorage.removeItem('rune-reason.campaign.v1');
      } catch {
        // Storage can be disabled. Play and account restoration still work.
      }
      const local = loadGuest();
      setGuest(local);
      setGuestFlares(loadFlares());
      setGuestMarks(loadMarks());
      setGuestDates(loadGuestDates());
      const deaths = loadGuestDeaths();
      setGuestDeaths(deaths);
      const guestDone = questOrder.filter((_, i) => local[i] >= 0);
      select(nextQuest(guestDone) ?? 0);
      let learner: Account | null = null;
      try {
        const result = await api<{
          account: Account | null;
          paymentPending?: boolean;
          leaderboard?: boolean;
        }>('me');
        if (!active) return;
        learner = result.account;
        setLeaderboard(result.leaderboard === true);
        setAccount(learner);
        setPaymentPending(!!result.paymentPending);
      } catch {
        if (!active) return;
        setStorageNotice('Account sync is unavailable. You can still explore the outer halls.');
      }
      try {
        if (interacted.current) return;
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
          select((learner?.paid ? nextObjective(completed, 0) : nextQuest(completed)) ?? 5);
          return;
        }
        select(saved.quest);
        setMapView(saved.view);
        if (
          saved.playing &&
          (learner?.paid || questOrder.includes(saved.quest)) &&
          !missingRequirements(saved.quest, completed).length
        ) {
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
  const flares = account ? (account.flares ?? []) : guestFlares;
  const marks = account ? (account.marks ?? {}) : guestMarks;
  const watchKey = 'rune-and-reason.watch.' + (owner ?? 'guest');
  const rank = rankFor(done.length);
  const accountRhythm = account?.rhythm;
  useEffect(() => {
    // Storage is read after mount so the server and first client render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWatch(owner ? accountRhythm : loadWatch(watchKey));
  }, [watchKey, owner, accountRhythm]);
  const streak = liveWatch(watch, dayKey());
  const due = dueReviews(watch, dayKey(), done);
  const journalReminders = new Set(
    [...(account?.weak ?? []), ...due].filter((id) => done.includes(id)),
  ).size;

  /**
   * Keeps today's watch after a win or an omen. Guests keep it in this browser.
   * Accounts show the result at once and then take the server's copy.
   */
  function keepToday(
    input:
      | { kind: 'quest'; quest: number; gold: boolean }
      | { kind: 'omen'; quest: number; correct: boolean },
  ) {
    const day = dayKey();
    const before = watch ?? emptyWatch();
    const planned =
      input.kind === 'omen'
        ? schedule(before, input.quest, day, input.correct)
        : enrol(before, input.quest, day);
    const kept = keepWatch(planned, day, input.kind === 'quest' && input.gold);
    const grew = kept.watch.count > before.count || !before.last;
    setWatch(kept.watch);
    setWatchGrew(grew);
    setWatchNote(
      kept.spent
        ? 'A banked ember kept your watch through ' +
            (kept.spent === 1 ? 'a missed day.' : kept.spent + ' missed days.')
        : kept.earned
          ? 'Your gold mark rekindled an ember.'
          : '',
    );
    if (!owner) {
      saveWatch(watchKey, kept.watch);
      return kept;
    }
    // Account clears save the watch atomically. Omens still have their own request.
    if (input.kind === 'quest') return kept;
    void api<{ rhythm: Watch }>('watch', { ...input, day, owner })
      .then((r) => {
        setAccount((a) => (a && a.id === owner ? { ...a, rhythm: r.rhythm } : a));
      })
      .catch(() => {});
    return kept;
  }
  const revision = account?.revision ?? 0;
  const saving = useRef(false);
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
          setAccount((current) =>
            current ? { ...current, paid: true, voyage: verified.voyage } : null,
          );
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
      dialog.current.querySelector<HTMLElement>('#dialog-title')?.focus({ preventScroll: true });
    }
  }, [panel, selected, won, launching]);
  useEffect(() => {
    if (error && panel === 'voyage')
      dialog.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();
  }, [error, panel]);
  function open(p: Panel) {
    setError('');
    setFeedback('');
    setWon(false);
    if (p === 'journal') setJournalView(panel === 'review' && fromJournal ? 'practice' : 'quests');
    setPanel(p);
  }
  function visit(page?: Chapter, focus?: number) {
    setChapter({ page, focus });
    open('voyage');
  }
  function sendOrder(order: Order, after?: () => void) {
    void run(async () => {
      const nextVoyage = await api<Voyage>('voyage', { ...order, owner, revision });
      if (!owner || nextVoyage.owner !== owner) throw playerChanged();
      setAccount((prev) =>
        prev && prev.id === owner
          ? { ...prev, voyage: nextVoyage, revision: nextVoyage.revision }
          : prev,
      );
      audio.play(nextVoyage.finale?.ending && order.type === 'rescue' ? 'win' : 'seal');
      after?.();
    });
  }
  function showMap(view: 'constellation' | 'world', arrival: number | null = null) {
    interacted.current = true;
    setEarned([]);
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
  function exploreQuest(id: number) {
    interacted.current = true;
    if (!accessGuild(id)) return;
    select(id);
  }
  const focusSelection = useRef(false);
  function showSelection() {
    const detail = document.getElementById('selected-quest');
    detail?.querySelector('h3')?.focus({ preventScroll: true });
    detail?.scrollIntoView?.({ block: 'nearest' });
  }
  useEffect(() => {
    if (!panel && focusSelection.current) {
      focusSelection.current = false;
      showSelection();
    }
  }, [panel]);
  function selectQuest(id: number) {
    if (!accessGuild(id)) return;
    interacted.current = true;
    if (window.matchMedia('(max-width: 950px)').matches) {
      flushSync(() => select(id));
      showSelection();
    } else select(id);
  }
  function close() {
    if (busy || checkingAnswer) return;
    resumeAfterAuth.current = false;
    setGuildTarget(null);
    if (panel === 'quest' && won && next !== undefined) select(next);
    if (won && earned.includes(selected) && mapView === 'constellation')
      document.getElementById('atlas')?.scrollIntoView?.({ block: 'start' });
    if (invite.current) {
      invite.current = false;
      open('invite');
    } else open(null);
  }
  function playerChanged() {
    return Object.assign(new Error('The active player changed. Reload to continue.'), {
      code: 'PLAYER_CHANGED',
    });
  }
  async function run(action: () => Promise<void>) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'SAVE_CHANGED' || code === 'PLAYER_CHANGED') {
        const latest =
          code === 'SAVE_CHANGED'
            ? await api<{ account: Account | null }>('me').catch(() => null)
            : null;
        const same = latest?.account?.id === owner && code === 'SAVE_CHANGED';
        setLesson(null);
        setAccount(same ? (latest?.account ?? null) : null);
        select(same ? selected : 0);
        open(null);
        setStorageNotice(
          same
            ? 'Another window saved first. Your progress is updated. Reopen this scene to continue.'
            : 'The active player changed. Reload before continuing.',
        );
      } else setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  async function start(id: number, learner = account) {
    interacted.current = true;
    if (!learner?.paid && !accessGuild(id)) return;
    select(id);
    if (missingRequirements(id, learner?.completed ?? done).length > 0) return;
    // Keep unseen unlocks when continuing straight from a victory.
    if (panel === null) setEarned([]);
    const localLesson = freeLessons[questOrder.indexOf(id)];
    setLesson(localLesson ?? null);
    setMapView('constellation');
    open('quest');
    if (!localLesson) {
      const load = async () => {
        const loaded = await api<Lesson>('quest/' + id);
        setLesson(loaded);
      };
      if (saving.current) await load();
      else await run(load);
    }
  }
  function recordFall() {
    const event = { event: crypto.randomUUID(), at: new Date().toISOString() };
    const quest = selected;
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
        })
        .catch(() =>
          setStorageNotice(
            'Your death is saved on this device. Reconnect or sign in again to sync it.',
          ),
        );
  }
  function review(id: number) {
    if (!done.includes(id) || !accessGuild(id)) return;
    interacted.current = true;
    setFromJournal(panel === 'journal');
    setReviewId(id);
    open('review');
  }
  function recordExplanation(id: number, result: ExplainVerdict) {
    audio.play(result.correct ? 'gold' : 'miss');
    if (owner) {
      // Only merge fields changed by the verdict. Never replace the active save
      // with a stale account snapshot from another question or another player.
      setAccount((current) =>
        current?.id === owner
          ? {
              ...current,
              weak: result.weak ?? current.weak,
              explained: result.explained ?? current.explained,
              rhythm: result.rhythm ?? current.rhythm,
            }
          : current,
      );
    } else {
      const current = loadWatch(watchKey) ?? watch ?? emptyWatch();
      const entry = current.review[id];
      if (!result.correct || !entry || entry[1] === 1 || entry[0] <= dayKey()) {
        const updated = schedule(current, id, dayKey(), result.correct);
        saveWatch(watchKey, updated);
        setWatch(updated);
      }
    }
  }
  async function answer(
    moves: number[],
    miss: (reason: string) => void,
    flare = false,
    mark = 1,
    staked = false,
  ) {
    await run(async () => {
      let correct = false,
        explanation = '',
        served: Prompt | undefined;
      const index = questOrder.indexOf(selected);
      if (account || !freeLessons[index]) {
        const result = await api<{
          correct: boolean;
          explanation?: string;
          explain?: Prompt;
          account: Account | null;
        }>('quest/' + selected, { moves, owner, revision, flare, mark, day: dayKey() });
        served = result.explain;
        if (result.account?.id !== owner) throw playerChanged();
        correct = result.correct;
        explanation = result.explanation ?? '';
        if (account && !result.account)
          throw new Error('Your session expired. Sign in again to save this quest.');
        setAccount(result.account);
      } else {
        correct =
          moves.join() === guestSolutions[index].join() ||
          (selected === 1 && moves.join() === '0,2,1,4');
      }
      if (!correct) {
        miss(
          explanation || 'The bell rejected that evidence. Revise your selection and try again.',
        );
        return;
      }
      if (correct && !account) {
        const completedAt = new Date().toISOString();
        const updated = [...guest];
        updated[index] = guestMarkers[index];
        setGuestFlares((old) =>
          flare ? [...new Set([...old, selected])] : old.filter((q) => q !== selected),
        );
        setGuestMarks((old) => ({ ...old, [selected]: Math.max(old[selected] ?? 1, mark) }));
        setGuest(updated);
        if (!done.includes(selected))
          setGuestDates((current) => ({ ...current, [selected]: completedAt }));
        try {
          const saved = saveGuestQuest(
            index,
            completedAt,
            flare,
            moves.slice(3, 5).includes(4),
            mark,
          );
          setGuest(saved);
          setGuestDates(loadGuestDates());
          if (selected === 2 && !done.includes(2) && !localStorage.getItem(saveKey + '.invited')) {
            invite.current = true;
            localStorage.setItem(saveKey + '.invited', '1');
          }
        } catch {
          setStorageNotice(
            'Browser storage is unavailable. Create an account to keep your progress.',
          );
        }
      }
      setRunMark(mark);
      setCalledIt(staked);
      audio.play('win');
      const best = marks[selected] ?? 0;
      const fresh = !done.includes(selected);
      setFirstClear(fresh);
      if (fresh && owner && selected < 8) void familiars.reload();
      // A flawless run can still leave the principle unclear. Reviews and
      // skipped questions stay available even when the player already has gold.
      const ask =
        mark < 4 &&
        (fresh ||
          due.includes(selected) ||
          account?.weak?.includes(selected) ||
          (owner && account?.explained && !account.explained.includes(selected)));
      const prompt = ask ? (served?.quest === selected ? served : !account ? 'load' : null) : null;
      setExplainFor(prompt);
      setResultView(prompt ? 'question' : 'lesson');
      if (mark >= 3 && mark > best) audio.play('gold');
      keepToday({ kind: 'quest', quest: selected, gold: mark >= 3 && best < 3 });
      if (!done.includes(selected)) {
        setEarned((current) => [...current, selected]);
        if (rankFor(done.length + 1).index > rankFor(done.length).index) audio.play('rank');
        else if (unlockedBy([selected], [...done, selected]).length) audio.play('unlock');
      }
      if (
        selected === currentChart.boss &&
        !done.includes(selected) &&
        currentChart.quests.every((q) => q.id === selected || done.includes(q.id))
      ) {
        open('crossroads');
        setFeedback(explanation || lesson?.lesson || node.objective);
        return;
      }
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
          flares: guestFlares,
          marks: guestMarks,
          ash: loadAsh(),
          completionDates: questOrder.map((id) => guestDates[id] ?? persistedDates[id] ?? null),
          deaths,
        },
      );
      setAccount(r.account);
      // A guest's watch moves to a new account that has none.
      const guestWatch = loadWatch('rune-and-reason.watch.guest');
      if (guestWatch?.last && !r.account.rhythm?.last)
        void api<{ rhythm: Watch }>('watch', {
          kind: 'adopt',
          owner: r.account.id,
          last: guestWatch.last,
          count: Math.max(guestWatch.count, 1),
          best: Math.max(guestWatch.best, guestWatch.count, 1),
          embers: guestWatch.embers,
        })
          .then((w) =>
            setAccount((a) => (a && a.id === r.account.id ? { ...a, rhythm: w.rhythm } : a)),
          )
          .catch(() => {});
      try {
        clearMergedGuest(submitted);
        clearGuestDeaths(deaths);
      } catch {}
      setGuest(loadGuest());
      setGuestFlares(loadFlares());
      setGuestMarks(loadMarks());
      setGuestDates(loadGuestDates());
      setGuestDeaths(loadGuestDeaths());
      setPaymentPending(!!r.paymentPending);
      setStorageNotice('');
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
        select(
          saved?.quest ??
            (r.account.paid ? nextObjective(r.account.completed, 0) : destination) ??
            5,
        );
        setMapView(saved?.view ?? 'constellation');
        setMapArrival(null);
        open(null);
      }
    });
  }
  const principleTotal = account?.paid ? nodes.length : questOrder.length;
  const canEarnEmber = (id: number) =>
    !!account?.explained &&
    !account.explained.includes(id) &&
    !account.weak?.includes(id) &&
    !!watch &&
    watch.embers < 2 &&
    (!watch.kindled || watch.kindled < dayKey());
  const victory = (won || panel === 'crossroads') && (
    <>
      <div className="victory-stamp">
        <Sigil name="check" size={18} />
        <span>Quest completed</span>
        <span>
          <Sigil name="gem" size={16} />
          {runMark === 4 ? 'Keeper’s Vow fulfilled' : markNames[runMark] + ' mark'}
        </span>
      </div>
      <ViewPicker
        name="Quest result"
        disabled={checkingAnswer || busy}
        active={resultView}
        onChange={setResultView}
        options={[
          ...(explainFor ? [{ value: 'question' as const, label: 'Question', icon: 'eye' }] : []),
          { value: 'lesson', label: 'Lesson', icon: 'book' },
          { value: 'rewards', label: 'Rewards', icon: 'star' },
          ...(panel === 'crossroads'
            ? [{ value: 'paths' as const, label: 'Paths', icon: 'atlas' }]
            : []),
        ]}
      />
      <div hidden={resultView !== 'question'} className="victory-question">
        {explainFor === 'load' ? (
          <ReviewQuestion
            key={selected}
            quest={selected}
            onPending={setCheckingAnswer}
            embers={watch?.embers}
            onVerdict={(v) => recordExplanation(selected, v)}
          />
        ) : (
          explainFor?.quest === selected && (
            <ExplainPrompt
              key={selected}
              prompt={explainFor}
              onPending={setCheckingAnswer}
              principleTotal={principleTotal}
              embers={watch?.embers}
              canEarnEmber={canEarnEmber(selected)}
              owner={owner}
              onVerdict={(v) => recordExplanation(selected, v)}
            />
          )
        )}
      </div>
      <div hidden={resultView !== 'lesson'} className="victory-story">
        {calledIt && (
          <p className="called-it">
            <strong>Called it.</strong> You were sure, and you were right.
          </p>
        )}
        {selected === 2 && (
          <blockquote>
            “Six names in the book,” Mara whispers. “Then why are there only five sets of
            footprints?”
          </blockquote>
        )}
        <Resolution id={selected} v={voyage} busy={busy} send={sendOrder} visit={visit} />
        {!voyage?.records[selected] && (
          <QuestDebrief objective={node.objective} lesson={feedback} />
        )}
      </div>
      <aside hidden={resultView !== 'rewards'} className="victory-loot" aria-label="Quest rewards">
        {firstClear && <UnlockReveal id={selected} done={done} member={!!account?.paid} />}
        {firstClear && <RuneReward id={selected} />}
        <p className="crew-reward">
          {flares.includes(selected)
            ? 'Your flare brought the crew back. They’ll miss the next watch.'
            : selected === currentChart.boss
              ? 'Lantern saved for the school tower in the final rescue.'
              : 'Lantern saved. Your scout goes ahead.'}
        </p>
        {firstClear && (
          <RenownBanner
            before={done.length - 1}
            after={done.length}
            watch={liveWatch(watch, dayKey())}
            grew={watchGrew}
            signedIn={!!owner}
            embers={watch?.embers ?? 2}
            note={watchNote}
          />
        )}
        <MarkResult
          mark={runMark}
          best={Math.max(runMark, marks[selected] ?? 1)}
          story={selected >= 8}
          busy={busy || checkingAnswer}
          replay={() => void start(selected)}
        />
        <ShareProgress
          text={
            'I cleared ' +
            node.title +
            ' with ' +
            (runMark === 4
              ? 'the Keeper’s Vow'
              : 'a ' + markNames[runMark].toLowerCase() + ' mark') +
            ' in Rune & Reason. ' +
            done.length +
            ' of 104 stars lit.'
          }
        />
      </aside>
    </>
  );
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
              aria-label="Skill atlas"
              className={mapView === 'constellation' ? 'active' : ''}
              aria-current={mapView === 'constellation' ? 'page' : undefined}
              onClick={() => changeScreen(() => showMap('constellation'))}
            >
              <Sigil name="atlas" />
              <span className="nav-long">Skill atlas</span>
              <span className="nav-short" aria-hidden="true">
                Atlas
              </span>
            </button>
            <button
              className={mapView === 'world' ? 'active' : ''}
              aria-current={mapView === 'world' ? 'page' : undefined}
              onClick={() => changeScreen(() => showMap('world'))}
            >
              <Sigil name="rings" />
              World map
            </button>
            <button aria-label="Quest journal" onClick={() => changeScreen(() => open('journal'))}>
              <Sigil name="book" />
              <span className="nav-long">Quest journal</span>
              <span className="nav-short" aria-hidden="true">
                Journal
              </span>
            </button>
          </nav>
          {account && (
            <FamiliarLantern
              familiars={familiars}
              onOpen={() => {
                setToast(undefined);
                changeScreen(() => open('familiars'));
              }}
            />
          )}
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
          <section
            className={
              'hero' + (inGuild ? ' guild-hero' : '') + (done.length ? ' returning-hero' : '')
            }
          >
            <span className="departing-banner" aria-hidden="true" />
            <div className="hero-content">
              <div className="overline">
                <span className="rule" />
                The Observatory
              </div>
              <h1>{currentChart.title}</h1>
              <p>
                {selected === 0 && !done.length
                  ? '“My mother’s on that boat.” Mara grabs your sleeve. The bell says row. The river is in flood.'
                  : inGuild
                    ? currentChart.summary
                    : 'Learn how AI uses evidence. Trace the drowned bell’s false prophecy through the archive and face the Hollow Prior at the gate.'}
              </p>
              {selected === 0 && !done.length && (
                <button
                  className="first-bell"
                  disabled={busy || restoring}
                  onClick={() => void start(0)}
                >
                  <svg viewBox="0 0 400 160" aria-hidden="true">
                    <Valley tide="flood" />
                    <g className="drifting">
                      <Skiff x={152} y={121} scale={2.25} />
                    </g>
                  </svg>
                  <span>
                    Catch the mooring rope <Sigil name="arrow" />
                  </span>
                </button>
              )}
              <div className="hero-meta">
                <span>
                  <Sigil name="atlas" />
                  {currentChart.quests.length} {inGuild ? 'quests' : 'free quests'}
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
        {!restoring &&
          objective !== undefined &&
          (account?.paid || (done.length > 0 && mapView === 'constellation')) && (
            <button
              className="next-objective"
              disabled={busy}
              onClick={() => void start(objective)}
            >
              <QuestRune id={objective} size={28} />
              <span>
                <small>Up next · {chartFor(objective).title}</small>
                <strong>{nodes[objective].title}</strong>
              </span>
              <span>{nodes[objective].minutes} min</span>
              <Sigil name="arrow" size={18} />
            </button>
          )}
        {voyage && mapView === 'world' && <VoyageBanner v={voyage} done={done} visit={visit} />}
        <div className="section-title" id="atlas">
          <h2
            id="skill-chart-title"
            className={mapView === 'world' ? undefined : 'sr-only'}
            tabIndex={-1}
          >
            {mapView === 'world' ? 'World map' : 'Skill constellation'}
          </h2>
          {mapView === 'constellation' && (
            <ViewPicker
              name="Atlas view"
              active={atlasView}
              onChange={setAtlasView}
              options={[
                { value: 'map', label: 'Map', icon: 'atlas' },
                { value: 'list', label: 'List', icon: 'list' },
              ]}
            />
          )}
          <div className="meter">
            <span>
              <b>
                {mapView === 'world'
                  ? done.length + ' / ' + nodes.length
                  : chartCount + ' / ' + currentChart.quests.length}
              </b>{' '}
              quests complete
              {!restoring && (
                <small className="header-renown">
                  <span>{rank.title}</span>
                  {streak > 0 && <b>{streak}-day watch</b>}
                </small>
              )}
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
                sharedCase={
                  sharedCase && (
                    <button onClick={() => visit('links', sharedCase.key)}>
                      {sharedCase.cleared ? 'Replay case' : 'Investigate'} ·{' '}
                      {sharedCase.board.title}
                      <Sigil name="arrow" size={12} />
                    </button>
                  )
                }
                arrival={mapArrival}
                next={next}
                begin={() => void start(selected)}
                member={!!account?.paid}
                selected={selected}
                done={done}
                select={exploreQuest}
              />
            ) : atlasView === 'list' ? (
              <QuestList
                selected={selected}
                next={next}
                ids={currentChart.quests.map((q) => q.id)}
                done={done}
                onSelect={selectQuest}
              />
            ) : (
              <Constellation
                selected={selected}
                done={done}
                next={next}
                earned={panel === null ? earned : undefined}
                marks={marks}
                fading={due}
                select={selectQuest}
              />
            )}
          </section>
          {mapView !== 'world' && (
            <aside
              className="detail"
              id="selected-quest"
              key={selected}
              aria-label="Selected quest"
            >
              <div className="quest-line">
                <QuestRune id={selected} size={19} />
                <span>
                  {done.includes(selected)
                    ? 'Mastered'
                    : selected === next
                      ? 'Next quest'
                      : previous.length
                        ? 'Locked'
                        : 'Available'}
                </span>
                <span>
                  <Sigil name="clock" size={14} />
                  {node.minutes} min
                </span>
              </div>
              <h3 tabIndex={-1}>{node.title}</h3>
              <p>{node.description}</p>
              {destinations.length > 0 && (
                <GatewayDescription
                  opened={done.includes(selected)}
                  destination={destinations.map((path) => path.title).join(', ')}
                />
              )}
              {previous.length > 0 && (
                <div className="requires">
                  Complete first
                  {previous.map((id) => (
                    <button
                      type="button"
                      key={id}
                      aria-label={`Go to ${nodes[id].title}`}
                      onClick={() => selectQuest(id)}
                    >
                      {nodes[id].title} <Sigil name="arrow" size={16} />
                    </button>
                  ))}
                </div>
              )}
              <button
                className="gold"
                disabled={busy || (previous.length > 0 && (!inGuild || !!account?.paid))}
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
              {done.includes(selected) && (!inGuild || account?.paid) && (
                <button
                  type="button"
                  className="secondary review-principle"
                  onClick={() => review(selected)}
                >
                  <Sigil name="book" size={16} />{' '}
                  {account?.weak?.includes(selected) || due.includes(selected)
                    ? 'Review this principle'
                    : 'Practice the question'}
                </button>
              )}
              {!done.includes(selected) && (
                <details className="quest-more">
                  <summary>
                    <Sigil name="gem" size={17} />
                    Paths and rewards
                  </summary>
                  {following.length > 0 && (
                    <p className="leads-to">
                      Leads to {following.map((id) => nodes[id].title).join(' and ')}.
                    </p>
                  )}
                  <ul className="quest-rewards" aria-label="Quest rewards">
                    {rewardsFor(selected)
                      .filter(
                        (reward) => !destinations.some((chart) => chart.title === reward.label),
                      )
                      .map((reward) => (
                        <li key={reward.label}>
                          <strong>{reward.label}</strong> · {reward.detail}
                        </li>
                      ))}
                  </ul>
                </details>
              )}
              <button
                type="button"
                className="return-chart"
                onClick={() => {
                  const target = document.querySelector<HTMLElement>(
                    '.chart button[aria-pressed="true"]',
                  );
                  target?.focus({ preventScroll: true });
                  target?.scrollIntoView?.({ block: 'center' });
                }}
              >
                <Sigil name="up" size={16} />
                Back to {atlasView}
              </button>
            </aside>
          )}
        </div>
        {mapView === 'constellation' && (
          <div className="atlas-extras">
            {atlasView === 'map' && (
              <div className="legend">
                <span>
                  <i className="key-complete" />
                  Mastered
                </span>
                <span>
                  <i className="key-next" />
                  Next
                </span>
                <span>
                  <i />
                  Available
                </span>
                <span>
                  <i className="key-locked" />
                  Locked
                </span>
                {!inGuild && (
                  <span>
                    <b className="gateway-key" aria-hidden="true">
                      △
                    </b>{' '}
                    Constellation gateway
                  </span>
                )}
                <strong className="boss-distance">
                  {done.includes(currentChart.boss)
                    ? nodes[currentChart.boss].title + ' defeated'
                    : bossDistance
                      ? bossDistance +
                        (bossDistance === 1 ? ' quest' : ' quests') +
                        ' until ' +
                        nodes[currentChart.boss].title
                      : nodes[currentChart.boss].title + ' awaits'}
                </strong>
              </div>
            )}
            {!restoring && (
              <BossWatch
                selected={selected}
                done={done}
                flares={flares}
                marks={marks}
                weak={account?.weak ?? []}
                onReview={review}
              />
            )}
            {(inGuild || openPaths.length > 0) && (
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

            {voyage && <VoyageBanner v={voyage} done={done} visit={visit} />}
          </div>
        )}
        {!restoring && (
          <DailyOmen
            key={owner ?? 'guest'}
            storageKey={'rune-and-reason.omen.' + (owner ?? 'guest')}
            done={done}
            due={due}
            onAnswer={(quest, correct) => {
              const kept = keepToday({ kind: 'omen', quest, correct });
              audio.play(correct || kept.watch.count > (watch?.count ?? 0) ? 'gold' : 'seal');
            }}
            visit={(id) => {
              interacted.current = true;
              if (!accessGuild(id)) return;
              select(id);
              setMapView('constellation');
              document.getElementById('atlas')?.scrollIntoView?.({ block: 'start' });
            }}
          />
        )}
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
            <button onClick={() => changeScreen(() => open('seal'))}>
              View mastery seal <Sigil name="arrow" size={15} />
            </button>
          </nav>
        </footer>
      </main>
      {/* The live region holds only the message; the actions sit beside it. */}
      <p className="sr-only" role="status">
        {familiarToast ? familiarToast + '. Open Familiars in the header to read the report.' : ''}
      </p>
      {familiarToast && (
        <div className="familiar-toast">
          <span>{familiarToast}</span>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setToast(undefined);
              open('familiars');
            }}
          >
            Read report
          </button>
          <button
            type="button"
            aria-label="Dismiss"
            className="secondary"
            onClick={() => {
              setToast(undefined);
              // Return focus to the lantern so it does not fall back to the page.
              document.querySelector<HTMLElement>('.familiar-lantern')?.focus();
            }}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
      <dialog
        className={
          won || panel === 'crossroads'
            ? 'victory-window'
            : panel === 'journal'
              ? 'journal-window'
              : panel === 'review'
                ? 'review-window'
                : panel === 'voyage' || panel === 'quest'
                  ? 'game-window'
                  : undefined
        }
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          changeScreen(close);
        }}
        aria-labelledby="dialog-title"
      >
        <div className="dialog-inner" key={panel === 'quest' ? selected : panel}>
          <button
            aria-label="Close"
            className="close"
            disabled={busy || checkingAnswer}
            onClick={() => changeScreen(close)}
          >
            <Sigil name="close" size={24} />
          </button>
          {panel === 'voyage' && voyage && (
            <VoyagePanel v={voyage} done={done} busy={busy} send={sendOrder} {...chapter} />
          )}
          {panel === 'review' && (
            <>
              <div className="overline">Review · {nodes[reviewId].skill}</div>
              <h2 id="dialog-title" tabIndex={-1} className="quest-title">
                <QuestRune id={reviewId} size={30} />
                {nodes[reviewId].title}
              </h2>
              <ReviewQuestion
                key={reviewId}
                quest={reviewId}
                onPending={setCheckingAnswer}
                principleTotal={principleTotal}
                embers={watch?.embers}
                canEarnEmber={canEarnEmber(reviewId)}
                owner={owner}
                onVerdict={(v) => recordExplanation(reviewId, v)}
              />
              <p className="review-note">Practice keeps your mark and story choices.</p>
              <button
                type="button"
                className="gold"
                disabled={checkingAnswer}
                onClick={() => (fromJournal ? open('journal') : close())}
              >
                {fromJournal ? 'Back to the journal' : 'Back to the atlas'} <Sigil name="arrow" />
              </button>
            </>
          )}
          {panel === 'quest' && (
            <>
              {!won && (
                <div className="overline">
                  {node.skill} ·{' '}
                  {questOrder.includes(selected)
                    ? 'Quest ' + (questOrder.indexOf(selected) + 1)
                    : 'Guild quest'}
                </div>
              )}
              <h2 id="dialog-title" tabIndex={-1} className="quest-title">
                <QuestRune id={selected} size={30} /> <span>{node.title}</span>
              </h2>
              {lesson ? (
                <>
                  {launching && voyage && (
                    <DecisionCard d={introduction} v={voyage} busy={busy} send={sendOrder} />
                  )}
                  {!won && !launching && (
                    <CampaignPlay
                      key={selected + '-' + (owner ?? 'guest')}
                      dispatch={
                        selected >= 8 && voyage ? (
                          <DispatchNote v={voyage} id={selected} done={done} />
                        ) : undefined
                      }
                      id={selected}
                      owner={owner}
                      flares={flares}
                      done={done}
                      lesson={lesson}
                      busy={busy || restoring}
                      play={audio.play}
                      run={run}
                      answer={answer}
                      onExplain={recordExplanation}
                      onPending={setCheckingAnswer}
                      fall={recordFall}
                    />
                  )}
                  {won && victory}
                  {won &&
                    resultView === 'rewards' &&
                    done.includes(2) &&
                    destinations.map((c) => (
                      <button
                        key={c.id}
                        className="secondary"
                        disabled={checkingAnswer || busy}
                        onClick={() => enterChart(c)}
                      >
                        Explore {c.title} <Sigil name="arrow" />
                      </button>
                    ))}
                  {won && (
                    <div className="victory-actions">
                      <button
                        className="gold"
                        disabled={busy || checkingAnswer}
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
                        {checkingAnswer
                          ? 'Checking your answer…'
                          : next === undefined
                            ? inGuild
                              ? 'Return to world map'
                              : 'Claim your mastery seal'
                            : 'Continue to ' + nodes[next].title}
                        <Sigil name="arrow" />
                      </button>
                    </div>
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
          )}
          {panel === 'crossroads' && (
            <section className="crossroads">
              <div className="overline">{currentChart.title} · Constellation mastered</div>
              <h2 id="dialog-title" tabIndex={-1}>
                {allLit
                  ? voyage?.ending
                    ? 'The rescue is in the logbook'
                    : 'All 104 stars are lit'
                  : 'Which stars will you follow?'}
              </h2>
              {feedback && victory}
              <div hidden={!!feedback && resultView !== 'paths'}>
                <p>
                  {allLit
                    ? voyage?.ending
                      ? 'Your last ending was “' +
                        voyage.ending +
                        '”. Revisit a decision or return to the river. Your stars and recorded endings are safe.'
                      : voyage?.finale
                        ? 'Three distress calls. Two boats. The final rescue is open. Check the ship’s log before you launch.'
                        : 'Every star bears your mark. Choose a constellation to revisit.'
                    : account?.paid
                      ? 'Another bell rings across the valley. Choose a constellation to follow the next call.'
                      : 'The Hollow Prior has fallen. Join the Lantern Guild for 96 more quests across six constellations. The people you help there can change the final rescue.'}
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
                          disabled={checkingAnswer || busy}
                          onClick={() => enterChart(c)}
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
              </div>
              <fieldset
                disabled={busy || checkingAnswer}
                className="victory-actions crossroads-actions"
              >
                {!account?.paid ? (
                  <>
                    <button className="secondary" onClick={() => accessGuild(8)}>
                      Explore the Guild · €29 once
                    </button>
                    <button className="gold" onClick={() => changeScreen(() => open('seal'))}>
                      Claim your mastery seal
                    </button>
                  </>
                ) : (
                  <>
                    {done.includes(5) && (
                      <button className="secondary" onClick={() => open('seal')}>
                        {account.seal ? 'View your mastery seal' : 'Claim your mastery seal'}
                      </button>
                    )}
                    {bossPlan ? (
                      <button className="gold" onClick={() => visit('plans')}>
                        Choose a guild plan <Sigil name="arrow" />
                      </button>
                    ) : allLit && voyage ? (
                      <button
                        className="gold"
                        onClick={() => visit(voyage.finale ? 'rescue' : undefined)}
                      >
                        {voyage.finale
                          ? voyage.ending
                            ? 'Revisit the rescue'
                            : 'Start the final rescue'
                          : 'Open the ship’s log'}{' '}
                        <Sigil name="arrow" />
                      </button>
                    ) : (
                      objective !== undefined && (
                        <button
                          className="gold"
                          disabled={busy}
                          onClick={() => void start(objective)}
                        >
                          Continue to {nodes[objective].title} <Sigil name="arrow" />
                        </button>
                      )
                    )}
                  </>
                )}
              </fieldset>
            </section>
          )}
          {panel === 'invite' && (
            <>
              <div className="overline">The last boat lands</div>
              <h2 id="dialog-title" tabIndex={-1}>
                Keep your progress
              </h2>
              <p>
                Mara counts six names. There are only five wet footprints. Who rang the all-clear?
              </p>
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
                          Join for €29 once. Solve 96 more quests, face six bosses and take two
                          boats into a rescue shaped by your decisions.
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
                        setEarned([]);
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
                      Register or sign in to join the Lantern Guild. A one-time €29 payment opens
                      the 96 guild quests as you clear their Atlas gateways.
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
                  ? objective !== undefined
                    ? 'Membership active. Your next open quest is in ' +
                      chartFor(objective).title +
                      '.'
                    : 'Membership active. You’ve cleared all seven constellations.'
                  : 'Pay €29 once for 96 more quests across six constellations, including six boss fights. No subscription.'}
              </p>
              {!account.paid && (
                <>
                  <p>
                    Run the dispatch tower, challenge the court’s verdicts and solve six cases that
                    connect the constellations. Your decisions shape a final rescue with three
                    endings.
                  </p>
                  <p>
                    Clear each gateway marked △ in the Atlas to enter its constellation. Gateways
                    you already cleared count.
                  </p>
                </>
              )}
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
              {account.paid && objective !== undefined && (
                <button
                  className="gold"
                  disabled={busy}
                  onClick={() => {
                    setGuildTarget(null);
                    void start(objective);
                  }}
                >
                  Continue to {nodes[objective].title} <Sigil name="arrow" />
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
          {panel === 'familiars' && (
            <>
              <div className="overline">The lantern loft</div>
              <h2 id="dialog-title" tabIndex={-1}>
                Familiars
              </h2>
              <FamiliarsPanel
                key={owner}
                leaderboard={leaderboard}
                familiars={familiars}
                play={audio.play}
              />
            </>
          )}
          {panel === 'journal' && (
            <>
              <h2 id="dialog-title" tabIndex={-1}>
                <Sigil name="book" size={26} />
                Quest journal
              </h2>
              <ViewPicker
                name="Journal sections"
                active={journalView}
                onChange={setJournalView}
                options={[
                  { value: 'quests', label: 'Quests', icon: 'list' },
                  {
                    value: 'practice',
                    label: 'Practice',
                    icon: 'eye',
                    count: journalReminders,
                    describedBy: journalReminders ? 'practice-count' : undefined,
                  },
                  { value: 'activity', label: 'Activity', icon: 'star' },
                ]}
              />
              <span id="practice-count" hidden>
                {journalReminders} {journalReminders === 1 ? 'question' : 'questions'} due or missed
              </span>
              <div hidden={journalView !== 'quests'}>
                <JournalHistory
                  paid={!!account?.paid}
                  done={done}
                  deathCounts={deathCounts}
                  completionDates={completionDates}
                  onSelect={(id) => {
                    interacted.current = true;
                    select(id);
                    setMapArrival(id);
                    setMapView('constellation');
                    open(null);
                    focusSelection.current = true;
                  }}
                />
              </div>
              {journalView === 'practice' && (
                <JournalPractice
                  completed={done}
                  missed={account?.weak}
                  principleTotal={principleTotal}
                  explained={account?.explained}
                  due={due}
                  review={review}
                />
              )}
              {journalView === 'activity' && (
                <div className="journal-activity">
                  {voyage && (
                    <button className="secondary" onClick={() => visit('book')}>
                      Open field journal <Sigil name="arrow" />
                    </button>
                  )}
                  {done.some((id) => id < 8) && (
                    <details className="blackwater-journal">
                      <summary>Blackwater · Witness accounts</summary>
                      {questOrder
                        .filter((id) => done.includes(id))
                        .map((id) => (
                          <p key={id}>
                            <strong>{nodes[id].title}</strong>
                            {blackwater[id]}
                          </p>
                        ))}
                    </details>
                  )}
                  <GuildWeek refresh={0} />
                  {leaderboard && <Leaderboard signedIn={!!account} refresh={0} />}
                  {account && (
                    <WatchSettings
                      owner={owner}
                      watch={watch}
                      onChange={(rhythm) => {
                        setAccount((a) => (a && a.id === owner ? { ...a, rhythm } : a));
                      }}
                    />
                  )}
                </div>
              )}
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
              <p>Complete all eight Atlas quests, including the Hollow Prior, to earn your seal.</p>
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
          {panel === 'quest' && !won && (
            <details className="quest-audio">
              <summary>Sound settings</summary>
              {audioControls}
            </details>
          )}
          {error && (
            <p role="alert" className="notice" tabIndex={-1}>
              {error}
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
