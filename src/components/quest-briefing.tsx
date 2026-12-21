import { shuffle, type Encounter } from '@/lib/atlas';
import { useEffect, useRef, useState } from 'react';
import { IndexMap, Siege, Sockets, TrialFire } from './first-workshops';
import { Sigil } from './sigil';

function WorkshopField({ frame }: { frame: Encounter }) {
  const selected = frame.actions
    .filter((a) => a.active)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  if (frame.gauges)
    return (
      <>
        {frame.instrument === 'spire' && (
          <p>
            {selected.some((a) => a.label.startsWith('Ash ·'))
              ? 'Ash will blind the gate and leave Senn’s school cold at dusk.'
              : 'The ash furnace can clear the siege, but its last coal heats the school during the final rescue.'}
          </p>
        )}
        {frame.instrument === 'spire' && (
          <div className="siege" aria-label="Petitions crowding the gate">
            {Array.from({ length: 14 }, (_, i) => (
              <i
                key={i}
                data-cleared={i < (14 * frame.gauges![0].value) / frame.gauges![0].target}
              />
            ))}
          </div>
        )}
        {frame.gauges.map(({ label, value, target, limit }) => (
          <div key={label} className="work-gauge" data-over={limit && value > target}>
            <span>
              {label} · {value} / {target}
            </span>
            <div>
              <i style={{ width: Math.max(0, Math.min(100, (value / target) * 100)) + '%' }} />
            </div>
          </div>
        ))}
        {frame.lines?.slice(frame.gauges.length).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </>
    );
  if (frame.instrument === 'vault' || frame.instrument === 'trail')
    return (
      <>
        <div className="carved-chain">
          {Array.from({ length: frame.slots ?? 0 }, (_, i) => (
            <span key={i} data-carved={!!selected[i]}>
              {selected[i]?.label ?? i + 1}
            </span>
          ))}
        </div>
        <p>{frame.lines?.[0]}</p>
      </>
    );
  if (frame.instrument === 'gate')
    return (
      <div className="gate-trials">
        {frame.lines?.map((line) => (
          <div key={line} data-hold={line.startsWith('Hold')}>
            <Sigil name={line.startsWith('Hold') ? 'lock' : 'unlock'} size={21} />
            {line}
          </div>
        ))}
      </div>
    );
  return (
    <>
      {frame.lines?.map((line, i) => (
        <p key={line}>
          {frame.instrument === 'watch' && <Sigil name={i ? 'lock' : 'unlock'} size={16} />}
          {line}
        </p>
      ))}
    </>
  );
}

export function EncounterBriefing({ frame }: { frame: Encounter }) {
  const title = useRef<HTMLHeadingElement>(null);
  const previous = useRef(frame.title);
  useEffect(() => {
    if (frame.title !== previous.current) title.current?.focus();
    previous.current = frame.title;
  }, [frame.title]);

  return (
    <div className="encounter-briefing">
      <div role="status" aria-atomic="true">
        {frame.progress && <p className="control-status">{frame.progress}</p>}
        {frame.message && <p className="encounter-result">{frame.message}</p>}
      </div>
      <h4 ref={title} tabIndex={-1}>
        {frame.title}
      </h4>
      {frame.workshop ? (
        <div aria-live="polite" aria-atomic="true" className="work-readout">
          <WorkshopField frame={frame} />
        </div>
      ) : (
        <div
          aria-live="polite"
          aria-atomic="true"
          className={
            frame.actions.some((a) => a.position !== undefined) ? 'ordered-summary' : undefined
          }
        >
          {frame.lines?.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      {frame.guidance && <p className="control-help">{frame.guidance}</p>}
    </div>
  );
}

type EncounterAction = Encounter['actions'][number];

function groupActions(frame: Encounter) {
  const groups: Record<'choice' | 'utility' | 'confirm', EncounterAction[]> = {
    choice: [],
    utility: [],
    confirm: [],
  };
  const draftWithSubmit =
    frame.actions.some((a) => a.submit) && frame.actions.some((a) => !a.submit);
  // Before controls were tagged, a board commitment ended in the seal move (6).
  const isBoard =
    frame.phase === 0 &&
    !frame.order &&
    !frame.workshop &&
    frame.actions.some((a) => a.control === 'confirm' || (!a.submit && a.moves.at(-1) === 6));
  for (const action of frame.actions) {
    let role = action.control;
    if (!role && (draftWithSubmit || isBoard)) {
      if (action.submit || (isBoard && action.active === undefined && action.moves.at(-1) === 6))
        role = 'confirm';
      // Older draft choices carry an active flag even when nothing is selected.
      // Reset, rewind, test and adjustment commands carry no selection state.
      else if (action.active === undefined) role = 'utility';
    }
    groups[role ?? 'choice'].push(action);
  }
  return groups;
}

function Choices({
  draggable,
  choices,
  randomize,
  onAction,
}: {
  draggable: boolean;
  choices: EncounterAction[];
  randomize: boolean;
  onAction: (action: EncounterAction) => void;
}) {
  // Shuffle display positions once per question. Editing a draft must keep every control in place.
  const [order] = useState(() => {
    const indices = choices.map((_, i) => i);
    return randomize ? shuffle(indices, false) : indices;
  });
  return (
    <div className="relics encounter-choices" role="group" aria-label="Encounter choices">
      {order.map((i) => {
        const action = choices[i];
        return (
          <button
            type="button"
            key={action.label}
            draggable={draggable && !action.active && !action.disabled}
            onDragStart={(e) => {
              if (draggable) e.dataTransfer.setData('application/x-bench', String(i));
            }}
            aria-pressed={action.active}
            disabled={action.disabled}
            onClick={() => onAction(action)}
          >
            {action.active !== undefined && (
              <span className="choice-mark" aria-hidden="true">
                {action.position ?? (action.active ? '✓' : '')}
              </span>
            )}
            {action.label}
          </button>
        );
      })}
    </div>
  );
}

export function EncounterActions({
  frame,
  onAction,
}: {
  frame: Encounter;
  onAction: (action: EncounterAction) => void;
}) {
  const { choice, utility, confirm } = groupActions(frame);
  const probes = utility.filter((a) => a.label.startsWith('Probe · '));
  const sockets =
    frame.workshop &&
    (frame.instrument === 'watch' || (frame.instrument === 'spire' && !frame.furnaces));
  const immediate = choice.length > 0 && !utility.length && !confirm.length;
  const editable =
    utility.some((action) => action.label === 'Clear selection' || !action.moves.length) &&
    frame.phase === undefined;
  return (
    <>
      {immediate && (
        <p className="control-status">Choose one. Your answer is checked immediately.</p>
      )}
      {frame.trials && <TrialFire frame={frame} choices={choice} onAction={onAction} />}
      {frame.workshop && frame.instrument === 'trail' && (
        <IndexMap frame={frame} choices={choice} onAction={onAction} />
      )}
      {sockets && (
        <>
          <p>Tap or drag to equip. Tap an occupied slot to remove it.</p>
          <Sockets frame={frame} choices={choice} onAction={onAction} />
        </>
      )}
      {frame.furnaces && frame.gauges && (
        <Siege
          choices={choice}
          onAction={onAction}
          furnaces={frame.furnaces}
          gauges={frame.gauges}
        />
      )}
      {choice.length > 0 && !frame.furnaces && (
        <Choices
          draggable={!!sockets}
          key={JSON.stringify(choice.map((action) => action.label))}
          choices={choice}
          randomize={immediate || editable}
          onAction={onAction}
        />
      )}
      {(utility.length > 0 || confirm.length > 0) && (
        <div className="encounter-controls" role="group" aria-label="Encounter controls">
          {!!probes.length && (
            <div className="door-trial">
              {probes.map((a, i) => (
                <button
                  type="button"
                  className="encounter-utility"
                  key={a.label}
                  onClick={() => onAction(a)}
                >
                  <svg viewBox="0 0 64 66" aria-hidden="true">
                    <path
                      fill="#101819"
                      stroke="#c7a773"
                      strokeWidth="3"
                      d="M7 64V27a25 25 0 0 1 50 0V64Z"
                    />
                    <path
                      fill={choice[i]?.active ? '#e7bb72' : '#664e3f'}
                      d="M11 63V27a21 21 0 0 1 42 0V63Z"
                    />
                    <path d="M12 32L52 32M12 55H52" stroke="#26282c" strokeWidth="4" />
                    <circle cx="32" cy="41" r="4" fill="#141d20" />
                    <path d="M32 42V49" stroke="#141d20" strokeWidth="4" />
                  </svg>
                  {a.label}
                </button>
              ))}
            </div>
          )}
          {utility
            .filter((a) => !probes.includes(a))
            .map((action) => (
              <button
                type="button"
                className="encounter-utility"
                key={action.label}
                disabled={action.disabled}
                onClick={() => onAction(action)}
              >
                {action.moves.length === 0 && <Sigil name="undo" size={16} />}
                {action.label}
              </button>
            ))}
          {confirm.map((action) => (
            <button
              type="button"
              className="gold"
              key={action.label}
              disabled={action.disabled}
              onClick={() => onAction(action)}
            >
              {action.label}
              <Sigil name="arrow" size={16} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function QuestDebrief({ objective, lesson }: { objective: string; lesson: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);
  return (
    <section className="quest-debrief" aria-labelledby="quest-result">
      <h3 id="quest-result" ref={title} tabIndex={-1}>
        Quest completed
      </h3>
      <p className="learning-goal">
        <strong>AI learning goal</strong>
        {objective}
      </p>
      <h4>What you learned</h4>
      <p>{lesson}</p>
    </section>
  );
}
