import { constellations } from './atlas';
const samples = [
  {
    question:
      'The pilgrim asked about a winter crossing. The clerk recorded “winter”, the shelf returned the summer law, and the bell repeated it exactly. Where did the trace first go wrong?',
    options: [
      'At the shelf where the rule was chosen',
      'At the bell that read it aloud',
      'At the desk where the clerk recorded the question',
    ],
    answer: 0,
    hint: 'The bell repeated its page word for word. Which earlier step put that page in its hands?',
    explanation:
      'The wrong season entered the trace during retrieval. Giving the bell a clearer voice would still leave it reading summer law.',
  },
  {
    question:
      'Two captains describe the same wreck. You want to know whether a model can recognize danger on a voyage it has never studied. How do you file their reports?',
    options: [
      'Train on one account and test on the other',
      'Train on both and test on a summary of the same wreck',
      'Keep both accounts on the same side of the split',
    ],
    answer: 2,
    hint: 'Think of what the mirror might recall about the wreck even if the second captain uses different words.',
    explanation:
      'The voyage is the unit you want to test. Keeping its accounts together prevents a renamed or retold training case from slipping into the exam.',
  },
  {
    question:
      'Ten token slots remain. The ferry law needs five, the witness needs three and the judge needs two for a reply. How many slots can a prayer use without cutting any of them?',
    options: ['Two slots', 'No slots', 'Five slots'],
    answer: 1,
    hint: 'The reply comes out of the same allowance. How many slots does the judge need to keep free?',
    explanation:
      'The law and witness use eight slots. The reply needs the last two. Even one extra token would force the judge to cut something.',
  },
  {
    question:
      'A law starts “Cross at dawn.” The next tablet begins “except in flood.” What must a reader receive to settle a dawn crossing during a flood?',
    options: [
      'The opening rule with its exception',
      'Just the sentence that mentions dawn',
      'Only the witness’s report of high water',
    ],
    answer: 0,
    hint: 'Imagine how the ruling changes when the ferryman turns the second tablet over.',
    explanation:
      'The exception changes the action. Keeping it with the rule prevents a chunk boundary from changing the apparent meaning of the law.',
  },
  {
    question:
      'A pilgrim waits nine silent seconds for a desk. Once seated, she hears the whole answer at a brisk pace. Where would you take a timing first?',
    options: [
      'Between the words she hears',
      'From the first word to the last',
      'From arrival until a worker takes her petition',
    ],
    answer: 2,
    hint: 'Separate the time she spends standing in line from the time she spends at the desk.',
    explanation:
      'The delay is already there when the worker begins. Measuring the queue helps explain time to first token on this visit.',
  },
  {
    question:
      'By dawn the watch had confirmed ten curses. The bell raised eight alarms, two of them for safe travelers. How many of the ten curses did it catch?',
    options: ['Eight', 'Six', 'Four'],
    answer: 1,
    hint: 'Start with the alarms. Which of them were false alarms?',
    explanation:
      'Six of eight alarms were real. The bell caught six of the ten curses, so its recall was 60%.',
  },
  {
    question:
      'The tide clerk sends a scribe for one reading from the east pier. Which key grants only the access the scribe needs?',
    options: [
      'Read access to the east pier’s tide table',
      'Read access to every pier’s tide table',
      'Read and write access to the east pier’s tide table',
    ],
    answer: 0,
    hint: 'Name the one record the errand needs, then the one action the scribe must take there.',
    explanation:
      'Read access at the east pier covers the errand. Least privilege leaves the other harbors and all writing keys outside the grant.',
  },
];
export const constellationPages = constellations.map((chart, i) => ({
  chart,
  slug: chart.title.toLowerCase().replace(/^the /, '').replaceAll(' ', '-'),
  sample: samples[i],
}));
