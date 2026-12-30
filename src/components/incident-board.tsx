import { shuffle } from '@/lib/atlas';
import { hearing, schedule, type Incident, type Mission } from '@/lib/incident';
import { recordWork } from '@/lib/puzzle';
import { remainingStep, rulesFor } from '@/lib/quest-guidance';
import { useEffect, useRef, useState } from 'react';
import { FieldNotes } from './field-notes';
import { FieldGame, Signal } from './fieldwork';
import './incident.css';
import { verbs } from './instruments';
import { QuestTool } from './quest-tool';
import { Sigil } from './sigil';
import { CostRace, TrialMap } from './test-range';

type Board<K extends Incident['kind']> = Extract<Incident, { kind: K }>;
const names: Record<Incident['kind'], string> = {
  field: 'Commit the plan',
  experiment: 'Run the trial',
  compare: 'Adopt this result',
  hearing: 'Set the rule',
  dispatch: 'Confirm arrivals',
  evidence: 'Present evidence',
  mask: 'Send the reading',
  carve: 'Turn the lock',
  sequence: 'Run the sequence',
  ward: 'Enforce the rule',
  sort: 'Seal the register',
};
function Dispatch({
  board: b,
  draft,
  edit,
  onFinish,
}: {
  board: Board<'dispatch'>;
  draft: number[];
  edit: (d: number[]) => void;
  onFinish: (d: number[]) => void;
}) {
  const [clock, tick] = useState(0),
    [rolling, roll] = useState(false);
  const surge = b.interruption;
  const jobs = schedule(b.jobs, b.workers, draft);
  const start = surge?.at ?? 0;
  const stage = !!surge && clock < start;
  const locked = stage || !surge ? 0 : b.workers;
  const full = jobs.length === b.jobs.length;
  const capacity = stage ? b.workers : b.jobs.length;
  const end = stage ? start : Math.max(1, ...jobs.map((j) => j.finish));
  const length = Math.max(end, ...b.jobs.map((j) => j[2]));
  const running = rolling && clock < end && jobs.length === capacity;
  const late = jobs.filter((j) => clock >= j.due && j.finish > j.due);
  const finished = full && clock >= end;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => tick((t) => Math.min(end, t + 1)), 750);
    return () => clearInterval(timer);
  }, [running, end]);
  function route(i: number) {
    roll(false);
    tick(locked ? start : 0);
    edit(draft.includes(i) ? draft.filter((x) => x !== i) : [...draft, i]);
  }
  return (
    <>
      <p>
        {stage
          ? 'Choose the first ' +
            b.workers +
            ' calls. Starting the shift locks them in and reveals new calls.'
          : 'Queue the remaining calls. A free worker immediately takes the next one.'}{' '}
        Finish every call by its deadline.
      </p>
      <div className="dispatch-chart">
        <header>
          <span>
            {b.workers} {b.workers === 1 ? 'worker' : 'workers'}
          </span>
          <b>
            Beat {clock} / {end}
          </b>
        </header>
        {Array.from({ length: b.workers }, (_, w) => (
          <div className="shift-lane" key={w}>
            {jobs
              .filter((j) => j.worker === w)
              .map((j) => (
                <span
                  key={j.name}
                  title={j.name + ' · ends ' + j.finish}
                  data-late={clock >= j.due && j.finish > j.due}
                  data-done={clock >= j.finish}
                  style={{ width: ((j.finish - j.start) / length) * 100 + '%' }}
                >
                  {j.name}
                </span>
              ))}
            <i style={{ left: (clock / length) * 100 + '%' }} />
          </div>
        ))}
        <p role="status">
          {late.length
            ? 'Late · ' + late.map((j) => j.name + ' at ' + j.finish).join(', ')
            : finished
              ? 'All messages arrived in time.'
              : !stage && surge
                ? surge.text
                : 'Start the shift or advance one beat at a time.'}
        </p>
      </div>
      <div className="order-rack">
        {b.jobs.map(([label, work, due], i) =>
          stage && i === surge.job ? null : (
            <button
              key={i}
              aria-pressed={draft.includes(i)}
              disabled={
                running ||
                (draft.includes(i) ? draft.indexOf(i) < locked : draft.length >= capacity)
              }
              onClick={() => route(i)}
            >
              <b>{draft.includes(i) ? draft.indexOf(i) + 1 : '+'}</b>
              <span>
                {label}
                <small>
                  {work} beats · due {due}
                </small>
              </span>
            </button>
          ),
        )}
      </div>
      <div className="incident-tools">
        <button disabled={jobs.length !== capacity || clock >= end} onClick={() => roll(!running)}>
          {running ? 'Pause' : clock ? 'Resume' : 'Start clock'}
        </button>
        <button
          disabled={jobs.length !== capacity || clock >= end}
          onClick={() => {
            roll(false);
            tick(clock + 1);
          }}
        >
          Step
        </button>
        <button
          disabled={!clock && !draft.length}
          onClick={() => {
            roll(false);
            tick(0);
            edit([]);
          }}
        >
          Rewind
        </button>
      </div>
      <button className="gold incident-submit" disabled={!finished} onClick={() => onFinish(draft)}>
        Confirm arrivals <Sigil name="arrow" />
      </button>
    </>
  );
}
function hearingText(b: Board<'hearing'>, value: number) {
  const result = hearing(b.cases, b.penalty, value);
  return (
    result.missed + ' missed · ' + result.falseAlarms + ' false alarms · ' + result.loss + ' embers'
  );
}
function reading(b: Incident, m: number[]): string {
  if (b.kind === 'field') {
    const f = b.field;
    if (f.device === 'work') return m.length === f.slots && !m.includes(-1) ? recordWork(f, m) : '';
    if (f.device === 'loom')
      return m.flatMap((v, i) => (v < 0 ? [] : [f.from[i] + ' → ' + f.to[v]])).join(' · ');
    if (f.device === 'dial')
      return m.length
        ? f.readings[m[0] * f.marks[1].length + m[1]]
            .map((v, i) => f.units[i] + ' ' + v)
            .join(' · ')
        : '';
    return m.map((v) => f.sites[v]?.[0] ?? '…').join(' → ');
  }
  if (b.kind === 'experiment' && m.every((i) => i >= 0) && m.length === 2) {
    const data = b.readings[m[0] * b.settings[1].length + m[1]];
    return (
      b.settings.map((axis, i) => axis[m[i]]).join(' + ') +
      ' · ' +
      data.map((n, i) => b.metrics[i] + ' · ' + n).join(' · ')
    );
  }
  if (b.kind === 'sort')
    return b.items
      .flatMap((item, i) => (m[i] === -1 ? [] : [item + ' → ' + b.bins[m[i]]]))
      .join(' · ');
  if (!m.length || m.includes(-1)) return '';
  if (b.kind === 'dispatch')
    return schedule(b.jobs, b.workers, m)
      .map((j) => j.name + ' at ' + j.finish)
      .join(' · ');
  if (b.kind === 'hearing') return 'Threshold ' + m.at(-1) + ' · ' + hearingText(b, m.at(-1)!);
  if (b.kind === 'experiment') return '';
  if (b.kind === 'compare')
    return m.map((i) => b.items[i] + ' · ' + b.readings[i].join(' / ')).join(' → ');
  return (b.kind === 'mask' ? [...m].sort() : m)
    .map((i) => b.items[i])
    .join(b.kind === 'carve' ? '' : ' · ');
}
function complete(b: Incident, d: number[]) {
  if (b.kind === 'field') {
    const f = b.field;
    return (
      !d.includes(-1) &&
      !(
        f.device === 'loom' &&
        f.capacities?.some((limit, i) => d.filter((n) => n === i).length > limit)
      ) &&
      d.length === (f.device === 'loom' ? f.from.length : f.device === 'dial' ? 2 : f.slots)
    );
  }
  if (b.kind === 'sort') return d.length === b.items.length && !d.includes(-1);
  if (b.kind === 'dispatch') return d.length === b.jobs.length;
  return !d.includes(-1) && d.length === ('slots' in b ? b.slots : 2);
}
function doubt(b: Incident, d: number[]) {
  if (b.kind === 'ward')
    return (
      b.cases.find(([, tests, permit]) => d.every((k) => tests.includes(k)) !== permit)?.[0] ??
      'All cases agree with the rule.'
    );
  if (b.kind === 'hearing')
    return (
      b.cases.find(([, score, danger]) => score >= d.at(-1)! !== danger)?.[0] ??
      'No mistakes on this watch.'
    );
  if (b.kind === 'experiment')
    return b.readings[d[0] * b.settings[1].length + d[1]].some((n, i) =>
      b.minimize[i] ? n > b.limits[i] : n < b.limits[i],
    )
      ? 'Check each reading against its limit. You need to meet both targets in the same run.'
      : 'Both targets hold on this run.';
  if (b.kind === 'compare') {
    const [value, cost] = b.readings[d[1]];
    if (cost > b.limit) return b.units[1] + ' exceeds the limit by ' + (cost - b.limit) + '.';
    const better = b.readings.find(
      ([n, c]) => c <= b.limit && (b.maximize ? n > value : n < value),
    );
    return better
      ? 'Another run within budget reaches ' + better[0] + ' on ' + b.units[0] + '.'
      : 'No affordable result beats this one.';
  }
  if (b.kind === 'dispatch')
    return (
      schedule(b.jobs, b.workers, d).find((j) => j.finish > j.due)?.name ?? 'All deadlines hold.'
    );
  if (b.kind === 'carve')
    return d.map((i) => b.items[i]).join('') === b.target
      ? 'The spelling matches.'
      : 'Read the pieces together from left to right. Find the first letter that differs from the target.';
  return b.hint;
}

interface Props {
  scene: Mission;
  busy: boolean;
  runes?: number[];
  /** Move the choices on a replay. Answers keep their original indices. */
  shuffled?: boolean;
  onEdit?: () => void;
  onMethod?: (other: boolean) => void;
  onSound?: () => void;
  examine?: (draft: number[], report: (message: string) => void) => void;
  commit: (moves: number[]) => void;
}

export function IncidentBoard(props: Props) {
  const { scene, busy } = props;
  const [other, choose] = useState(false);
  const alt = scene.alternative;
  if (!alt) return <Workbench {...props} />;
  const active = other ? alt : scene.board;
  return (
    <>
      <div className="method-switch" role="group" aria-label="Choose a method">
        {[scene.board, alt].map((board, i) => (
          <button
            key={board.title}
            title={board.title}
            type="button"
            disabled={busy}
            aria-pressed={active === board}
            onClick={() => {
              if (active !== board) {
                props.onEdit?.();
                props.onMethod?.(i === 1);
                choose(i === 1);
              }
            }}
          >
            <Sigil name={active === board ? 'check' : 'switch'} size={17} />
            <span>
              {scene.crisis?.people[i] ?? (i ? 'Ridge' : 'Mill')} ·{' '}
              {board.kind === 'field'
                ? board.field.device === 'work'
                  ? verbs[board.field.puzzle.mode]
                  : board.field.device === 'loom' && board.field.capacities
                    ? 'Divert'
                    : board.field.device === 'lens' && board.field.press
                      ? 'Print'
                      : { loom: 'Wire', wake: 'Navigate', lens: 'Investigate', dial: 'Tune' }[
                          board.field.device
                        ]
                : 'Trial'}
            </span>
            <span className="sr-only">{board.title}</span>
          </button>
        ))}
      </div>
      <small className="method-warning">Switching clears your draft and updates hints.</small>
      <p role="status">{scene.board.prospects?.[Number(other)]}</p>
      <Workbench key={active.title} {...props} scene={{ ...scene, board: active }} />
    </>
  );
}

function Workbench({
  scene,
  busy,
  runes = [],
  shuffled = false,
  onEdit,
  onSound,
  examine,
  commit,
}: Props) {
  const b = scene.board;
  const empty = b.kind === 'sort' ? b.items.map(() => -1) : b.kind === 'experiment' ? [-1, -1] : [];
  const [draft, setDraft] = useState<number[]>(empty);

  const [prediction, predict] = useState<number>();
  const predictionResult = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (prediction !== undefined) predictionResult.current?.focus();
  }, [prediction]);
  const [past, remember] = useState<number[][]>([]);
  const [pin, setPin] = useState('');
  const [pledge, bind] = useState<{ index: number; value: number; label: string }>();
  const [observed, observe] = useState<number[]>([]);
  // Removing a rune ends its effect, even if the player equips it again.
  if (pledge && !runes.includes(6)) bind(undefined);
  if (pin && !runes.includes(1)) setPin('');
  const bound = runes.includes(6) ? pledge : undefined;
  const anchor = draft.findIndex((v) => v >= 0);
  const lock =
    anchor < 0 ||
    b.kind === 'dispatch' ||
    b.kind === 'field' ||
    b.kind === 'compare' ||
    b.kind === 'hearing'
      ? undefined
      : {
          index: anchor,
          value: draft[anchor],
          label:
            b.kind === 'sort'
              ? b.items[anchor] + ' → ' + b.bins[draft[anchor]]
              : b.kind === 'experiment'
                ? b.settings[anchor][draft[anchor]]
                : b.items[draft[anchor]],
        };
  const [warning, sense] = useState('');
  if (warning && (warning.startsWith('Release') ? !bound : !runes.includes(4))) sense('');
  const [order] = useState(() => {
    if (b.kind !== 'evidence' && b.kind !== 'sequence' && b.kind !== 'carve' && b.kind !== 'ward')
      return [];
    const indices = b.items.map((_, i) => i);
    return shuffled ? shuffle(indices) : indices;
  });
  const first = b.kind === 'evidence' ? order[0] : 0;
  const [open, inspect] = useState(first);
  const [seen, mark] = useState([first]);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (scene.index) title.current?.focus();
  }, [scene.index]);
  const ready = complete(b, draft);
  const current = reading(b, draft);
  const step = ready ? '' : remainingStep(b, draft);
  const demo = b.demonstration?.kind;
  const needed =
    demo === 'speaker' && !observed.length
      ? 'Move the sentence to the other captain before presenting your evidence.'
      : demo === 'urn' && ready && !observed.length
        ? 'Draw from this pool before running the trial.'
        : demo === 'scroll' &&
            ready &&
            b.kind === 'compare' &&
            b.readings[draft[0]][1] !== b.readings[draft[1]][1]
          ? 'Compare two positions at the same scroll length.'
          : '';
  const canCommit = ready && !needed && (!bound || draft[bound.index] === bound.value);
  const latest = draft.at(-1);
  const mapTrial = [21, 26, 33, 35, 49, 62, 68, 73, 78, 85, 99].includes(scene.round ?? -1);
  const race = [20, 28, 50, 63, 83, 86].includes(scene.round ?? -1);
  const trials =
    b.kind === 'experiment' && ready
      ? b.readings[draft[0] * b.settings[1].length + draft[1]]
      : undefined;
  function edit(next: number[]) {
    if (bound && next[bound.index] !== bound.value) {
      sense('Release Binding before changing “' + bound.label + '”.');
      return;
    }
    if (demo === 'urn' && draft.join() !== next.join()) observe([]);
    onEdit?.();
    onSound?.();
    sense('');
    remember((old) => [...old.slice(-15), draft]);
    setDraft(next);
  }
  function pick(i: number) {
    if (b.kind === 'hearing' || b.kind === 'compare')
      edit([...draft.filter((n) => n !== i).slice(-1), i]);
    else edit(draft.includes(i) ? draft.filter((n) => n !== i) : [...draft, i]);
  }
  function assign(i: number, bin: number) {
    const next = draft.map((n, k) => (k === i ? bin : n));
    edit(next);
    const target = next.indexOf(-1);
    if (target !== -1) inspect(target);
  }
  const ordered = b.kind === 'carve' || b.kind === 'sequence';
  const rack = (ordered || b.kind === 'ward') && (
    <div className="order-rack">
      {order.map((i) => {
        const position = draft.indexOf(i);
        const picked = position >= 0;
        return (
          <button key={i} disabled={ready && !picked} aria-pressed={picked} onClick={() => pick(i)}>
            {ordered ? (
              <b>{picked ? position + 1 : '+'}</b>
            ) : (
              <Sigil name={picked ? 'lock' : 'unlock'} />
            )}
            {b.items[i]}
          </button>
        );
      })}
    </div>
  );
  return (
    <fieldset className="incident" disabled={busy} data-kind={b.kind} aria-label="Live incident">
      <div className="incident-title">
        <div>
          <small>
            {scene.total > 1 ? 'Boss · ' + (scene.index + 1) + ' / ' + scene.total : 'Fieldwork'}
          </small>
          <h3 ref={title} tabIndex={-1}>
            {b.title}
          </h3>
        </div>
        <Sigil
          name={
            b.kind === 'hearing'
              ? 'scales'
              : b.kind === 'evidence'
                ? 'book'
                : b.kind === 'ward'
                  ? 'lock'
                  : b.kind === 'experiment'
                    ? 'rings'
                    : 'gem'
          }
          size={36}
        />
      </div>
      {scene.previous && <div className="last-signal">{scene.previous}</div>}
      {b.forecast && (
        <div className="signal-log">
          {prediction === undefined && (
            <p>Make a prediction, then test it. Your guess won’t cost a life or a flare.</p>
          )}
          <strong>{b.forecast[0]}</strong>
          {prediction === undefined ? (
            <div className="order-rack">
              {b.forecast.slice(1, 3).map((text, i) => (
                <button key={text} onClick={() => predict(i)}>
                  {text}
                </button>
              ))}
            </div>
          ) : (
            <p ref={predictionResult} tabIndex={-1} role="status">
              You chose “{b.forecast[prediction + 1]}”. {b.forecast[3]}
            </p>
          )}
        </div>
      )}
      {(!b.forecast || prediction !== undefined) && (
        <>
          <p className="incident-task">{b.task}</p>
          <details className="play-guide">
            <summary>
              <Sigil name="book" />
              How to play <span>Free</span>
            </summary>
            <p>{rulesFor(b)}</p>
          </details>
          <Signal board={b} draft={draft} />
          {b.kind === 'field' && (
            <FieldGame scene={b.live} field={b.field} draft={draft} edit={edit} />
          )}
          {b.kind !== 'experiment' && (
            <FieldNotes board={b} draft={draft} open={open} observe={observe} />
          )}
          {b.kind === 'experiment' && (
            <>
              <div className="lab-meter">
                {b.metrics.map((label, i) => {
                  const n = trials?.[i];
                  const ok =
                    n !== undefined && (b.minimize[i] ? n <= b.limits[i] : n >= b.limits[i]);
                  const scale = Math.max(...b.readings.map((row) => row[i]), b.limits[i], 1);
                  return (
                    <div key={label} data-state={n === undefined ? 'idle' : ok ? 'pass' : 'warn'}>
                      <small>{label}</small>
                      <strong>{n ?? '—'}</strong>
                      <div>
                        <i style={{ width: ((n ?? 0) / scale) * 100 + '%' }} />
                        <b style={{ left: (b.limits[i] / scale) * 100 + '%' }} />
                      </div>
                      <span>
                        {ok ? '✓ ' : ''}
                        {b.minimize[i] ? 'At most ' : 'At least '}
                        {b.limits[i]}
                      </span>
                    </div>
                  );
                })}
              </div>
              {mapTrial ? (
                <TrialMap board={b} draft={draft} edit={edit} />
              ) : (
                b.settings.map((items, i) => (
                  <div key={b.axes[i]} className="lab-row">
                    <strong>{b.axes[i]}</strong>
                    <div>
                      {items.map((item, k) => (
                        <button
                          key={item}
                          aria-pressed={draft[i] === k}
                          onClick={() => edit(draft.map((v, j) => (j === i ? k : v)))}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
              <FieldNotes board={b} draft={draft} open={open} observe={observe} />
              <div className="incident-readout" role="status">
                {trials
                  ? 'Measured on the same watch · ' + current
                  : mapTrial
                    ? 'Test a tile to reveal both measures.'
                    : 'Choose one setting on each line to run the simulation.'}
              </div>
            </>
          )}
          {b.kind === 'sort' && (
            <>
              <p>
                Pick a card and send it to a tray, or drag it there. Select any card again to change
                its destination.
              </p>
              <div className="docket">
                {b.items.map((item, i) => (
                  <button
                    key={item}
                    draggable
                    aria-pressed={i === open}
                    onClick={() => inspect(i)}
                    onDragStart={(e) => {
                      inspect(i);
                      e.dataTransfer.setData('text/plain', String(i));
                    }}
                  >
                    <span>{item}</span>
                    <b>{b.bins[draft[i]] ?? 'Unsorted'}</b>
                  </button>
                ))}
              </div>
              <div className="trays">
                {b.bins.map((bin, i) => (
                  <button
                    key={bin}
                    onClick={() => assign(open, i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const n = e.dataTransfer.getData('text/plain');
                      if (/^[0-5]$/.test(n) && Number(n) < draft.length) assign(Number(n), i);
                    }}
                  >
                    <Sigil name="book" />
                    {bin}
                    <b>{draft.filter((k) => k === i).length}</b>
                  </button>
                ))}
              </div>
              <div role="status" className="incident-readout">
                {ready
                  ? 'All cards routed. Check the tray labels.'
                  : 'Route next · ' + b.items[open]}
              </div>
            </>
          )}
          {ordered && (
            <>
              {b.kind === 'carve' && (
                <div className="carve-target">
                  Inscription <b>{b.target}</b>
                </div>
              )}
              <div className="incident-chain">
                {Array.from({ length: b.slots }, (_, i) => (
                  <button key={i} disabled={draft[i] === undefined} onClick={() => pick(draft[i])}>
                    {b.items[draft[i]] ?? i + 1}
                  </button>
                ))}
              </div>
              <p>Tap in order. Select a filled slot to lift it out.</p>
              {rack}
              {b.kind === 'carve' && (
                <div role="status" className="incident-readout">
                  {current || 'Empty stamp'}
                </div>
              )}
            </>
          )}
          {b.kind === 'mask' && (
            <>
              {b.live === 44 && (
                <label className="cut-window">
                  Slide a four-strip window over the decree
                  <input
                    type="range"
                    min="0"
                    max={b.items.length - b.slots}
                    value={draft.length ? Math.min(...draft) : 0}
                    onChange={(e) => {
                      const start = Number(e.target.value);
                      edit(Array.from({ length: b.slots }, (_, i) => start + i));
                    }}
                  />
                  <span>
                    {ready
                      ? 'The reader hears “' + current + '”.'
                      : 'The next reader gets one passage. Move the cut or tap the strips.'}
                  </span>
                </label>
              )}
              <div className="vellum">
                {b.items.map((item, i) => (
                  <button
                    key={i}
                    aria-pressed={draft.includes(i)}
                    disabled={ready && !draft.includes(i)}
                    onClick={() => pick(i)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="incident-readout" role="status">
                <small>
                  Kept {draft.length} / {b.slots}
                </small>
                {current || 'Select the pieces the receiver should see.'}
              </div>
            </>
          )}
          {b.kind === 'evidence' && (
            <>
              <div className="evidence-deck">
                <div>
                  {order.map((i) => (
                    <button
                      key={i}
                      aria-pressed={open === i}
                      onClick={() => {
                        inspect(i);
                        mark((old) => (old.includes(i) ? old : [...old, i]));
                      }}
                    >
                      {draft.includes(i) ? '✦ ' : seen.includes(i) ? '◦ ' : '• '}
                      {b.items[i]}
                    </button>
                  ))}
                </div>
                <article>
                  <small>
                    Record {order.indexOf(open) + 1} / {b.items.length}
                  </small>
                  <strong>{b.items[open]}</strong>
                  <p>{b.notes[open]}</p>
                  <button disabled={ready && !draft.includes(open)} onClick={() => pick(open)}>
                    {draft.includes(open) ? 'Remove from case' : 'Pin to case'}
                  </button>
                </article>
              </div>
              <div role="status" className="incident-readout">
                Pinned {draft.length} / {b.slots} ·{' '}
                {current || 'Read a record and pin the evidence.'}
              </div>
            </>
          )}
          {b.kind === 'compare' && (
            <>
              <p>
                Compare at least two different runs. The last one you select counts.
                <br />
                {b.units[0]} · {b.maximize ? 'as high as possible' : 'as low as possible'}
                <br />
                {b.units[1]} · {b.limit} or less
              </p>
              {race ? (
                <CostRace board={b} draft={draft} edit={edit} />
              ) : (
                <div className="order-rack">
                  {b.items.map((item, i) => (
                    <button key={item} aria-pressed={i === latest} onClick={() => pick(i)}>
                      <b>{draft.includes(i) ? '✓' : '+'}</b>
                      {item}
                    </button>
                  ))}
                </div>
              )}
              <div className="compare-runs" role="status">
                {[0, 1].map((i) => {
                  const k = draft[i];
                  return (
                    <div key={i}>
                      <small>{i === 0 ? 'Earlier run' : 'Your choice'}</small>
                      <strong>{b.items[k] ?? 'Untested'}</strong>
                      {b.units.map((unit, j) => (
                        <div key={j} className="measure">
                          <span>
                            {unit} · {b.readings[k]?.[j] ?? '—'}
                          </span>
                          <progress
                            max={Math.max(...b.readings.map((r) => r[j]), 1)}
                            value={b.readings[k]?.[j] ?? 0}
                          />
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {b.kind === 'ward' && (
            <>
              <p>
                Combine two conditions. A request must pass both. Test the rule against every case.
              </p>
              {rack}
              <div className="hearing-log" aria-live="polite">
                {b.cases.map(([name, keys, permit]) => {
                  const allow = draft.every((i) => keys.includes(i));
                  return (
                    <div key={name} data-pass={allow === permit}>
                      <span>
                        {name}
                        <small>{keys.map((i) => b.items[i]).join(' · ')}</small>
                      </span>
                      <b>
                        {allow === permit ? '✓' : '×'} {allow ? 'Admit' : 'Hold'}
                      </b>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {b.kind === 'hearing' && (
            <>
              <p>
                Ring for a score at or above the threshold. A missed case costs {b.penalty} embers,
                a false alarm costs one. Compare at least two thresholds and keep the lowest loss.
              </p>
              <div className="thresholds">
                {[1, 2, 3, 4, 5].map((t) => (
                  <button
                    key={t}
                    aria-label={'Threshold ' + t}
                    aria-pressed={latest === t}
                    onClick={() => pick(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="hearing-log">
                {b.cases.map(([name, score, danger]) => {
                  const alarm = latest !== undefined && score >= latest;
                  return (
                    <div key={name} data-pass={latest === undefined ? undefined : danger === alarm}>
                      <span>
                        {name} · {score} <small>{danger ? 'Distress' : 'Safe'}</small>
                      </span>
                      <b>
                        {latest === undefined
                          ? '—'
                          : alarm
                            ? danger
                              ? 'Caught'
                              : 'False alarm'
                            : danger
                              ? 'Missed'
                              : 'Clear'}
                      </b>
                    </div>
                  );
                })}
              </div>
              <div className="incident-readout" role="status">
                {ready && <small>Before · {hearingText(b, draft[0])}</small>}
                {current || 'Choose an alarm threshold.'}
              </div>
            </>
          )}
          {b.kind === 'dispatch' && (
            <Dispatch board={b} draft={draft} edit={edit} onFinish={commit} />
          )}
          <div className="incident-tools" role="group" aria-label="Edit your plan">
            {b.kind !== 'dispatch' && (
              <QuestTool
                icon="clear"
                label="Clear"
                disabled={draft.every((v, k) => v === -1 || bound?.index === k)}
                onClick={() => {
                  const clear = [...empty];
                  if (bound) clear[bound.index] = bound.value;
                  edit(clear);
                  inspect(first);
                }}
              />
            )}
            {runes.includes(6) && (lock || bound) && (
              <QuestTool
                icon={bound ? 'unlock' : 'lock'}
                caption={bound ? 'Release' : 'Protect'}
                label={bound ? 'Release · ' + bound.label : 'Binding · Protect ' + lock?.label}
                aria-pressed={!!bound}
                onClick={() => {
                  bind(bound ? undefined : lock);
                  sense('');
                  remember([]);
                }}
              />
            )}
            {runes.includes(2) && b.kind !== 'dispatch' && (
              <QuestTool
                icon="undo"
                label="Echo · Undo"
                disabled={!past.length}
                onClick={() => {
                  const before = past.at(-1)!;
                  if (bound && before[bound.index] !== bound.value) return;
                  if (demo === 'urn') observe([]);
                  setDraft(before);
                  remember(past.slice(0, -1));
                  sense('');
                  onEdit?.();
                }}
              />
            )}
            {runes.includes(1) && (
              <QuestTool
                icon="pin"
                label={pin === current && pin ? 'Unpin' : 'Memory · Pin'}
                aria-pressed={!!pin && pin === current}
                disabled={!current}
                onClick={() => setPin(pin === current ? '' : current)}
              />
            )}
            {runes.includes(4) && (
              <QuestTool
                icon="eye"
                caption="Check"
                label="Doubt · Check"
                disabled={!ready}
                onClick={() => {
                  if (examine && ['sort', 'sequence', 'mask', 'evidence', 'field'].includes(b.kind))
                    examine(draft, sense);
                  else sense(doubt(b, draft));
                }}
              />
            )}
          </div>
          {pin && <div className="memory">Pinned · {pin}</div>}
          {warning && (
            <div className="rune-message" role="status">
              {warning.startsWith('Release') ? '' : 'Doubt · '}
              {warning}
            </div>
          )}
          {step && !needed && (
            <p role="status" className="plan-note">
              {step}
            </p>
          )}
          {needed && (
            <p className="rune-message" role="status">
              {needed}
            </p>
          )}
          {!scene.alternative && b.prospects && (
            <div className="signal-log">
              <strong>
                {scene.total > 1 && !scene.index ? 'Who stands watch' : 'What changes next'}
              </strong>
              {b.prospects.map((text, i) => (
                <p key={text}>
                  {i ? 'Ridge' : 'Mill'} · {text}
                </p>
              ))}
            </div>
          )}

          {b.kind !== 'dispatch' && (
            <button
              type="button"
              className="gold incident-submit"
              onClick={() => commit([...draft, ...observed])}
              disabled={!canCommit}
            >
              {names[b.kind]} <Sigil name="arrow" />
            </button>
          )}
        </>
      )}
    </fieldset>
  );
}
