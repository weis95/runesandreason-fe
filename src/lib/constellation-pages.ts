import { constellations } from './atlas';
const samples = [
  {
    question:
      'There’s ice on the rope. The bell faithfully reads the summer rule it was handed. Where did this ruling first go wrong?',
    options: ['At the shelf where the rule was chosen', 'At the bell mouth that read it aloud'],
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
      'Keep both accounts on the same side of the split',
    ],
    answer: 1,
    hint: 'Think of what the mirror might recall about the wreck even if the second captain uses different words.',
    explanation:
      'The voyage is the unit you want to test. Keeping its accounts together prevents a renamed or retold training case from slipping into the exam.',
  },
  {
    question:
      'Eight token slots remain. The ferry law takes five and the witness takes three. Is there room for a two-token prayer?',
    options: ['Keep the prayer on the scroll', 'Leave the prayer on the shelf'],
    answer: 1,
    hint: 'Put the law and the witness in first. How many of the eight slots are still empty?',
    explanation:
      'Five plus three fills the window. Even a very short prayer would displace evidence the judge needs.',
  },
  {
    question:
      'A law starts “Cross at dawn.” The next tablet begins “except in flood.” What must a reader receive to settle a dawn crossing after heavy rain?',
    options: ['The opening rule with its exception', 'Just the sentence that mentions dawn'],
    answer: 0,
    hint: 'Imagine how the ruling changes when the ferryman turns the second tablet over.',
    explanation:
      'The exception changes the action. Keeping it with the rule prevents a chunk boundary from changing the apparent meaning of the law.',
  },
  {
    question:
      'A pilgrim waits nine silent seconds for a desk. Once seated, she hears the whole answer at a brisk pace. Where would you take a timing first?',
    options: ['Between the words she hears', 'From arrival until a worker takes her petition'],
    answer: 1,
    hint: 'Separate the time she spends standing in line from the time she spends at the desk.',
    explanation:
      'The delay is already there when the worker begins. Measuring the queue helps explain time to first token on this visit.',
  },
  {
    question:
      'Ten cursed travelers crossed last night. The bell never rang. How many of the curses can the watch credit it with finding?',
    options: ['All ten recorded by the morning watch', 'None of the ten'],
    answer: 1,
    hint: 'A morning discovery tells you a curse was real. Did the bell itself signal any of them?',
    explanation:
      'Recall counts the actual curses the bell detected. Here it caught zero out of ten, however many safe travelers passed in silence.',
  },
  {
    question:
      'The tide clerk sends a scribe for one reading from the east pier. Which key should come off the hook?',
    options: [
      'Read access to the east pier’s tide table',
      'Read and write access to every harbor ledger',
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
