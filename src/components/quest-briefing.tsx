import { shuffle, type Encounter } from '@/lib/atlas';
import { useEffect, useRef, useState } from 'react';
import { Sigil } from './sigil';

export function EncounterBriefing({ frame }: { frame: Encounter }) {
  const title = useRef<HTMLHeadingElement>(null);
  const previous = useRef(frame.phase);
  useEffect(() => {
    if (frame.phase !== previous.current) title.current?.focus();
    previous.current = frame.phase;
  }, [frame.phase]);

  return (
    <div className="encounter-briefing">
      <div role="status" aria-atomic="true">
        {frame.progress && <p className="control-status">{frame.progress}</p>}
        {frame.message && <p className="encounter-result">{frame.message}</p>}
      </div>
      <h4 ref={title} tabIndex={-1}>
        {frame.title}
      </h4>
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
    frame.actions.some((a) => a.control === 'confirm' || (!a.submit && a.moves.at(-1) === 6));
  for (const action of frame.actions) {
    let role = action.control;
    if (!role && (draftWithSubmit || isBoard)) {
      if (action.submit || (isBoard && action.moves.at(-1) === 6)) role = 'confirm';
      // Older draft choices carry an active flag even when nothing is selected.
      // Reset, rewind, test and adjustment commands carry no selection state.
      else if (action.active === undefined) role = 'utility';
    }
    groups[role ?? 'choice'].push(action);
  }
  return groups;
}

function Choices({
  choices,
  randomize,
  onAction,
}: {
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
  const immediate = choice.length > 0 && !utility.length && !confirm.length;
  const editable = utility.some((action) => !action.moves.length) && frame.phase === undefined;
  return (
    <>
      {immediate && (
        <p className="control-status">Choose one. Your answer is checked immediately.</p>
      )}
      {choice.length > 0 && (
        <Choices
          key={JSON.stringify(choice.map((action) => action.label))}
          choices={choice}
          randomize={immediate || editable}
          onAction={onAction}
        />
      )}
      {(utility.length > 0 || confirm.length > 0) && (
        <div className="encounter-controls" role="group" aria-label="Encounter controls">
          {utility.map((action) => (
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
