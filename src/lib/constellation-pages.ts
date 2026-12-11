import { constellations } from './atlas';
const samples = [
  {
    question: 'On a winter night, the bell recites the summer law. What would you check first?',
    options: ['The retrieved rule', 'The voice of the bell'],
    answer: 0,
    hint: 'The voice repeats exactly what it was given. Which part of the trace brought a summer rule into a winter decision?',
    explanation:
      'Retrieval supplied evidence for the wrong season. Check the source before changing how the oracle speaks.',
  },
  {
    question:
      'Two scribes describe the same voyage in different words. Where should their accounts go when testing a model on unseen voyages?',
    options: ['One in each pile', 'Together in one pile'],
    answer: 1,
    hint: 'Different wording can hide the same event. If the oracle saw that voyage during training, would the other account really test a new voyage?',
    explanation:
      'Grouping by voyage prevents the model from recognizing a training example in the test set.',
  },
  {
    question:
      'A scroll has room for eight tokens. The law takes five and the witness takes three. Will a two-token hymn fit as well?',
    options: ['Yes', 'No'],
    answer: 1,
    hint: 'Count the spaces left after the law and the witness. The hymn needs two empty spaces.',
    explanation:
      'The law and witness use all eight tokens. Token budgets count the encoded material.',
  },
  {
    question:
      'The first tablet promises passage. The second begins “except in flood.” What should a retrieved passage preserve?',
    options: ['The rule and its exception', 'The first tablet alone'],
    answer: 0,
    hint: 'Read the first tablet by itself on a flood day. What would the ferryman do without the next tablet?',
    explanation: 'A chunk boundary can separate a claim from the condition that changes it.',
  },
  {
    question:
      'A petition sits in a queue for nine seconds, then its reply streams quickly. Where should the keeper measure delay first?',
    options: ['Between output tokens', 'Before the worker starts'],
    answer: 1,
    hint: 'The nine silent seconds pass before a single token appears. Which part of the journey has already happened when streaming begins?',
    explanation:
      'Queue time contributes to the delay before the first token. Faster decoding primarily affects later tokens.',
  },
  {
    question:
      'A bell stays silent on every crossing. Out of ten confirmed curses, how many did it detect?',
    options: ['Ten', 'Zero'],
    answer: 1,
    hint: 'Picture one cursed crossing. The bell stayed silent. Now count how many of the ten crossings raised an alarm.',
    explanation:
      'Recall measures the share of real curses detected. A quiet bell can appear accurate when curses are rare.',
  },
  {
    question: 'A scribe must read one tide table. Which grant covers the errand?',
    options: ['Read that table', 'Edit every ledger'],
    answer: 0,
    hint: 'Name the single ledger and the action the errand requires. Which permission would also allow the scribe to change unrelated records?',
    explanation: 'Least privilege ties an allowed operation to the particular resource it needs.',
  },
];
export const constellationPages = constellations.map((chart, i) => ({
  chart,
  slug: chart.title.toLowerCase().replace(/^the /, '').replaceAll(' ', '-'),
  sample: samples[i],
}));
