import type { ExplainPrompt } from './explain';
import { guildStars } from './guild-stars';
import type { Mission } from './incident';
import type { Voyage } from './voyage';
import type { Watch } from './watch';
const originalNodes = [
  {
    title: 'The Bell That Lied',
    skill: 'Model behavior',
    objective:
      'Trace a bad answer back to the question, the rule the bell read and the order it gave.',
    minutes: 4,
    requires: [],
    description:
      'The bell says to row, but the river is in flood. Put the three clues in order, then test a safer rule at both tides.',
  },
  {
    title: 'The Wax Circle',
    skill: 'Context windows',
    objective: 'Decide which details an AI needs to answer when space is limited.',
    minutes: 5,
    requires: [0],
    description:
      'The watch can send only two slips at a time. Tell the crew what the water is doing and how to respond before the wax runs out.',
  },
  {
    title: 'The Blackwater Ferry',
    skill: 'Retrieval',
    objective: 'Check who wrote a report and whether it still applies before you rely on it.',
    minutes: 5,
    requires: [0],
    description:
      'Six people need a ride home. On each crossing, block misleading reports without giving up too many passenger seats.',
  },
  {
    title: 'The Ossuary Index',
    skill: 'Retrieval quality',
    objective: 'Remove outdated sources and bring the most relevant ones to the top of a search.',
    minutes: 5,
    requires: [1, 2],
    description:
      'The ferry rules are scattered across the archive. Follow the links to the flood law, then choose which two tablets the reader sees.',
  },
  {
    title: 'The Vigil of Ash',
    skill: 'Evaluation',
    objective: 'Weigh the cost of each kind of mistake and test cases the watch rarely sees.',
    minutes: 5,
    requires: [1, 2],
    description:
      'The watch tested the gate only on dry nights. Set the alarm to waste as few embers as possible, then spend three candles testing what it missed.',
  },
  {
    title: 'The Hollow Prior',
    skill: 'Boss battle',
    objective:
      'See how the evidence, the workload and the checks at the gate all affect a decision.',
    minutes: 10,
    requires: [3, 4, 7],
    description:
      'The Prior wants to slip through the gate. Secure the records, handle a rush of requests and choose two checks that expose him.',
  },
  {
    title: 'The Counterfeit Sigil',
    skill: 'Cybersecurity · provenance',
    objective: 'Check who sent a message and whether that person has permission to give the order.',
    minutes: 5,
    requires: [0],
    description:
      'Three messages arrive at the watch. Compare each seal with the official copy, then decide which reports to file and which orders to refuse.',
  },
  {
    title: 'The Crypt of Keys',
    skill: 'Cybersecurity · least privilege',
    objective:
      'Give a tool only the permissions its job requires. Check what it can do and what stays blocked.',
    minutes: 5,
    requires: [6],
    description:
      'The crypt is flooding. Pick two keys to clear a way out, then test what the scribe can do with the keys for its next errand.',
  },
  {
    title: 'The Apprentice Mirror',
    skill: 'Training and generalization',
    objective: 'Test whether a model can use what it learned on new examples.',
    minutes: 4,
    requires: [5],
    description:
      'The mirror knows every oath in its book, yet it mistakes Senn for the ferryman. Help it recognize people it has never heard before.',
  },
  {
    title: 'The Split Inscription',
    skill: 'Tokens and attention',
    objective: 'Count the pieces of text a model reads to see how much room is left for its reply.',
    minutes: 4,
    requires: [1],
    description:
      'The lookout’s warning must fit on a small seal. Break the text into pieces that the seal can hold without losing any letters.',
  },
  {
    title: 'The Nameless Passage',
    skill: 'Embeddings and RAG',
    objective:
      'Find sources that use different words for the same idea, then check whether they apply.',
    minutes: 4,
    requires: [3],
    description:
      'Mara asks about her boat. The archive calls it a ferry. Trace the connection and find the flood rule that applies to her crossing.',
  },
  {
    title: 'The Queue of Lanterns',
    skill: 'Inference infrastructure',
    objective: 'Find out how much time a request spends waiting before a worker even starts.',
    minutes: 4,
    requires: [0],
    description:
      'A warning is stuck behind a line of requests. Arrange the work so the crew can handle the rush with the coal on hand.',
  },
  {
    title: 'The Silent Alarm',
    skill: 'Evaluation and uncertainty',
    objective: 'Count how many of the actual dangers the alarm caught.',
    minutes: 4,
    requires: [4],
    description:
      'The alarm barely rang last night. Compare its calls with what the search party found to see how many real dangers slipped past.',
  },
  {
    title: 'The Borrowed Key',
    skill: 'Agent security',
    objective:
      'Make the lock enforce the limits of the job even if a document gives misleading orders.',
    minutes: 4,
    requires: [7],
    description:
      'A note in the ledger tells the scribe to open the treasury. Set limits that let the scribe finish its reading job while keeping the money safe.',
  },
];
export const nodes = [
  ...originalNodes,
  ...guildStars.map((star) => ({
    ...star,
    minutes: star.boss ? 6 : 3,
    objective: star.objective,
  })),
];
export const questOrder = [0, 1, 2, 6, 3, 4, 7, 5];
export const guestMarkers = [1, 2, 0, 3, 1, 1, 1, 1];
export type TrialProps = {
  renderHelp?: (part: number) => React.ReactNode;
  runes?: number[];
  finish: (moves: number[]) => void;
  onSound?: (cue: 'touch' | 'seal' | 'miss') => void;
  busy?: boolean;
  attempt?: number;
  onMistake?: (reason: string) => void;
};
export interface Encounter {
  mission?: Mission;
  title: string;
  actions: {
    label: string;
    moves: number[];
    submit?: boolean;
    control?: 'utility' | 'confirm';
    active?: boolean;
    position?: number;
    disabled?: boolean;
  }[];
  lines?: string[];
  progress?: string;
  phase?: number;
  message?: string;
  guidance?: string;
  order?: number[];
  workshop?: boolean;
  furnaces?: { rate: number; fuel: number }[];
  trials?: { alarms: number[]; misses: number[]; penalty: number };
  instrument?: 'forge' | 'vault' | 'trail' | 'watch' | 'spire' | 'tribunal' | 'gate';
  gauges?: { label: string; value: number; target: number; limit?: boolean }[];
  slots?: number;
  danger?: boolean;
  attack?: string;
  hint?: string;
  failed?: boolean;
}
export interface Lesson {
  challenge?: ExplainPrompt;
  revision?: number;
  encounter?: Encounter;
  evidence: string;
  instruction: string;
  lesson?: string;
}
export const freeLessons = [
  {
    evidence: '“Row,” says the bell. Mara grabs your sleeve. “My mother’s on that boat.”',
    instruction:
      'It’s summer. The ferry must stay tied up during a flood and cross at low tide. Find out why the bell told the crew to row, then test a better rule.',
    lesson:
      'The ferryman asked if he could cross. The bell read a winter rule in the middle of summer, so it said “Row” even in a flood. With the summer rule it said “Moor” in flood and “Row” at low tide. An AI can follow the wrong source perfectly. Check what it read before you change how it answers.',
  },
  {
    evidence:
      'The ferry crew can read only what fits on your wax tablet. By the second crossing, some of the wax will have melted.',
    instruction:
      'For each crossing, pick two slips. One must describe the water now. The other must tell the crew what to do in those conditions. You can leave space unused.',
    lesson:
      'When water covered the steps, the crew needed the flood rule to know they should wait. When the water fell, the low-tide rule told them to row. The story of yesterday’s crossing could use up space without helping either decision. An AI has a similar space limit called a context window. It counts pieces of text called tokens.',
  },
  {
    evidence:
      'The reef changes with the tide. Six people are waiting for three crossings in a boat with three seats.',
    instruction:
      'The arrow marks the report the ferryman will follow. Use the ward buttons to block reports until the arrow points to the East Watch at the current tide. Each active ward takes one seat. Turn off any you can spare.',
    lesson:
      'At low tide, one ward blocked an old report and left two seats. At high tide, both wards were needed, leaving one seat. At rising tide the right report was already first, so all three seats were free. That made six. When an AI looks up information, check both who wrote it and when it applies.',
  },
  {
    evidence:
      '“We nearly opened the treasury on the strength of a letter,” says Mara. “Will you check the morning post?”',
    instruction:
      'Turn each seal until its arrow points up at the gold marker. Compare the marks, then read the sender’s duties. Decide whether to accept the message, keep only the report or set the whole message aside.',
    lesson:
      'The East Watch could report the water level. A missing mark meant you could not trust the request for the ledger. The crew clerk’s seal was genuine, but only the treasurer could unlock the treasury. A signature helps establish who sent a message. Permission to act is a separate check.',
  },
] as const;
export const guestSolutions = [
  [1, 2, 0, 1],
  [0, 2, 1, 3],
  [1, 3, 0],
  [0, 2, 1],
];
export function shuffle<T>(items: readonly T[], requireChange = true): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (requireChange && result.length > 1 && result.every((value, i) => value === items[i]))
    result.push(result.shift()!);
  return result;
}
const foundationChart = [
  {
    id: 'inference',
    title: 'The Inference Atlas',
    quests: [
      { id: 0, x: 130, y: 325 },
      { id: 1, x: 380, y: 170 },
      { id: 2, x: 350, y: 390 },
      { id: 6, x: 460, y: 530 },
      { id: 3, x: 700, y: 160 },
      { id: 4, x: 740, y: 340 },
      { id: 7, x: 800, y: 530 },
      { id: 5, x: 1010, y: 325 },
    ],
  },
];
const guildRealms = [
  { id: 8, title: 'The Ember Forge' },
  { id: 9, title: 'The Whisper Vault' },
  { id: 10, title: 'The Echo Library' },
  { id: 11, title: 'The Iron Spire' },
  { id: 12, title: 'The Ash Tribunal' },
  { id: 13, title: 'The Obsidian Watch' },
];
const realmSummaries = [
  'Train a mirror on Senn’s oaths. Test new voices and uncover a mistake hidden in its training data.',
  'Cut a warning into tokens. Guide the reader’s attention and keep the last line intact for Senn.',
  'Follow Mara’s receipt through conflicting laws. Find out which evidence the oracle actually retrieved.',
  'Run Orren’s dispatch tower. Reroute a queue, keep a reserve and get the next warning out in time.',
  'Hear appeals from the people an alarm missed. Choose the decision threshold Orren must defend.',
  'Command the bone scribe. Limit its tools, challenge a signed order and protect Mara’s passenger list.',
];
export const constellations = [
  {
    ...foundationChart[0],
    root: 0,
    boss: 5,
    summary: 'Trace the drowned bell’s prophecy through context, retrieval and evaluation.',
  },
  ...guildRealms.map((realm, index) => {
    const ids = [
      realm.id,
      ...guildStars.flatMap((star, i) => (star.realm === realm.id ? [i + 14] : [])),
    ];
    return {
      ...realm,
      id: String(realm.id),
      root: realm.id,
      boss: ids[ids.length - 1],
      summary: realmSummaries[index],
      quests: ids.map((id, i) => {
        const tier = i === 0 ? 0 : Math.ceil(i / 2);
        const spread = 220 + 85 * Math.sin(tier * (index + 1) * 0.68);
        const x = i === 0 || i === 15 ? 570 : 570 + (i % 2 ? -spread : spread);
        return { id, x, y: 100 + tier * 98 };
      }),
    };
  }),
];
export function pathsOpenedBy(id: number) {
  return constellations.filter((chart) => nodes[chart.root].requires.includes(id));
}
export function chartFor(id: number) {
  return (
    constellations.find((chart) => chart.quests.some((quest) => quest.id === id)) ??
    constellations[0]
  );
}
export function missingRequirements(id: number, done: number[]) {
  const root = chartFor(id).root;
  const required = new Set([...nodes[root].requires, ...nodes[id].requires]);
  return [...required].filter((parent) => !done.includes(parent));
}
export function chartDestination(chart: (typeof constellations)[number], done: number[]) {
  return nextStar(chart, done) ?? (done.includes(chart.boss) ? chart.boss : chart.root);
}
export function nextStar(chart: (typeof constellations)[number], done: number[]) {
  return chart.quests.find(
    ({ id }) => !done.includes(id) && missingRequirements(id, done).length === 0,
  )?.id;
}
/** Prefer the current playable quest, then a started constellation. Never recommend a replay. */
export function nextObjective(done: number[], preferred?: number) {
  const current = preferred === undefined ? undefined : chartFor(preferred);
  if (
    current &&
    preferred !== undefined &&
    !done.includes(preferred) &&
    !missingRequirements(preferred, done).length
  )
    return preferred;
  const started = constellations.slice(1).filter((chart) => done.includes(chart.root));
  const order = new Set([...(current ? [current] : []), ...started, ...constellations]);
  for (const chart of order) {
    const pending = nextStar(chart, done);
    if (pending !== undefined) return pending;
  }
  return undefined;
}
export interface Account {
  revision?: number;
  flares?: number[];
  marks?: Record<number, number>;
  rhythm?: Watch;
  /** Quests whose principle the player has explained wrongly, most missed first. */
  weak?: number[];
  explained?: number[];
  voyage?: Voyage;
  id?: string;
  name: string;
  paid: boolean;
  completed: number[];
  completionDates: Record<number, string | null>;
  deathCounts: Record<number, number>;
  respawnAt: Record<number, number>;
  seal: string | null;
}
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch('/api/course/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw Object.assign(
      new Error(
        typeof error?.message === 'string'
          ? error.message
          : 'The observatory could not connect. Please try again.',
      ),
      { code: error?.code },
    );
  }
  return res.json();
}
