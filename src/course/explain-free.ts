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

export const freeExplanations: Record<number, Explain> = {
  0: {
    question: 'The bell said “Row” in a flood. Why did changing the rule fix it?',
    choices: [
      {
        text: 'The bell followed a winter rule. It needed the summer rule for this crossing.',
      },
      {
        text: 'The bell guessed each time. It happened to get both tests right by chance.',
        contrast:
          'It gave the same answer every time. It was consistent, just reading the wrong source.',
      },
      {
        text: 'The bell needed a stricter tone. A firmer command made it obey.',
        contrast: 'How the order was worded never changed. Only the rule it read did.',
      },
    ],
    principle:
      'An AI can follow the wrong source perfectly. Check what it read before changing how it answers.',
  },
  1: {
    question: 'Why leave the earlier crossing off the wax tablet?',
    choices: [
      {
        text: 'It was true but older news, so the crew might mix it up with today’s crossing and decide badly.',
        contrast:
          'It was not misleading. The problem was that it used space without helping today’s decision.',
      },
      {
        text: 'Space was limited. The crew needed the current water level and a rule for that tide.',
      },
      {
        text: 'The crew can read only one slip before each decision, so the second one has to wait.',
        contrast:
          'Both slips reached the crew together. The limit was how much would fit on the tablet.',
      },
    ],
    principle: 'A context window has a fixed size. Fill it with what the next decision needs.',
  },
  2: {
    question: 'Why did the ferryman need a different report at each tide?',
    choices: [
      {
        text: 'The ferryman needed the most recent report. The date at the top told him which one to follow.',
        contrast:
          'At rising tide the right report was already first. What mattered was whether it applied, not only its date.',
      },
      {
        text: 'Some writers were lying about the tide, so you found the liars and blocked their reports for good.',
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
        text: 'With fewer tablets to check, the archive had more time to read each one carefully before it answered.',
        contrast: 'Speed was never the issue. The order decided what got read and believed.',
      },
      {
        text: 'The flood made the older tablets unreliable. Keeping the newest records was the safest way to choose.',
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
        text: 'Each extra night gave the gate another chance to improve its score before you finished testing.',
        contrast: 'The score could go down. The point was to find failures, not raise the number.',
      },
      {
        text: 'A good score on ordinary nights meant the watch had already learned everything it needed for those nights.',
        contrast: 'Common nights mattered too. Rare cases were tested because averages hide them.',
      },
    ],
    principle: 'Evaluate where mistakes are costly or rare, not only where cases are common.',
  },
  5: {
    question: 'Why did you need two different checks to stop the Prior?',
    choices: [
      {
        text: 'If a visitor slipped past the first check, repeating it at the second gate would catch the mistake.',
        contrast:
          'Two checks that test the same thing add little. They needed to catch different tricks.',
      },
      { text: 'Each check covered a weakness the other missed, so a disguise had to fool both.' },
      {
        text: 'You needed to see the hound and the scribe pass both checks. Those two successes proved the gate worked.',
        contrast:
          'The checks also had to stop the child and the Prior. Each could fool one of them.',
      },
    ],
    principle: 'Layered checks work when each one catches what the others miss.',
  },
  6: {
    question: 'The crew clerk’s seal was genuine. Why did you still refuse the treasury order?',
    choices: [
      {
        text: 'The clerk’s seal was old enough to have expired, so it no longer counted.',
        contrast: 'The seal was valid. The clerk simply had no power over the treasury.',
      },
      { text: 'A real seal proves who sent it, not that they may give that order.' },
      {
        text: 'The treasury was closed to requests by letter. Even the treasurer would have had to come in person.',
        contrast:
          'A letter from the treasurer would have worked. The clerk lacked permission to open the treasury.',
      },
    ],
    principle: 'Checking identity and checking permission are two separate steps.',
  },
  7: {
    question: 'Why did you give the scribe only the keys its errand needed?',
    choices: [
      {
        text: 'Fewer keys on the ring make the scribe faster, since it has less to search through on each errand.',
        contrast: 'Speed was not the reason. Extra keys meant extra harm if something went wrong.',
      },
      {
        text: 'The scribe was known to be dishonest, so you kept the important keys away from it on purpose.',
        contrast:
          'Nothing said it was dishonest. Least privilege limits damage even from honest mistakes.',
      },
      {
        text: 'Every extra key is something that can go wrong, so a tool should hold only what its job requires.',
      },
    ],
    principle: 'Giving a tool just the permissions its job requires is called least privilege.',
  },
};
