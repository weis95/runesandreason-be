import { expect, it } from 'vitest';
import { testStore } from '../../test/database.js';
import { winningMoves } from './quests.js';

it('ranks only opted-in players by server-graded stars and mark gains', async () => {
  const store = await testStore();
  try {
    const ada = await store.create('ada-board@example.test', 'Ada Secret', 'hash', 'salt');
    const bo = await store.create('bo-board@example.test', 'Bo Secret', 'hash', 'salt');
    const hidden = await store.create('hidden-board@example.test', 'Hidden', 'hash', 'salt');
    await store.answer(ada, 0, winningMoves[0], false, undefined, 1); // new star: 1
    await store.answer(ada, 0, winningMoves[0], false, undefined, 3); // bronze to gold: 2
    await store.answer(ada, 0, winningMoves[0], false, undefined, 3); // no gain
    await store.answer(bo, 0, winningMoves[0], true, undefined, 4); // star, flare caps at silver: 2
    await store.answer(hidden, 0, winningMoves[0], false, undefined, 4); // star + 3 tiers, not listed
    await store.answer(bo, 1, [], false, undefined, 4); // wrong: nothing
    expect((await store.board()).top).toEqual([]);
    await store.setBoardName(ada, 'Starling');
    await store.setBoardName(bo, 'Brisk');
    await expect(store.setBoardName(hidden, 'Brisk')).rejects.toThrow('taken');
    const board = await store.board(bo.id);
    expect(board.top).toEqual([
      { place: 1, name: 'Starling', points: 3, you: false },
      { place: 2, name: 'Brisk', points: 2, you: true },
    ]);
    expect(board.you).toEqual({ name: 'Brisk', points: 2, place: 2 });
    expect(JSON.stringify(board)).not.toMatch(/Secret|@example/);
    expect((await store.board(hidden.id)).you).toEqual({ name: null, points: 4, place: null });
    expect((await store.board(undefined, 'all')).top).toHaveLength(2);
    await store.setBoardName(ada, null);
    expect((await store.board()).top.map((r) => r.name)).toEqual(['Brisk']);
  } finally {
    await store.onModuleDestroy();
  }
});
