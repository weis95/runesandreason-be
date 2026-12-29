import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { Queries } from '../database/database.js';
import type { CourseStore, Learner } from './course.store.js';
import { errandById, errands, flawNames } from './errands.js';
import { rhythmSchema } from './rhythm.js';

const durations = [0.25, 3, 9] as const;
/** Trust (successful errands) needed to wake each familiar. */
// With six unique errands, leave three for the first full team outing.
const slotTrust = [0, 1, 3];
const names = ['Wick', 'Ash', 'Tallow'];

interface Row {
  id: string;
  slot: number;
  errand: string;
  choice: number;
  shown: number[];
  hours: string;
  started_at: Date;
  ends_at: Date;
  success: boolean;
  collected_at: Date | null;
}

/** The order options are shown in, so the sound instruction is not always in the same place. */
function order(learner: string, errand: string, attempt: number) {
  const h = createHash('sha256')
    .update(learner + errand + attempt)
    .digest();
  const shown = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = h[i] % (i + 1);
    [shown[i], shown[j]] = [shown[j], shown[i]];
  }
  return shown;
}

async function state(db: Queries, learner: string) {
  const rows = await db.all<Row>(
    'SELECT * FROM familiar_errands WHERE learner=$1 ORDER BY started_at DESC',
    learner,
  );
  const done = new Set(
    (await db.all<{ quest: number }>('SELECT quest FROM progress WHERE learner=$1', learner)).map(
      (r) => r.quest,
    ),
  );
  const won = new Set(rows.filter((r) => r.collected_at && r.success).map((r) => r.errand));
  return { rows, done, won, trust: won.size };
}

function offerFor(learner: string, s: Awaited<ReturnType<typeof state>>, busy: Set<string>) {
  const errand = errands.find((e) => !s.won.has(e.id) && s.done.has(e.after) && !busy.has(e.id));
  if (!errand) return undefined;
  const attempt = s.rows.filter((r) => r.errand === errand.id).length;
  const shown = order(learner, errand.id, attempt);
  return {
    id: errand.id,
    title: errand.title,
    brief: errand.brief,
    options: shown.map((i) => errand.options[i].text),
    durations,
    retry: attempt > 0,
  };
}

export async function familiars(store: CourseStore, user: Learner, tx: Queries = store.db) {
  const s = await state(tx, user.id);
  const now = (await tx.get<{ now: Date }>('SELECT now() AS now'))!.now;
  const open = s.rows.filter((r) => !r.collected_at);
  const busy = new Set(open.map((r) => r.errand));
  const slots = slotTrust.map((need, slot) => {
    const row = open.find((r) => r.slot === slot);
    const errand = row && errandById(row.errand);
    const offer = !row && s.trust >= need ? offerFor(user.id, s, busy) : undefined;
    if (offer) busy.add(offer.id);
    return {
      slot,
      name: names[slot],
      awake: s.trust >= need,
      wakesAt: need,
      running:
        row && errand
          ? {
              title: errand.title,
              instruction: errand.options[row.choice].text,
              hours: Number(row.hours),
              startedAt: row.started_at.toISOString(),
              endsAt: row.ends_at.toISOString(),
              ready: row.ends_at <= now,
            }
          : undefined,
      offer,
    };
  });
  const log = s.rows
    .filter((r) => r.collected_at)
    .slice(0, 8)
    .flatMap((r) => {
      const errand = errandById(r.errand);
      if (!errand) return [];
      const option = errand.options[r.choice];
      return [
        {
          title: errand.title,
          success: r.success,
          result: option.result,
          at: r.collected_at!.toISOString(),
        },
      ];
    });
  return { now: now.toISOString(), trust: s.trust, slots, log, total: errands.length };
}

export async function sendFamiliar(
  store: CourseStore,
  user: Learner,
  input: { slot: number; errand: string; choice: number; hours: number },
) {
  return store.db.transaction(async (tx) => {
    // Serialize sends per player so two tabs cannot double-book a familiar.
    await tx.get('SELECT id FROM learners WHERE id=$1 FOR UPDATE', user.id);
    const view = await familiars(store, user, tx);
    const slot = view.slots[input.slot];
    if (!slot?.awake) throw new ForbiddenException('This familiar is still asleep.');
    if (slot.running) throw new ConflictException('This familiar is already on an errand.');
    if (slot.offer?.id !== input.errand)
      throw new ConflictException('That errand is no longer on offer. Reopen the familiars.');
    const errand = errandById(input.errand)!;
    const attempt = (
      await tx.all(
        'SELECT 1 FROM familiar_errands WHERE learner=$1 AND errand=$2',
        user.id,
        errand.id,
      )
    ).length;
    const shown = order(user.id, errand.id, attempt);
    const choice = shown[input.choice];
    if (choice === undefined || !durations.includes(input.hours as (typeof durations)[number]))
      throw new BadRequestException();
    await tx.run(
      `INSERT INTO familiar_errands(learner,slot,errand,choice,shown,hours,ends_at,success)
      VALUES($1,$2,$3,$4,$5,$6,now() + make_interval(secs => $7),$8)`,
      user.id,
      input.slot,
      errand.id,
      choice,
      shown,
      input.hours,
      Math.round(input.hours * 3600),
      !errand.options[choice].flaw,
    );
    return familiars(store, user, tx);
  });
}

export async function collectFamiliar(store: CourseStore, user: Learner, slot: number) {
  return store.db.transaction(async (tx) => {
    // Serialize collections per player so the daily overnight cap holds across parallel requests.
    await tx.get('SELECT id FROM learners WHERE id=$1 FOR UPDATE', user.id);
    const row = await tx.get<Row>(
      `UPDATE familiar_errands SET collected_at=now()
      WHERE learner=$1 AND slot=$2 AND collected_at IS NULL AND ends_at<=now() RETURNING *`,
      user.id,
      slot,
    );
    if (!row) throw new ConflictException('Your familiar has not returned yet.');
    const errand = errandById(row.errand)!;
    const option = errand.options[row.choice];
    const sound = errand.options.find((o) => !o.flaw)!;
    const hours = Number(row.hours);
    let bank: number | undefined;
    let points = 0;
    if (row.success) {
      if (hours >= 3) {
        const saved = await tx.get<{ rhythm: unknown }>(
          'SELECT rhythm FROM learners WHERE id=$1 FOR UPDATE',
          user.id,
        );
        const r = rhythmSchema.safeParse(saved?.rhythm ?? {});
        if (r.success && r.data.embers < 2) {
          bank = r.data.embers + 1;
          await tx.run(
            'UPDATE learners SET rhythm=$2 WHERE id=$1',
            user.id,
            JSON.stringify({ ...r.data, embers: bank }),
          );
        }
      }
      if (hours === 9) {
        // Leaderboard points from waiting are capped at one overnight errand a day.
        const today = await tx.get(
          `SELECT 1 FROM familiar_errands WHERE learner=$1 AND id<>$2 AND success AND hours=9
          AND collected_at>=date_trunc('day', now())`,
          user.id,
          row.id,
        );
        if (!today) {
          points = 2;
          await tx.run('INSERT INTO board_points(learner,points) VALUES($1,2)', user.id);
        }
      }
    }
    return {
      report: {
        title: errand.title,
        success: row.success,
        instruction: option.text,
        result: option.result,
        why: option.why,
        flaw: option.flaw ? flawNames[option.flaw] : undefined,
        sound: row.success ? undefined : sound.text,
        rewards: { ember: bank !== undefined, bank, points, trust: row.success },
      },
      view: await familiars(store, user, tx),
    };
  });
}

/** Familiars waiting to be collected, for the evening email. */
export async function returnedCount(db: Queries, learner: string) {
  const row = await db.get<{ n: string }>(
    'SELECT COUNT(*) AS n FROM familiar_errands WHERE learner=$1 AND collected_at IS NULL AND ends_at<=now()',
    learner,
  );
  return Number(row?.n ?? 0);
}
