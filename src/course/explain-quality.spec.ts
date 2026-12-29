import { expect, it } from 'vitest';
import { explanations } from './explain-content.js';

const words = (s: string) => s.trim().split(/\s+/).length;

it('never lets the right reason give itself away by being much the longest', () => {
  const giveaways = Object.entries(explanations).flatMap(([id, e]) => {
    const right = e.choices.find((c) => !c.contrast)!;
    const longestWrong = Math.max(...e.choices.filter((c) => c.contrast).map((c) => words(c.text)));
    return words(right.text) > longestWrong * 1.25 ? [id] : [];
  });
  expect(giveaways).toEqual([]);
});

it('uses plain punctuation that matches the rest of the game', () => {
  for (const [id, e] of Object.entries(explanations)) {
    const text = [
      e.question,
      e.principle,
      ...e.choices.flatMap((c) => [c.text, c.contrast ?? '']),
    ].join(' ');
    // cspell:disable-next-line -- Intentionally testing non-US spellings.
    expect(text, 'quest ' + id).not.toMatch(/—|--|\bcolour|summarise|recognise/);
  }
});
