import { api, chartFor, nodes, type Encounter, type Lesson } from '@/lib/atlas';
import { saveKey } from '@/lib/guest-progress';
import { useEffect, useId, useRef, useState } from 'react';
import './campaign.css';
import { DeathView } from './death-view';
import { Pressure } from './fieldwork';
import { IncidentBoard } from './incident-board';
import { EncounterActions, EncounterBriefing } from './quest-briefing';
import { QuestGame } from './quest-game';
import { QuestRune } from './quest-rune';
import { Sigil } from './sigil';

const runes = [
  { id: 0, name: 'Foresight', power: 'Reveal a clue before committing.' },
  {
    id: 1,
    name: 'Memory',
    power: 'Pin a reading for comparison. Carry two extra words of wax.',
  },
  { id: 2, name: 'Echo', power: 'Undo a move. Rewind one committed guild boss stage.' },
  { id: 6, name: 'Binding', power: 'Protect a choice or block one strike per attempt.' },
  { id: 4, name: 'Doubt', power: 'Test a plan for trouble before committing.' },
];
const clues: Record<number, string> = {
  0: 'The question comes first. If the bell obeyed its book, check the season on the cover.',
  1: 'Pair a present observation with a rule. The law changes when the water falls.',
  2: 'The first unblocked report steers the boat. Free the seats you can spare.',
  6: 'Ask two questions. Who sent this? What are they allowed to do?',
};
const leads = [
  ['Put the petition in the first slot.', 'Try the summer rule in both river conditions.'],
  ['Start with water on the steps.', 'Four words can carry the low-tide order.'],
  [
    'Block only the reports ahead of the first fresh East Watch report.',
    'At rising tide the fresh report comes first. Leave all three seats free.',
  ],
  ['The charter leads into the annex.', 'A ranking alone still lets a repealed tablet through.'],
  [
    'Threshold three costs nine embers. Check the two thresholds beside it.',
    'Keep the fractured seal in the night trials.',
  ],
  [
    'A narrow law key can work with Watch + Register.',
    'During the siege try the furnace that handles 32 petitions.',
  ],
  [
    'Check the seal before the request. A missing mark puts the whole message in doubt.',
    'Someone who can confirm a shift may still need a second person to approve access.',
  ],
  [
    'Pair Map + Drain with the single Exit key.',
    'The warning bell should open. The treasury must stay locked.',
  ],
];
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
  busy: boolean;
  play: (cue: 'touch' | 'seal' | 'miss') => void;
  run: (action: () => Promise<void>) => Promise<void>;
  previewStep?: (moves: number[]) => Promise<Encounter>;
  answer: (moves: number[], miss: (reason: string) => void, flare?: boolean) => Promise<void>;
  fall: () => void;
};
export function CampaignPlay({
  id,
  done,
  owner,
  flares = [],
  lesson,
  busy,
  play,
  run,
  answer,
  fall,
  previewStep,
}: Props) {
  const key = saveKey + '.runes.' + (owner ?? 'guest');
  const [belt, equip] = useState(() => loadBelt(key, done));
  const [volatile, setVolatile] = useState(false);
  const [other, changeMethod] = useState(false);
  const [frame, setFrame] = useState(lesson.encounter);
  const [history, remember] = useState<Encounter[]>([]);
  const [strikes, setStrikes] = useState(0);
  const [echoed, setEchoed] = useState(false);
  const [spent, setSpent] = useState(false);
  const [feedback, notify] = useState('');
  const [attempt, restart] = useState(0);
  const [clue, showClue] = useState(false);
  const flareNote = useId();
  // Hiding the lead must never refund a flare or spend it again.
  const [flare, signal] = useState<'ready' | 'open' | 'hidden'>('ready');
  const called = flare !== 'ready';
  const [looked, readScout] = useState(false);
  const [usedReserve, spendReserve] = useState(false);
  const notice = useRef<HTMLParagraphElement>(null);
  const phase = frame?.phase ?? 0;
  const previous = history.at(-1);
  const shield = belt.includes(6) && !spent;
  const lost = strikes >= 3;
  const boss = id === 5;
  const realm = chartFor(id);
  const last = frame?.actions.at(-1);
  const crew = realm.quests.filter(
    (q) => q.id !== realm.boss && done.includes(q.id) && !flares.includes(q.id),
  ).length;
  const target = Math.ceil((realm.quests.length - 1) / 2);
  const backup = id === realm.boss && crew >= target && !usedReserve;
  const scout = nodes[id].requires.find((q) => done.includes(q) && !flares.includes(q));
  const alternate = other ? frame?.mission?.alternative : undefined;
  const help = alternate
    ? 'Follow the signal on the instrument. Check each step before committing.'
    : (frame?.mission?.lead ?? leads[id]?.[0]);
  const extra = alternate?.hint ?? frame?.mission?.scout ?? leads[id]?.[1];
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
  function miss(reason: string) {
    if (practice) {
      notify(reason);
      play('miss');
      return;
    }
    if (shield) {
      setSpent(true);
      notify('Binding broke the strike. ' + reason);
    } else if (backup) {
      spendReserve(true);
      notify(
        'Your scouts held the line. No life lost. They will miss the final tower watch. ' + reason,
      );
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
  function act(action: Encounter['actions'][number]) {
    if (busy || action.disabled || !frame || lost) return;
    notify('');
    if (action.submit) {
      void answer(action.moves, miss, called || usedReserve);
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
      play(advance ? 'seal' : 'touch');
      setFrame(next);
    });
  }
  const hint = alternate?.hint ?? frame?.hint ?? clues[id];
  const mission = frame?.mission;
  const upcoming =
    mission?.total === 1
      ? realm.quests.find((q) => nodes[q.id].requires.includes(id) && !done.includes(q.id))
      : undefined;
  const unlocked = runes.filter((r) => done.includes(r.id));
  const selected = runes.filter((r) => belt.includes(r.id));
  return (
    <div className="campaign" data-realm={boss ? 'prior' : realm.root || id}>
      <div className="encounter-bar">
        {practice ? (
          <span className="vital">Rehearsal · Free retries</span>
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
        {unlocked.length > 0 ? (
          <details className="belt">
            <summary>
              <span>Runes · {belt.length}/3</span>{' '}
              {selected.map((r) => (
                <span className="equipped" key={r.id}>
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
          <span>First reward · Foresight</span>
        )}
      </div>
      {feedback && (
        <p className="notice" role="status" tabIndex={-1} ref={notice}>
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
          {mission?.crisis && !phase && <Pressure scene={mission} />}
          {mission?.strike && (
            <p className="wire" role="status">
              {mission.strike}
            </p>
          )}
          {mission?.history && <div className="wire">{mission.history}</div>}
          <div className="rune-tools">
            {belt.includes(0) && hint && (
              <button
                className="encounter-utility"
                aria-pressed={clue}
                onClick={() => showClue(!clue)}
              >
                <Sigil name="eye" size={16} />
                {clue ? 'Hide clue' : 'Foresight'}
              </button>
            )}
            {help && (
              <button
                type="button"
                className="encounter-utility"
                disabled={busy}
                aria-pressed={flare === 'open'}
                aria-describedby={flareNote}
                onClick={() => {
                  signal(flare === 'open' ? 'hidden' : 'open');
                  play(called ? 'touch' : 'seal');
                }}
              >
                <Sigil name="star" size={16} />
                {flare === 'open' ? 'Hide help' : called ? 'Show help' : 'Call for help'}
              </button>
            )}
            {scout !== undefined && extra && (
              <button
                type="button"
                className="encounter-utility"
                disabled={busy}
                aria-pressed={looked}
                onClick={() => readScout(!looked)}
              >
                <Sigil name="book" size={16} />
                {looked ? 'Hide note' : 'Scout’s note'}
              </button>
            )}
            {belt.includes(2) && previous?.mission && mission && !echoed && (
              <button
                className="encounter-utility"
                disabled={busy}
                onClick={() => {
                  setEchoed(true);
                  setFrame(previous);
                  readScout(false);
                  remember([]);
                  notify('Echo · ' + mission.previous);
                  showClue(false);
                  play('touch');
                }}
              >
                <Sigil name="undo" size={16} /> Echo · Rewind stage
              </button>
            )}
            {belt.includes(2) && frame && editable && (
              <button
                className="encounter-utility"
                disabled={!previous || busy}
                onClick={() => {
                  setFrame(previous);
                  remember(history.slice(0, -1));
                  notify('');
                  play('touch');
                }}
              >
                <Sigil name="undo" size={16} />
                Echo · Undo
              </button>
            )}
          </div>
          {help && (
            <small id={flareNote} className="flare-note">
              {id === realm.boss ? (
                <>
                  {backup && 'Your scouts can absorb one strike. '}
                  {called
                    ? 'Crew recalled for this battle.'
                    : 'Calling for help spends the lantern that can relight the school tower in the final rescue.'}
                </>
              ) : (
                <>
                  {called
                    ? 'Crew recalled for this quest.'
                    : 'Spend a flare for help or save it to send a scout.'}{' '}
                  {crew >= target
                    ? 'Boss shield ready.'
                    : target - crew === 1
                      ? 'One more scout earns a boss shield.'
                      : target - crew + ' more scouts earn a boss shield.'}
                  {id >= 8 &&
                    nodes[realm.boss].requires.includes(id) &&
                    ' Calling the crew changes the second wave.'}
                </>
              )}
            </small>
          )}
          {flare === 'open' && help && (
            <p className="rune-message" role="status">
              Flare sent · {help}
            </p>
          )}
          {looked && scout !== undefined && extra && (
            <p className="rune-message">
              From {nodes[scout].title} · {extra}
            </p>
          )}
          {clue && (
            <p className="rune-message">
              {hint}
              {upcoming && (
                <>
                  <br />
                  Ahead · {nodes[upcoming.id].description}
                </>
              )}
            </p>
          )}
          {mission ? (
            <IncidentBoard
              key={phase + '-' + attempt}
              scene={mission}
              onMethod={changeMethod}
              busy={busy}
              runes={belt}
              onEdit={() => notify('')}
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
                        report(result.message ?? mission.board.hint);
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
              onSound={play}
              runes={belt}
              onInteract={() => notify('')}
              onMistake={miss}
              finish={(moves) => void answer(moves, miss, called)}
            />
          )}
        </>
      )}
    </div>
  );
}
