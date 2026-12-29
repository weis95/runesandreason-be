import { expect, it } from 'vitest';
import { testStore } from '../../test/database.js';
import { winningMoves } from './quests.js';

it('ranks only opted-in players by newly graded stars, not self-reported marks', async () => {
  const store = await testStore();
  try {
    const ada = await store.create('ada-board@example.test', 'Ada Secret', 'hash', 'salt');
    const bo = await store.create('bo-board@example.test', 'Bo Secret', 'hash', 'salt');
    const hidden = await store.create('hidden-board@example.test', 'Hidden', 'hash', 'salt');
    await store.answer(ada, 0, winningMoves[0], false, undefined, 1); // new star: 1
    await store.answer(ada, 0, winningMoves[0], false, undefined, 4); // a claimed mark: nothing
    await store.answer(ada, 1, winningMoves[1], false, undefined, 1); // new star: 1
    await store.answer(bo, 0, winningMoves[0], true, undefined, 4); // new star: 1
    await store.answer(hidden, 0, winningMoves[0], false, undefined, 4); // new star, not listed
    await store.answer(bo, 1, [], false, undefined, 4); // wrong: nothing
    expect((await store.board()).top).toEqual([]);
    await store.setBoardName(ada, 'Starling');
    await store.setBoardName(bo, 'Brisk');
    await expect(store.setBoardName(hidden, 'Brisk')).rejects.toThrow('taken');
    await expect(store.setBoardName(hidden, 'BRISK')).rejects.toThrow('taken');
    const board = await store.board(bo.id);
    expect(board.top).toEqual([
      { place: 1, name: 'Starling', points: 2, you: false },
      { place: 2, name: 'Brisk', points: 1, you: true },
    ]);
    expect(board.you).toEqual({ name: 'Brisk', points: 1, place: 2 });
    expect(JSON.stringify(board)).not.toMatch(/Secret|@example/);
    expect((await store.board(hidden.id)).you).toEqual({ name: null, points: 1, place: null });
    expect((await store.board(undefined, 'all')).top).toHaveLength(2);
    await store.setBoardName(ada, null);
    expect((await store.board()).top.map((r) => r.name)).toEqual(['Brisk']);
  } finally {
    await store.onModuleDestroy();
  }
});
