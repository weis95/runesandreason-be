import { createHash } from 'node:crypto';

// Keep a triple in a stable order between showing it and grading the selected position.
export function choiceOrder(seed: string) {
  const h = createHash('sha256').update(seed).digest();
  const shown = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = h[i] % (i + 1);
    [shown[i], shown[j]] = [shown[j], shown[i]];
  }
  return shown;
}
