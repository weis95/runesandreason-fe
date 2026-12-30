import { api, chartFor, nodes, type Encounter, type Lesson } from '@/lib/atlas';
import { bossWatch } from '@/lib/boss-watch';
import type { ExplainVerdict } from '@/lib/explain';
import { saveKey } from '@/lib/guest-progress';
import { markFor, markNames } from '@/lib/marks';
import { runes } from '@/lib/runes';
import { stageHelp } from '@/lib/stage-help';
import { useEffect, useId, useRef, useState } from 'react';
import './campaign.css';
import { DeathView } from './death-view';
import { ExplainPrompt } from './explain-prompt';
import { Pressure } from './fieldwork';
import { IncidentBoard } from './incident-board';
import './progression.css';
import { EncounterActions, EncounterBriefing } from './quest-briefing';
import { QuestGame } from './quest-game';
import { QuestRune } from './quest-rune';
import { QuestTool } from './quest-tool';
import { Sigil } from './sigil';
import type { Cue } from './use-observatory-audio';

export function RuneReward({ id }: { id: number }) {
  const rune = runes.find((r) => r.id === id);
  if (!rune) return null;
  return (
    <div className="rune-reward">
      <QuestRune id={id} size={32} />
      <div>
        <strong>Rune earned · {rune.name}</strong>
        <br />
        {rune.power}
      </div>
    </div>
  );
}

function loadBelt(key: string, done: number[]) {
  const earned = runes.filter((r) => done.includes(r.id)).map((r) => r.id);
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (Array.isArray(saved)) return earned.filter((id) => saved.includes(id)).slice(0, 3);
  } catch {}
  return earned.slice(0, 3);
}
type Props = {
  id: number;
  done: number[];
  owner?: string;
  flares?: number[];
  lesson: Lesson;
  dispatch?: React.ReactNode;
  busy: boolean;
  play: (cue: Cue, step?: number) => void;
  run: (action: () => Promise<void>) => Promise<void>;
  previewStep?: (moves: number[]) => Promise<Encounter>;
  answer: (
    moves: number[],
    miss: (reason: string) => void,
    flare?: boolean,
    mark?: number,
    staked?: boolean,
  ) => Promise<void>;
  onExplain?: (quest: number, verdict: ExplainVerdict) => void;
  onPending?: (pending: boolean) => void;
  fall: () => void;
};
export function CampaignPlay({
  id,
  done,
  owner,
  flares = [],
  lesson,
  dispatch,
  busy,
  play,
  run,
  answer,
  fall,
  onExplain,
  onPending,
  previewStep,
}: Props) {
  const key = saveKey + '.runes.' + (owner ?? 'guest');
  const [worn, equip] = useState(() => loadBelt(key, done));
  // Mistakes survive a retry after death. Only a fresh replay can earn a better mark.
  const [mistakes, countMistake] = useState(0);
  const [touched, touch] = useState(false);
  const [vow, swear] = useState(false);
  const belt = vow ? [] : worn;
  const [volatile, setVolatile] = useState(false);
  const [other, changeMethod] = useState(false);
  const [frame, setFrame] = useState(lesson.encounter);
  const [history, remember] = useState<Encounter[]>([]);
  const [strikes, setStrikes] = useState(0);
  // Correct steps in a row. A mistake resets it; a high streak lights the bar.
  const [flow, setFlow] = useState(0);
  const [hit, setHit] = useState(0);
  // The player can stake their confidence on the next answer they submit.
  const [staked, stake] = useState(false);
  const [verdict, setVerdict] = useState<'right' | 'wrong' | null>(null);
  const [echoed, setEchoed] = useState(false);
  const [spent, setSpent] = useState(false);
  const [feedback, notify] = useState('');
  const [attempt, restart] = useState(0);
  const [clue, showClue] = useState(false);
  const [story, readStory] = useState(false);
  const flareButton = useRef<HTMLButtonElement>(null);
  const flareNote = useId();
  // Hiding the lead must never refund a flare or spend it again.
  const [flare, signal] = useState<'ready' | 'preview' | 'open' | 'hidden'>('ready');
  const called = flare === 'open' || flare === 'hidden';
  const [looked, readScout] = useState(false);
  const [usedReserve, spendReserve] = useState(false);
  const [opening, setOpening] = useState<'offer' | 'answered' | 'fight'>('offer');
  const [guard, setGuard] = useState(false);
  const [checking, setChecking] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (opening !== 'fight') return;
    const dialog = bar.current?.closest('dialog');
    if (dialog) dialog.scrollTop = 0;
    bar.current?.focus({ preventScroll: true });
  }, [opening]);
  const notice = useRef<HTMLParagraphElement>(null);
  const phase = frame?.phase ?? 0;
  const previous = history.at(-1);
  const shield = belt.includes(6) && !spent;
  const lost = strikes >= 3;
  const boss = id === 5;
  const realm = chartFor(id);
  const last = frame?.actions.at(-1);
  const { scouts, target } = bossWatch(id, done, flares);
  const crew = scouts.length;
  const backup = !vow && id === realm.boss && crew >= target && !usedReserve;
  const scout = vow
    ? undefined
    : nodes[id].requires.find((q) => done.includes(q) && !flares.includes(q));
  const helped = called || usedReserve;
  const mark = markFor(mistakes, helped, vow);
  const canSwear = done.includes(id) && !previewStep && !touched && !mistakes && !helped;
  const alternate = other ? frame?.mission?.alternative : undefined;
  const editable = frame?.workshop || frame?.actions.some((a) => a.active !== undefined);
  useEffect(() => {
    if (feedback) notice.current?.focus();
  }, [feedback, strikes]);
  function toggle(rune: number) {
    const next = belt.includes(rune) ? belt.filter((i) => i !== rune) : [...belt, rune];
    if (next.length > 3) return;
    equip(next);
    showClue(false);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setVolatile(true);
    }
    play('touch');
  }
  const practice = frame?.mission?.total === 1;
  function miss(cause: string) {
    const reason = vow ? 'The vow is broken. ' + cause : cause;
    countMistake((n) => n + 1);
    swear(false);
    setFlow(0);
    if (staked) {
      // Confident errors are the ones most worth correcting, so name the surprise.
      setVerdict('wrong');
      stake(false);
    }
    setHit((n) => n + 1);
    if (practice) {
      notify(reason);
      play('miss');
      return;
    }
    if (guard && !vow) {
      setGuard(false);
      notify(
        'Your answer blocked the strike. No life lost. The mistake still counts toward your mark. ' +
          reason,
      );
      play('shield');
      return;
    }
    if (shield) {
      setSpent(true);
      notify('Binding broke the strike. The mistake still counts toward your mark. ' + reason);
      play('shield');
      return;
    } else if (backup) {
      spendReserve(true);
      notify(
        'Your scouts held the line. No life lost. The mistake still counts toward your mark. They will miss the final tower watch. ' +
          reason,
      );
      play('shield');
      return;
    } else {
      setStrikes((n) => n + 1);
      notify(reason);
      if (strikes === 2) {
        fall();
        return;
      }
    }
    play('miss');
  }
  /** A stage cleared: grow the streak, doubled when the player staked their confidence. */
  function cleared() {
    setFlow((n) => n + (staked ? 2 : 1));
    if (staked) {
      setVerdict('right');
      stake(false);
    }
  }
  function act(action: Encounter['actions'][number]) {
    if (busy || action.disabled || !frame || lost) return;
    notify('');
    touch(true);
    if (action.submit) {
      if (staked) setVerdict(null);
      void answer(action.moves, miss, helped, mark, staked);
      return;
    }
    void run(async () => {
      const next = previewStep
        ? await previewStep(action.moves)
        : await api<Encounter>('quest/' + id + '/play', { moves: action.moves });
      if (next.failed) {
        miss(next.message ?? 'That set will not hold. Adjust your tools.');
        return;
      }
      const advance = !!frame.workshop !== !!next.workshop || frame.phase !== next.phase;
      if (advance) {
        changeMethod(false);
        showClue(false);
        readScout(false);
      }
      remember((old) => (advance ? (frame.mission ? [frame] : []) : [...old.slice(-11), frame]));
      if (advance) {
        play('seal');
        cleared();
      } else play('touch');
      setFrame(next);
    });
  }
  const mission = frame?.mission;
  const hasBrief = !!dispatch || (!!mission?.crisis && !phase);
  function renderHelp(part: number) {
    const guide = stageHelp(id, part, frame, other);
    const flareLabel = id === 0 && !done.length ? 'Need help?' : 'Flare';
    const hint = guide?.clue,
      help = vow ? undefined : guide?.lead,
      extra = guide?.scout;
    return (
      <div className="quest-help">
        <div className="rune-tools" role="group" aria-label="Quest tools">
          {hasBrief && (
            <QuestTool
              icon="scroll"
              label="Story"
              caption="Story"
              aria-expanded={story}
              onClick={() => readStory(!story)}
            />
          )}
          {belt.includes(0) && hint && (
            <QuestTool
              icon="eye"
              caption="Hint"
              label={clue ? 'Hide hint' : 'Hint · Foresight'}
              aria-pressed={clue}
              onClick={() => {
                touch(true);
                showClue(!clue);
              }}
            />
          )}
          {scout !== undefined && extra && (
            <QuestTool
              icon="book"
              caption="Scout"
              label={looked ? 'Hide scout’s note' : 'Scout’s note'}
              disabled={busy}
              aria-pressed={looked}
              onClick={() => {
                touch(true);
                readScout(!looked);
              }}
            />
          )}
          {belt.includes(2) && previous?.mission && mission && !echoed && (
            <QuestTool
              icon="rewind"
              label="Echo · Rewind stage"
              caption="Rewind"
              disabled={busy}
              onClick={() => {
                setEchoed(true);
                changeMethod(false);
                setFrame(previous);
                readScout(false);
                remember([]);
                notify('Echo · ' + mission.previous);
                showClue(false);
                play('touch');
              }}
            />
          )}
          {belt.includes(2) && frame && editable && (
            <QuestTool
              icon="undo"
              label="Echo · Undo"
              caption="Undo"
              disabled={!previous || busy}
              onClick={() => {
                changeMethod(false);
                setFrame(previous);
                remember(history.slice(0, -1));
                notify('');
                play('touch');
              }}
            />
          )}
          {help && (
            <QuestTool
              ref={flareButton}
              icon="flare"
              caption={called ? 'Help' : flareLabel}
              label={called ? (flare === 'open' ? 'Hide help' : 'Show help') : flareLabel}
              disabled={busy}
              aria-expanded={flare === 'preview' || flare === 'open'}
              onClick={() => {
                signal(
                  called
                    ? flare === 'open'
                      ? 'hidden'
                      : 'open'
                    : flare === 'preview'
                      ? 'ready'
                      : 'preview',
                );
                play('touch');
              }}
            />
          )}
        </div>
        {hasBrief && story && (
          <>
            {dispatch}
            {mission?.crisis && !phase && <Pressure scene={mission} />}
          </>
        )}
        {help && flare === 'preview' && (
          <div className="flare-confirm">
            <p id={flareNote}>
              {id === realm.boss ? (
                <>
                  {backup && 'Your scouts can absorb one strike. '}
                  Calling for help spends the lantern that can relight the school tower in the final
                  rescue.
                </>
              ) : (
                <>
                  {id === 0 && !done.length
                    ? 'A flare gives you a hint for each step. Finish without it to send a scout.'
                    : 'Spend a flare for a stronger hint or save it to send a scout.'}{' '}
                  {crew >= target
                    ? 'Boss shield ready.'
                    : target - crew === 1
                      ? 'One more scout earns a boss shield.'
                      : target - crew + ' more scouts earn a boss shield.'}
                  {id >= 8 &&
                    nodes[realm.boss].requires.includes(id) &&
                    ' Calling the crew changes the second wave.'}
                </>
              )}{' '}
              {mark === 3 && 'Calling for help costs this run’s gold mark.'}
            </p>
            <button
              type="button"
              className="encounter-utility"
              disabled={busy}
              aria-describedby={flareNote}
              onClick={() => {
                signal('open');
                flareButton.current?.focus();
                play('seal');
              }}
            >
              <Sigil name="flare" /> Call for help
            </button>
            <button
              type="button"
              className="encounter-utility"
              onClick={() => {
                signal('ready');
                flareButton.current?.focus();
              }}
            >
              Cancel
            </button>
          </div>
        )}
        {flare === 'open' && help && (
          <p className="rune-message" role="status">
            Flare sent · {help}
          </p>
        )}
        {looked && scout !== undefined && extra && (
          <p className="rune-message" role="status">
            From {nodes[scout].title} · {extra}
          </p>
        )}
        {clue && (
          <p className="rune-message" role="status">
            {hint}
          </p>
        )}
      </div>
    );
  }
  const challenge = lesson.challenge;
  if (challenge && owner && id === realm.boss && opening !== 'fight') {
    return (
      <section className="boss-challenge" aria-label="Opening challenge">
        {opening === 'offer' && (
          <div className="challenge-intro">
            <QuestRune id={challenge.quest} size={36} />
            <div>
              <strong>{nodes[challenge.quest].skill}</strong>
              <p>
                {nodes[id].title} has a new test of what you learned in{' '}
                {nodes[challenge.quest].title}. A correct answer saves one life in this fight. A
                miss costs no lives.
              </p>
            </div>
          </div>
        )}
        <ExplainPrompt
          prompt={challenge}
          owner={owner}
          boss={id}
          onPending={(pending) => {
            setChecking(pending);
            onPending?.(pending);
          }}
          onVerdict={(result) => {
            setGuard(!!result.guard);
            setOpening('answered');
            onExplain?.(challenge.quest, result);
          }}
        />
        <button
          className={opening === 'answered' ? 'gold' : 'secondary'}
          disabled={checking}
          onClick={() => setOpening('fight')}
        >
          {opening === 'answered' ? 'Enter the fight' : 'Fight without a shield bonus'}{' '}
          <Sigil name="arrow" />
        </button>
      </section>
    );
  }
  const unlocked = runes.filter((r) => done.includes(r.id));
  const selected = runes.filter((r) => belt.includes(r.id));
  return (
    <div className="campaign" data-realm={boss ? 'prior' : realm.root || id}>
      <div
        ref={bar}
        tabIndex={-1}
        className="encounter-bar"
        data-hit={hit % 2 ? 'a' : hit ? 'b' : undefined}
      >
        {practice ? (
          <span className="vital">
            <Sigil name="repeat" size={16} /> Free retries
          </span>
        ) : (
          <span className="vital" aria-label={3 - strikes + ' of 3 lives remaining'}>
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i} data-full={i < 3 - strikes} aria-hidden="true">
                ◆
              </span>
            ))}
            {shield && <Sigil name="lock" size={15} />} {3 - strikes} / 3
          </span>
        )}
        <span className="run-mark" data-mark={mark}>
          <Sigil name="gem" size={15} />
          <span>{markNames[mark]} run</span>
          {flow >= 2 && (
            <b key={flow} className="flow">
              <span aria-hidden="true">×{flow}</span>
              <span className="sr-only">{flow} steps in a row</span>
            </b>
          )}
        </span>
        {vow ? (
          <span>Runes set aside</span>
        ) : unlocked.length > 0 ? (
          <details className="belt">
            <summary>
              <span>Runes · {belt.length}/3</span>{' '}
              {selected.map((r) => (
                <span className="equipped" key={r.id} title={r.name}>
                  <QuestRune id={r.id} />
                  {r.name}
                </span>
              ))}{' '}
              <Sigil name="arrow" size={15} />
            </summary>
            <div className="rune-shelf">
              <p>Wear up to three. Remove one to make space.</p>
              {runes.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  aria-pressed={belt.includes(r.id)}
                  disabled={
                    busy || !done.includes(r.id) || (!belt.includes(r.id) && belt.length >= 3)
                  }
                  onClick={() => toggle(r.id)}
                >
                  <QuestRune id={r.id} size={24} />
                  <span>
                    <strong>{r.name}</strong> ·{' '}
                    {done.includes(r.id) ? r.power : 'Clear ' + nodes[r.id].title}
                  </span>
                  {belt.includes(r.id) ? (
                    '✓'
                  ) : !done.includes(r.id) ? (
                    <Sigil name="lock" size={16} />
                  ) : (
                    '+'
                  )}
                </button>
              ))}
              {volatile && <p>Storage unavailable. This selection lasts for this encounter.</p>}
            </div>
          </details>
        ) : (
          <span className="first-reward">First reward · Foresight</span>
        )}
      </div>
      {guard && !vow && !lost && (
        <p className="guard-earned">
          <Sigil name="lock" size={16} /> Shield ready · Your answer blocks the next strike. You
          keep the life, but gold still requires a flawless run.
        </p>
      )}
      {(canSwear || (vow && !touched)) && (
        <div className="vow-offer">
          <p>
            <strong>Keeper’s Vow</strong> ·{' '}
            {vow
              ? 'No runes, scout’s notes, help or mistakes.'
              : 'Finish without runes, scout’s notes, help or mistakes. A mistake ends the vow, not the quest.'}
          </p>
          <button
            type="button"
            className="encounter-utility"
            aria-pressed={vow}
            onClick={() => {
              swear(!vow);
              play('seal');
            }}
          >
            {vow ? 'Set the vow aside' : 'Take the vow'}
          </button>
        </div>
      )}
      {!practice && !lost && done.length > 0 && (
        <div className="stake" data-staked={staked || undefined}>
          <button
            type="button"
            className="encounter-utility"
            aria-pressed={staked}
            aria-label={staked ? 'Confident · staked' : 'I’m sure of my next answer'}
            disabled={busy}
            onClick={() => {
              stake(!staked);
              setVerdict(null);
              play('touch');
            }}
          >
            <Sigil name="star" size={16} />
            {staked ? 'Confident · staked' : 'I’m sure'}
          </button>
          <span role="status">
            {verdict === 'right'
              ? 'Called it. Your streak counts double for that step.'
              : verdict === 'wrong'
                ? 'You were sure, so this one is worth a careful read.'
                : staked
                  ? 'A correct answer counts double toward your streak.'
                  : ''}
          </span>
        </div>
      )}
      {feedback && (
        <p
          key={hit}
          className="notice"
          data-shake={hit > 0 || undefined}
          role="status"
          tabIndex={-1}
          ref={notice}
        >
          {feedback}
        </p>
      )}
      {lost ? (
        <DeathView
          id={id}
          onRetry={() => {
            restart((n) => n + 1);
            changeMethod(false);
            setFrame(lesson.encounter);
            remember([]);
            notify('');
            setStrikes(0);
            setFlow(0);
            setSpent(false);
            spendReserve(false);
            readScout(false);
            setEchoed(false);
            showClue(false);
          }}
        />
      ) : (
        <>
          {boss && (
            <div className="boss-crest boss-5" key={phase}>
              <span aria-label={3 - phase + ' seals left'}>
                {[0, 1, 2].map((n) => (
                  <i key={n} className={n < phase ? 'broken' : ''} />
                ))}
              </span>
              <strong>{frame?.attack}</strong>
            </div>
          )}
          {!mission && !boss && !frame?.workshop && !phase && (
            <>
              {lesson.evidence && <blockquote>{lesson.evidence}</blockquote>}
              {lesson.instruction && <p>{lesson.instruction}</p>}
            </>
          )}
          {mission?.strike && (
            <p className="wire" role="status">
              {mission.strike}
            </p>
          )}
          {mission?.history && <div className="wire">{mission.history}</div>}
          {frame && renderHelp(0)}
          {mission ? (
            <IncidentBoard
              key={phase + '-' + attempt}
              scene={mission}
              onMethod={changeMethod}
              busy={busy}
              runes={belt}
              shuffled={done.includes(id) && !previewStep}
              onEdit={() => {
                touch(true);
                notify('');
              }}
              onSound={() => play('touch')}
              examine={
                previewStep
                  ? undefined
                  : (draft, report) => {
                      void run(async () => {
                        const result = await api<Encounter>('quest/' + id + '/play', {
                          moves: mission.prefix,
                          inspect: draft,
                        });
                        report(result.message ?? alternate?.hint ?? mission.board.hint);
                      });
                    }
              }
              commit={(draft) => {
                const final = mission.index === mission.total - 1;
                act({
                  label: alternate?.title ?? mission.board.title,
                  moves: [...mission.prefix, ...draft, ...(final ? [] : [6])],
                  submit: final,
                });
              }}
            />
          ) : frame ? (
            <fieldset
              className={'ritual' + (frame.workshop ? ' workshop' : '')}
              data-instrument={frame.instrument}
              aria-busy={busy}
              aria-disabled={busy}
              aria-label="Quest encounter"
            >
              {frame.workshop && !boss && (
                <div className="workshop-mark">
                  <QuestRune id={id} size={44} />
                  <span>{realm.title} · Workshop</span>
                </div>
              )}
              {frame.phase !== undefined && !frame.workshop && id === realm.boss && !boss && (
                <div className={'boss-crest boss-' + id}>
                  <QuestRune id={id} size={52} />
                  <span aria-label={'Stage ' + (phase + 2) + ' of 3'}>
                    {[0, 1, 2].map((n) => (
                      <i key={n} className={n <= phase ? 'broken' : ''} />
                    ))}
                  </span>
                </div>
              )}
              {!frame.workshop && (
                <div className="trial-caption">
                  {id === realm.boss
                    ? 'Seal ' + (phase + 2) + ' of 3'
                    : 'Field trial · Apply your craft'}
                </div>
              )}
              <EncounterBriefing frame={frame} />
              {belt.includes(1) &&
              previous?.lines?.length &&
              previous.lines.join() !== frame.lines?.join() ? (
                <div className="memory">Memory · {previous.lines.join(' / ')}</div>
              ) : null}
              {belt.includes(4) && frame.workshop && last && !last.disabled && (
                <div role="status" className="rune-message">
                  Doubt · {frame.danger ? 'The bell senses a flaw.' : 'The ward holds.'}
                </div>
              )}
              <EncounterActions frame={frame} onAction={act} />
            </fieldset>
          ) : (
            <QuestGame
              id={id}
              busy={busy}
              attempt={attempt + Number(done.includes(id))}
              onSound={(cue) => {
                if (cue === 'seal') cleared();
                play(cue);
              }}
              runes={belt}
              renderHelp={renderHelp}
              onInteract={() => {
                touch(true);
                notify('');
              }}
              onMistake={miss}
              finish={(moves) => void answer(moves, miss, called, mark, staked)}
            />
          )}
        </>
      )}
    </div>
  );
}
