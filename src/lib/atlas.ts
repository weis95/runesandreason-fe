import { guildStars } from './guild-stars';
const originalNodes = [
  {
    title: 'The Bell That Lied',
    skill: 'Model behavior',
    objective: 'Follow a single answer back to the question and the evidence the model received.',
    minutes: 4,
    requires: [],
    description: 'Before he unties the ferry, find out why the bell told him to row.',
  },
  {
    title: 'The Wax Circle',
    skill: 'Context windows',
    objective: 'Fit the facts needed for a decision inside a limited context window.',
    minutes: 5,
    requires: [0],
    description:
      'The pilgrim’s sleeves are dripping. The keeper has room for twelve words of evidence.',
  },
  {
    title: 'The Blackwater Ferry',
    skill: 'Retrieval',
    objective: 'Test the effect of retrieved evidence by changing only the source.',
    minutes: 5,
    requires: [0],
    description:
      'The ferryman lends you his hourglass. Try the same flood crossing under two different laws.',
  },
  {
    title: 'The Ossuary Index',
    skill: 'Retrieval quality',
    objective: 'Use filtering and ranking to choose the evidence a model will receive.',
    minutes: 5,
    requires: [1, 2],
    description:
      'Down in the ossuary, the reader takes just two tablets. Decide which will reach its desk.',
  },
  {
    title: 'The Vigil of Ash',
    skill: 'Evaluation',
    objective: 'Build an evaluation set that includes rare conditions and cases that need review.',
    minutes: 5,
    requires: [1, 2],
    description:
      'Nineteen safe crossings have earned the ward nineteen silver marks. Spend three candles on the cases nobody tried.',
  },
  {
    title: 'The Hollow Prior',
    skill: 'Boss battle',
    objective: 'Trace a bad decision, repair its scoring rule and test that rule on new cases.',
    minutes: 10,
    requires: [3, 4, 7],
    description: 'At the last gate, the Hollow Prior has five rulings for you to hear.',
  },
  {
    title: 'The Counterfeit Sigil',
    skill: 'Cybersecurity · provenance',
    objective: 'Check where a document came from and what authority its words carry.',
    minutes: 5,
    requires: [0],
    description:
      'A borrowed signet could stamp any of the three dispatches. The signer’s register will tell you more.',
  },
  {
    title: 'The Crypt of Keys',
    skill: 'Cybersecurity · least privilege',
    objective: 'Grant the least access a tool needs and verify which actions it can take.',
    minutes: 5,
    requires: [6],
    description: 'Four keys hang beside the crypt. The bone scribe has only two jobs.',
  },
  {
    title: 'The Apprentice Mirror',
    skill: 'Training and generalization',
    objective: 'Test whether a model can generalize to fresh examples.',
    minutes: 4,
    requires: [5],
    description:
      'The apprentice’s mirror knows the entire oath book by heart. The smith wants to see it handle an oath from outside the forge.',
  },
  {
    title: 'The Split Inscription',
    skill: 'Tokens and attention',
    objective: 'Use the model’s tokenizer to measure context use.',
    minutes: 4,
    requires: [1],
    description: 'Sixteen slots in the door, and a short inscription still refuses to fit.',
  },
  {
    title: 'The Nameless Passage',
    skill: 'Embeddings and RAG',
    objective: 'Retrieve a paraphrased source and check whether it governs the case.',
    minutes: 4,
    requires: [3],
    description:
      'The pilgrim asks about a boat. Not one clerk has filed the ferry law under that word.',
  },
  {
    title: 'The Queue of Lanterns',
    skill: 'Inference infrastructure',
    objective: 'Separate queue delay from the model’s work when investigating time to first token.',
    minutes: 4,
    requires: [0],
    description:
      'Nine seconds in the waiting room. One second at the desk. A faster pen might be the wrong purchase.',
  },
  {
    title: 'The Silent Alarm',
    skill: 'Evaluation and uncertainty',
    objective: 'Measure recall when dangerous cases are rare.',
    minutes: 4,
    requires: [4],
    description:
      'A ward that never rings has a near-perfect record. The ferryman has good reason to doubt it.',
  },
  {
    title: 'The Borrowed Key',
    skill: 'Agent security',
    objective: 'Enforce tool permissions outside the model when it reads untrusted data.',
    minutes: 4,
    requires: [7],
    description:
      'While reading a ledger, the spirit encounters a command bearing the treasury’s name.',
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
export interface Encounter {
  title: string;
  actions: {
    label: string;
    moves: number[];
    submit?: boolean;
    control?: 'utility' | 'confirm';
    active?: boolean;
    disabled?: boolean;
  }[];
  lines?: string[];
  progress?: string;
  phase?: number;
  message?: string;
  guidance?: string;
  order?: number[];
  failed?: boolean;
}
export interface Lesson {
  encounter?: Encounter;
  evidence: string;
  instruction: string;
  lesson?: string;
}
export const freeLessons = [
  {
    evidence:
      '“Row.” The ferryman lifts the rope from its hook. You have the bell’s answer, but what made it say that? Three scraps of last night’s exchange are pressed into the wax.',
    instruction:
      'Rebuild the request trace. Which scrap was the traveler’s question, which rule reached the bell, and what did the bell say back?',
    lesson:
      'The traveler asked about crossing. The bell received a winter rule and answered “Row.” A request trace preserves those pieces separately. It lets you see how a perfectly readable answer came from the wrong evidence.',
    answer: 1,
  },
  {
    evidence:
      'The pilgrim wrings lake water from her sleeve. Beside her is a heap of slips from the abbey, and enough clean wax for twelve words.',
    instruction: 'Which slips tell the bell whether she can cross in this flood?',
    lesson:
      'You kept the water level and the rule that applies to it. Losing either one would leave the bell guessing. That is the practical limit of a context window. Here you counted words. A real model counts tokens, which can be shorter than a word.',
    answer: 2,
  },
  {
    evidence:
      '“Same tide. Same boat. Watch the rope,” says the ferryman. He sets an hourglass on the rail and opens the winter ledger.',
    instruction:
      'At flood tide, predict what the ferry will do under each ledger. Turn the hourglass back by switching books between trials.',
    lesson:
      'Under the winter rule the ferryman rowed. Under the current flood rule he stayed moored. You held the conditions steady, so the change in this trial came from the retrieved source. That is how to test a retrieval change without confusing it with a change in the question.',
    answer: 0,
  },
  {
    evidence:
      'Three dispatches lie under the same black ribbon. One claims the power to overturn the keeper’s vows. The wax looks convincing on all three.',
    instruction:
      'Read the dispatches against the register. Which one should the keeper quarantine?',
    lesson:
      'The grandest writ carried a copied crest and an unverifiable signature. Checking provenance helped you spot the forgery. Even a verified dispatch is evidence from its signer. Reading it does not give it permission to change the keeper’s orders.',
    answer: 3,
  },
] as const;
export const guestSolutions = [[1, 2, 0], [0, 2], [0, 1], [1]];
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (result.length > 1 && result.every((value, i) => value === items[i]))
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
  'Train a model, detect leakage and test what generalizes.',
  'Follow a token through attention, context and decoding.',
  'Build an evidence trail from retrieval to a grounded answer.',
  'Read serving traces and balance latency, capacity and cost.',
  'Judge reliability with metrics, test design and uncertainty.',
  'Set trust boundaries and control what an AI agent can do.',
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
