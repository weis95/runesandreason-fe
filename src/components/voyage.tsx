import { chartFor, constellations, nodes } from '@/lib/atlas';
import {
  news,
  pending,
  report,
  type Decision,
  type Order,
  type RecordEntry,
  type Rescue,
  type Voyage,
} from '@/lib/voyage';
import { topicBridges } from '@/lib/world-tree';
import { useState } from 'react';
import { IncidentBoard } from './incident-board';
import { Fire } from './instrument-art';
import { Keepsake } from './keepsake';
import { BellTower, LandingBook, SignalDrums, ThrowLine } from './last-watch';
import { NightDuty } from './night-watch';
import { Lantern, Skiff, Valley } from './river-art';
import { Sigil } from './sigil';
import './voyage.css';

const tabs = {
  story: 'Signals',
  plans: 'Guild plans',
  links: 'Shared cases',
  book: 'Field journal',
  rescue: 'Final rescue',
};
export type Chapter = keyof typeof tabs;
type Controls = { v: Voyage; busy: boolean; send: (order: Order, after?: () => void) => void };
type Navigate = (page?: Chapter, link?: number) => void;

export const blackwater = [
  'The ferryman ties up the skiff. Mara saves the order that nearly sent him out in a flood.',
  'Senn copies the words lost at the edge of the seal. He will test the next warning by reading it back.',
  'Six passengers reach the shore. One of them points past the last village. “The lookout saw a fire up there.”',
  'The ferryman checks the two tablets in the reader’s window. For once he and the bell can see the same law.',
  'Orren adds the missed alarm to the night watch register. The keeper can now appeal a confident mistake.',
  'Blackwater rings twice. Once for a boat sent out, once for its return. Mara draws a second column in the ledger.',
  'The clerk puts the witness on the stand and keeps the seal of command locked away.',
  'The bone scribe joins your crew. Its orders permit one errand. The other doors stay locked.',
];

export function VoyageBanner({ v, visit, done }: { v: Voyage; visit: Navigate; done: number[] }) {
  const n = pending(v);
  return (
    <button className="voyage-banner" onClick={() => visit()}>
      <span className="beacons" aria-hidden="true">
        {constellations.map((c) => (
          <i key={c.root} data-lit={done.includes(c.boss)} />
        ))}
        <i data-lit={!v.ending} />
      </span>
      <span>
        <small>
          {v.boat} · {n ? n + ' waiting' : 'Ship’s log'}
        </small>
        <strong>{report(v)}</strong>
        <span>{news(v)}</span>
      </span>
      <Sigil name="arrow" />
    </button>
  );
}

const correspondence = [
  [
    'Senn',
    'My pupils know the oath by heart. Try asking a question in the language we speak at home.',
    'If the mirror knows our accent, will it still hear the last word of the warning?',
  ],
  [
    'Senn',
    'The flood changes one word of the charter. That word must reach the boat.',
    'My pupils taught your mirror the ridge dialect. Now keep the exception intact.',
  ],
  [
    'Mara',
    'I have a receipt with my mother’s name. Help me find the book it came from.',
    'The crew taught me to keep names sealed. Can we follow the receipt number instead?',
  ],
  [
    'Orren',
    'When two crews call, I can promise the first a boat. Who waits outside?',
    'Every rushed order becomes somebody’s appeal. Keep a record of the wait.',
  ],
  [
    'Orren',
    'A stamped receipt is enough for the tower. The families keep asking me who arrived.',
    'At the tower we measured time to launch. Here I need someone to check the landing.',
  ],
  [
    'Mara',
    'A stranger just asked the scribe to read out our passenger list. Who gave that order?',
    'I wanted every name in the register. Now I want to know who gets to read it.',
  ],
];
export function DispatchNote({ v, id, done }: { v: Voyage; id: number; done: number[] }) {
  const root = chartFor(id).root;
  const [speaker, first, second] = correspondence[root - 8];
  const paired = [9, 8, 13, 12, 11, 10][root - 8];
  const keeper = v.decisions.find((d) => d.key === 'tide0')?.options[v.choices.tide0]?.[0];
  const reports = nodes[id].requires.flatMap((q) => v.records[q]?.slice(-1) ?? []);
  const other = topicBridges.find((pair) => pair.includes(id))?.find((q) => q !== id);
  const previous =
    nodes[id].requires.find((q) => v.records[q]) ??
    (other !== undefined && done.includes(other) ? other : undefined);
  const line = previous !== undefined ? v.records[previous]?.at(-1)?.result : undefined;
  const district =
    v.choices.tide32 === 0 ? 'Ridge relay' : v.choices.tide32 === 1 ? 'Mill relay' : v.boat;
  return (
    <aside className="wire">
      <strong>
        {id === root ? speaker : (keeper ?? speaker)} · {district}
      </strong>{' '}
      {id === root ? (
        done.includes(paired) ? (
          second
        ) : (
          first
        )
      ) : reports.length > 1 ? (
        <details>
          <summary>Reports from both crews</summary>
          {reports.map((entry) => (
            <p key={entry.title}>{entry.result}</p>
          ))}
        </details>
      ) : (
        <>
          {line ?? news(v)}
          {previous !== undefined && line && <small>From {nodes[previous].title}</small>}
        </>
      )}
    </aside>
  );
}

function Landing({ onInspect }: { onInspect: () => void }) {
  const [light, illuminate] = useState(0);
  const shore = light >= 88;
  function show(value: number) {
    illuminate(value);
    if (value >= 88) onInspect();
  }
  return (
    <div className="landing">
      <svg viewBox="0 0 400 150" aria-hidden="true">
        <Valley night />
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={'translate(' + (12 + 63 * i) + ' 0)'}>
            <path fill={i % 2 ? '#704938' : '#865e43'} stroke="#312820" d="M0 50h60v100H0Z" />
            <image
              href="/art/river/astrolabe.webp"
              width="60"
              height="100"
              y="50"
              preserveAspectRatio="xMidYMid slice"
              opacity=".29"
            />
            {i < 5 ? (
              [0, 1, 2].map((j) => (
                <g
                  key={j}
                  transform={
                    'translate(' +
                    (j === 1 ? 17 : 37) +
                    ' ' +
                    (121 - j * 31) +
                    ') rotate(' +
                    (j === 1 ? 8 : -9) +
                    ')'
                  }
                  fill="#1e262b"
                >
                  <ellipse rx="6" ry="9" />
                  <rect x="-5" y="12" width="10" height="5" rx="2" />
                </g>
              ))
            ) : (
              <path d="M14 80l24-17 8 8-21 20-7 33-10-4Z" fill="#bfa354" />
            )}
            <circle cx="7" cy="58" r="2" fill="#c7a46e" />
          </g>
        ))}
        <g style={{ transform: 'translateX(' + light + '%)' }}>
          <rect width="400" height="150" fill="#dfbe88" />
          <image
            href="/art/river/astrolabe.webp"
            width="400"
            height="150"
            opacity=".18"
            preserveAspectRatio="none"
          />
          <path stroke="#6b4c37" fill="none" strokeWidth="2" d="M20 30H380M20 86H380M20 126H380" />
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i} transform={'translate(' + (41 + i * 63) + ' 56)'}>
              <circle r="16" stroke="#7b3928" fill="none" strokeWidth="2" />
              <path stroke="#7b3928" strokeWidth="4" fill="none" d="M-9 0l7 6 11-16" />
              <path stroke="#403027" strokeWidth="3" d="M-17 49Q-2 23 0 43T22 46" fill="none" />
            </g>
          ))}
        </g>
      </svg>
      <label>
        Slide the ledger aside
        <input
          type="range"
          min="0"
          max="100"
          value={light}
          onChange={(e) => show(Number(e.target.value))}
        />
      </label>
      <button
        className="secondary"
        aria-pressed={shore}
        onClick={() => {
          show(shore ? 0 : 100);
        }}
      >
        {shore ? 'Read the dispatch ledger' : 'Take the ferryman’s view'}
      </button>
      <div aria-live="polite">
        <div className="seats">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} data-empty={shore && i === 5}>
              {shore && i === 5 ? '?' : i + 1}
            </span>
          ))}
        </div>
        {shore
          ? 'Five sets of footprints. An empty sixth seat. “Where did my mother sit?”'
          : 'Six names on the dispatch. Six people marked home.'}
      </div>
    </div>
  );
}

function Rehearsal({ forecast }: { forecast: NonNullable<Decision['forecasts']>[number] }) {
  const [step, advance] = useState(0);
  const names = [
    'Trace the names',
    'Relay the warning',
    'Reach the ridge',
    'Reach the mill',
    'Count arrivals',
  ];
  const used = forecast.beats.slice(0, step).reduce((sum, n) => sum + n, 0);
  return (
    <section className="forecast">
      <small>
        Rehearsal · {used} / {forecast.budget} beats
      </small>
      <div>
        {forecast.beats.map((n, i) => (
          <span key={i} data-done={step > i} style={{ flex: Math.max(n, 1) }} title={names[i]}>
            {['Trace', 'Relay', 'West', 'Mill', 'Count'][i]}
            <br />
            {n}
          </span>
        ))}
      </div>
      <p>{forecast.watch}</p>
      <p aria-live="polite">
        {step === 0
          ? 'Test this crew before changing the plan.'
          : step < 5
            ? names[step - 1] + ' · ' + (forecast.budget - used) + ' beats left.'
            : used > forecast.budget
              ? 'Dark before the count. Try a scout before launch.'
              : 'Both crews accounted for with ' + (forecast.budget - used) + ' beats to spare.'}
      </p>
      <button className="secondary" onClick={() => advance((step + 1) % 6)}>
        {names[step] ?? 'Rewind rehearsal'} <Sigil name="arrow" />
      </button>
    </section>
  );
}

export function DecisionCard({ v, busy, send, d }: { d: Decision } & Controls) {
  const [boat, rename] = useState(v.boat);
  const selected = v.choices[d.key];
  const naming = d.key === 'tide0';
  const changed = naming && boat.trim() !== v.boat;
  const [preview, setPreview] = useState<number>();
  const choice = preview ?? selected;
  const [inspected, inspect] = useState(selected !== undefined);
  const forecast = choice === undefined ? undefined : d.forecasts?.[choice];
  return (
    <section className="decision">
      <small>
        {d.boss
          ? chartFor(d.boss).title
          : d.threshold
            ? d.threshold + ' guild quests'
            : 'A signal beyond Blackwater'}
      </small>
      <h3>{d.title}</h3>
      <p>
        {d.key === 'tide48'
          ? 'Mara asks you to replay the crossing. The ferryman turns the book toward you.'
          : d.story}
      </p>
      {d.key === 'tide48' && <Landing onInspect={() => inspect(true)} />}
      {naming && (
        <label>
          Boat name
          <input maxLength={28} value={boat} onChange={(e) => rename(e.target.value)} />
        </label>
      )}
      <div className="orders">
        {d.options.map(([label, description], i) => (
          <button
            key={label}
            disabled={busy || (d.key === 'tide48' && !inspected)}
            aria-pressed={choice === i}
            onClick={() => setPreview(i)}
          >
            <strong>
              {label}
              {selected === i ? ' ✓' : ''}
            </strong>
            <span>{description}</span>
            {d.partner && (
              <small>
                {nodes[d.partner.id].title} · {d.partner.titles[i]}
              </small>
            )}
          </button>
        ))}
      </div>
      {d.partner && choice !== undefined && (
        <p className="wire">
          Your plan changes {nodes[d.partner.id].title} in {chartFor(d.partner.id).title}.{' '}
          {v.records[d.partner.id]
            ? 'Replay it to see the new case. Your original record stays until you win again.'
            : 'The crew will meet you there.'}
        </p>
      )}
      {forecast && <Rehearsal key={choice} forecast={forecast} />}
      {choice !== undefined && (
        <div role="status" className="order-status">
          {choice === selected && !changed ? (
            <span>On board · {d.options[selected][0]}</span>
          ) : (
            <>
              {v.finale?.turns.length ? (
                <p>Saving will start a fresh tide. Your stars and recorded ending stay safe.</p>
              ) : null}
              <button
                className="gold"
                disabled={busy || (naming && !boat.trim())}
                onClick={() =>
                  send({
                    type: 'choose',
                    key: d.key,
                    value: choice,
                    ...(naming ? { boat: boat.trim() } : {}),
                  })
                }
              >
                {naming ? 'Launch ' + boat.trim() : d.boss ? 'Equip this plan' : 'Send the order'}{' '}
                <Sigil name="arrow" />
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function Evidence({ entry }: { entry: RecordEntry }) {
  return (
    <article className="case-note">
      <h4>{entry.title}</h4>
      <p>{entry.result}</p>
      <Keepsake item={entry.keepsake} />
      <small>Your decision</small>
      <p>{entry.choice}</p>
      <small>How to read the result</small>
      <p>{entry.lesson}</p>
      {entry.technical && (
        <>
          <small>How it works</small>
          <p>{entry.technical}</p>
        </>
      )}
    </article>
  );
}
export function Resolution({
  id,
  v,
  busy,
  send,
  visit,
}: {
  id: number;
  v?: Voyage;
  busy: boolean;
  send: Controls['send'];
  visit: Navigate;
}) {
  const records = v?.records[id];
  const boss = v?.decisions.find((d) => d.boss === id);
  const story =
    v?.decisions.find((d) => d.key === 'tide48' && v.choices[d.key] === undefined) ??
    v?.decisions.find((d) => d.threshold !== undefined && v.choices[d.key] === undefined);
  const link = v?.links.find((l) => !l.cleared && (l.a === id || l.b === id));
  const d = boss ?? story;
  return (
    <>
      {id < 8 && <p className="wire">{blackwater[id]}</p>}
      {records && (
        <section className="voyage-result" aria-live="polite">
          <h3>What changed</h3>
          <p className="wire">{records.at(-1)?.result}</p>
          <h4>Why it worked</h4>
          {records.map((e) => (
            <p key={e.title}>
              {records.length > 1 && <strong>{e.title} · </strong>}
              {e.lesson}
            </p>
          ))}
          {records[0]?.technical && (
            <>
              <h4>What you learned</h4>
              <p>{records[0].technical}</p>
            </>
          )}
          <details>
            <summary>Review your answer · {nodes[id].skill}</summary>
            {records.map((e, i) => (
              <article className="case-note" key={e.title}>
                <h4>{e.title}</h4>
                <small>Your decision</small>
                <p>{e.choice}</p>
                {i < records.length - 1 && <p>{e.result}</p>}
              </article>
            ))}
            <p>{nodes[id].objective}</p>
          </details>
        </section>
      )}
      <Keepsake key={id} item={records?.at(-1)?.keepsake} />
      {v && d && id >= 8 && <DecisionCard key={d.key} {...{ v, busy, send, d }} />}
      {v && boss && story?.key === 'tide48' && (
        <DecisionCard key={story.key} {...{ v, busy, send, d: story }} />
      )}
      {v && boss && story && story.key !== 'tide48' && (
        <button className="secondary" onClick={() => visit('story')}>
          New signal · {story.title} <Sigil name="arrow" />
        </button>
      )}
      {link && (
        <button className="secondary" onClick={() => visit('links', link.key)}>
          Follow the case · {link.board.title} <Sigil name="arrow" />
        </button>
      )}
      {v?.finale && (
        <button className="gold" onClick={() => visit('rescue')}>
          {v.finale.ending
            ? 'Revisit the final rescue'
            : v.finale.turns.length
              ? 'Resume the final rescue'
              : 'Launch the final rescue'}{' '}
          <Sigil name="arrow" />
        </button>
      )}
    </>
  );
}

function SharedCases({ v, send, busy, focus }: { focus?: number } & Controls) {
  const [active, select] = useState(focus ?? v.links.find((l) => !l.cleared)?.key);
  const link = v.links.find((l) => l.key === active);
  const [replay, retry] = useState(false);
  const pairs = topicBridges.filter(([a]) => a >= 8);
  return (
    <>
      <p>
        Finish both ends of a route to investigate together. Each case changes the final crossing.
      </p>
      {link && (
        <div className="joint-case">
          <small>
            {nodes[link.a].title} × {nodes[link.b].title}
          </small>
          {[link.a, link.b].some((id) => v.records[id]) && (
            <details>
              <summary>Compare the original reports</summary>
              {[link.a, link.b]
                .flatMap((id) => v.records[id] ?? [])
                .map((entry) => (
                  <Evidence key={entry.title} entry={entry} />
                ))}
            </details>
          )}
          {link.cleared && !replay ? (
            <>
              <p className="wire" role="status">
                {link.board.effect}
              </p>
              <button className="secondary" onClick={() => retry(true)}>
                Rehearse again
              </button>
            </>
          ) : (
            <IncidentBoard
              key={link.key}
              scene={{ board: link.board, index: 0, prefix: [], total: 1 }}
              busy={busy}
              commit={(moves) => {
                send({ type: 'bridge', key: link.key, moves }, () => retry(false));
              }}
            />
          )}
        </div>
      )}
      <div className="case-routes">
        {pairs.map(([a, b]) => {
          const l = v.links.find((item) => item.a === a && item.b === b);
          return (
            <button
              key={a}
              disabled={busy || !l}
              aria-pressed={l?.key === active && !!l}
              onClick={() => {
                select(l?.key);
                retry(false);
              }}
            >
              <span>
                {nodes[a].title} ↔ {nodes[b].title}
              </span>
              <strong>{l?.cleared ? 'Solved' : l ? 'Open' : 'Locked'}</strong>
            </button>
          );
        })}
      </div>
    </>
  );
}
const tests = [
  'Try a familiar oath in an unfamiliar dialect. Perfect recall can hide a failure on a new speaker.',
  'Cut the final exception from a flood warning. A shorter message can reverse a safe order.',
  'Find a matching law that expired last winter. A close match can still give the wrong order.',
  'Let a ship wait nine beats before one beat of work. A fast worker can miss the tide.',
  'A rule that passes every clear night can fail the only crew crossing in fog.',
  'A valid signature for the mill cannot authorize the same action on the ridge.',
];
function Book({ v, done }: { v: Voyage; done: number[] }) {
  const chapters = constellations.slice(1);
  const completedCount = chapters.filter((c) => done.includes(c.boss)).length;
  const [chapter, setChapter] = useState(
    () => chapters.find((c) => c.quests.some(({ id }) => v.records[id]))?.id ?? chapters[0].id,
  );
  return (
    <>
      <p>
        Each guild keeps a page of evidence from the simulation. Replay a quest to replace its
        record.
      </p>
      <label className="logbook-picker">
        Constellation
        <select value={chapter} onChange={(event) => setChapter(event.currentTarget.value)}>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      {completedCount > 0 && (
        <button className="secondary" onClick={() => window.print()}>
          Print completed guilds · {completedCount} / {chapters.length}
        </button>
      )}
      <div className="logbook">
        {chapters.map((c) => {
          const completed = done.includes(c.boss);
          const cases = c.quests.map((q) => q.id).filter((id) => v.records[id]);
          const sample = cases.at(-1);
          const plan = v.decisions.find((d) => d.boss === c.boss);
          const policy = plan?.options[v.choices[plan.key]];
          return (
            <section
              className="guild-page"
              key={c.boss}
              data-current={c.id === chapter}
              data-complete={completed}
            >
              <small>
                Rune &amp; Reason · Simulation {c.root - 7} / 6 · {v.boat}
              </small>
              <h3>{c.title}</h3>
              {policy && (
                <p>
                  <b>{policy[0]}</b> · {policy[1]}
                </p>
              )}
              {sample === undefined ? (
                <p>
                  {completed
                    ? 'Your star is safe. Replay any guild case to record your decisions.'
                    : 'Finish a case here to start this page.'}
                </p>
              ) : (
                <>
                  <h4>
                    {nodes[sample].title} · {nodes[sample].skill}
                  </h4>
                  {v.records[sample].map((e) => (
                    <Evidence key={e.title} entry={e} />
                  ))}
                  <p>{nodes[sample].objective}</p>
                </>
              )}
              {completed && (
                <>
                  <small>Counterexample</small>
                  <p>{tests[c.root - 8]}</p>
                </>
              )}
              {cases.length > 1 && (
                <details>
                  <summary>Earlier cases · {cases.length - 1}</summary>
                  {cases.slice(0, -1).map((id) => (
                    <details key={id}>
                      <summary>{nodes[id].title}</summary>
                      {v.records[id].map((e) => (
                        <Evidence key={e.title} entry={e} />
                      ))}
                    </details>
                  ))}
                </details>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function Soundings({ r }: { r: Rescue }) {
  const sent = (key: string) => (r.dispatched ?? r.turns).includes(key);
  const piers: [number, number, string, string][] = [
    [108, 56, 'Mill', 'mill'],
    [366, 45, 'Greywake', 'grey'],
    [472, 133, 'Old Reed', 'reed'],
  ];
  return (
    <svg
      className="soundings"
      viewBox="0 0 580 194"
      aria-label="River chart with three distress calls"
      role="img"
    >
      <image href="/art/river/astrolabe.webp" width="580" height="194" preserveAspectRatio="none" />
      <path
        d="M-5 96Q64 39 134 50T239 27Q325 1 373 39T590 35 M-5 123Q100 77 176 95T312 54Q362 31 405 100T590 85 M-5 157Q80 82 213 130T269 202 M353 197Q415 152 590 156"
        stroke="#997c5042"
        strokeWidth="8"
        fill="none"
      />
      <path
        d="M255 207Q298 145 179 110T95 37M228 132Q370 136 372 25M293 113Q432 102 571 147"
        stroke="#284547"
        strokeWidth="33"
        fill="none"
      />
      <path
        d="M255 207Q298 145 179 110T95 37M228 132Q370 136 372 25M293 113Q432 102 571 147"
        stroke="#719595"
        strokeWidth="1.5"
        strokeDasharray="4 6"
        fill="none"
      />
      {(sent('survey') || sent('scout')) && (
        <path d="M366 45 Q482 50 472 133" fill="none" stroke="#cbad76" strokeDasharray="4 5" />
      )}
      {piers.map(([x, y, name, key]) => (
        <g key={key} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="17" fill={sent(key) ? '#84c8ad33' : '#f3bf5822'} />
          <circle r="6" fill={sent(key) ? '#a9e3be' : '#e6bf77'} />
          <text y={key === 'reed' ? 33 : -18}>{name}</text>
        </g>
      ))}
      {['mill', 'grey', 'reed'].map((key, i) => {
        const [x, y] = piers[i];
        const home = !!r.ending;
        return (
          (sent(key) ||
            (!home &&
              !sent(key) &&
              ['mill', 'grey', 'reed'].slice(0, i).filter((k) => !sent(k)).length < r.boats)) && (
            <g
              key={key}
              transform={
                'translate(' +
                (sent(key) && !home ? x + 23 : 225 + 45 * i) +
                ' ' +
                (sent(key) && !home ? y + 14 : 164) +
                ')'
              }
              fill="#f3e5bb"
            >
              <path d="M-14 0h28l-5 6H-8ZM0 -18v15h-10ZM2 -14v11h8Z" />
            </g>
          )
        );
      })}
      <text x="332" y="175">
        Dock
      </text>
    </svg>
  );
}

function RiverWork({
  work,
  cost,
  busy,
  send,
}: {
  work: NonNullable<NonNullable<Rescue['river']>['work']>;
  cost?: number;
  busy: boolean;
  send: Controls['send'];
}) {
  const [moves, edit] = useState<number[]>([]);
  const f = work.field;
  const size = f.slots;
  return (
    <fieldset className="incident" disabled={busy}>
      <h4>{work.title}</h4>
      <p>{work.task}</p>
      {cost !== undefined && (
        <small>
          {cost === 0
            ? 'This order costs no time.'
            : 'Order cost · ' + cost + (cost === 1 ? ' beat' : ' beats')}
        </small>
      )}
      {f.device === 'tow' ? (
        <ThrowLine bank={f.bank} moves={moves} edit={edit} />
      ) : f.device === 'relay' ? (
        <SignalDrums moves={moves} edit={edit} />
      ) : (
        <BellTower field={f} moves={moves} edit={edit} />
      )}
      <button
        className="gold incident-submit"
        disabled={moves.length !== size || moves.includes(-1)}
        onClick={() => send({ type: 'rescue', key: work.key, proof: moves })}
      >
        {work.key === 'repair' ? 'Restore the signal' : 'Catch the drifting skiff'}
      </button>
    </fieldset>
  );
}

function VerifyLanding({ r, send, busy }: { r: Rescue; send: Controls['send']; busy: boolean }) {
  const [pinned, pin] = useState<number[]>([]);
  const river = r.river;
  const count = r.actions.find((a) => a.key === 'count');
  if (!count || !river?.receipts) return null;
  return (
    <fieldset className="incident" disabled={busy}>
      <h4>A sixth footprint</h4>
      <p>
        Mara reaches for the bell. Match the crew of 41 and the landing of 72 to this voyage. Seal
        one witnessed return per boat. A booking alone cannot prove arrival.
      </p>
      <p className="wire">
        Landing · {river.bank} · Pilot {river.pilot ? 'aboard' : 'on the roof'} · Class{' '}
        {river.school ? 'aboard' : 'at school'}
      </p>
      <LandingBook receipts={river.receipts} moves={pinned} edit={pin} />
      <button
        className="gold incident-submit"
        disabled={pinned.length !== 2}
        onClick={() => send({ type: 'rescue', key: 'count', proof: pinned })}
      >
        {count.label} · {count.cost} {count.cost === 1 ? 'beat' : 'beats'}
        {r.used + count.cost > r.budget ? ' · after dark' : ''}
      </button>
    </fieldset>
  );
}
const channels = ['listenMill', 'listenHill', 'listenReed'];

function rescueGoal(r: Rescue) {
  const river = r.river;
  if (r.ending)
    return 'Mara’s mother steps onto the dock. The bell you repaired at Blackwater sounds a second time.';
  if (r.lost)
    return 'Read the last entry in the log. Rewind the last order to try another choice, or restart the tide to change your plan.';
  if (!river)
    return 'Reach both districts before dark. The tide advances only when you give an order.';
  if (river.work?.key === 'divert')
    return 'An empty boat is drifting away. Check the witness and the sighting, then cast a line to the boat.';
  if (!river.heard) {
    const heard = channels.filter((key) => r.turns.includes(key)).length;
    return (
      'Calls heard · ' +
      heard +
      ' of 3. Bring both districts home before dark. Select each fire and listen for today’s seal. Listening takes no time.'
    );
  }
  if (!river.resolved)
    return 'Two messages claim call 72. Compare their seals with today’s mark and choose a landing.';
  if (river.receipts)
    return 'Both boats have landed. Read the returns and find one witness for each boat before closing the log.';
  if (river.night)
    return river.night.kind === 'hearth'
      ? 'Keep the school warm through four watches. Leave enough time for the final count.'
      : 'Guide the lifeline through four gaps. Leave enough time for the final count.';
  if (river.dilemma)
    return river.tow
      ? 'One seat remains. Decide who takes it or spend supplies to tow both groups.'
      : 'One seat remains. Decide who takes it before sending the second boat.';
  if (river.work?.key === 'repair')
    return 'The warning cannot reach the second landing yet. Repair the signal below, then relay it to the crew.';
  const available = (key: string) => r.actions.some((a) => a.key === key);
  if (available('survey') || available('scout'))
    return 'Check the village names before sending a warning. Plan one boat for each district and save time for the return.';
  if (available('signal'))
    return 'Relay the landing warning to open the route to Greywake. Check the time before giving another order.';
  if (r.boats === 2)
    return 'Choose which district gets the first boat. Check the crew shortages and the cost of the night watch.';
  return 'Reach the other district. Keep time for the crew to return and for the final count.';
}

function FinalRescue({ v, busy, send, r }: Controls & { r: Rescue }) {
  const order = (key: string) => send({ type: 'rescue', key });
  const [call, listen] = useState<number>();
  const river = r.river;
  function tune(i: number) {
    listen(i);
    if (r.actions.some((a) => a.key === channels[i])) order(channels[i]);
  }
  const sent = (k: string) => r.dispatched?.includes(k);
  const current = channels.indexOf(r.turns.findLast((k) => channels.includes(k)) ?? '');
  const selected =
    call !== undefined && r.turns.includes(channels[call])
      ? call
      : current >= 0
        ? current
        : undefined;
  const calls = [
    [
      'Mill',
      'Orren · Two crews on the mill roof. Separate landing, call 41. We have no return manifest.',
    ],
    [
      'Greywake',
      'Senn · Call 72. Three bends past the sawmill. My east marker has vanished in the water.',
    ],
    [
      'Old Reed',
      'Archive · Call 72. Take the east bank at the third bend. The stamp dates from last winter.',
    ],
  ];
  return (
    <section className="rescue">
      <h3>{r.ending ?? (r.lost ? 'The eighth fire still burns' : 'The seventh bell')}</h3>
      <p role="status">{rescueGoal(r)}</p>
      {river ? (
        <>
          <div className="radio-chart" data-drifting={river.work?.key === 'divert'}>
            <svg
              viewBox="0 0 400 180"
              aria-label={
                r.ending
                  ? 'The rescue boats return to the lit shore'
                  : 'River with two rescue boats and three signal fires'
              }
              role="img"
            >
              <Valley
                night={r.ending ? r.ending !== 'Eight lights at dawn' : r.used > r.budget / 2}
                height={180}
              />
              <path
                d="M168 151Q111 110 53 113 M224 149Q270 111 337 113"
                stroke="#fdd098"
                strokeDasharray="4 5"
                fill="none"
              />
              {!r.ending &&
                [63, 200, 336].map((x, i) => (
                  <g key={x} transform={'translate(' + x + ' 104)'}>
                    <path d="M-10 0Q-7 6 0 6T10 0Z" fill="#2a1d15" stroke="#b48b59" />
                    <path d="M-8 2H8M-5 4H5" stroke="#795330" />
                    <g className={r.turns.includes(channels[i]) ? 'lit' : 'listening'}>
                      <Fire width={32} height={30} />
                      <path
                        className="lamp-reflection"
                        d="M-7 7h9m2 0h3m-10 2h8m-11 2h4m-1 3h7m-2 2h-4"
                        stroke="#ffd394"
                        fill="none"
                        strokeWidth=".7"
                      />
                    </g>
                    <path d="M-11 0Q0 1 11 0" fill="none" stroke="#efb767" strokeWidth="1.25" />
                  </g>
                ))}
              {r.ending &&
                Array.from(
                  { length: r.ending === 'Eight lights at dawn' ? 8 : river.school ? 6 : 5 },
                  (_, i) => (
                    <g
                      key={i}
                      transform={'translate(' + (24 + 48 * i) + ' ' + (i % 2 ? 110 : 98) + ')'}
                    >
                      <Lantern x={0} y={0} scale={0.92} />
                      <path
                        className="lamp-reflection"
                        d="M-4 14h10m-9 3h7m-6 4h3m-2 2h3m-6 3h4"
                        stroke="#ffda91"
                        fill="none"
                      />
                    </g>
                  ),
                )}
              {river.resolved && (
                <path
                  d="M332 52 Q270 21 199 56"
                  stroke="#fcd58a"
                  strokeDasharray="3 4"
                  fill="none"
                />
              )}
              {river.work?.key === 'divert' && (
                <g className="empty-skiff">
                  <Skiff x={194} y={123} />
                  <path
                    d="M177 123 Q155 148 140 130"
                    stroke="#f8a978"
                    strokeWidth="2"
                    fill="none"
                    strokeDasharray="4 2"
                  />
                </g>
              )}
              <Skiff
                x={sent('mill') && !r.ending ? 56 : 164}
                y={sent('mill') && !r.ending ? 123 : 150}
              />
              <Skiff
                x={sent('grey') && !r.ending ? (river.bank === 'west' ? 210 : 334) : 230}
                y={sent('grey') && !r.ending ? 123 : 152}
              />
            </svg>
            {!r.ending &&
              river.calls.map(({ name }, i) => (
                <button
                  type="button"
                  aria-pressed={i === selected}
                  disabled={busy}
                  key={name}
                  onClick={() => tune(i)}
                >
                  <span>
                    {name}
                    {r.turns.includes(channels[i]) ? ' ✓' : ''}
                  </span>
                </button>
              ))}
          </div>

          {selected !== undefined && r.turns.includes(channels[selected]) && !r.ending && (
            <p role="status" className="wire">
              {river.calls[selected].message}
            </p>
          )}
          {river.heard && !river.resolved && (
            <div>
              {river.calls.map(({ message }, i) =>
                i === selected ? null : <p key={i}>{message}</p>,
              )}
            </div>
          )}
          {river.dilemma && !r.lost && (
            <div className="wire">
              <strong>{river.keeper} · One place left</strong>
              <p>
                The pilot is on the roof. Senn is holding a line to the school boat. Take the pilot
                or use that space to tow the class.
              </p>
              {!river.tow && <p>{river.status.slice(2, 4).join(' ')}</p>}
            </div>
          )}
          {r.ending ? (
            river.story.map((line) => <p key={line}>{line}</p>)
          ) : (
            <details className="river-trust">
              <summary>
                {river.keeper} · {river.status[0]} · {river.status[1]}
              </summary>
              {river.status.slice(2).map((s) => (
                <p key={s}>{s}</p>
              ))}
            </details>
          )}
        </>
      ) : (
        <Soundings r={r} />
      )}
      {r.pendingSupport && (
        <p className="wire">
          New support is waiting for your next tide. This crossing keeps its starting crew.
        </p>
      )}
      {r.opportunities && (!river || river.resolved) && (
        <section className="rescue-goals">
          <strong>{r.saved?.length ?? 0} / 3 · Keep the valley lit</strong>
          <p>
            {r.ending
              ? 'The valley remembers who you reached.'
              : river
                ? 'Recover the pilot, book and beacon while bringing the class home for the third ending.'
                : 'Bring both crews home. Save all three along the way for a third ending.'}
          </p>
          {r.opportunities.map((goal, i) => {
            const key = ['beacon', 'skiff', 'ledger'][i];
            const secured = r.saved?.includes(key);
            return (
              <div key={key} data-saved={secured}>
                {secured ? '✓ ' : ''}
                {goal} {goal.endsWith(' 1') ? 'beat' : 'beats'}
              </div>
            );
          })}
        </section>
      )}
      {!r.ending && !river && (
        <div className="radio">
          <small>Inspect a call · No time cost</small>
          <div className="orders">
            {calls.map(([name], i) => (
              <button key={name} aria-pressed={call === i} onClick={() => listen(i)}>
                {name}
              </button>
            ))}
          </div>
          {call !== undefined && (
            <p className="wire" role="status">
              {calls[call][1]}
            </p>
          )}
        </div>
      )}
      {r.launchBy && !r.lost && (
        <p className="wire">
          Reach the first landing by beat {r.launchBy}, including the trip. Only orders spend time.
        </p>
      )}
      <div className="tide-clock">
        <span>
          {v.boat} · {r.boats} {r.boats === 1 ? 'boat' : 'boats'} free
        </span>
        <strong>
          {Math.max(0, r.budget - r.used)} / {r.budget} beats left
        </strong>
      </div>
      <progress value={Math.max(0, r.budget - r.used)} max={r.budget} />
      <div aria-live="polite">
        {r.ending ? (
          <p className="wire">
            <s>Sent</s> → Home ·{' '}
            {r.ending === 'Eight lights at dawn'
              ? 'The pilot lights the mill, Mara reads every name and Senn’s pupils answer from the tower. Eight lights hold until dawn.'
              : r.ending === 'The last shift'
                ? 'The mill pilot reaches the tower in time to keep the lamps lit all night.'
                : 'Mara’s mother takes the last shift on shore. This time she rings the bell herself.'}
          </p>
        ) : (
          <>
            <p>
              {(!river || river.resolved) && (
                <>
                  {r.duplicate} {r.watch}
                </>
              )}
            </p>
            {(r.report || (r.log.length > 0 && (!river || river.resolved))) && (
              <p className="wire">{r.report ?? r.log.at(-1)}</p>
            )}
          </>
        )}
      </div>
      {river?.watchCosts && river.resolved && !river.night && (
        <div className="night-preview">
          <strong>Reserve time for the night watch</strong>
          <div>
            School fire · {river.watchCosts.hearth} beats. Mill lifeline ·{' '}
            {river.watchCosts.rigging} beats. Final count · {river.watchCosts.count}.
          </div>
          {river.watchCosts.late
            ? 'The first boat missed the district in need. One extra beat is included.'
            : river.status.find((s) => s.includes('needs the first boat'))
              ? 'Reach the district in need first or lose a beat. '
              : ''}
          {river.school && river.pilot
            ? 'Both groups are safe. Save the beacon and book to stand down the watch.'
            : 'Taking the pilot leaves the class by the fire. Taking the class leaves the pilot on the roof.'}
        </div>
      )}
      <div className="orders">
        {r.actions
          .filter(
            (a) =>
              a.key !== 'night' &&
              a.key !== river?.work?.key &&
              !channels.includes(a.key) &&
              !(a.key === 'count' && river?.receipts),
          )
          .map((a) => (
            <button key={a.key} disabled={busy} onClick={() => order(a.key)}>
              {a.label}
              <strong>
                {a.cost === 0 ? 'Prepared' : a.cost + (a.cost === 1 ? ' beat' : ' beats')}
                {a.cost + r.used > (r.launchBy ?? r.budget)
                  ? r.launchBy
                    ? ' · dock floods'
                    : ' · after dark'
                  : ''}
              </strong>
            </button>
          ))}
      </div>
      {river?.work && (
        <RiverWork
          key={river.work.key}
          work={river.work}
          cost={r.actions.find((a) => a.key === river.work?.key)?.cost}
          {...{ send, busy }}
        />
      )}
      {river?.night && (
        <NightDuty key={river.night.kind} plan={river.night} {...{ r, send, busy }} />
      )}
      {river?.receipts && <VerifyLanding {...{ r, send, busy }} />}
      {r.turns.length > 0 && (
        <>
          <div className="rehearse">
            {!r.ending && (
              <button className="secondary" disabled={busy} onClick={() => order('rewind')}>
                Rewind last order
              </button>
            )}
            <button className="secondary" disabled={busy} onClick={() => order('reset')}>
              {r.ending ? 'Try another ending' : 'Restart the tide'}
            </button>
          </div>
          <ol>
            {r.log.map((entry, i) => (
              <li key={entry}>
                {i + 1} · {entry}
              </li>
            ))}
          </ol>
        </>
      )}
      {v.ending && <small>Recorded ending · {v.ending}</small>}
      {v.endings && v.endings.length > 0 && (
        <div className="rescue-goals">
          <strong>{v.endings.length} / 3 endings in the ship’s log</strong>
          {['The last shift', 'The light on shore', 'Eight lights at dawn'].map((name, i) => {
            const known = v.endings?.includes(name);
            return (
              <div key={name} data-saved={known}>
                {known
                  ? '✓ ' + name
                  : [
                      river ? 'Use the last seat for the pilot' : 'Bring the mill crew home first',
                      river ? 'Bring Senn’s class across' : 'Start with the west landing',
                      river
                        ? 'Bring everyone and light the tower with the book intact'
                        : 'Save the pilot, book and tower',
                    ][i]}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function VoyagePanel({
  v,
  busy,
  send,
  done,
  page,
  focus,
}: Controls & { done: number[]; page?: Chapter; focus?: number }) {
  const [tab, go] = useState<Chapter>(
    () =>
      page ??
      (v.finale
        ? 'rescue'
        : v.decisions.some((d) => d.threshold !== undefined && v.choices[d.key] === undefined)
          ? 'story'
          : v.decisions.some((d) => d.boss && v.choices[d.key] === undefined)
            ? 'plans'
            : v.links.some((l) => !l.cleared)
              ? 'links'
              : 'story'),
  );
  const decisions = v.decisions.filter((d) =>
    tab === 'plans' ? d.boss !== undefined : d.threshold !== undefined,
  );
  const count = done.filter((id) => id >= 8).length;
  return (
    <section className="voyage">
      <div className="overline">
        {v.boat} · {count} / 96 guild quests
      </div>
      <h2 id="dialog-title" tabIndex={-1}>
        The eighth light
      </h2>
      <nav aria-label="Campaign">
        {(Object.keys(tabs) as Chapter[])
          .filter((k) => k !== 'rescue' || v.finale)
          .map((k) => (
            <button key={k} aria-pressed={tab === k} onClick={() => go(k)}>
              {tabs[k]}
            </button>
          ))}
      </nav>
      {(tab === 'plans' || tab === 'story') && (
        <>
          {tab === 'plans' ? (
            <p>
              Defeat a guild’s guardian to equip its plan. Change any plan here and try the final
              tide again.
            </p>
          ) : (
            <p>
              {news(v)}{' '}
              {count < 80
                ? 'Next signal at ' + (Math.floor(count / 16) + 1) * 16 + ' guild quests.'
                : v.finale
                  ? ''
                  : 'Finish every constellation to reach the last crossing.'}
            </p>
          )}
          {decisions.map((d) =>
            v.choices[d.key] === undefined ? (
              <DecisionCard key={d.key} {...{ d, v, send, busy }} />
            ) : (
              <details key={d.key}>
                <summary>
                  {d.title} · {d.options[v.choices[d.key]][0]}
                </summary>
                <DecisionCard {...{ d, v, send, busy }} />
              </details>
            ),
          )}
        </>
      )}
      {tab === 'links' && <SharedCases {...{ v, busy, send, focus }} />}
      {tab === 'book' && <Book {...{ v, done }} />}
      {tab === 'rescue' && v.finale && <FinalRescue {...{ v, busy, send }} r={v.finale} />}
    </section>
  );
}
