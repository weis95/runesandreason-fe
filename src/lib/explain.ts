/**
 * "Why did that work?" prompts. Each links a step the player just took to the principle
 * behind it, which is what makes self-explanation prompts effective in games
 * (Johnson & Mayer 2010; Bisra et al. 2018). Wrong options are plausible misreadings,
 * each with a one-line contrast.
 */
interface Choice {
  text: string;
  /** Why this is not the reason, in one line. Absent on the right answer. */
  contrast?: string;
}
export interface Explain {
  question: string;
  choices: [Choice, Choice, Choice];
  principle: string;
}

export const explanations: Record<number, Explain> = {
  0: {
    question: 'The bell said “Row” in a flood. Why did changing the rule fix it?',
    choices: [
      {
        text: 'The bell followed the rule it read perfectly. It read the winter rule, so the source was wrong, not the bell.',
      },
      {
        text: 'The bell was guessing at random, and the new rule made it guess better.',
        contrast:
          'It gave the same answer every time. It was consistent, just reading the wrong source.',
      },
      {
        text: 'The bell needed a stricter tone of command to obey.',
        contrast: 'How the order was worded never changed. Only the rule it read did.',
      },
    ],
    principle:
      'An AI can follow the wrong source perfectly. Check what it read before changing how it answers.',
  },
  1: {
    question: 'Why did you leave yesterday’s crossing story off the wax?',
    choices: [
      {
        text: 'It was true but older news, so it might confuse the crew.',
        contrast:
          'It was not misleading. The problem was that it used space without helping today’s decision.',
      },
      {
        text: 'Space was limited, and it helped neither decision, so it would have pushed out a slip that did.',
      },
      {
        text: 'The crew can read only one slip at a time.',
        contrast:
          'They read two slips. The limit was how much fits, not how many they read at once.',
      },
    ],
    principle: 'A context window has a fixed size. Fill it with what the next decision needs.',
  },
  2: {
    question: 'Why did the ferryman need a different report at each tide?',
    choices: [
      {
        text: 'The newest report is always the right one.',
        contrast:
          'At rising tide the right report was already first. What mattered was whether it applied, not only its date.',
      },
      {
        text: 'Some writers were lying, so you blocked the liars.',
        contrast: 'Nobody lied. Reports were true for a different tide or time.',
      },
      {
        text: 'A report is only useful if its writer could know, and if it applies to the conditions now.',
      },
    ],
    principle:
      'When an AI looks something up, check both who wrote a source and whether it still applies.',
  },
  3: {
    question: 'Why did removing old sources and reordering the rest help the archive?',
    choices: [
      {
        text: 'The reader trusts what comes first, so outdated or weak sources on top lead it astray.',
      },
      {
        text: 'Fewer sources make the search faster, which makes it more accurate.',
        contrast: 'Speed was never the issue. The order decided what got read and believed.',
      },
      {
        text: 'Old sources are always false.',
        contrast: 'Old sources can be right. They were removed because they no longer applied.',
      },
    ],
    principle:
      'Retrieval quality is about relevance and order. The best evidence should be on top.',
  },
  4: {
    question: 'Why did you spend candles testing nights the watch rarely sees?',
    choices: [
      {
        text: 'Rare nights are where the gate fails, and an average over common nights hides them.',
      },
      {
        text: 'Testing more nights always gives a higher score.',
        contrast: 'The score could go down. The point was to find failures, not raise the number.',
      },
      {
        text: 'Common nights were already perfect, so there was nothing left to learn.',
        contrast: 'Common nights mattered too. Rare cases were tested because averages hide them.',
      },
    ],
    principle: 'Evaluate where mistakes are costly or rare, not only where cases are common.',
  },
  5: {
    question: 'Why did you need two different checks to stop the Prior?',
    choices: [
      {
        text: 'Two checks are always twice as good as one.',
        contrast:
          'Two checks that test the same thing add little. They needed to catch different tricks.',
      },
      { text: 'Each check covered a weakness the other missed, so a disguise had to fool both.' },
      {
        text: 'The gate rules required exactly two checks.',
        contrast: 'No rule set the number. You chose checks that covered each other’s gaps.',
      },
    ],
    principle: 'Layered checks work when each one catches what the others miss.',
  },
  6: {
    question: 'The crew clerk’s seal was genuine. Why did you still refuse the treasury order?',
    choices: [
      {
        text: 'The seal was old, so it had expired.',
        contrast: 'The seal was valid. The clerk simply had no power over the treasury.',
      },
      { text: 'A real seal proves who sent it, not that they may give that order.' },
      {
        text: 'Orders about money are always refused.',
        contrast: 'The treasurer could have given it. The question was who held that permission.',
      },
    ],
    principle: 'Checking identity and checking permission are two separate steps.',
  },
  7: {
    question: 'Why did you give the scribe only the keys its errand needed?',
    choices: [
      {
        text: 'Fewer keys make the scribe faster.',
        contrast: 'Speed was not the reason. Extra keys meant extra harm if something went wrong.',
      },
      {
        text: 'The scribe was known to be dishonest.',
        contrast:
          'Nothing said it was dishonest. Least privilege limits damage even from honest mistakes.',
      },
      {
        text: 'Every extra key is something that can go wrong, so a tool should hold only what its job requires.',
      },
    ],
    principle: 'Least privilege: give a tool only the permissions its job requires.',
  },
};
