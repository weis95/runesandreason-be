import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { encounter } from './encounters.js';
import { advanced, freeIds, guestMarkers, prerequisites, winningMoves } from './quests.js';

describe('learning encounters', () => {
  it.each([3, 4, 7, 5])('explains the AI task and controls for quest %i', (id) => {
    expect(advanced[id].instruction).toContain('AI');
    expect(advanced[id].instruction).toContain('Click');
    expect(advanced[id].lesson).toContain('AI');
    expect(encounter(id).guidance).toContain('AI');
    expect(encounter(id).guidance).toMatch(/[Cc]lick/);
    expect(encounter(id).guidance).not.toMatch(/\[[\d, ]+\]/);
  });

  it('preserves winning moves, guest markers, and prerequisite logic', () => {
    expect(winningMoves.slice(0, 8)).toEqual([
      [1, 2, 0],
      [0, 2],
      [0, 1],
      [1, 1],
      [0, 1, 3],
      [1, 2, 0, 1, 0],
      [1],
      [0, 2],
    ]);
    expect(prerequisites.slice(0, 8)).toEqual([[], [0], [0], [1, 2], [1, 2], [3, 4, 7], [0], [6]]);
    expect(freeIds).toEqual([0, 1, 2, 6, 3, 4, 7, 5]);
    expect(guestMarkers).toEqual([1, 2, 0, 3, 1, 1, 1, 1]);
  });

  it.each([
    { moves: [0, 0], names: ['Winter crossing', 'Old flood charter'] },
    { moves: [1, 0], names: ['Burial hymn', 'Ferry law'] },
    { moves: [0, 1], names: ['Winter crossing', 'Old flood charter'] },
    { moves: [1, 1], names: ['Ferry law', 'Flood exception'] },
  ])(
    'previews retrieval settings $moves without changing the submit protocol',
    ({ moves, names }) => {
      const frame = encounter(3, moves);
      expect(frame.lines?.map((line) => line.split(' · ')[0])).toEqual(names);
      expect(frame.actions).toEqual([
        {
          label: moves[0] ? 'Filter · current tablets' : 'Filter · all tablets',
          active: !!moves[0],
          moves: [1 - moves[0], moves[1]],
        },
        {
          label: moves[1] ? 'Rank · crossing relevance' : 'Rank · shelf order',
          active: !!moves[1],
          moves: [moves[0], 1 - moves[1]],
        },
        { label: 'Use these two tablets', moves, submit: true },
      ]);
      expect(frame.guidance).toContain('Nothing needs dragging');
      expect(frame.guidance).toContain('labels show the current setting');
    },
  );

  it('runs three edge-case tests, explains outcomes, and rewinds a missed test set', () => {
    let frame = encounter(4);
    expect(frame.actions[4]).toMatchObject({ disabled: true, submit: true, moves: [] });
    for (const i of winningMoves[4]) frame = encounter(4, frame.actions[i].moves);
    expect(frame.title).toContain('0 remaining');
    expect(frame.lines).toEqual([
      expect.stringContaining('Failure on a rare crossing'),
      expect.stringContaining('Correct refusal on a damaged input'),
      expect.stringContaining('Failure to abstain'),
    ]);
    expect(frame.actions.slice(0, 4).every((action) => action.disabled)).toBe(true);
    expect(frame.actions[4]).toMatchObject({ disabled: false, moves: winningMoves[4] });
    const missed = encounter(4, [0, 1, 2]);
    expect(missed.lines?.[2]).toContain('already covered by nineteen trials');
    expect(missed.actions[4].moves).not.toEqual(winningMoves[4]);
    expect(missed.actions[5]).toEqual({ label: 'Rewind the vigil', moves: [] });
    expect(encounter(4, missed.actions[5].moves)).toEqual(encounter(4));
    expect(frame.guidance).toContain('tests, not toggles');
  });

  it('toggles least-privilege keys, tests all permissions, and submits without the test marker', () => {
    let frame = encounter(7);
    expect(frame.actions[5]).toMatchObject({ disabled: true, submit: true, moves: [] });
    for (const i of winningMoves[7]) frame = encounter(7, frame.actions[i].moves);
    expect(frame.actions[4]).toEqual({ label: 'Test the four doors', moves: [0, 2, 4] });
    frame = encounter(7, frame.actions[4].moves);
    expect(frame.lines).toEqual([
      'Read tide table · opens',
      'Rewrite tide table · barred',
      'Ring warning bell · opens',
      'Open treasury · barred',
    ]);
    expect(frame.actions[5]).toEqual({
      label: 'Give the scribe these keys',
      disabled: false,
      submit: true,
      moves: winningMoves[7],
    });
    expect(frame.guidance).toContain('Changing any key clears the test');
    expect(frame.guidance).toContain('Reset removes all keys and test results');
  });

  it('requires a new door test after an excessive grant or a removed key', () => {
    const tested = encounter(7, [0, 2, 4]);
    const excessive = encounter(7, tested.actions[3].moves);
    expect(excessive.lines).toEqual([]);
    expect(excessive.actions[5].disabled).toBe(true);
    const retested = encounter(7, excessive.actions[4].moves);
    expect(retested.lines?.[3]).toBe('Open treasury · opens');
    expect(retested.actions[5].moves).toEqual([0, 2, 3]);
    expect(retested.actions[5].moves).not.toEqual(winningMoves[7]);
    const removed = encounter(7, tested.actions[0].moves);
    expect(removed.actions[5]).toMatchObject({ disabled: true, moves: [2] });
    expect(encounter(7, [])).toEqual(encounter(7));
  });

  it.each([0, 1, 2, 3, 4])('preserves boss decisions and retries a miss at phase %i', (phase) => {
    const accepted = winningMoves[5].slice(0, phase);
    const frame = encounter(5, accepted);
    expect(frame.phase).toBe(phase);
    expect(frame.guidance).toMatch(/[Cc]lick/);
    expect(frame.guidance).not.toContain(frame.actions[winningMoves[5][phase]].label);
    expect(frame.actions.every((action) => action.submit === (phase === 4))).toBe(true);
    const correct = frame.actions[winningMoves[5][phase]];
    expect(correct.moves).toEqual(winningMoves[5].slice(0, phase + 1));
    const wrong = frame.actions.find((_, i) => i !== winningMoves[5][phase])!;
    const retry = encounter(5, wrong.moves);
    expect(retry.phase).toBe(phase);
    expect(retry.actions).toEqual(frame.actions);
    expect(retry.message).toMatch(/AI|Evaluation failed/);
    expect(retry.guidance).toBe(frame.guidance);
    if (phase < 4) {
      const next = encounter(5, correct.moves);
      expect(next.phase).toBe(phase + 1);
      expect(next.message).toMatch(/retrieval|evaluator|Evaluation passed/);
    } else {
      expect(correct.submit).toBe(true);
      expect(() => encounter(5, correct.moves)).toThrow('This encounter is complete.');
    }
  });

  it('shows the actual AI trace and evaluation mismatch rather than only fantasy effects', () => {
    expect(encounter(5).lines?.[0]).toContain('Actual AI verdict: “Admit.”');
    expect(encounter(5).lines?.[0]).toContain('Expected verdict under the law: “Hold.”');
    expect(encounter(5, [1]).lines?.[0]).toContain('Keyword evaluation: pass');
    expect(encounter(5, [1, 2]).message).toContain('now fails despite containing the keyword');
    expect(encounter(5, [1, 2, 0]).message).toContain('no verified mark');
    expect(encounter(5, [1, 2, 0, 1]).message).toContain('register verifies the hound');
  });

  it('rejects unknown encounters with the existing exception', () => {
    expect(() => encounter(0)).toThrow(BadRequestException);
  });
  it('maps shuffled scenes, correct moves, feedback, and final submission to original trial IDs', () => {
    const order = [4, 2, 3, 0, 1],
      correct = order.map((i) => winningMoves[5][i]);
    for (let stage = 0; stage < 5; stage++) {
      const frame = encounter(5, correct.slice(0, stage), order);
      const canonical = encounter(5, winningMoves[5].slice(0, order[stage]));
      expect(frame).toMatchObject({
        order,
        phase: stage,
        failed: false,
        lines: canonical.lines,
        guidance: canonical.guidance,
      });
      if (stage) expect(frame.title).toContain('Trial ' + (stage + 1) + ' of 5');
      const action = frame.actions[correct[stage]];
      expect(action).toMatchObject({ moves: correct.slice(0, stage + 1), submit: stage === 4 });
      const wrong = frame.actions.find((_, i) => i !== correct[stage])!;
      const retry = encounter(5, wrong.moves, order);
      expect(retry).toMatchObject({ phase: stage, failed: true, lines: frame.lines });
      expect(retry.message).toBe(
        encounter(5, [...winningMoves[5].slice(0, order[stage]), wrong.moves[stage]]).message,
      );
      if (stage < 4) expect(encounter(5, action.moves, order).phase).toBe(stage + 1);
      else expect(() => encounter(5, action.moves, order)).toThrow('complete');
    }
    expect(encounter(5)).toMatchObject({
      title: 'Seal of witness',
      order: [0, 1, 2, 3, 4],
      failed: false,
    });
    expect(encounter(5, [], order).title).toBe('Seal of passage · Shade 3 of 3 · Trial 1 of 5');
    const sparse = [0, 1, 2, 3];
    sparse.length = 5;
    expect(() => encounter(5, [], sparse)).toThrow('Boss order');
  });
  it.each([
    [],
    [0, 1, 2, 3],
    [0, 1, 2, 3, 3],
    [0, 1, 2, 3, 5],
    [0, 1, 2, 3, 4, 5],
    [0, 1, 2, 3, 4.5],
  ])('rejects malformed boss order %j directly', (...order) => {
    expect(() => encounter(5, [], order)).toThrow('Boss order');
  });
});

it('offers a playable winning path through every ordinary guild trial', () => {
  for (let id = 14; id < 104; id++) {
    const expected = winningMoves[id];
    let frame = encounter(id);
    expect(prerequisites[id].every((parent) => parent < id)).toBe(true);
    // Stateful boss boards have individual tests below.
    if (frame.phase !== undefined) continue;
    if (!frame.actions.every((a) => a.submit)) {
      for (const value of expected) frame = encounter(id, frame.actions[value].moves);
    }
    expect(
      frame.actions.some(
        (a) => a.submit && !a.disabled && JSON.stringify(a.moves) === JSON.stringify(expected),
      ),
    ).toBe(true);
  }
});

describe('guild boss battles', () => {
  it.each([
    { id: 15, tools: [2, 0], title: 'The Twin Ledgers' },
    { id: 29, tools: [2, 3, 1], title: 'The Broken Alphabet' },
    { id: 44, tools: [1], title: 'The Split Decree' },
    { id: 59, tools: [0], title: 'The Last Lantern' },
    { id: 28, tools: [1], title: 'Temper the mirror' },
    { id: 43, tools: [2, 0], title: 'Bind the whisper scroll' },
    { id: 58, tools: [2, 1], title: 'Thread the chain of evidence' },
    { id: 73, tools: [0, 0], title: 'Raise the iron furnaces' },
    { id: 88, tools: [1], title: 'Balance the cinder scales' },
    { id: 103, tools: [0], title: 'Carve the glass ward' },
  ])('plays $title from a failed commitment to a graded victory', ({ id, tools, title }) => {
    let frame = encounter(id);
    expect(frame.title).toBe(title);
    frame = encounter(id, frame.actions.at(-1)!.moves);
    expect(frame).toMatchObject({ failed: true, phase: 0 });
    for (const index of tools) {
      const next = encounter(id, frame.actions[index].moves);
      expect(next.lines).not.toEqual(frame.lines);
      frame = next;
    }
    const judgment = encounter(id, frame.actions.at(-1)!.moves);
    expect(judgment.phase).toBe(1);
    expect(judgment.actions.every((action) => action.submit)).toBe(true);
    expect(
      judgment.actions.filter(
        (action) => JSON.stringify(action.moves) === JSON.stringify(winningMoves[id]),
      ),
    ).toHaveLength(1);
    expect(encounter(id)).toMatchObject({ phase: 0, title });
  });
});
