import { freeExplanations, type Explain } from './explain-free.js';
import { partA } from './explain-part-a.js';
import { partB } from './explain-part-b.js';
import { partC } from './explain-part-c.js';

/**
 * Every quest's "Why did that work?" prompt: the free Atlas, then the guild constellations
 * (Ember Forge and Whisper Vault; Echo Library and Iron Spire; Ash Tribunal and Obsidian Watch).
 */
export const explanations: Record<number, Explain> = {
  ...freeExplanations,
  ...partA,
  ...partB,
  ...partC,
};
