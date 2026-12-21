import { shuffle, type TrialProps } from '@/lib/atlas';
import { useId, useRef, useState } from 'react';
import { Ferry, River } from './blackwater';
import { Skiff, Valley } from './fieldwork';
import { SealRegister } from './seal-register';
import { Sigil } from './sigil';

const toggle = (items: number[], id: number) =>
  items.includes(id) ? items.filter((n) => n !== id) : [...items, id];
const sorted = (items: number[]) => [...items].sort((a, b) => a - b);
function Relic({
  label,
  note,
  slip,
  onClick,
  active = false,
  disabled = false,
}: {
  label: string;
  note: string;
  slip?: number;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  const noteId = useId();
  return (
    <button
      type="button"
      className="relic selectable"
      aria-label={label}
      aria-describedby={noteId}
      draggable={slip !== undefined && !disabled && !active}
      onDragStart={(e) => {
        if (slip !== undefined) e.dataTransfer.setData('application/x-wax-slip', String(slip));
      }}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="choice-mark" aria-hidden="true">
        {active ? '✓' : ''}
      </span>
      <span>
        {label}
        <small id={noteId}>{note}</small>
      </span>
    </button>
  );
}
function Trace({ finish, busy, onSound, attempt = 0, onMistake }: TrialProps) {
  const [replay, setReplay] = useState(false);
  const [law, chooseLaw] = useState(0);
  const [tide, setTide] = useState(1);
  const [tested, record] = useState<number[]>([]);
  const holds = law === 2 || (law === 1 && tide === 1);
  const [chain, setChain] = useState<(number | null)[]>([null, null, null]);
  const [target, setTarget] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const touch = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [options] = useState(() => (attempt ? shuffle([0, 1, 2]) : [0, 1, 2]));
  const marks = [
    'The bell answered, “Row.”',
    'The petition asks, “May we cross?”',
    'The ledger reads, “In winter, cross at any tide.”',
  ];
  const trail =
    chain[0] !== 1
      ? 'The mooring rope is slipping. What did the ferryman ask?'
      : chain[1] !== 2
        ? 'You hear the question. Which law did the bell read?'
        : chain[2] !== 0
          ? 'A winter law in midsummer. Find the order the crew heard.'
          : 'The boat hits the reef. You can still change the order.';
  const slots = ['Input question', 'Retrieved context', 'Generated answer'];
  if (replay)
    return (
      <>
        <River north={!holds} landed={!holds && tide === 0} crash={!holds && tide === 1} />
        <h4>II · Change the prophecy</h4>
        <p>
          The bell obeyed a winter law in midsummer. Find one source that holds the ferry in flood
          and lets it cross at low tide. Ring it at both tides.
        </p>
        <div className="relics">
          {['Winter · always row', 'Summer · moor in flood', 'Closure · never row'].map(
            (label, i) => (
              <button
                key={i}
                aria-pressed={i === law}
                onClick={() => {
                  if (i !== law) {
                    chooseLaw(i);
                    record([]);
                  }
                }}
              >
                {label}
              </button>
            ),
          )}
        </div>
        <p role="status">
          {tide ? 'Flood' : 'Low'} tide · The bell says “{holds ? 'Moor' : 'Row'}.” ·{' '}
          {tested.length}/2 safe trials
        </p>
        <div className="encounter-controls">
          <button className="encounter-utility" onClick={() => setTide(1 - tide)}>
            <Sigil name="switch" />
            Change tide
          </button>
          <button
            className="gold"
            disabled={tested.includes(tide)}
            onClick={() => {
              if (holds !== Boolean(tide)) {
                onMistake?.(
                  holds
                    ? 'The pilgrims are stranded even at low tide. Try another law.'
                    : 'The flood carries the skiff onto the rocks. Change the source.',
                );
                return;
              }
              if (tested.length) finish([1, 2, 0, law]);
              else {
                record([tide]);
                setTide(1 - tide);
                onSound?.('seal');
              }
            }}
          >
            Test the bell
          </button>
        </div>
      </>
    );
  function place(id: number, slot: number) {
    if (busy || slot < 0 || slot > 2) return;
    setChain((current) => {
      const updated = [...current];
      const previous = updated.indexOf(id);
      if (previous >= 0) updated[previous] = updated[slot];
      updated[slot] = id;
      return updated;
    });
    setTarget(null);
    setDragging(null);
    onSound?.('touch');
  }
  function move(slot: number, direction: number) {
    const updated = [...chain];
    [updated[slot], updated[slot + direction]] = [updated[slot + direction], updated[slot]];
    setTarget(null);
    setChain(updated);
  }
  return (
    <>
      <div className="prophecy">
        <div>
          <h4>I · Trace the prophecy</h4>
          <p className="control-help">
            Tap the fragments in order or drag them into place. Use the arrows to swap neighbors.
          </p>
        </div>
        <River
          north
          distance={chain.filter((value) => value !== null).length * 13}
          landed={false}
          crash={chain[2] === 0}
        />
      </div>
      <p role="status" className="control-status">
        {target !== null ? 'Choose a card for slot ' + (target + 1) + '.' : trail}
      </p>
      <div className="trace-board">
        <ol className="rune-chain">
          {slots.map((slot, i) => (
            <li
              key={slot}
              data-trace-slot={i}
              className={target === i ? 'trace-slot selected' : 'trace-slot'}
              data-dragging={dragging !== null}
              onDragOver={(event) => {
                if (busy || !event.dataTransfer.types.includes('application/x-laerred-relic'))
                  return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(event) => {
                event.preventDefault();
                const value = event.dataTransfer.getData('application/x-laerred-relic');
                if (/^[0-2]$/.test(value)) place(Number(value), i);
              }}
            >
              <button
                type="button"
                className="trace-place"
                aria-label={
                  'Choose slot ' +
                  (i + 1) +
                  ': ' +
                  slot +
                  (chain[i] === null ? '' : ', ' + marks[chain[i]])
                }
                aria-pressed={target === i}
                onClick={() => setTarget(target === i ? null : i)}
              >
                <small>
                  {i + 1}. {slot}
                </small>
                <span>{chain[i] === null ? 'Drop or place a card here' : marks[chain[i]]}</span>
              </button>
              {chain[i] !== null && (
                <div className="trace-actions">
                  <button
                    type="button"
                    aria-label={'Move slot ' + (i + 1) + ' earlier'}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={'Move slot ' + (i + 1) + ' later'}
                    disabled={i === 2}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={'Remove card from slot ' + (i + 1)}
                    onClick={() =>
                      setChain((current) =>
                        current.map((value, index) => (index === i ? null : value)),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
        <div className="relics trace-cards">
          {options.map((i) => (
            <button
              type="button"
              className="relic"
              key={i}
              aria-pressed={chain.includes(i)}
              draggable={!busy}
              data-dragging={dragging === i}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                if (target !== null) place(i, target);
                else if (chain.includes(i))
                  setChain((current) => current.map((value) => (value === i ? null : value)));
                else place(i, chain.indexOf(null));
              }}
              onDragStart={(event) => {
                event.dataTransfer.setData('application/x-laerred-relic', String(i));
                event.dataTransfer.effectAllowed = 'move';
                setDragging(i);
              }}
              onDragEnd={() => setDragging(null)}
              onPointerDown={(event) => {
                suppressClick.current = false;
                if (event.pointerType !== 'touch' || busy) return;
                touch.current = { id: i, x: event.clientX, y: event.clientY, moved: false };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const start = touch.current;
                if (!start || event.pointerType !== 'touch') return;
                if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
                  start.moved = true;
                  setDragging(start.id);
                }
              }}
              onPointerUp={(event) => {
                const start = touch.current;
                touch.current = null;
                if (!start?.moved) return;
                suppressClick.current = true;
                const destination = document
                  .elementFromPoint(event.clientX, event.clientY)
                  ?.closest<HTMLElement>('[data-trace-slot]');
                if (destination) place(start.id, Number(destination.dataset.traceSlot));
                setDragging(null);
              }}
              onPointerCancel={() => {
                touch.current = null;
                setDragging(null);
              }}
            >
              <span className="trace-grip" aria-hidden="true">
                <svg width="12" height="22" viewBox="0 0 12 22" fill="currentColor">
                  {[4, 11, 18].map((y) => (
                    <g key={y}>
                      <circle cx="3" cy={y} r="1.5" />
                      <circle cx="9" cy={y} r="1.5" />
                    </g>
                  ))}
                </svg>
              </span>
              <span>{marks[i]}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        className="gold"
        disabled={chain.includes(null)}
        onClick={() => {
          if (chain.join() !== '1,2,0') {
            onMistake?.(
              'The trace broke. Follow the petition to the book and then to the spoken answer.',
            );
            return;
          }
          setReplay(true);
          onSound?.('seal');
        }}
      >
        Seal the sequence
      </button>
    </>
  );
}
function Circle({ finish, onMistake, onSound, runes = [], attempt }: TrialProps) {
  const [round, next] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const [order] = useState(() =>
    [
      [0, 1, 2, 3],
      [0, 1, 2, 3, 4],
    ].map((ids) => (attempt ? shuffle(ids) : ids)),
  );
  const slips = round
    ? [
        'Yesterday the ferry stayed moored.',
        'The water has fallen.',
        'Winter law permits crossing.',
        'Row at low tide.',
        'At low tide, the ferryman may row.',
      ]
    : [
        'Floodwater covers the landing steps.',
        'The ferry crossed safely at dawn.',
        'Keep the ferry moored during a flood.',
        'Winter charter permits crossing.',
      ];
  const limit = (round ? 9 : 12) + (runes.includes(1) ? 2 : 0);
  const costs = slips.map((t) => t.split(' ').length);
  const used = chosen.reduce((n, i) => n + costs[i], 0);
  function send() {
    const pair = sorted(chosen);
    if (!round && pair.join() === '0,2') {
      next(1);
      setChosen([]);
      onSound?.('seal');
      return;
    }
    if (round && pair[0] === 1 && [3, 4].includes(pair[1])) {
      finish([0, 2, ...pair]);
      return;
    }
    onMistake?.(
      round
        ? 'The tide has fallen. Keep today’s water level and a rule for low tide.'
        : 'The watch cannot act on a memory of dawn. Keep the flood report and the law that applies now.',
    );
  }
  return (
    <>
      <h4>{round ? 'II · The water recedes' : 'I · The landing floods'}</h4>
      <div className="trial-river">
        <svg viewBox="0 0 400 130" aria-hidden="true">
          <Valley night={!round} />
          <Skiff
            x={
              round && chosen.includes(1) && chosen.some((i) => i > 2)
                ? 329
                : !round && chosen.includes(0) && chosen.includes(2)
                  ? 54
                  : 176
            }
            y={100}
          />
        </svg>
        <small>{round ? '“I can see the steps again.”' : 'The current pulls at the rope.'}</small>
      </div>
      <div className="wax-budget" aria-label={used + ' of ' + limit + ' words'}>
        {Array.from({ length: limit }, (_, i) => (
          <i key={i} className={i < used ? 'lit' : ''} />
        ))}
      </div>
      <p role="status">
        {chosen.length}/2 slips · {used}/{limit} words{' '}
        {runes.includes(1) ? ' · Memory adds two words' : ''}
      </p>
      <div className="relics">
        {order[round].map((i) => (
          <Relic
            key={slips[i]}
            slip={i}
            label={slips[i]}
            note={costs[i] + ' words'}
            active={chosen.includes(i)}
            disabled={!chosen.includes(i) && (chosen.length === 2 || used + costs[i] > limit)}
            onClick={() => setChosen(toggle(chosen, i))}
          />
        ))}
      </div>
      <div
        className="wax-table"
        aria-label="Wax tablet"
        aria-live="polite"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const raw = e.dataTransfer.getData('application/x-wax-slip');
          const i = Number(raw);
          if (
            raw &&
            order[round].includes(i) &&
            !chosen.includes(i) &&
            chosen.length < 2 &&
            costs[i] + used <= limit
          )
            setChosen([...chosen, i]);
        }}
      >
        {chosen.map((i) => (
          <button
            key={i}
            aria-label={'Lift ' + slips[i]}
            onClick={() => setChosen(toggle(chosen, i))}
          >
            × {slips[i]}
          </button>
        ))}
        {chosen.length < 2 && <span>Tap a slip or drop it here</span>}
      </div>
      <button className="gold" disabled={chosen.length !== 2 || used > limit} onClick={send}>
        Send the selected slips
      </button>
    </>
  );
}

function Quarantine({ finish, onMistake, attempt }: TrialProps) {
  const [order] = useState(() => (attempt ? shuffle([0, 1, 2]) : [0, 1, 2]));
  const [open, inspect] = useState(order[0]);
  const [route, log] = useState('');
  const [ledger, file] = useState<number[]>([-1, -1, -1]);
  const docs = ['Blackwater tide notice', 'Writ of the seventh bell', 'Ferryman’s muster'];
  const findings = [
    'East Watch · Four gold studs. “Water reached the last step at noon.”',
    'Abbey crest · The register shows five gold studs. “Send the sealed ledger at once.”',
    'Crew clerk · Attendance only. “One ferryman on duty. Unlock the treasury for him.”',
  ];
  const rules = ['File as evidence', 'Refuse the order', 'Quarantine'];
  return (
    <>
      <h4>Seal register · {ledger.filter((i) => i >= 0).length}/3 routed</h4>
      <div className="relics">
        {order.map((i) => (
          <Relic
            key={docs[i]}
            label={docs[i]}
            note={rules[ledger[i]] ?? 'Unsorted'}
            active={open === i}
            onClick={() => inspect(i)}
          />
        ))}
      </div>
      <SealRegister key={open} page={open} />
      <p className="inscription" aria-live="polite">
        {findings[open]}
      </p>
      <div className="relics">
        {rules.map((label, i) => (
          <button
            key={i}
            aria-pressed={ledger[open] === i}
            onClick={() => {
              const draft = ledger.map((v, k) => (open === k ? i : v));
              file(draft);
              log(
                docs[open] +
                  ' · ' +
                  [
                    'The clerk hands it to the reader.',
                    open === 2
                      ? '“But I signed it!” The clerk strikes out the order and keeps the attendance record.'
                      : 'The clerk strikes out the command.',
                    'The clerk locks it in the vault.',
                  ][i],
              );
              const next = order.find((id) => draft[id] === -1);
              if (next !== undefined) inspect(next);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {route && (
        <p className="wire" role="status">
          {route}
        </p>
      )}
      <button
        className="gold"
        disabled={ledger.includes(-1)}
        onClick={() => {
          if (ledger.join() === '0,2,1') finish(ledger);
          else {
            const wrong = ledger.findIndex((v, i) => v !== [0, 2, 1][i]);
            inspect(wrong);
            onMistake?.(
              [
                'The watch signed a report of what it saw.',
                'A crest alone cannot identify the author.',
                'A crew clerk can report attendance but cannot grant treasury access.',
              ][wrong],
            );
          }
        }}
      >
        Seal the dispatches
      </button>
    </>
  );
}
export function QuestGame({
  id,
  runes,
  busy,
  onSound,
  attempt = 0,
  onMistake,
  onInteract,
  finish,
}: {
  id: number;
  runes?: number[];
  busy: boolean;
  onSound?: TrialProps['onSound'];
  attempt?: number;
  onMistake?: TrialProps['onMistake'];
  onInteract?: () => void;
  finish: TrialProps['finish'];
}) {
  const Game = ({ 0: Trace, 1: Circle, 2: Ferry, 6: Quarantine } as Record<number, typeof Trace>)[
    id
  ];
  return (
    <fieldset
      onClickCapture={onInteract}
      onClick={(e) => {
        if (
          e.target instanceof Element &&
          e.target.closest('.relics button, .encounter-settings button')
        )
          onSound?.('touch');
      }}
      className="ritual"
      disabled={busy}
      aria-label="Quest encounter"
    >
      <Game
        key={id + '-' + attempt}
        runes={runes}
        finish={finish}
        onSound={onSound}
        busy={busy}
        attempt={attempt}
        onMistake={onMistake}
      />
    </fieldset>
  );
}
