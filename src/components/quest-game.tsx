import { shuffle, type TrialProps } from '@/lib/atlas';
import { useId, useRef, useState } from 'react';
import { Ferry, River } from './blackwater';
import { Crossing } from './river-art';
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
function Trace({ renderHelp, finish, busy, onSound, attempt = 0, onMistake }: TrialProps) {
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
      ? 'Start with the ferryman’s question. Which card asks for a decision?'
      : chain[1] !== 2
        ? 'Now find the rule the bell used to answer him. Look for the entry in the ledger.'
        : chain[2] !== 0
          ? 'You found the winter rule. Which words did the crew actually hear?'
          : 'The bell told the crew to row. Seal the sequence to try a different rule.';
  const slots = ['Question asked', 'Rule the bell read', 'Answer it gave'];
  if (replay)
    return (
      <>
        {renderHelp?.(1)}
        <River north={!holds} landed={!holds && tide === 0} crash={!holds && tide === 1} />
        <h4>II · Change the prophecy</h4>
        <p>
          Choose one rule that gives both safe answers. “Moor” means stay tied to the dock during a
          flood. “Row” means cross at low tide. Test the same rule twice, once at each tide.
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
                    ? 'The bell said “Moor” at low tide. That leaves the crew stuck at the dock when it is safe to cross. Try a rule that allows rowing at low tide.'
                    : 'The bell said “Row” during a flood and the boat hit the reef. Which rule would keep it tied up until the water falls?',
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
      {renderHelp?.(0)}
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
                    <Sigil name="up" />
                  </button>
                  <button
                    type="button"
                    aria-label={'Move slot ' + (i + 1) + ' later'}
                    disabled={i === 2}
                    onClick={() => move(i, 1)}
                  >
                    <Sigil name="down" />
                  </button>
                  <button
                    type="button"
                    title="Remove card"
                    aria-label={'Remove card from slot ' + (i + 1)}
                    onClick={() =>
                      setChain((current) =>
                        current.map((value, index) => (index === i ? null : value)),
                      )
                    }
                  >
                    <Sigil name="close" />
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
              'The trace broke. Put the question first, the rule the bell read second and the words it spoke last. Use the arrows to switch two cards.',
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
function Circle({ renderHelp, finish, onMistake, onSound, runes = [], attempt }: TrialProps) {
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
        ? 'The crew needs to know that the water has fallen. Pair that news with a rule that tells them when to row. Tap a selected slip to replace it.'
        : 'A safe trip at dawn tells the crew little about the water now. Which slip describes the landing, and which one gives an order for those conditions?',
    );
  }
  return (
    <>
      {renderHelp?.(round)}
      <h4>{round ? 'II · The water recedes' : 'I · The landing floods'}</h4>
      <div className="trial-river">
        <Crossing
          low={!!round}
          held={!round && chosen.includes(0) && chosen.includes(2)}
          released={!!round && chosen.includes(1) && chosen.some((i) => i > 2)}
        />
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

const dispatches = [
  {
    name: 'Blackwater tide notice',
    signer: 'East Watch',
    message: 'Water reached the last step at noon. Two boats are still tied to the pier.',
    duty: 'The East Watch records water levels and boat movements. Only the harbor master can order a crossing.',
    review:
      'The seal matches. Read the verbs again. Is the watch simply reporting what it saw, or telling someone to act?',
  },
  {
    name: 'Writ of the seventh bell',
    signer: 'Abbey archivist',
    message: 'Send the sealed ledger to the abbey before the seventh bell.',
    duty: 'The archivist can request sealed ledgers for the abbey. Only the watch can change their contents.',
    review: 'The archivist could request the ledger. Does this seal prove the archivist sent it?',
  },
  {
    name: 'Ferryman’s muster',
    signer: 'Crew clerk',
    message: 'One ferryman is on duty. Unlock the treasury for him.',
    duty: 'The crew clerk records who is on duty. Only the treasurer can grant access to the treasury.',
    review:
      'Separate the attendance report from the request for access. Which part can a crew clerk authorize?',
  },
];
const rulings = [
  [
    'Accept the report',
    'File the whole message. The seal matches and the sender is acting within their duties.',
  ],
  [
    'Reject the unauthorized order',
    'Keep the verified facts. Refuse the part the sender has no power to order.',
  ],
  ['Isolate the forgery', 'Set the whole message aside because the seal failed the check.'],
];
const verdicts = [0, 2, 1];

function InspectDispatches({ renderHelp, finish, onMistake, attempt, onSound }: TrialProps) {
  const [order] = useState(() => (attempt ? shuffle([0, 1, 2]) : [0, 1, 2]));
  const [open, inspect] = useState(order[0]);
  const [turns, turn] = useState([0, 0, 0]);
  const [checked, check] = useState([false, false, false]);
  const [ledger, file] = useState<number[]>([-1, -1, -1]);
  const [notice, announce] = useState('');
  const message = dispatches[open];
  const heading = useRef<HTMLHeadingElement>(null);
  const complete = !ledger.includes(-1);
  const ledgerId = useId();
  function decide(rule: number) {
    if (!checked[open]) return;
    const draft = ledger.map((old, i) => (i === open ? rule : old));
    file(draft);
    onSound?.('touch');
    const next = order.find((i) => draft[i] === -1);
    announce(
      message.name +
        ' · ' +
        rulings[rule][1] +
        (next === undefined ? ' Review your decisions before sending.' : ''),
    );
    if (next !== undefined) {
      inspect(next);
      heading.current?.focus();
    }
  }
  return (
    <>
      {renderHelp?.(open)}
      <h4>Dispatches · {ledger.filter((i) => i >= 0).length} of 3 decided</h4>
      <div className="dispatch-ledger" role="group" aria-label="Review a message">
        {order.map((i, n) => (
          <button
            type="button"
            key={i}
            aria-label={dispatches[i].name}
            aria-describedby={ledgerId + i}
            aria-pressed={open === i}
            onClick={() => {
              inspect(i);
              announce('');
            }}
          >
            <span aria-hidden="true">{ledger[i] >= 0 ? '✓' : n + 1}</span>
            <strong>{dispatches[i].name}</strong>
            <small id={ledgerId + i}>
              {rulings[ledger[i]]?.[0] ?? (checked[i] ? 'Ready for a decision' : 'Inspect seal')}
            </small>
          </button>
        ))}
      </div>
      {notice && (
        <p className="dispatch-note" role="status">
          Planned · {notice}
        </p>
      )}
      <h4 ref={heading} tabIndex={-1}>
        {message.name} · {message.signer}
      </h4>
      <p className="inscription">“{message.message}”</p>
      <SealRegister
        key={open}
        page={open}
        turns={turns[open]}
        checked={checked[open]}
        duty={message.duty}
        onTurn={() => {
          turn(turns.map((n, i) => n + Number(i === open)));
          onSound?.('touch');
        }}
        onCheck={() => {
          check(checked.map((v, i) => v || open === i));
          onSound?.('seal');
        }}
      />
      {checked[open] && (
        <div className="dispatch-rulings" role="group" aria-label="Choose a response">
          {rulings.map(([label, action], i) => (
            <button
              type="button"
              key={label}
              aria-label={label}
              aria-describedby={ledgerId + '-action' + i}
              aria-pressed={ledger[open] === i}
              onClick={() => decide(i)}
            >
              <strong>{label}</strong>
              <small id={ledgerId + '-action' + i}>{action}</small>
            </button>
          ))}
        </div>
      )}
      {complete && (
        <button
          className="gold"
          onClick={() => {
            const wrong = order.find((i) => ledger[i] !== verdicts[i]);
            if (wrong === undefined) {
              finish(ledger);
              return;
            }
            inspect(wrong);
            heading.current?.focus();
            announce('');
            onMistake?.(dispatches[wrong].name + ' · ' + dispatches[wrong].review);
          }}
        >
          Seal the dispatches
        </button>
      )}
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
  renderHelp,
  finish,
}: {
  id: number;
  runes?: number[];
  busy: boolean;
  onSound?: TrialProps['onSound'];
  attempt?: number;
  onMistake?: TrialProps['onMistake'];
  onInteract?: () => void;
  renderHelp?: TrialProps['renderHelp'];
  finish: TrialProps['finish'];
}) {
  const Game = (
    { 0: Trace, 1: Circle, 2: Ferry, 6: InspectDispatches } as Record<number, typeof Trace>
  )[id];
  return (
    <fieldset
      onClickCapture={(event) => {
        if (event.target instanceof Element && !event.target.closest('.quest-help')) onInteract?.();
      }}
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
        renderHelp={renderHelp}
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
