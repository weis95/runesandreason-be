import { z } from 'zod';

/** Days are the player's local calendar dates, reported as YYYY-MM-DD. */
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const rhythmSchema = z.object({
  last: day.optional(),
  count: z.int().min(0).max(100000).default(0),
  best: z.int().min(0).max(100000).default(0),
  embers: z.int().min(0).max(2).default(2),
  // Each quest's next review day and the gap in days that led to it.
  review: z
    .record(z.string().regex(/^\d{1,3}$/), z.tuple([day, z.int().min(1).max(120)]))
    .default({}),
  remind: z.boolean().default(false),
  // Minutes east of UTC, so the reminder arrives in the player's evening.
  offset: z.int().min(-840).max(840).default(0),
  // Random per-player token for the one-click stop link in reminder emails.
  stop: z
    .string()
    .regex(/^[a-f0-9]{32}$/)
    .optional(),
  // The last day a gold mark or a first answer rekindled an ember. At most one rekindle a day.
  kindled: day.optional(),
});
export type Rhythm = z.infer<typeof rhythmSchema>;

export function shift(date: string, days: number) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
const gap = (a: string, b: string) =>
  Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);

const maxEmbers = 2;

/**
 * Keeps the watch for one play on `today`. A missed day spends a banked ember
 * instead of breaking the watch; two embers cover two missed days.
 */
export function keepWatch(r: Rhythm, today: string, gold = false) {
  const out = { ...r };
  let spent = 0;
  if (r.last === today) {
    // Already kept today.
  } else if (!r.last) {
    out.count = 1;
  } else if (gap(r.last, today) < 1) {
    // A clock moved backwards. Keep the watch as it is.
  } else {
    const missed = gap(r.last, today) - 1;
    if (missed === 0) out.count = r.count + 1;
    else if (missed <= r.embers) {
      spent = missed;
      out.embers = r.embers - missed;
      out.count = r.count + 1;
    } else {
      out.count = 1;
      // A fresh start comes with a full bank, which keeps new watches alive.
      out.embers = maxEmbers;
    }
  }
  if (!r.last || r.last < today) out.last = today;
  // Gold marks and correct first answers share a daily allowance.
  let earned = false;
  if (gold && out.last === today && out.embers < maxEmbers && (!r.kindled || r.kindled < today)) {
    out.embers += 1;
    out.kindled = today;
    earned = true;
  }
  out.best = Math.max(out.best, out.count);
  return { rhythm: out, spent, earned };
}

/** The watch as the player sees it on `today`: alive while embers can cover the gap. */
export function liveCount(r: Rhythm, today: string) {
  if (!r.last) return 0;
  const missed = gap(r.last, today) - 1;
  return missed <= r.embers ? r.count : 0;
}

/** Spaced review: a correct recall doubles the gap, a miss brings the quest back tomorrow. */
export function schedule(r: Rhythm, quest: number, today: string, correct: boolean) {
  const previous = r.review[quest]?.[1] ?? 1;
  const next = correct ? Math.min(previous * 2 + (previous === 1 ? 1 : 0), 120) : 1;
  return { ...r, review: { ...r.review, [quest]: [shift(today, next), next] as [string, number] } };
}

/** First finish of a quest: review it again in three days. */
export function enrol(r: Rhythm, quest: number, today: string) {
  if (r.review[quest]) return r;
  return { ...r, review: { ...r.review, [quest]: [shift(today, 3), 3] as [string, number] } };
}
