import {
  durationLabels,
  durationRewards,
  remaining,
  type FamiliarReport,
  type FamiliarSlot,
} from '@/lib/familiars';
import { useEffect, useRef, useState } from 'react';
import './familiars.css';
import { useClock, type useFamiliars } from './use-familiars';

type Familiars = ReturnType<typeof useFamiliars>;

/** Lantern familiars: pick the sound instruction, choose how long, and come back for the report. */
export function FamiliarsPanel({
  familiars,
  leaderboard = false,
  play,
}: {
  familiars: Familiars;
  leaderboard?: boolean;
  play: (cue: 'seal' | 'gold' | 'miss') => void;
}) {
  const { view, skew } = familiars;
  // The panel is open while a familiar is out, so its countdowns tick here, not across the page.
  const serverNow = useClock(skew, !!view?.slots.some((s) => s.running));
  const [report, setReport] = useState<FamiliarReport>();
  const [error, setError] = useState('');
  if (!view) return <p>Your familiars are waking.</p>;
  const allAssigned =
    view.trust + view.slots.filter((slot) => slot.offer || slot.running).length >= view.total;
  async function collect(slot: number) {
    setError('');
    try {
      const r = await familiars.collect(slot);
      setReport(r);
      play(r.success ? 'gold' : 'miss');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className="familiars">
      <p className="familiar-intro">
        Familiars carry out errands from your written instructions. Pick the instruction you trust,
        choose how long they may take, and come back for their report. Trust {view.trust} /{' '}
        {view.total}.
      </p>
      {report && (
        <Report
          key={report.title}
          leaderboard={leaderboard}
          report={report}
          onClose={() => setReport(undefined)}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {view.total > 0 && view.trust === view.total ? (
        <p className="familiar-task">
          Every errand is complete. Your familiars have earned a rest. You can still read their
          reports below.
        </p>
      ) : (
        <div className="familiar-slots">
          {view.slots.map((slot) => (
            <Slot
              leaderboard={leaderboard}
              key={slot.slot + '-' + (slot.offer?.id ?? 'away')}
              slot={slot}
              allAssigned={allAssigned}
              now={serverNow}
              onCollect={() => collect(slot.slot)}
              onSend={async (choice, hours) => {
                setError('');
                try {
                  await familiars.send(slot.slot, slot.offer!.id, choice, hours);
                  play('seal');
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            />
          ))}
        </div>
      )}
      {view.log.length > 0 && (
        <details className="familiar-log">
          <summary>Recent reports</summary>
          <ul>
            {view.log.map((entry) => (
              <li key={entry.at} data-success={entry.success}>
                <strong>{entry.title}</strong> · {entry.success ? 'Done well' : 'Went astray'}
                <p>{entry.result}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Slot({
  allAssigned,
  leaderboard,
  slot,
  now,
  onSend,
  onCollect,
}: {
  leaderboard: boolean;
  slot: FamiliarSlot;
  allAssigned: boolean;
  now: number;
  onSend: (choice: number, hours: number) => Promise<void>;
  onCollect: () => Promise<void>;
}) {
  const [choice, setChoice] = useState<number>();
  const [hours, setHours] = useState(3);
  const [busy, setBusy] = useState(false);
  const titleId = 'familiar-' + slot.slot;
  if (!slot.awake)
    return (
      <section className="familiar-slot asleep" aria-labelledby={titleId}>
        <h3 id={titleId}>{slot.name}</h3>
        <p>Asleep. Wakes at {slot.wakesAt} trust.</p>
      </section>
    );
  if (slot.running) {
    const start = Date.parse(slot.running.startedAt);
    const end = Date.parse(slot.running.endsAt);
    const left = end - now;
    const share = Math.min(Math.max((now - start) / (end - start), 0), 1);
    return (
      <section
        className="familiar-slot running"
        data-back={left <= 0 || undefined}
        aria-labelledby={titleId}
      >
        <h3 id={titleId}>{slot.name}</h3>
        <p className="familiar-task">{slot.running.title}</p>
        <div className="familiar-flight" aria-hidden="true">
          <i style={{ left: share * 100 + '%' }} />
        </div>
        {left > 0 ? (
          <p>
            Returns in <strong>{remaining(left)}</strong>
          </p>
        ) : (
          <button
            type="button"
            className="gold"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onCollect();
              setBusy(false);
            }}
          >
            Read {slot.name}’s report
          </button>
        )}
      </section>
    );
  }
  const offer = slot.offer;
  if (!offer)
    return (
      <section className="familiar-slot" aria-labelledby={titleId}>
        <h3 id={titleId}>{slot.name}</h3>
        <p>
          {allAssigned
            ? 'All remaining errands are already on offer or underway.'
            : 'Finish another Atlas quest to unlock more errands.'}
        </p>
      </section>
    );
  return (
    <section className="familiar-slot" aria-labelledby={titleId}>
      <h3 id={titleId}>{slot.name}</h3>
      <p className="familiar-task">
        {offer.title}
        {offer.retry && <span className="familiar-retry">Try again</span>}
      </p>
      <p>{offer.brief}</p>
      <fieldset disabled={busy}>
        <legend>Which instruction will you give?</legend>
        {offer.options.map((text, i) => (
          <label key={i} className="familiar-option" data-picked={choice === i || undefined}>
            <input
              type="radio"
              name={titleId + '-choice'}
              checked={choice === i}
              onChange={() => setChoice(i)}
            />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <fieldset disabled={busy} className="familiar-hours">
        <legend>How long may it take?</legend>
        {offer.durations.map((h) => (
          <label key={h} data-picked={hours === h || undefined}>
            <input
              type="radio"
              name={titleId + '-hours'}
              checked={hours === h}
              onChange={() => setHours(h)}
            />
            <span>
              {durationLabels[h]}
              <small>
                {durationRewards[h]}
                {leaderboard && h === 9 && ' · 2 leaderboard points'}
              </small>
            </span>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="gold"
        disabled={choice === undefined || busy}
        onClick={async () => {
          setBusy(true);
          await onSend(choice!, hours);
          setBusy(false);
        }}
      >
        Send {slot.name}
      </button>
    </section>
  );
}

function Report({
  report,
  onClose,
  leaderboard,
}: {
  report: FamiliarReport;
  onClose: () => void;
  leaderboard: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Keyboard and screen-reader users land on the report instead of hunting for it.
  useEffect(() => heading.current?.focus(), []);
  return (
    <section
      className="familiar-report"
      data-success={report.success}
      aria-labelledby="familiar-report-title"
    >
      <div className="overline">{report.success ? 'Errand done well' : 'Errand went astray'}</div>
      <h3 id="familiar-report-title" tabIndex={-1} ref={heading}>
        {report.title}
      </h3>
      <p>
        <strong>Your instruction</strong> · {report.instruction}
      </p>
      <blockquote>{report.result}</blockquote>
      {report.flaw && (
        <p>
          <strong>{report.flaw}.</strong> {report.why}
        </p>
      )}
      {!report.flaw && <p>{report.why}</p>}
      {report.sound && (
        <details>
          <summary>The instruction that would have worked</summary>
          <p>{report.sound}</p>
        </details>
      )}
      {report.success && (
        <ul className="familiar-rewards">
          {report.rewards.trust && <li>+1 trust</li>}
          {report.rewards.ember && <li>An ember rekindled</li>}
          {leaderboard && report.rewards.points > 0 && (
            <li>+{report.rewards.points} leaderboard points</li>
          )}
        </ul>
      )}
      <button type="button" className="secondary" onClick={onClose}>
        {report.success ? 'Continue' : 'Try a different instruction'}
      </button>
    </section>
  );
}

/** Small header lantern: shows that familiars are out, and pulses when one is back. */
export function FamiliarLantern({
  familiars,
  onOpen,
}: {
  familiars: Familiars;
  onOpen: () => void;
}) {
  const { view, skew, returned } = familiars;
  const serverNow = useClock(skew, !!view?.slots.some((s) => s.running));
  const out = view?.slots.filter((s) => s.running) ?? [];
  if (!view) return null;
  const next = out
    .map((s) => Date.parse(s.running!.endsAt) - serverNow)
    .filter((ms) => ms > 0)
    .sort((a, b) => a - b)[0];
  return (
    <button
      type="button"
      className="familiar-lantern"
      data-back={returned > 0 || undefined}
      data-out={out.length > 0 || undefined}
      onClick={onOpen}
      aria-label={
        returned > 0
          ? returned + (returned === 1 ? ' familiar has' : ' familiars have') + ' returned'
          : out.length
            ? out.length +
              (out.length === 1 ? ' familiar' : ' familiars') +
              ' out, next back in ' +
              remaining(next ?? 0)
            : 'Familiars'
      }
    >
      <span aria-hidden="true" className="flame" />
      <span className="familiar-lantern-text">
        {returned > 0 ? 'Returned' : out.length ? remaining(next ?? 0) : 'Familiars'}
      </span>
      {returned > 0 && <b aria-hidden="true">{returned}</b>}
    </button>
  );
}
