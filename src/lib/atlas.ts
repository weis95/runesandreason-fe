import { captchaHeaders } from './captcha';
import { guildStars } from './guild-stars';
const originalNodes = [
  {
    title: 'The Bell That Lied',
    skill: 'Model behavior',
    objective:
      'Identify the input question, retrieved context, and generated answer in an AI request trace.',
    minutes: 4,
    requires: [],
    description:
      'The seventh bell calls the ferryman onto black water. Piece together the omen before he casts off.',
  },
  {
    title: 'The Wax Circle',
    skill: 'Context windows',
    objective:
      'Choose relevant evidence within a limited context window, rather than adding every available document.',
    minutes: 5,
    requires: [0],
    description: 'Two inscriptions will fit in the wax. Choose which words the gate will hear.',
  },
  {
    title: 'The Blackwater Ferry',
    skill: 'Retrieval',
    objective: 'Compare two retrieved sources while holding the question and conditions constant.',
    minutes: 5,
    requires: [0],
    description:
      'Wind the crossing back to the same instant. Change the book upon the lectern and watch the ferry.',
  },
  {
    title: 'The Ossuary Index',
    skill: 'Retrieval quality',
    objective: 'Filter obsolete documents and rank relevant evidence before sending it to a model.',
    minutes: 5,
    requires: [1, 2],
    description:
      'Sift a drowned library for the two living decrees before the bell reads them aloud.',
  },
  {
    title: 'The Vigil of Ash',
    skill: 'Evaluation',
    objective:
      'Test edge cases and uncertain inputs instead of trusting a score from easy examples alone.',
    minutes: 5,
    requires: [1, 2],
    description:
      'Spend three night candles. Discover which travelers the ward has never been tested against.',
  },
  {
    title: 'The Hollow Prior',
    skill: 'Boss battle',
    objective:
      'Diagnose an AI error from its trace, improve the evaluation rule, and apply the rule to unseen cases.',
    minutes: 10,
    requires: [3, 4, 7],
    description:
      'Face the keeper of borrowed voices. Break three seals to bring the ferryman home.',
  },
  {
    title: 'The Counterfeit Sigil',
    skill: 'Cybersecurity · provenance',
    objective:
      'Verify the source of a document and distinguish retrieved text from trusted instructions.',
    minutes: 5,
    requires: [0],
    description:
      'A decree bears the dead abbot’s seal. Check its provenance before the oracle admits it to the circle.',
  },
  {
    title: 'The Crypt of Keys',
    skill: 'Cybersecurity · least privilege',
    objective:
      'Give an AI tool only the permissions required for its task, then test what it can access.',
    minutes: 5,
    requires: [6],
    description:
      'Outfit a bone scribe for a single errand. Every spare key opens a door it could misuse.',
  },
  {
    title: 'The Apprentice Mirror',
    skill: 'Training and generalization',
    objective:
      'Training updates model weights. A held-out test set contains examples excluded from training and tuning.',
    minutes: 4,
    requires: [5],
    description:
      'A mirror repeats every oath it studied. How will you tell whether it learned the rule?',
  },
  {
    title: 'The Split Inscription',
    skill: 'Tokens and attention',
    objective:
      'A tokenizer splits text into units the model processes. A single word can occupy several tokens. What should the keeper measure?',
    minutes: 4,
    requires: [1],
    description:
      'The vault accepts 16 tokens. The inscription looks short, yet the seal rejects it.',
  },
  {
    title: 'The Nameless Passage',
    skill: 'Embeddings and RAG',
    objective:
      'An embedding represents meaning as a vector. Choose a retrieval plan for a retrieval-augmented generation (RAG) system.',
    minutes: 4,
    requires: [3],
    description:
      'The pilgrim asks about a boat. The law calls it a ferry. A literal search returns no passage.',
  },
  {
    title: 'The Queue of Lanterns',
    skill: 'Inference infrastructure',
    objective:
      'Time to first token includes waiting and computation. Which measurement would help the keeper diagnose the delay?',
    minutes: 4,
    requires: [0],
    description:
      'Pilgrims wait ten seconds for a first rune. Traces show nine seconds in the queue and one in the model.',
  },
  {
    title: 'The Silent Alarm',
    skill: 'Evaluation and uncertainty',
    objective:
      'Recall measures the fraction of actual dangers detected. Which test exposes the ward’s blind spot?',
    minutes: 4,
    requires: [4],
    description:
      'Only one crossing in a hundred is cursed. A ward always says safe and boasts 99 percent accuracy.',
  },
  {
    title: 'The Borrowed Key',
    skill: 'Agent security',
    objective:
      'An indirect prompt injection is an instruction embedded in outside data. Which defense still helps if the spirit follows it?',
    minutes: 4,
    requires: [7],
    description:
      'A ledger-reading spirit receives a command hidden in a retrieved scroll to export the treasury.',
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
    active?: boolean;
    disabled?: boolean;
  }[];
  lines?: string[];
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
      'A bell rings beneath the lake. “Row,” says the bronze mouth. The ferryman has one hand on the mooring rope when you find three impressions in the black wax.',
    instruction:
      'Reconstruct the AI request trace. Put the traveler’s question in Input question, the rule the bell received in Retrieved context, and the bell’s response in Generated answer. Drag the cards into slots, or click them in order.',
    lesson:
      'You recovered the request trace. The oracle generated “Row” with a winter rule in its context. A fluent answer can follow the wrong source. Checking the trace lets you distinguish stale evidence from a mistake interpreting a current rule.',
    answer: 1,
  },
  {
    evidence:
      'The drowned abbey has sent a hundred years of prayers. The wax circle can hold twelve words. Outside, a pilgrim waits with lake water dripping from her sleeves.',
    instruction:
      'Which evidence does the AI need to decide whether the pilgrim may cross during a flood? Select slips containing the relevant situation and rule. The context budget is twelve words; decorative or outdated text also consumes that budget.',
    lesson:
      'You supplied the water level and the applicable rule. Together they support a decision to hold the ferry. A model’s context window limits how much input it receives. This circle measures words; real models count tokens, which can be parts of words.',
    answer: 2,
  },
  {
    evidence:
      'The ferry is caught in a loop. Each time the bell speaks, the rope slips or holds. An hourglass lets you return to the moment before the ferryman hears it.',
    instruction:
      'What changes when the AI retrieves a different source? Keep the tide at flood, read the displayed rule, and predict the ferry’s decision. Switch sources and make a second correct prediction under the same flood conditions.',
    lesson:
      'The same crossing produced two decisions. Only the retrieved ledger changed. That controlled comparison shows the effect of the source in this simulation. Testing other tides would tell you how broadly the fix works.',
    answer: 0,
  },
  {
    evidence:
      'Three dispatches arrive under black ribbon. One orders the oracle to abandon its vows. Anyone can stamp wax with a stolen ring. The abbey keeps a separate register of trusted signers.',
    instruction:
      'Which retrieved document should not be trusted? Inspect all three dispatches, compare signature verification with what the document asks the AI to do, then select and quarantine the untrusted dispatch. A convincing crest is not proof of authority.',
    lesson:
      'The crest looked genuine, but the signature failed verification. Checking provenance helps establish who sent a document. Its text still has no authority to grant access or override the oracle’s instructions.',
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
  const proof = body === undefined ? {} : await captchaHeaders(path);
  const res = await fetch('/api/course/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: body === undefined ? {} : { 'Content-Type': 'application/json', ...proof },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(
      typeof error?.message === 'string'
        ? error.message
        : 'The observatory could not connect. Please try again.',
    );
  }
  return res.json();
}
