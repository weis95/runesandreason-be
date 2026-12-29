import type { Queries } from '../database/database.js';
import { region } from './districts.js';

export async function explanationProgress(db: Queries, learner: string) {
  const rows = await db.all<{ quest: number; correct: boolean }>(
    'SELECT quest, correct FROM explanations WHERE learner=$1 ORDER BY misses DESC, answered_at DESC, quest',
    learner,
  );
  return {
    weak: rows.filter((r) => !r.correct).map((r) => r.quest),
    explained: rows.filter((r) => r.correct).map((r) => r.quest),
  };
}

// A boss only challenges a missed principle from its own constellation.
export function isBoss(id: number) {
  return id === 5 || (id >= 28 && id <= 103 && id === 28 + region(id) * 15);
}

export async function targetFor(db: Queries, learner: string, boss: number) {
  if (!isBoss(boss)) return;
  const { weak } = await explanationProgress(db, learner);
  return weak.find(
    (q) => !isBoss(q) && (boss === 5 ? q < 8 : q >= 8 && region(q) === region(boss)),
  );
}
