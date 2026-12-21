// The previous strike carries into the next beat. Four pulses cancel.
export type Chimes = { device: 'chimes'; slots: 4; echo: number; call: number[] };
export function ring(echo: number, moves: number[]) {
  return moves.map((hammer, i) => ((i ? moves[i - 1] : echo) + hammer) % 4);
}
