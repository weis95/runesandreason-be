import { ConflictException, ForbiddenException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { CourseStore, Learner } from './course.store.js';
import { explanations } from './explain-content.js';
import { enrol, keepWatch, schedule } from './rhythm.js';
import { explanationProgress, isBoss, targetFor } from './weak-spots.js';

/**
 * "Why did that work?" prompts (self-explanation; Bisra et al. 2018, Johnson & Mayer 2010).
 * The content and the right answer stay on the server. The browser gets the question and the
 * choices in a shuffled order, sends back a position, and only then learns the verdict.
 */
function order(seed: string) {
  const h = createHash('sha256').update(seed).digest();
  const shown = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = h[i] % (i + 1);
    [shown[i], shown[j]] = [shown[j], shown[i]];
  }
  return shown;
}
const seedFor = (quest: number, learner?: string) =>
  'explain:' + (learner ?? 'guest') + ':' + quest;

// Rotate all three choices for the boss, so memorizing a letter cannot solve the challenge.
function shownFor(quest: number, learner?: string, boss?: number) {
  const seed = seedFor(quest, learner);
  const original = order(seed);
  if (boss === undefined) return original;
  const offset = 1 + (order(seed + ':boss:' + boss)[0] % 2);
  return [...original.slice(offset), ...original.slice(0, offset)];
}

export function prompt(quest: number, learner?: string, boss?: number) {
  const e = explanations[quest];
  if (!e) return undefined;
  return {
    quest,
    question: e.question,
    choices: shownFor(quest, learner, boss).map((i) => e.choices[i].text),
  };
}

/** Grades a shown position and returns the explanation for it. */
function grade(quest: number, position: number, learner?: string, boss?: number) {
  const e = explanations[quest];
  if (!e) throw new ConflictException('This quest has no explanation prompt.');
  const shown = shownFor(quest, learner, boss);
  const picked = e.choices[shown[position]];
  if (!picked) throw new ConflictException('Choose one of the reasons shown.');
  const right = shown.findIndex((i) => !e.choices[i].contrast);
  return {
    choice: shown[position],
    verdict: {
      correct: !picked.contrast,
      right,
      contrast: picked.contrast,
      principle: e.principle,
    },
  };
}

/** Guests are graded too, but nothing is stored or rewarded. */
export function explainAsGuest(quest: number, position: number) {
  if (quest > 7) throw new ForbiddenException('Sign in to continue.');
  return { ...grade(quest, position).verdict, ember: false };
}

/** The boss repeats a missed principle with a fresh order of choices. */
export async function bossChallenge(store: CourseStore, user: Learner, boss: number) {
  if (!isBoss(boss)) return;
  const quest = await targetFor(store.db, user.id, boss);
  if (quest === undefined || (await store.progress(user.id)).includes(boss)) return;
  return prompt(quest, user.id, boss);
}

export async function explain(
  store: CourseStore,
  user: Learner,
  input: { quest: number; choice: number; day: string; boss?: number },
) {
  const { quest, day, boss } = input;
  store.checkDay(day);
  if (!user.paid && quest >= 8) throw new ForbiddenException('Join the guild first.');
  if (boss !== undefined) await store.allowed(user, boss);
  return store.db.transaction(async (tx) => {
    // All awards and corrections are serialized with the quest and watch saves.
    let rhythm = await store.rhythm(user.id, tx, true);
    const star = await tx.get(
      'SELECT 1 FROM progress WHERE learner=$1 AND quest=$2',
      user.id,
      quest,
    );
    if (!star) throw new ForbiddenException('Finish this quest first.');
    if (
      boss !== undefined &&
      ((await targetFor(tx, user.id, boss)) !== quest ||
        (await tx.get('SELECT 1 FROM progress WHERE learner=$1 AND quest=$2', user.id, boss)))
    )
      throw new ConflictException('This challenge has changed. You can continue the fight.');
    const { verdict, choice } = grade(quest, input.choice, user.id, boss);
    const previous = await tx.get<{ correct: boolean }>(
      'SELECT correct FROM explanations WHERE learner=$1 AND quest=$2',
      user.id,
      quest,
    );
    await tx.run(
      `INSERT INTO explanations(learner,quest,choice,correct,misses) VALUES($1,$2,$3,$4,$5)
      ON CONFLICT (learner,quest) DO UPDATE SET choice=$3, correct=$4, answered_at=now(),
        misses=CASE WHEN $4 THEN 0 ELSE LEAST(32767, explanations.misses + 1) END`,
      user.id,
      quest,
      choice,
      verdict.correct,
      verdict.correct ? 0 : 1,
    );
    let ember = false;
    // A replay can repair a missed principle, but can never claim a first-answer ember.
    if (!previous && verdict.correct) {
      const kept = keepWatch(rhythm, day, true);
      ember = kept.earned;
      rhythm = kept.rhythm;
    }
    const due = rhythm.review[quest]?.[0];
    if (!verdict.correct || previous?.correct === false || (due && due <= day))
      rhythm = schedule(rhythm, quest, day, verdict.correct);
    else rhythm = enrol(rhythm, quest, day);
    await tx.run('UPDATE learners SET rhythm=$2 WHERE id=$1', user.id, JSON.stringify(rhythm));
    return {
      ...verdict,
      ember,
      rhythm,
      guard: boss !== undefined && verdict.correct,
      learned: verdict.correct && !previous?.correct,
      ...(await explanationProgress(tx, user.id)),
    };
  });
}
