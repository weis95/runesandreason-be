import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { Trail } from './consequences.js';
import { encounter as campaign, trialFrame as encounter } from './encounters.js';
import {
  advanced,
  correctMoves,
  freeIds,
  gateways,
  guestMarkers,
  prerequisites,
  winningMoves as proofs,
  resultNote,
  retryHint,
} from './quests.js';

import { splitTrial, stages } from './campaign.js';
import {
  evidenceFor,
  instrument,
  missionSolution,
  missions,
  parts,
  rememberDecision,
  stagesFor,
} from './missions.js';
import { solution } from './workshops.js';
const winningMoves = proofs.slice(0, 8).map((moves, id) => splitTrial(id, moves)!);

it('checks every workshop through enabled actions before allowing the original trial', () => {
  for (let id = 3; id < 8; id++) {
    if (id === 6) continue;
    let frame = campaign(id);
    expect(frame.workshop).toBe(true);
    expect(correctMoves(id, winningMoves[id])).toBe(false);
    const boards = stages(id);
    expect(boards).toHaveLength(id === 5 ? 3 : 1);
    for (const [phase, board] of boards.entries()) {
      expect(frame.phase).toBe(phase);
      if (id === 5) expect(frame.attack).toBeTruthy();
      expect(frame.actions.at(-1)?.disabled).toBe(true);
      for (const i of solution(board)!) {
        expect(frame.actions[i].disabled).toBeFalsy();
        frame = campaign(id, frame.actions[i].moves);
      }
      const seal = frame.actions.at(-1)!;
      expect(seal.disabled).toBe(false);
      if (seal.submit) expect(correctMoves(id, seal.moves)).toBe(true);
      else frame = campaign(id, seal.moves);
    }
    if (id !== 5) expect(frame.title).toBe(encounter(id).title);
    expect(proofs[id].length).toBeLessThanOrEqual(12);
    expect(correctMoves(id, proofs[id])).toBe(true);
    expect(correctMoves(id, [...proofs[id], 0])).toBe(false);
  }
});
it('rejects invalid levers, stays in phase on a missed defense and accepts equivalent tool sets', () => {
  expect(() => campaign(5, [1, 1])).toThrow(BadRequestException);
  expect(campaign(5, [5, 6, 6]).failed).toBe(true);
  expect(campaign(5, [0, 3, 6])).toMatchObject({ phase: 0, failed: true });
  expect(campaign(5, [3, 1, 6])).toMatchObject({ phase: 1 });
  expect(correctMoves(5, [3, 1, 6, 4, 3, 6, 2, 1])).toBe(false);
  expect(correctMoves(5, [3, 1, 6, 4, 3, 6, 3, 0])).toBe(true);
  expect(correctMoves(5, [3, 1, 6, 0, 2, 6, 3, 0])).toBe(false);
  expect(correctMoves(5, [5, 4, 6, 4, 3, 6, 2, 1])).toBe(false);
  expect(correctMoves(5, [5, 4, 6, 0, 1, 6, 2, 1])).toBe(true);
  expect(campaign(5, [5, 4, 6]).guidance).toContain('56 requests');
  expect(campaign(5, [3, 1, 6, 4, 3, 6]).attack).toContain('Ash');
  expect(correctMoves(5, [0, 1, 6, 4, 3, 6, 3, 0])).toBe(false);
  expect(correctMoves(5, [3, 1, 6, 4, 3, 6, 3, 3])).toBe(false);
  expect(correctMoves(1, [0, 2, 1, 4])).toBe(true);
  expect(() => campaign(0)).toThrow(BadRequestException);
});
describe('learning encounters', () => {
  it.each([
    [3, /two current tablets/i, /filter/i],
    [4, /three travelers/i, /candle/i],
    [7, /test every door/i, /key/i],
  ] as const)('explains the task and controls for quest %i', (id, task, control) => {
    expect(advanced[id].instruction).toMatch(task);
    expect(encounter(id).guidance).toMatch(control);
    expect(encounter(id).guidance).not.toMatch(/\[[\d, ]+\]/);
  });

  it('preserves winning moves, guest markers, and prerequisite logic', () => {
    expect(winningMoves.slice(0, 8)).toEqual([
      [1, 2, 0, 1],
      [0, 2, 1, 3],
      [1, 3, 0],
      [1, 1],
      [0, 1, 3],
      [],
      [0, 2, 1],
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
});

it('keeps every server quest solvable through its enabled actions, including after edits', () => {
  for (let id = 3; id < winningMoves.length; id++) {
    if (id === 6 || id === 5) continue;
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

describe('The eighth light', () => {
  it('uses distinct working instruments across 96 different missions with three scenes per boss', () => {
    const titles = new Set<string>(),
      instruments = new Set<string>();
    expect(proofs).toHaveLength(104);
    for (const root of [8, 9, 10, 11, 12, 13]) {
      const ids = proofs.flatMap((_, i) => (gateways[i] === gateways[root] ? [i] : []));
      expect(ids).toHaveLength(16);
      const seen = new Set<string>();
      for (const id of ids) {
        const steps = missions[id];
        expect(steps).toHaveLength(id === ids.at(-1) ? 3 : 1);
        expect(prerequisites[id].every((p) => p < id)).toBe(true);
        expect(advanced[id].lesson.length).toBeGreaterThan(30);
        for (const step of steps) {
          const device =
            step.board.kind === 'field'
              ? step.board.field.device === 'work'
                ? step.board.field.puzzle.mode
                : step.board.field.device
              : step.board.kind;
          seen.add(device);
          instruments.add(device);
          expect(titles.has(step.board.title)).toBe(false);
          titles.add(step.board.title);
        }
      }
      expect(seen.size).toBeGreaterThanOrEqual(5);
    }
    expect(instruments.size).toBeGreaterThanOrEqual(22);
  });
  it.each(Array.from({ length: 96 }, (_, i) => i + 8))(
    'plays each phase and verifies a complete record in quest %i',
    (id) => {
      let prefix: number[] = [];
      const moves = proofs[id];
      expect(moves.length).toBeLessThanOrEqual(24);
      expect(moves.every((x) => Number.isInteger(x) && x >= 0 && x <= 6)).toBe(true);
      for (const [index, draft] of parts(moves).entries()) {
        const frame = campaign(id, prefix);
        expect(frame.mission?.index).toBe(index);
        expect(frame.mission?.prefix).toEqual(prefix);
        expect(frame.mission?.board).not.toHaveProperty('sample');
        expect(correctMoves(id, prefix)).toBe(false);
        if (index < missions[id].length - 1) expect(campaign(id, [...prefix, 6]).failed).toBe(true);
        prefix = [...prefix, ...draft, 6];
      }
      expect(correctMoves(id, moves)).toBe(true);
      expect(correctMoves(id, moves.slice(0, -1))).toBe(false);
      expect(correctMoves(id, [...moves, 0])).toBe(false);
      expect(correctMoves(id, [...moves, 6])).toBe(false);
      expect(evidenceFor(id, moves)).toHaveLength(missions[id].length);
    },
  );
});
it('keeps visible traces consistent with each measured run', () => {
  for (const { board: b } of Object.values(missions).flat()) {
    const demo = b.demonstration;
    if (demo?.kind === 'timeline' && (b.kind === 'compare' || b.kind === 'experiment')) {
      expect(demo.times.map((times) => times.reduce((n, t) => n + t, 0))).toEqual(
        b.readings.map((row) => row[0]),
      );
    }
    if (demo?.kind === 'mix' && b.kind === 'experiment') {
      for (const [i, w] of demo.weights.entries()) {
        expect(w.reduce((a, x) => a + x, 0)).toBeCloseTo(1);
        expect(b.readings[i][0]).toBe(Math.round(w[0] * 100));
      }
    }
  }
  expect(correctMoves(26, [1, 0])).toBe(true);
  expect(correctMoves(26, [2, 1])).toBe(true);
  expect(correctMoves(33, [0, 1])).toBe(true);
  expect(correctMoves(33, [0, 0])).toBe(false);
});

it('requires the speaker switch, a draw from the selected pool and equal scroll lengths', () => {
  expect(correctMoves(32, [1, 3])).toBe(false);
  expect(correctMoves(32, [1, 3, 1])).toBe(true);
  expect(correctMoves(34, [1, 0])).toBe(false);
  expect(correctMoves(34, [1, 0, 0, 0, 1, 3])).toBe(false);
  expect(correctMoves(34, [1, 0, 0, 0, 1, 2])).toBe(true);
  expect(correctMoves(37, [3, 1])).toBe(false);
  expect(correctMoves(37, [2, 1])).toBe(true);
});
it('changes all six second waves using saved branch choices and grades the same incident that was played', () => {
  for (const id of [28, 43, 58, 73, 88, 103]) {
    const trail = { flares: [id - 1] };
    const path = missionSolution(id, trail);
    const prefix = path.slice(0, path.indexOf(6) + 1);
    const frame = campaign(id, prefix, trail);
    expect(frame.title).not.toEqual(campaign(id, prefix).title);
    expect(correctMoves(id, path, trail)).toBe(true);
    expect(correctMoves(id, proofs[id], trail)).toBe(false);
    expect(evidenceFor(id, path, trail)[1].title).toEqual(frame.title);
  }
  expect(missionSolution(28, { mirror: 'fivefold' })).not.toEqual(proofs[28]);
  for (let id = 8; id < 104; id++) {
    expect(campaign(id).mission?.lead).toBeTruthy();
    expect(evidenceFor(id, proofs[id])[0].technical!.length).toBeGreaterThan(60);
  }
});

it('carries policy trade-offs into the paired districts, the Prior into the Forge and the urn into the next dispatch', () => {
  for (const [quest, boss] of [
    [18, 43],
    [38, 28],
    [52, 103],
    [95, 58],
    [61, 88],
    [85, 73],
  ]) {
    const paths = [0, 1].map((value) => ({ choices: { ['guild' + boss]: value } }));
    const [first, second] = paths.map((state) => missionSolution(quest, state));
    expect(first).not.toEqual(second);
    for (const trail of paths) {
      const proof = missionSolution(quest, trail);
      expect(correctMoves(quest, proof, trail)).toBe(true);
      expect(evidenceFor(quest, proof, trail)[0].title).toEqual(campaign(quest, [], trail).title);
    }
    expect(correctMoves(quest, first, paths[1])).toBe(false);
  }
  expect(campaign(8, [], { ash: true }).mission?.board).toMatchObject({
    kind: 'field',
    field: { puzzle: { mode: 'silence' } },
  });
  expect(campaign(36, [], { widePool: true }).title).toContain('fifth');
});

it('records each route, verifies all six alternate boss waves and replaces a decision on replay', () => {
  const bosses: number[] = [];
  let fields = 0,
    alternatives = 0;
  for (let id = 8; id < 104; id++) {
    const trail: { decisions?: Record<string, number> } = {};
    const first = stagesFor(id)[0];
    if (first.board.kind === 'field') fields++;
    if (!first.second) continue;
    alternatives++;
    const original = missionSolution(id);
    const other = stagesFor(id, {}, first.second);
    const alt = [
      ...first.second,
      ...other.slice(1).flatMap((step) => [6, ...(step.second ?? step.sample)]),
    ];
    if (other.length === 3) {
      bosses.push(id);
      expect(other[1].board.title).not.toEqual(stagesFor(id)[1].board.title);
      expect(campaign(id, [...first.second, 6]).title).toEqual(other[1].board.title);
    }
    expect(correctMoves(id, alt), String(id)).toBe(true);
    expect(evidenceFor(id, alt)[0].result).not.toEqual(evidenceFor(id, original)[0].result);
    rememberDecision(trail, id, original);
    expect(trail.decisions?.[id]).toEqual(0);
    rememberDecision(trail, id, alt);
    expect(trail.decisions?.[id]).toEqual(1);
  }
  expect(fields).toBeGreaterThanOrEqual(40);
  expect(alternatives).toBeGreaterThanOrEqual(85);
  expect(bosses).toEqual([28, 43, 58, 73, 88, 103]);
});
it('excludes the new call from a shift’s locked opening and exposes a probe without granting a key', () => {
  for (const id of [62, 67, 69, 73]) {
    const shift = stagesFor(id).find((s) => s.board.kind === 'dispatch')!;
    const job = shift.board.interruption!.job;
    expect(shift.accepts([job, ...shift.sample.filter((k) => k !== job)])).toBe(false);
  }
  const probe = encounter(7, [0, 2, 4, 3]);
  expect(probe.message).toContain('bolts hold');
  expect(probe.actions[5].moves).toEqual([0, 2]);
});

it('changes the actual task on both branches of every guild and keeps the original response in the journal', () => {
  for (const [id, parent] of [
    [16, 14],
    [24, 22],
    [31, 29],
    [41, 39],
    [48, 46],
    [50, 48],
    [65, 63],
    [72, 70],
    [77, 75],
    [82, 80],
    [92, 90],
    [98, 96],
  ]) {
    const first = { decisions: { [parent]: 0 } },
      second = { decisions: { [parent]: 1 } };
    const a = missionSolution(id, first),
      b = missionSolution(id, second);
    expect(correctMoves(id, b, second), String(id)).toBe(true);
    expect(evidenceFor(id, a, first)[0].title).not.toEqual(evidenceFor(id, b, second)[0].title);
    expect(a, String(id)).not.toEqual(b);
  }
});

it('supports opposite campaign decisions in all 96 guild quests, including the live queues', () => {
  const other: Record<number, number[]> = {
    26: [2, 1],
    34: [2, 0, 1, 2, 3, 4],
    62: [1, 3, 4, 2, 0],
    67: [1, 3, 4, 2, 0],
    69: [1, 4, 3, 2, 0],
  };
  for (let id = 8; id < 104; id++) {
    const start = stagesFor(id)[0];
    const draft = start.second ?? other[id];
    const chosen = stagesFor(id, {}, draft);
    const proof = [
      ...draft,
      ...chosen.slice(1).flatMap((step) => [6, ...(step.second ?? step.sample)]),
    ];
    expect(correctMoves(id, proof), String(id)).toBe(true);
    const a: { decisions?: Record<string, number> } = {},
      b: { decisions?: Record<string, number> } = {};
    rememberDecision(a, id, missionSolution(id));
    rememberDecision(b, id, proof);
    expect(a.decisions?.[id], String(id)).not.toEqual(b.decisions?.[id]);
    expect(evidenceFor(id, proof).at(-1)?.result).not.toEqual(
      evidenceFor(id, missionSolution(id)).at(-1)?.result,
    );
  }
});

it('allows a boss to recover a missing witness or force a different final task on either shore', () => {
  for (const id of [28, 43, 58, 73, 88, 103]) {
    for (const bank of [0, 1]) {
      const trail = { decisions: { [id - 1]: bank, [id - 2]: bank } };
      const first = stagesFor(id, trail)[0];
      const play = (choice: number) => {
        const draft = choice === 0 ? first.sample : first.second!;
        const steps = stagesFor(id, trail, draft);
        const proof = [...draft, 6, ...steps[1].sample, 6, ...steps[2].sample];
        expect(correctMoves(id, proof, trail)).toBe(true);
        return steps[2].board.title;
      };
      expect(play(bank)).not.toEqual(play(1 - bank));
      expect(play(1 - bank)).toBe(stagesFor(id)[2].board.title);
    }
  }
});

it('replays both campaigns and retires the previous solution after each guild entrance', () => {
  const left: Trail = { ash: true };
  const right: Trail = { ash: true };
  const shared: number[] = [];
  let methods = 0;
  for (let id = 8; id < 104; id++) {
    const first = missionSolution(id, left);
    if (stagesFor(id, left)[0].alternative) methods++;
    const opening = stagesFor(id, right)[0].second!;
    const second = stagesFor(id, right, opening).flatMap((step, i) =>
      i === 0 ? opening : [6, ...(step.second ?? step.sample)],
    );
    expect(correctMoves(id, first, left), String(id)).toBe(true);
    expect(correctMoves(id, second, right), String(id)).toBe(true);
    if (correctMoves(id, first, right)) shared.push(id);
    expect(correctMoves(id, second, left), String(id)).toBe(id < 14);
    for (const [save, moves] of [
      [left, first],
      [right, second],
    ] as const) {
      const log = evidenceFor(id, moves, save);
      rememberDecision(save, id, moves);
      expect(Object.values(save.letters ?? {})).toContain(log.at(-1)?.result);
      expect(save.decisions?.[id]).toEqual(Number(save === right));
      expect(log[0].choice).not.toContain('undefined');
    }
  }
  expect(methods).toBe(47);
  expect(shared).toEqual([8, 9, 10, 11, 12, 13]);
});

it('keeps both methods playable on each local branch under either partner policy', () => {
  for (const setting of [0, 1]) {
    const choices = Object.fromEntries(
      [28, 43, 58, 73, 88, 103].map((id) => ['guild' + id, setting]),
    );
    for (let id = 14; id < 104; id++) {
      const variants = [0, 1].map((value) => {
        const decisions = Object.fromEntries(prerequisites[id].map((parent) => [parent, value]));
        const trail = { choices, decisions };
        const start = stagesFor(id, trail)[0];
        for (const draft of [start.sample, start.second!]) {
          const steps = stagesFor(id, trail, draft);
          const proof = steps.flatMap((step, i) => (i ? [6, ...step.sample] : draft));
          expect(correctMoves(id, proof, trail), String(id)).toBe(true);
          expect(evidenceFor(id, proof, trail)[0].title).toBe(
            (draft === start.second ? start.alternative?.title : undefined) ?? start.board.title,
          );
        }
        return start;
      });
      for (const [i, step] of variants.entries()) {
        const other = variants[1 - i];
        expect(other.accepts(step.sample), String(id)).toBe(false);
        expect(other.accepts(step.second!), String(id)).toBe(false);
      }
    }
  }
});

it('keeps the original character memory when a player replays a predecessor', () => {
  const trail: Trail = { decisions: { 8: 1 } };
  const journal = evidenceFor(28, missionSolution(28, trail), trail);
  const note = journal.at(-1)?.keepsake;
  expect(note?.lines[0]).toContain('children speak');
  expect(note?.lines[1]).toContain('Mara kept');
  rememberDecision(trail, 8, missionSolution(8, trail));
  expect(note?.lines[0]).toContain('children speak');
  expect(evidenceFor(28, missionSolution(28, trail), trail).at(-1)?.keepsake?.lines[0]).toContain(
    'dock watch',
  );
});

it('limits the press and chart even when picking different instruments in each guild', () => {
  const modes = new Set<string>();
  const opportunities = { press: new Set<number>(), wake: new Set<number>() };
  for (const branch of [0, 1]) {
    const decisions = Object.fromEntries(Array.from({ length: 104 }, (_, i) => [i, branch]));
    for (const policy of [0, 1]) {
      const choices = Object.fromEntries(
        [28, 43, 58, 73, 88, 103].map((id) => ['guild' + id, policy]),
      );
      for (let id = 8; id < 104; id++) {
        const trail = { decisions, choices };
        const first = stagesFor(id, trail)[0];
        for (const start of [first.sample, first.second!]) {
          const steps = stagesFor(id, trail, start);
          for (const [j, step] of steps.entries()) {
            const b = instrument(step, j === 0 ? start : step.sample);
            if (b.kind !== 'field') continue;
            const f = b.field;
            if (f.device === 'lens' && f.press) opportunities.press.add(id);
            if (f.device === 'wake') opportunities.wake.add(id);
            if (f.device === 'work') modes.add(f.puzzle.mode);
          }
          for (const other of [false, true]) {
            const proof = steps.flatMap((step, j) =>
              j === 0 ? start : [6, ...(other ? (step.second ?? step.sample) : step.sample)],
            );
            expect(proof.length).toBeLessThanOrEqual(24);
            expect(proof.every((n) => Number.isInteger(n) && n >= 0 && n <= 6)).toBe(true);
            expect(correctMoves(id, proof, trail), String(id)).toBe(true);
          }
        }
      }
    }
  }
  expect(modes.size).toBeGreaterThanOrEqual(16);
  expect(opportunities.press.size).toBeLessThanOrEqual(5);
  expect(opportunities.wake.size).toBeLessThanOrEqual(5);
});

it('reserves the evidence deck for the speaker trial across guild plans and both waves', () => {
  const lens = new Set<number>();
  const original = new Set<number>(),
    newTasks = new Set<string>();
  for (const ash of [true, false])
    for (const side of [0, 1])
      for (const policy of [0, 1]) {
        const decisions = Object.fromEntries(Array.from({ length: 104 }, (_, i) => [i, side]));
        const trail = { ash, decisions, choices: { guild43: policy } };
        for (let id = 8; id < 104; id++) {
          const first = stagesFor(id, trail)[0];
          for (const draft of [first.sample, first.second!]) {
            const steps = stagesFor(id, trail, draft);
            for (const [j, step] of steps.entries()) {
              const b = instrument(step, j ? step.sample : draft);
              if (b.kind === 'evidence') original.add(id);
              if (b.kind === 'field' && b.field.device === 'lens' && !b.field.press) lens.add(id);
              if (b.kind === 'field' && b.field.device === 'work')
                newTasks.add(b.field.puzzle.mode);
            }
          }
        }
      }
  expect([...original]).toEqual([32]);
  expect(lens.size).toBeLessThanOrEqual(7);
  expect(newTasks.size).toBeGreaterThanOrEqual(27);
  expect(correctMoves(42, [0, 0, 0, 0, 1, 0])).toBe(true);
  expect(correctMoves(42, [0, 0, 0, 1, 1, 0])).toBe(false);
  expect(correctMoves(78, [1, 1, 1])).toBe(false);
  expect(correctMoves(78, [0, 3, 1])).toBe(false);
});

it('replays the routed request and both hearings before it accepts a verdict', () => {
  const initial = { decisions: { 70: 0, 80: 0 } },
    changed = { decisions: { 70: 1, 80: 1 } };
  expect(correctMoves(72, [2, 1, 4], initial)).toBe(true);
  expect(correctMoves(72, [2, 1, 4], changed)).toBe(false);
  expect(correctMoves(72, [0, 3, 5], changed)).toBe(true);
  expect(correctMoves(72, [3, 5, 0], changed)).toBe(false);
  expect(correctMoves(82, [3, 2, 1, 0], initial)).toBe(true);
  expect(correctMoves(82, [3, 2, 1, 0], changed)).toBe(false);
  expect(correctMoves(82, [4, 5, 1, 0], changed)).toBe(true);
  expect(correctMoves(82, [4, 5, 1, 1], changed)).toBe(false);
});

it('spreads the instruments out across both histories, mixed choices and the spared furnace', () => {
  const seen = new Set<string>();
  const plans = [1, 1, 1, 0, 0, 1];
  for (const [ash, mixed] of [
    [true, false],
    [true, true],
    [false, false],
  ]) {
    for (const opposite of [false, true]) {
      const trail: Trail = { ash, choices: {}, flares: [17, 27, 42, 69, 87] };
      const played: string[] = [];
      for (let guild = 0; guild < 6; guild++) {
        const boss = 28 + 15 * guild;
        for (const id of [8 + guild, ...Array.from({ length: 15 }, (_, j) => boss - 14 + j)]) {
          const other = opposite !== (mixed && Math.floor((id + 1) / 2) % 2 === 0);
          const start = stagesFor(id, trail)[0];
          const opening = other ? start.second! : start.sample;
          const moves: number[] = [];
          for (const [i, s] of stagesFor(id, trail, opening).entries()) {
            const draft = other ? (s.second ?? s.sample) : s.sample;
            if (i) moves.push(6);
            moves.push(...draft);
            const b = instrument(s, draft);
            // Compare the actual controls used by IncidentBoard, including both lab displays.
            const mode =
              b.kind === 'field'
                ? b.field.device === 'work'
                  ? b.field.puzzle.mode
                  : b.field.device === 'loom' && b.field.capacities
                    ? 'valves'
                    : b.field.device === 'lens' && b.field.press
                      ? 'press'
                      : b.field.device
                : b.kind === 'experiment' &&
                    [21, 26, 33, 35, 49, 62, 68, 73, 78, 85, 99].includes(id)
                  ? 'map'
                  : b.kind === 'compare' && [20, 28, 50, 63, 83, 86].includes(id)
                    ? 'race'
                    : b.kind;
            expect(mode, 'Consecutive stages at ' + id).not.toBe(played.at(-1));
            played.push(mode);
            seen.add(mode);
          }
          expect(correctMoves(id, moves, trail)).toBe(true);
          rememberDecision(trail, id, moves);
          if (id === 26) trail.mirror = moves[0] === 2 ? 'fivefold' : 'double';
          if (id === 34) trail.widePool = moves[0] === 2;
        }
        trail.choices!['guild' + boss] = mixed && boss === 88 ? 1 : plans[guild];
      }
      expect(played).toHaveLength(108);
      for (const mode of new Set(played)) {
        const n = played.filter((k) => k === mode).length;
        expect(n, mode).toBeLessThanOrEqual(mode === 'loom' || mode === 'evidence' ? 1 : 4);
      }
    }
  }
  expect(seen.size).toBeGreaterThanOrEqual(60);
});

it('rejects invalid casts and accepts either order for the flood barriers', () => {
  const nets = stagesFor(47)[0];
  expect(nets.accepts([1, 2, 2, 1])).toBe(true);
  expect(nets.accepts([1, 2, 2, 5])).toBe(false);
  expect(nets.accepts([1, 2, 2])).toBe(false);
  expect(nets.accepts([1, 2, 2, 1.5])).toBe(false);
  expect(nets.accepts([2, 1, 1, 2])).toBe(false);
  const tide = stagesFor(91)[0];
  expect(tide.accepts([2, 1, 0, 1])).toBe(true);
  expect(tide.accepts([2, 1, 2, 1])).toBe(false);
  expect(tide.accepts([2, 0, 0, 1])).toBe(false);
});

describe('help follows the current puzzle', () => {
  it.each([3, 4, 7])('changes the clue after the workshop in quest %i', (id) => {
    const board = stages(id)[0];
    const trial = campaign(id, [...solution(board)!, 6]);
    expect(trial.workshop).toBeFalsy();
    expect(trial.hint).toBeTruthy();
    expect(trial.hint).not.toEqual(campaign(id).hint);
    expect(retryHint(id, {}, [])).toBe(board.hint);
    expect(retryHint(id, {}, [...solution(board)!, 6])).toBe(trial.hint);
  });

  it('distinguishes the two versions of the final gate', () => {
    for (const [moves, word] of [
      [[3, 1, 6, 4, 3, 6, 3, 0], 'secret word'],
      [[3, 1, 6, 0, 2, 6, 2, 1], 'borrowed name'],
    ] as const) {
      const path = [...moves];
      for (const length of [0, 1, 3, 4]) {
        const draft = path.slice(0, length);
        expect(retryHint(5, {}, draft)).toBe(campaign(5, draft).hint);
      }
      const last = campaign(5, path.slice(0, 6));
      expect(last.hint).toEqual(retryHint(5, {}, path.slice(0, 6)));
      expect(resultNote(5, {}, path)).toContain(word);
    }
  });

  it('uses the active wave and selected method in the guide, retries and final record', () => {
    for (let id = 8; id < 104; id++) {
      const path = proofs[id],
        log = evidenceFor(id, path);
      const prefix: number[] = [];
      for (const [index, draft] of parts(path).entries()) {
        const frame = campaign(id, prefix);
        const current = frame.mission!.board;
        expect(frame.hint).toBe(current.hint);
        expect(frame.mission!.lead).toBeTruthy();
        expect(current).not.toHaveProperty('why');
        if (frame.mission?.alternative) {
          expect(frame.mission.alternative.lead).toBeTruthy();
          expect(frame.mission.alternative.lead).not.toBe(frame.mission.lead);
        }
        expect(log[index].lesson).not.toBe(current.hint);
        expect(log[index].lesson).not.toMatch(/undefined|NaN|\.{2}/);
        expect(resultNote(id, {}, path)).toContain(log[index].lesson);
        if (index > 0) {
          expect(retryHint(id, {}, prefix)).toBe(current.hint);
          expect(frame.hint).not.toBe(campaign(id).hint);
        }
        prefix.push(...draft, 6);
      }
    }
  });
  it('explains the actual records and tools on alternate routes', () => {
    const changed = { decisions: { 34: 1 } };
    expect(evidenceFor(36, proofs[36])[0].lesson).toContain('Moor only at Greywake');
    const [entry] = evidenceFor(36, missionSolution(36, changed), changed);
    expect(entry.lesson).toContain('Never enter Greywake');
    expect(entry.technical).toContain('three of the six');
    for (const id of [64, 65, 94]) {
      expect(evidenceFor(id, proofs[id])[0].choice).toMatch(/Final (heights|levels)/);
    }
    expect(evidenceFor(16, [1, 1])[0].lesson).toContain('5 boats');
    expect(evidenceFor(16, [1, 2])[0].lesson).toContain('7 boats');
  });
  it('uses measurements from the attempt rather than the sample solution', () => {
    expect(retryHint(8, {}, [0, 0])).toContain('You got 2 for “New voices”');
    expect(retryHint(8, {}, [0, 0])).toContain('at least 8');
    expect(evidenceFor(26, [2, 1])[0].lesson).toContain('caught 8 real cries');
    expect(evidenceFor(26, [1, 0])[0].lesson).toContain('caught 9 real cries');
  });
});
