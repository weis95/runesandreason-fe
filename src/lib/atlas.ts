import { guildStars } from './guild-stars';
import type { Mission } from './incident';
import type { Voyage } from './voyage';
const originalNodes = [
  {
    title: 'The Bell That Lied',
    skill: 'Model behavior',
    objective: 'Follow a single answer back to the question and the evidence the model received.',
    minutes: 4,
    requires: [],
    description: 'Rebuild the broken prophecy, then stop the ferryman from rowing into a flood.',
  },
  {
    title: 'The Wax Circle',
    skill: 'Context windows',
    objective: 'Fit the facts needed for a decision inside a limited context window.',
    minutes: 5,
    requires: [0],
    description: 'Carry two warnings across the marsh. The wax shrinks with every crossing.',
  },
  {
    title: 'The Blackwater Ferry',
    skill: 'Retrieval',
    objective: 'Control which report reaches the oracle by filtering on tide and authority.',
    minutes: 5,
    requires: [0],
    description: 'Bring six pilgrims home in three crossings. Every ward takes a passenger seat.',
  },
  {
    title: 'The Ossuary Index',
    skill: 'Retrieval quality',
    objective: 'Use filtering and ranking to choose the evidence a model will receive.',
    minutes: 5,
    requires: [1, 2],
    description:
      'Rebuild a trail through the broken index, then put the right two laws on the stand.',
  },
  {
    title: 'The Vigil of Ash',
    skill: 'Evaluation',
    objective: 'Build an evaluation set that includes rare conditions and cases that need review.',
    minutes: 5,
    requires: [1, 2],
    description: 'Tune the alarm and spend three candles on cases the watch has never seen.',
  },
  {
    title: 'The Hollow Prior',
    skill: 'Boss battle',
    objective: 'Defend an oracle against false evidence, overload and a misleading crest.',
    minutes: 10,
    requires: [3, 4, 7],
    description:
      'Break three seals. Purge the archive, hold the siege and turn the gate against its master.',
  },
  {
    title: 'The Counterfeit Sigil',
    skill: 'Cybersecurity · provenance',
    objective: 'Check where a document came from and what authority its words carry.',
    minutes: 5,
    requires: [0],
    description:
      'Compare three seals, check what each sender can do and decide what reaches the watch.',
  },
  {
    title: 'The Crypt of Keys',
    skill: 'Cybersecurity · least privilege',
    objective: 'Grant the least access a tool needs and verify which actions it can take.',
    minutes: 5,
    requires: [6],
    description:
      'Drain the flooded crypt, then give your bone scribe just enough power for its errand.',
  },
  {
    title: 'The Apprentice Mirror',
    skill: 'Training and generalization',
    objective: 'Test whether a model can generalize to fresh examples.',
    minutes: 4,
    requires: [5],
    description:
      'Senn gives the mirror three oaths. Will it recognize a voice from beyond the forge?',
  },
  {
    title: 'The Split Inscription',
    skill: 'Tokens and attention',
    objective: 'Use the model’s tokenizer to measure context use.',
    minutes: 4,
    requires: [1],
    description: 'Cram the lookout’s warning into the space left on a wax seal. Every cut counts.',
  },
  {
    title: 'The Nameless Passage',
    skill: 'Embeddings and RAG',
    objective: 'Retrieve a paraphrased source and check whether it governs the case.',
    minutes: 4,
    requires: [3],
    description:
      'Mara needs the rule for her boat. The archive has filed it under a different name.',
  },
  {
    title: 'The Queue of Lanterns',
    skill: 'Inference infrastructure',
    objective: 'Separate queue delay from the model’s work when investigating time to first token.',
    minutes: 4,
    requires: [0],
    description:
      'Orren has coal for either a faster pen or another clerk. Get a warning past the queue.',
  },
  {
    title: 'The Silent Alarm',
    skill: 'Evaluation and uncertainty',
    objective: 'Measure recall when dangerous cases are rare.',
    minutes: 4,
    requires: [4],
    description:
      'The bell claims a perfect watch. Compare its silence with the search party’s report.',
  },
  {
    title: 'The Borrowed Key',
    skill: 'Agent security',
    objective: 'Enforce tool permissions outside the model when it reads untrusted data.',
    minutes: 4,
    requires: [7],
    description:
      'The scribe finds a treasury order in the book you sent it to read. Set its limits.',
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
      'It’s summer and the river is flooding. Rebuild how the bell reached its answer, then test a safer rule.',
    lesson:
      'The bell followed the winter charter faithfully. Its trace exposed a retrieval error. Changing the source fixed the crossing without changing the model.',
  },
  {
    evidence: 'The watch has two messages to send. As the lantern burns, the wax melts.',
    instruction:
      'Pick two slips for each tide. Say what the river is doing now and what the crew should do. Stay within the word limit. You can leave words unused.',
    lesson:
      'You kept the current condition and the rule that changed the decision. A context window limits what the model can see. Here you counted words. Real models count tokens.',
  },
  {
    evidence: 'Six pilgrims. Three bells. One reef hidden by the mist.',
    instruction:
      'Bring six people home in three crossings. Read from the top. The first unblocked report must be from the East Watch at this tide. Each ward takes one seat.',
    lesson:
      'You filtered by source and freshness. A reliable report could still be wrong for this tide. Changing which records reached the bell changed its course.',
  },
  {
    evidence:
      '“We nearly opened the treasury on the strength of a letter,” says Mara. “Will you check the morning post?”',
    instruction:
      'Inspect each seal, then check the sender’s duties. If the seal fails, set the whole message aside. You can revise your choices before sending.',
    lesson:
      'The watch files the flood report. The forged request never reaches the archive. The clerk’s attendance record stands, but the treasury stays locked. A real signature tells you who sent a message. You still need to check what they can authorize.',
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
export interface Account {
  revision?: number;
  flares?: number[];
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
