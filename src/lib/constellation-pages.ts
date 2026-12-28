import { constellations } from './atlas';

const samples = [
  {
    question:
      'A traveler asks about crossing in winter. The clerk writes down “winter”. The archive sends the summer rule and the bell reads it aloud. Where did the first mistake happen?',
    options: [
      'The archive chose a rule',
      'The bell read the rule aloud',
      'The clerk wrote down the question',
    ],
    answer: 0,
    feedback: [
      '',
      'The bell read exactly what it received.',
      'The clerk recorded the right season.',
    ],
    hint: 'Follow the word “winter” through the three steps. Where does it first turn into “summer”?',
    explanation:
      'The archive chose the wrong season’s rule. This step is called retrieval. If you give the bell the winter rule, it can read the right answer without changing how it speaks.',
  },
  {
    question:
      'Two captains describe the same wreck. You want to test whether a model can recognize danger on a voyage it has never studied. What should you do with their reports?',
    options: [
      'Use one report for practice and the other for the test',
      'Practice with both reports and test on a summary of that wreck',
      'Keep both reports for practice and test on a different voyage',
    ],
    answer: 2,
    feedback: [
      'The second captain describes events the model has already studied.',
      'A summary still includes clues from the same wreck.',
      '',
    ],
    hint: 'Which choice gives the model a genuinely new event to think about?',
    explanation:
      'Use a different voyage for the test. Even a completely new description of the same wreck could reward the model for remembering what happened. Keeping both reports together makes the test fairer.',
  },
  {
    question:
      'The judge has ten spaces for a question and its reply. The law takes five spaces, a witness statement takes three and the reply needs two. How much room is left for a greeting?',
    options: ['Two spaces', 'No space', 'Five spaces'],
    answer: 1,
    feedback: [
      'That leaves room for the greeting only if you forget the reply.',
      '',
      'The law takes five spaces by itself. The witness and the reply need room too.',
    ],
    hint: 'Add the spaces for all three parts before subtracting from ten.',
    explanation:
      'Five plus three plus two uses all ten spaces. A greeting would force something else out. An AI has a similar limit called a context window, measured in pieces of text called tokens.',
  },
  {
    question:
      'One tablet says “Cross at dawn”. The next continues “except in flood”. The river is flooding at dawn. What does the reader need to see to decide whether to cross?',
    options: [
      'The rule and the exception together',
      'Only the sentence about dawn',
      'Only the witness’s report of high water',
    ],
    answer: 0,
    feedback: [
      '',
      'That sentence alone would send the boat into a flood.',
      'The report tells you how high the water is. It leaves out the law.',
    ],
    hint: 'Which part tells the crew what to do on an ordinary morning? Which part changes that decision today?',
    explanation:
      'The crew should wait. The flood exception changes the dawn rule. When a search splits a document into short passages, it needs to keep these lines together or give the reader both passages.',
  },
  {
    question:
      'A traveler waits nine seconds before a clerk is free. The clerk then answers quickly. Which part of the trip should you measure first to explain the delay?',
    options: [
      'The gap between words in the answer',
      'The time from the first word to the last',
      'The time from joining the line to reaching the desk',
    ],
    answer: 2,
    feedback: [
      'That tells you how fast the clerk speaks.',
      'That measures how long the answer takes once it starts.',
      '',
    ],
    hint: 'When did the traveler spend nine seconds waiting?',
    explanation:
      'The queue accounts for the nine-second wait. Even a clerk who speaks twice as fast would leave that wait unchanged. For an AI, time spent in the queue is part of the delay before the first word appears.',
  },
  {
    question:
      'The watch found ten real curses. The bell rang eight times, twice for travelers who were safe. How many of the ten curses did the bell catch?',
    options: ['Eight curses', 'Six curses', 'Four curses'],
    answer: 1,
    feedback: [
      'Eight counts every alarm, even the ones that were wrong.',
      '',
      'Four is the number of curses the bell missed.',
    ],
    hint: 'Start with the eight alarms. Take away the ones that rang for safe travelers.',
    explanation:
      'Eight alarms minus two false alarms leaves six real curses caught. The bell found six out of ten, or 60%. This share of the real dangers it found is called recall.',
  },
  {
    question:
      'The clerk asks a scribe to read the tide at the east pier. Which key lets the scribe finish that job without giving it any extra powers?',
    options: [
      'Read the east pier’s tide table',
      'Read every pier’s tide table',
      'Read and change the east pier’s tide table',
    ],
    answer: 0,
    feedback: [
      '',
      'The scribe could also read records from piers outside the assignment.',
      'That key would let the scribe change the water level in the record.',
    ],
    hint: 'Check the place and the action separately. What is the smallest permission that covers both?',
    explanation:
      'The scribe needs one action, reading, at one place, the east pier. Granting just enough access for the job is known as least privilege. If a later message asks the scribe to change the record, the lock will refuse.',
  },
];
export const constellationPages = constellations.map((chart, i) => ({
  chart,
  slug: chart.title.toLowerCase().replace(/^the /, '').replaceAll(' ', '-'),
  sample: samples[i],
}));
