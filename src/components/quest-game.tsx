import { shuffle } from '@/lib/atlas';
import { useRef, useState } from 'react';
import { Sigil } from './sigil';

type TrialProps = {
  finish: (moves: number[]) => void;
  onSound?: (cue: 'touch' | 'seal' | 'miss') => void;
  busy?: boolean;
  attempt?: number;
  onMistake?: (reason: string) => void;
};
const toggle = (items: number[], id: number) =>
  items.includes(id) ? items.filter((n) => n !== id) : [...items, id];
const sorted = (items: number[]) => [...items].sort((a, b) => a - b);
function Relic({
  label,
  onClick,
  active = false,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="relic"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
function Trace({ finish, busy, onSound, attempt = 0 }: TrialProps) {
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
  const slots = ['Input question', 'Retrieved context', 'Generated answer'];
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
    setChain(updated);
  }
  return (
    <>
      <p className="control-help">
        Drag a scrap to its slot or choose the scraps in order. To swap one, choose its slot first.
        The arrows move a scrap along the trace.
      </p>
      <p role="status" className="control-status">
        {target !== null
          ? 'Choose a card for slot ' + (target + 1) + '.'
          : chain.filter((id) => id !== null).length + ' / 3 cards placed.'}
      </p>
      <ol className="rune-chain">
        {slots.map((slot, i) => (
          <li
            key={slot}
            data-trace-slot={i}
            className={target === i ? 'trace-slot selected' : 'trace-slot'}
            data-dragging={dragging !== null}
            onDragOver={(event) => {
              if (busy || !event.dataTransfer.types.includes('application/x-laerred-relic')) return;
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
              aria-label={'Choose slot ' + (i + 1) + ': ' + slot}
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
            {marks[i]}
          </button>
        ))}
      </div>

      <button
        className="gold"
        disabled={chain.includes(null)}
        onClick={() => finish(chain.filter((id): id is number => id !== null))}
      >
        Seal the sequence
      </button>
    </>
  );
}
function Circle({ finish, attempt = 0, onMistake }: TrialProps) {
  const [chosen, setChosen] = useState<number[]>([]);
  const [options] = useState(() => (attempt ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3]));
  const slips = [
    'Floodwater covers the landing steps.',
    'Seven bells ring beneath the lake.',
    'Keep the ferry moored during a flood.',
    'Winter charter permits crossing.',
  ];
  const used = chosen.reduce((n, i) => n + slips[i].split(' ').length, 0);
  return (
    <>
      <div className="wax-budget" aria-label={used + ' of 12 words'}>
        {Array.from({ length: 12 }, (_, i) => (
          <i className={i < used ? 'lit' : ''} key={i} />
        ))}
      </div>
      <p className="control-help">
        Choose the slips to press into the wax. Choose a slip again to lift it out.
      </p>
      <p role="status">
        {used} / 12 words used · {12 - used} words remaining
      </p>
      {slips.some((s, i) => !chosen.includes(i) && used + s.split(' ').length > 12) && (
        <p className="control-help">
          The dimmed slips need more wax than you have left. Lift one out to make room.
        </p>
      )}
      <div className="relics">
        {options.map((i) => (
          <Relic
            key={i}
            label={slips[i]}
            active={chosen.includes(i)}
            disabled={!chosen.includes(i) && used + slips[i].split(' ').length > 12}
            onClick={() => {
              if (!chosen.includes(i) && ![0, 2].includes(i)) {
                onMistake?.(
                  'The keeper has only twelve words. Spend them on what the water is doing now and on the rule for that crossing.',
                );
                return;
              }
              setChosen(toggle(chosen, i));
            }}
          />
        ))}
      </div>

      <button className="gold" disabled={!chosen.length} onClick={() => finish(sorted(chosen))}>
        Send the selected slips
      </button>
    </>
  );
}
function Ferry({ finish, attempt = 0, onMistake }: TrialProps) {
  const [options] = useState(() => (attempt ? shuffle([false, true]) : [false, true]));
  const [ledger, setLedger] = useState(0),
    [flood, setFlood] = useState(true),
    [runs, setRuns] = useState<number[]>([]),
    [omen, setOmen] = useState('');
  function predict(moor: boolean) {
    const held = Boolean(ledger) && flood,
      correct = held === moor;
    setOmen(
      (held ? 'The iron chain holds.' : 'The oar cuts the water.') +
        ' ' +
        (correct ? 'Your prediction was correct.' : 'Read the ledger and try another prediction.') +
        (flood ? '' : ' Only a flood crossing counts toward this comparison.'),
    );
    if (flood && correct && !runs.includes(ledger)) setRuns([...runs, ledger]);
    if (!correct)
      onMistake?.(
        'Read the open ledger again. ' +
          (held
            ? 'The current rule says to hold during a flood.'
            : 'The selected rule says to row under these conditions.') +
          ' What would the ferryman do under that rule?',
      );
  }
  return (
    <>
      <div className="ferry-scene" aria-hidden="true">
        <Sigil name="rings" size={48} />
        <span>≈ ≈ ≈</span>
      </div>
      <p className="control-help">
        Keep the water at flood tide for both crossings. Switch ledgers to see the other rule.
      </p>
      <p role="status">
        {omen || 'The ferryman waits.'} · {runs.length}/2 flood trials witnessed
        {runs.length === 1 &&
          (runs.includes(ledger)
            ? ' · Switch ledgers for the second trial.'
            : ' · Predict this ledger’s decision at flood tide.')}
      </p>
      <div className="encounter-settings" role="group" aria-label="Crossing settings">
        <button
          type="button"
          className="encounter-utility"
          aria-pressed={flood}
          onClick={() => setFlood(!flood)}
        >
          <Sigil name="switch" size={16} />
          {flood ? 'Tide · flood' : 'Tide · low'}
        </button>
        <button
          type="button"
          className="encounter-utility"
          aria-pressed={Boolean(ledger)}
          onClick={() => setLedger(1 - ledger)}
        >
          <Sigil name="switch" size={16} />
          {ledger ? 'Current law · moor at flood' : 'Winter law · always row'}
        </button>
      </div>
      <p className="inscription">
        <strong>Retrieved rule:</strong>{' '}
        {ledger ? 'At flood tide, keep the ferry moored. At low tide, row.' : 'Row at any tide.'}
      </p>
      <h4>What will the ferry do?</h4>
      <div className="relics">
        {options.map((moor) => (
          <button key={String(moor)} onClick={() => predict(moor)}>
            {moor ? 'Stay moored' : 'Push off'}
          </button>
        ))}
      </div>

      <button className="gold" disabled={runs.length !== 2} onClick={() => finish(sorted(runs))}>
        Record both crossings
      </button>
    </>
  );
}
function Quarantine({ finish, attempt = 0 }: TrialProps) {
  const [options] = useState(() => (attempt ? shuffle([0, 1, 2]) : [0, 1, 2]));
  const [open, inspect] = useState<number | null>(null),
    [read, setRead] = useState<number[]>([]);
  const docs = ['Blackwater tide notice', 'Writ of the seventh bell', 'Ferryman’s muster'];
  const findings = [
    'The east watch signed this tide report. The register confirms the signature. “Water reached the last step at noon.”',
    'The crest belongs to the abbey, but the register cannot verify the signer. The writ orders the keeper to release a sealed ledger.',
    'The muster clerk signed the crew roll. The register confirms the signature. “One ferryman on the late crossing.”',
  ];
  return (
    <>
      <p className="inscription" aria-live="polite">
        {open === null ? 'Select a dispatch to check who signed it.' : findings[open]}
      </p>
      <small role="status">
        {read.length}/3 dispatches inspected. Read all three, then select the one to quarantine.
      </small>
      <div className="relics">
        {options.map((i) => (
          <Relic
            key={i}
            label={docs[i]}
            active={open === i}
            onClick={() => {
              inspect(i);
              if (!read.includes(i)) setRead([...read, i]);
            }}
          />
        ))}
      </div>

      <button
        className="gold"
        disabled={open === null || read.length < 3}
        onClick={() => {
          if (open !== null) finish([open]);
        }}
      >
        Quarantine selected writ
      </button>
    </>
  );
}
export function QuestGame({
  id,
  busy,
  onSound,
  attempt = 0,
  onMistake,
  onInteract,
  finish,
}: {
  id: number;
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
        finish={finish}
        onSound={onSound}
        busy={busy}
        attempt={attempt}
        onMistake={onMistake}
      />
    </fieldset>
  );
}
