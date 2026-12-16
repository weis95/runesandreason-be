import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { encounter } from './encounters.js';
import { advanced, freeIds, guestMarkers, prerequisites, winningMoves } from './quests.js';

describe('learning encounters', () => {
  it.each([
    [3, /two current tablets/i, /filter/i],
    [4, /three travelers/i, /candle/i],
    [7, /test every door/i, /key/i],
    [5, /five cases/i, /decision/i],
  ] as const)('explains the task and controls for quest %i', (id, task, control) => {
    expect(advanced[id].instruction).toMatch(task);
    expect(encounter(id).guidance).toMatch(control);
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
    { moves: [0, 1], names: ['Old flood charter', 'Ferry law'] },
    { moves: [1, 1], names: ['Ferry law', 'Flood exception'] },
  ])(
    'previews retrieval settings $moves without changing the submit protocol',
    ({ moves, names }) => {
      const frame = encounter(3, moves);
      expect(frame.lines?.map((line) => line.split(' · ')[0])).toEqual(names);
      expect(frame.actions).toEqual([
        {
          label: 'Filter by current status',
          active: !!moves[0],
          moves: [1 - moves[0], moves[1]],
        },
        {
          label: 'Rank by crossing relevance',
          active: !!moves[1],
          moves: [moves[0], 1 - moves[1]],
        },
        { label: 'Use these two tablets', moves, submit: true },
      ]);
      expect(frame.guidance).toContain('Filter');
      expect(frame.guidance).toContain('Rank');
    },
  );

  it('runs three edge-case tests, explains outcomes, and rewinds a missed test set', () => {
    let frame = encounter(4);
    expect(frame.actions[4]).toMatchObject({ disabled: true, submit: true, moves: [] });
    for (const i of winningMoves[4]) frame = encounter(4, frame.actions[i].moves);
    expect(frame.title).toContain('0 remaining');
    expect(frame.lines).toEqual([
      expect.stringContaining('ward admitted her'),
      expect.stringContaining('held the traveler'),
      expect.stringContaining('should go to a keeper'),
    ]);
    expect(frame.actions.slice(0, 4).every((action) => action.disabled)).toBe(true);
    expect(frame.actions[4]).toMatchObject({ disabled: false, moves: winningMoves[4] });
    const missed = encounter(4, [0, 1, 2]);
    expect(missed.lines?.[2]).toContain('Nineteen dry trials already covered');
    expect(missed.actions[4].moves).not.toEqual(winningMoves[4]);
    expect(missed.actions[5]).toEqual({ label: 'Rewind the vigil', control: 'utility', moves: [] });
    expect(encounter(4, missed.actions[5].moves)).toEqual(encounter(4));
    expect(frame.guidance).toContain('spend a candle');
  });

  it('toggles least-privilege keys, tests all permissions, and submits without the test marker', () => {
    let frame = encounter(7);
    expect(frame.actions[5]).toMatchObject({ disabled: true, submit: true, moves: [] });
    for (const i of winningMoves[7]) frame = encounter(7, frame.actions[i].moves);
    expect(frame.actions[4]).toEqual({
      label: 'Test the four doors',
      control: 'utility',
      moves: [0, 2, 4],
    });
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
    expect(frame.guidance).not.toContain('Reset');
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
    expect(frame.guidance?.length).toBeGreaterThan(20);
    expect(frame.guidance).not.toContain(frame.actions[winningMoves[5][phase]].label);
    expect(frame.actions.every((action) => action.submit === (phase === 4))).toBe(true);
    const correct = frame.actions[winningMoves[5][phase]];
    expect(correct.moves).toEqual(winningMoves[5].slice(0, phase + 1));
    const wrong = frame.actions.find((_, i) => i !== winningMoves[5][phase])!;
    const retry = encounter(5, wrong.moves);
    expect(retry.phase).toBe(phase);
    expect(retry.actions).toEqual(frame.actions);
    expect(retry.message).toMatch(
      [/law the bell broke/, /verdict/, /no verified mark/, /verifies the hound/, /unverified/][
        phase
      ],
    );
    expect(retry.guidance).toBe(frame.guidance);
    if (phase < 4) {
      const next = encounter(5, correct.moves);
      expect(next.phase).toBe(phase + 1);
      expect(next.message).toMatch(
        [/retrieved law/, /evaluator/, /no verified mark/, /verification/][phase],
      );
    } else {
      expect(correct.submit).toBe(true);
      expect(() => encounter(5, correct.moves)).toThrow('This encounter is complete.');
    }
  });

  it('shows the actual AI trace and evaluation mismatch rather than only fantasy effects', () => {
    expect(encounter(5).lines?.[0]).toContain('the bell said “Admit.”');
    expect(encounter(5).lines?.[0]).toContain('Hold every unmarked shade');
    expect(encounter(5, [1]).lines?.[0]).toContain('full marks');
    expect(encounter(5, [1, 2]).message).toContain('old keyword test gave it a pass');
    expect(encounter(5, [1, 2, 0]).message).toContain('no verified mark');
    expect(encounter(5, [1, 2, 0, 1]).message).toContain('verification in the register');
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
      expect(frame.title).toBe(canonical.title);
      expect(frame.progress).toBe('Judgment ' + (stage + 1) + ' of 5');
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
    expect(encounter(5, [], order).title).toBe('The Prior at the gate');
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
      expect(frame.actions[index].disabled).toBeFalsy();
      const next = encounter(id, frame.actions[index].moves);
      expect(next.lines).not.toEqual(frame.lines);
      frame = next;
    }
    expect(frame.actions.at(-1)!.disabled).toBeFalsy();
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

it('includes a distinct debrief for every server-delivered quest and identifies the current step of a sequence', () => {
  const localGames = [0, 1, 2, 6];
  const lessons = winningMoves.flatMap((_, id) =>
    localGames.includes(id) ? [] : [advanced[id].lesson],
  );
  expect(winningMoves).toHaveLength(104);
  expect(new Set(lessons).size).toBe(100);
  expect(lessons.every((lesson) => lesson.trim().length > 45)).toBe(true);
  let frame = encounter(16);
  for (const [i, move] of winningMoves[16].entries()) {
    expect(frame.progress).toBe('Choose step ' + (i + 1) + ' of 3');
    frame = encounter(16, frame.actions[move].moves);
    expect(frame.lines).toHaveLength(i + 1);
  }
  expect(frame.progress).toMatch(/Ready to submit/);
});

it('keeps a threshold draft editable, enables submission after two picks and clears without grading', () => {
  const initial = encounter(76);
  expect(initial.actions.at(-1)).toMatchObject({ submit: true, disabled: true });
  const one = encounter(76, initial.actions[1].moves);
  expect(one.actions.at(-1)).toMatchObject({ disabled: true });
  const clear = one.actions.find((action) => action.control === 'utility')!;
  expect(encounter(76, clear.moves)).toEqual(initial);
  const two = encounter(76, one.actions[0].moves);
  expect(two.actions.at(-1)).toMatchObject({
    submit: true,
    disabled: false,
    moves: winningMoves[76],
  });
  expect(two.actions[2].disabled).toBe(true);
  expect(encounter(76, two.actions[0].moves)).toEqual(one);
});

it('keeps every server quest solvable through its enabled actions, including after edits', () => {
  for (let id = 3; id < winningMoves.length; id++) {
    if (id === 6) continue;
    const queue: number[][] = [[]];
    const seen = new Set<string>();
    const winning = new Set<string>();
    for (const moves of queue) {
      const key = JSON.stringify(moves);
      if (seen.has(key)) continue;
      seen.add(key);
      const frame = encounter(id, moves);
      if (frame.failed) continue;
      const enabled = frame.actions.filter((action) => !action.disabled);
      expect(enabled.length, 'Quest ' + id + ' at ' + key).toBeGreaterThan(0);
      expect(new Set(frame.actions.map((a) => a.label.trim())).size).toBe(frame.actions.length);
      for (const action of enabled) {
        if (!action.submit) queue.push(action.moves);
        else if (JSON.stringify(action.moves) === JSON.stringify(winningMoves[id]))
          winning.add(JSON.stringify(action.moves));
      }
    }
    expect([...winning], 'Quest ' + id).toEqual([JSON.stringify(winningMoves[id])]);
  }
});

it('bounds boards without trapping a player who wants to revise a full draft', () => {
  for (const id of [15, 29, 43, 58]) {
    const draft = winningMoves[id].slice(0, -2);
    expect(encounter(id).actions.at(-1)?.disabled).toBe(true);
    const full = encounter(id, draft);
    for (const [i, tool] of full.actions.slice(0, -1).entries()) {
      expect(tool.disabled).toBe(!draft.includes(i));
    }
    const removed = encounter(id, full.actions[draft[0]].moves);
    expect(removed.actions.at(-1)?.disabled).toBe(true);
    expect(removed.actions[draft[0]].disabled).toBe(false);
  }
  expect(encounter(43, [1]).actions[2].disabled).toBe(true);
  expect(encounter(73).actions[1].disabled).toBe(true);
  expect(encounter(73, [5]).actions[0].disabled).toBe(true);
});

it('numbers ordered picks again after removing an earlier step', () => {
  expect(encounter(16, [2, 0]).actions[0].position).toBe(2);
  expect(encounter(16, [0]).actions[0].position).toBe(1);
  expect(encounter(16, [0]).actions[2].position).toBeUndefined();
  expect(encounter(76, [0]).actions[0].position).toBeUndefined();
});
