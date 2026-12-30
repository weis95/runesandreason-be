import { ConflictException, ForbiddenException } from '@nestjs/common';
import { applications } from './applications.js';
import { choiceOrder } from './choice-order.js';
import type { CourseStore, Learner } from './course.store.js';
import { explanations } from './explain-content.js';
import { enrol, keepWatch, schedule } from './rhythm.js';
import { explanationProgress, isBoss, targetFor } from './weak-spots.js';

/**
 * "Why did that work?" prompts (self-explanation; Bisra et al. 2018, Johnson & Mayer 2010).
 * The content and the right answer stay on the server. The browser gets the question and the
 * choices in a shuffled order, sends back a position, and only then learns the verdict.
 */
const seedFor = (quest: number, learner?: string) =>
  'explain:' + (learner ?? 'guest') + ':' + quest;

// Rotate all three choices for the boss, so memorizing a letter cannot solve the challenge.
function shownFor(quest: number, learner?: string, boss?: number) {
  const seed = seedFor(quest, learner);
  const original = choiceOrder(seed);
  if (boss === undefined) return original;
  const offset = 1 + (choiceOrder(seed + ':boss:' + boss)[0] % 2);
  return [...original.slice(offset), ...original.slice(0, offset)];
}

export function prompt(quest: number, learner?: string, boss?: number) {
  const e = explanations[quest];
  if (!e) return undefined;
  const order = shownFor(quest, learner, boss);
  if (boss !== undefined) {
    const [question, answer, second, third] = applications[quest];
    // Map the new case onto the same correct index before rotating. An already-open
    // fight still grades correctly across a rolling release.
    const alternatives = [second, third];
    const choices = e.choices.map((c) => (c.contrast ? alternatives.shift()! : answer));
    return { quest, question, choices: order.map((i) => choices[i]) };
  }
  return { quest, question: e.question, choices: order.map((i) => e.choices[i].text) };
}

/** Grades a shown position and returns the explanation for it. */
function grade(quest: number, position: number, learner?: string, boss?: number) {
  const e = explanations[quest];
  if (!e) throw new ConflictException('This quest has no explanation prompt.');
  const shown = shownFor(quest, learner, boss);
  const picked = e.choices[shown[position]];
  if (!picked) throw new ConflictException('Choose one of the reasons shown.');
  const right = shown.findIndex((i) => !e.choices[i].contrast);
  const [question, answer, , , why] = applications[quest];
  return {
    choice: shown[position],
    verdict: {
      correct: !picked.contrast,
      right,
      contrast: boss === undefined ? picked.contrast : undefined,
      principle: boss === undefined ? e.principle : why,
      // Never send the transfer example before a successful explanation.
      reflection: boss === undefined && !picked.contrast ? { question, answer, why } : undefined,
    },
  };
}

/** Guests are graded too, but nothing is stored or rewarded. */
export function explainAsGuest(quest: number, position: number) {
  if (quest > 7) throw new ForbiddenException('Sign in to continue.');
  return { ...grade(quest, position).verdict, ember: false };
}

/** The boss tests a missed principle in a different situation. */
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
      `INSERT INTO explanations(learner,quest,choice,correct,misses,boss) VALUES($1,$2,$3,$4,$5,$6)
      ON CONFLICT (learner,quest) DO UPDATE SET choice=$3, correct=$4, boss=$6, answered_at=now(),
        misses=CASE WHEN $4 THEN 0 ELSE LEAST(32767, explanations.misses + 1) END`,
      user.id,
      quest,
      choice,
      verdict.correct,
      verdict.correct ? 0 : 1,
      boss ?? null,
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
