import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env.config.js';
import { Database, type Queries } from '../database/database.js';

import type { Save } from './crossing.js';
import { evidenceFor, rememberDecision } from './missions.js';
import { correctMoves, freeIds, gateways, guestMarkers, prerequisites } from './quests.js';
import {
  enrol,
  keepWatch,
  liveCount,
  rhythmSchema,
  schedule,
  shift,
  type Rhythm,
} from './rhythm.js';
import { snapshot, updateVoyage, voyageView, type RecordRow } from './voyage.js';
import { nextTemplate } from './watch-email.js';
import { explanationProgress } from './weak-spots.js';

export const deathsSchema = z.record(
  z.string().regex(/^[0-7]$/),
  z
    .array(
      z.object({
        event: z.uuid().transform((event) => event.toLowerCase()),
        at: z.iso.datetime().refine((at) => Date.parse(at) <= Date.now() + 60000),
      }),
    )
    .max(1000),
);

export interface Learner {
  id: string;
  email: string;
  name: string;
  hash: string;
  salt: string;
  paid: number;
  voyage?: Save;
  checkout: string | null;
  seal: string | null;
  issued: string | null;
}
/** Midnight UTC on the Monday that starts the current board and guild week. */
function weekStart(now = new Date()) {
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday;
}

@Injectable()
export class CourseStore {
  private retentionTimer?: NodeJS.Timeout;
  constructor(readonly db = new Database(env)) {}
  async onModuleInit() {
    // Capture moves-only saves from the first edition before serving requests.
    // In particular, keep the old experiments that have no observation trailer.
    await this.archiveLegacy();
    await this.prune();
    this.retentionTimer = setInterval(() => {
      void this.prune().catch(() =>
        Logger.error('Database retention cleanup failed.', 'CourseStore'),
      );
    }, 3600000).unref();
  }
  private async prune() {
    const now = Date.now();
    const cutoff = new Date(now - 90 * 86400000).toISOString();
    await this.db.run('DELETE FROM visitor_events WHERE occurred_at < $1', cutoff);
    await this.db.run('DELETE FROM campaign_events WHERE occurred_at < $1', cutoff);
    await this.db.run('DELETE FROM login_events WHERE occurred_at < $1', cutoff);
    await this.db.run(
      'DELETE FROM bug_reports WHERE created_at < $1',
      new Date(now - 180 * 86400000).toISOString(),
    );
    await this.db.run('DELETE FROM raven_riddles WHERE expires<=$1', now);
    await this.db.run('DELETE FROM admin_sessions WHERE expires<=$1 OR idle_until<=$1', now);
    await this.db.run('DELETE FROM owner_challenges WHERE expires<=$1', now);
    await this.db.run('DELETE FROM owner_audit WHERE occurred_at<$1', now - 90 * 86400000);
  }
  onModuleDestroy() {
    clearInterval(this.retentionTimer);
    return this.db.close();
  }
  async create(email: string, name: string, hash: string, salt: string) {
    const user = await this.db.get<Learner>(
      'INSERT INTO learners(id,email,name,hash,salt,created_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(email) DO NOTHING RETURNING *',
      randomUUID(),
      email,
      name,
      hash,
      salt,
      new Date().toISOString(),
    );
    if (!user)
      throw new BadRequestException('This email is already registered. Sign in to continue.');
    return user;
  }
  byId(id: string) {
    return this.db.get<Learner>('SELECT * FROM learners WHERE id=$1', id);
  }
  byEmail(email: string) {
    return this.db.get<Learner>('SELECT * FROM learners WHERE email=$1', email);
  }
  async session(id: string, expectedHash?: string) {
    const token = randomBytes(32).toString('hex');
    await this.db.transaction(async (tx) => {
      // A concurrent password reset must also invalidate logins already in flight.
      const user = await tx.get('SELECT hash FROM learners WHERE id=$1 FOR UPDATE', id);
      if (!user || (expectedHash && user.hash !== expectedHash)) throw new UnauthorizedException();
      await tx.run('DELETE FROM sessions WHERE expires<=$1', Date.now());
      await tx.run(
        'INSERT INTO sessions VALUES($1,$2,$3)',
        this.digest(token),
        id,
        Date.now() + 30 * 86400000,
      );
    });
    return token;
  }
  digest(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
  learner(token: string) {
    return this.db.get<Learner>(
      'SELECT learners.* FROM learners JOIN sessions ON learners.id=sessions.learner WHERE token=$1 AND expires>$2',
      this.digest(token),
      Date.now(),
    );
  }
  async require(token: string) {
    const user = await this.learner(token);
    if (!user) throw new UnauthorizedException('Sign in to continue.');
    return user;
  }
  // One lifetime membership per learner. A later invoice can supply a more
  // precise date without counting the checkout or a retry as another sale.
  async recordPayment(
    learner: string,
    amount: number,
    invoiceTime?: number | null,
    eventTime?: number,
    tx: Queries = this.db,
  ) {
    const iso = (seconds?: number | null) =>
      seconds ? new Date(seconds * 1000).toISOString() : null;
    await tx.run(
      `INSERT INTO guild_payments(learner,amount_cents,invoice_paid_at,event_at,confirmed_at)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT(learner) DO UPDATE SET
      invoice_paid_at=COALESCE(guild_payments.invoice_paid_at,excluded.invoice_paid_at),
      event_at=COALESCE(guild_payments.event_at,excluded.event_at)`,
      learner,
      amount,
      iso(invoiceTime),
      iso(eventTime),
      new Date().toISOString(),
    );
  }
  async progress(id: string) {
    return (
      await this.db.all<{ quest: number }>(
        'SELECT quest FROM progress WHERE learner=$1 ORDER BY quest',
        id,
      )
    ).map((row) => row.quest);
  }
  async archiveLegacy() {
    const rows = await this.db.all<{ learner: string; quest: number; moves: number[] }>(
      'SELECT learner,quest,moves FROM progress WHERE quest BETWEEN 8 AND 103 AND moves IS NOT NULL AND evidence IS NULL',
    );
    for (const row of rows) {
      const evidence = evidenceFor(row.quest, row.moves, {}, true);
      await this.db.run(
        'UPDATE progress SET evidence=$3 WHERE learner=$1 AND quest=$2 AND evidence IS NULL AND moves=$4',
        row.learner,
        row.quest,
        JSON.stringify(evidence),
        row.moves,
      );
      if (row.quest === 26)
        await this.db.run(
          "UPDATE learners SET voyage=jsonb_set(voyage,'{mirror}',to_jsonb($2::text)) WHERE id=$1 AND NOT (voyage ? 'mirror')",
          row.learner,
          row.moves[0] === 2 ? 'fivefold' : 'double',
        );
    }
  }
  async view(user: Learner) {
    const save =
      (await this.db.get<{ voyage: Save }>('SELECT voyage FROM learners WHERE id=$1', user.id))
        ?.voyage ?? {};
    const rows = await this.db.all<RecordRow & { completed_at: string | null; mark: number }>(
      'SELECT quest,completed_at,evidence,mark FROM progress WHERE learner=$1 ORDER BY quest',
      user.id,
    );
    const completed = rows.map((row) => row.quest);
    const completionDates: Record<number, string | null> = Object.fromEntries(
      rows.map((row) => [row.quest, row.completed_at]),
    );
    const deathCounts: Record<number, number> = {};
    for (const row of await this.db.all(
      'SELECT quest,COUNT(*) AS deaths FROM quest_deaths WHERE learner=$1 GROUP BY quest',
      user.id,
    )) {
      deathCounts[Number(row.quest)] = Number(row.deaths);
    }
    return {
      id: user.id,
      name: user.name,
      paid: Boolean(user.paid),
      completed,
      completionDates,
      deathCounts,
      respawnAt: {},
      seal: (await this.byId(user.id))?.seal ?? null,
      revision: save.revision ?? 0,
      flares: save.flares ?? [],
      marks: Object.fromEntries(rows.map((row) => [row.quest, row.mark])),
      rhythm: await this.rhythm(user.id),
      ...(await explanationProgress(this.db, user.id)),
      voyage: user.paid ? voyageView(save, rows) : undefined,
    };
  }
  async rhythm(learner: string, tx: Queries = this.db, lock = false): Promise<Rhythm> {
    const row = await tx.get<{ rhythm: unknown }>(
      'SELECT rhythm FROM learners WHERE id=$1' + (lock ? ' FOR UPDATE' : ''),
      learner,
    );
    const parsed = rhythmSchema.safeParse(row?.rhythm ?? {});
    return parsed.success ? parsed.data : rhythmSchema.parse({});
  }
  /** The player's local day must be within a day of the server's UTC date. */
  checkDay(day: string) {
    const today = new Date().toISOString().slice(0, 10);
    if (!z.iso.date().safeParse(day).success || day < shift(today, -1) || day > shift(today, 1))
      throw new BadRequestException('Check the date on this device and try again.');
  }
  /**
   * Keeps the daily watch after a finished quest or a daily omen.
   * Both must refer to a quest the server already recorded as complete.
   */
  async keep(
    user: Learner,
    input: {
      kind: 'quest' | 'omen';
      day: string;
      quest: number;
      correct?: boolean;
      gold?: boolean;
    },
  ) {
    this.checkDay(input.day);
    return this.db.transaction(async (tx) => {
      const rhythm = await this.rhythm(user.id, tx, true);
      // gold_today: the mark reached gold within the last day, by the server's clock.
      const star = await tx.get<{ mark: number; gold_today: boolean }>(
        `SELECT mark, COALESCE(gold_at > now() - interval '1 day', false) AS gold_today
        FROM progress WHERE learner=$1 AND quest=$2`,
        user.id,
        input.quest,
      );
      if (!star) throw new ForbiddenException('Finish this quest first.');
      let next =
        input.kind === 'omen'
          ? schedule(rhythm, input.quest, input.day, !!input.correct)
          : enrol(rhythm, input.quest, input.day);
      // Only gold earned on this quest today can rekindle an ember, once a day.
      const kept = keepWatch(next, input.day, input.kind === 'quest' && star.gold_today);
      next = kept.rhythm;
      await tx.run('UPDATE learners SET rhythm=$2 WHERE id=$1', user.id, JSON.stringify(next));
      return { rhythm: next, spent: kept.spent, earned: kept.earned };
    });
  }
  async remind(user: Learner, remind: boolean, offset: number) {
    return this.db.transaction(async (tx) => {
      const current = await this.rhythm(user.id, tx, true);
      const rhythm = {
        ...current,
        remind,
        offset,
        stop: current.stop ?? randomBytes(16).toString('hex'),
      };
      await tx.run('UPDATE learners SET rhythm=$2 WHERE id=$1', user.id, JSON.stringify(rhythm));
      return rhythm;
    });
  }
  /** One-click stop from a reminder email. Unknown or used links do nothing. */
  async stopReminders(learner: string, token: string) {
    if (!/^[a-f0-9]{32}$/.test(token)) return;
    await this.db.run(
      `UPDATE learners SET rhythm=jsonb_set(rhythm,'{remind}','false'::jsonb)
      WHERE id=$1 AND rhythm->>'stop'=$2`,
      learner,
      token,
    );
  }
  /** Queues today's reminder for players whose evening has started and whose watch is unkept. */
  async queueReminders(now = Date.now()) {
    return this.db.transaction(async (tx) => {
      // One server queues at a time; the others skip this round.
      const lock = await tx.get<{ ok: boolean }>(
        "SELECT pg_try_advisory_xact_lock(hashtext('watch-reminders')) AS ok",
      );
      if (!lock?.ok) return 0;
      // The database narrows to opted-in players in their 18:00-21:59 evening with no reminder today.
      const due = await tx.all<{ id: string; rhythm: unknown; template: number | null }>(
        `SELECT l.id,l.rhythm,last.template FROM learners l
        CROSS JOIN LATERAL (SELECT (to_timestamp($1::double precision / 1000) AT TIME ZONE 'UTC')
          + make_interval(mins => COALESCE((l.rhythm->>'offset')::int, 0)) AS t) local
        LEFT JOIN LATERAL (SELECT template FROM watch_reminders w WHERE w.learner=l.id
          ORDER BY day DESC LIMIT 1) last ON true
        WHERE (l.rhythm->>'remind')::boolean IS TRUE
          AND extract(hour FROM local.t) BETWEEN 18 AND 21
          AND NOT EXISTS (SELECT 1 FROM watch_reminders w WHERE w.learner=l.id
            AND w.day=to_char(local.t, 'YYYY-MM-DD'))`,
        now,
      );
      const rows: [string, string, number][] = [];
      for (const row of due) {
        const parsed = rhythmSchema.safeParse(row.rhythm);
        if (!parsed.success || !parsed.data.last || !parsed.data.stop) continue;
        const r = parsed.data;
        const today = new Date(now + r.offset * 60000).toISOString().slice(0, 10);
        // Only a live watch not yet kept today.
        if (r.last === today || liveCount(r, today) === 0) continue;
        const seed = Number(today.replaceAll('-', '')) + r.count;
        rows.push([row.id, today, nextTemplate(row.template ?? undefined, seed)]);
      }
      if (!rows.length) return 0;
      // One statement for the whole batch.
      return (
        await tx.all(
          `INSERT INTO watch_reminders(learner,day,template)
          SELECT * FROM unnest($1::text[], $2::text[], $3::smallint[])
          ON CONFLICT DO NOTHING RETURNING day`,
          rows.map((r) => r[0]),
          rows.map((r) => r[1]),
          rows.map((r) => r[2]),
        )
      ).length;
    });
  }
  /** A guest's watch moves to a new account only when the account has none of its own. */
  async adoptWatch(
    user: Learner,
    watch: { last: string; count: number; best: number; embers?: number },
  ) {
    const today = new Date().toISOString().slice(0, 10);
    // A live watch can be up to three days old: two embers cover the gap, plus time zones.
    if (watch.last < shift(today, -3) || watch.last > shift(today, 1))
      throw new BadRequestException('That watch has already gone out.');
    return this.db.transaction(async (tx) => {
      const rhythm = await this.rhythm(user.id, tx, true);
      if (rhythm.last) return rhythm;
      // Copy only the watch fields, never the request envelope.
      const next = {
        ...rhythm,
        last: watch.last,
        count: watch.count,
        best: Math.max(watch.best, watch.count),
        embers: Math.min(Math.max(watch.embers ?? rhythm.embers, 0), 2),
      };
      await tx.run('UPDATE learners SET rhythm=$2 WHERE id=$1', user.id, JSON.stringify(next));
      return next;
    });
  }
  async setBoardName(user: Learner, name: string | null) {
    try {
      await this.db.run('UPDATE learners SET board_name=$2 WHERE id=$1', user.id, name);
      this.clearBoard();
    } catch (e) {
      if ((e as { code?: string }).code === '23505')
        throw new ConflictException('That name is taken. Try another.');
      throw e;
    }
    return name;
  }
  /** The weekly top 50 of opted-in players, plus the viewer's own place. */
  private boardCache = new Map<
    string,
    { at: number; value: Awaited<ReturnType<CourseStore['readBoard']>> }
  >();
  /** The top 50 change slowly, so serve them from a 30-second cache; the player's own row stays live. */
  async board(learner?: string, period: 'week' | 'all' = 'week') {
    const cached = this.boardCache.get(period);
    const top = cached && Date.now() - cached.at < 30000 ? cached.value.top : undefined;
    if (top && !learner) return { ...cached!.value, you: undefined };
    const value = await this.readBoard(learner, period);
    if (!top)
      this.boardCache.set(period, {
        at: Date.now(),
        value: { ...value, you: undefined, top: value.top.map((r) => ({ ...r, you: false })) },
      });
    return value;
  }
  /** Forget cached boards after a name change so the player sees it at once. */
  private clearBoard() {
    this.boardCache.clear();
  }
  private async readBoard(learner?: string, period: 'week' | 'all' = 'week') {
    const monday = weekStart();
    const since = period === 'all' ? new Date(0) : monday;
    const rows = await this.db.all<{
      learner: string;
      name: string | null;
      points: string;
      place: string;
    }>(
      `SELECT b.learner, l.board_name AS name, b.points, b.place FROM (
        SELECT learner, SUM(points) AS points,
          RANK() OVER (ORDER BY SUM(points) DESC, MAX(earned_at)) AS place
        FROM board_points b JOIN learners l ON l.id=b.learner
        WHERE earned_at>=$1 AND l.board_name IS NOT NULL GROUP BY learner) b
      JOIN learners l ON l.id=b.learner
      WHERE b.place<=50 OR b.learner=$2 ORDER BY b.place`,
      since.toISOString(),
      learner ?? '',
    );
    const me = learner
      ? await this.db.get<{ board_name: string | null; points: string }>(
          `SELECT board_name, (SELECT COALESCE(SUM(points),0) FROM board_points
            WHERE learner=$1 AND earned_at>=$2) AS points FROM learners WHERE id=$1`,
          learner,
          since.toISOString(),
        )
      : undefined;
    return {
      period,
      week: monday.toISOString().slice(0, 10),
      top: rows
        .filter((r) => Number(r.place) <= 50)
        .map((r) => ({
          place: Number(r.place),
          name: r.name!,
          points: Number(r.points),
          you: r.learner === learner,
        })),
      you: me
        ? {
            name: me.board_name,
            points: Number(me.points),
            place: Number(rows.find((r) => r.learner === learner)?.place ?? 0) || null,
          }
        : undefined,
    };
  }
  /** Stars lit by every player since Monday, against a goal that grows with last week. */
  async guildWeek(learner?: string) {
    const monday = weekStart();
    const start = monday.toISOString();
    const before = new Date(monday.getTime() - 7 * 86400000).toISOString();
    const row = await this.db.get<{ week: string; last: string; mine: string }>(
      `SELECT COUNT(*) FILTER (WHERE completed_at>=$1) AS week,
        COUNT(*) FILTER (WHERE completed_at>=$2 AND completed_at<$1) AS last,
        COUNT(*) FILTER (WHERE completed_at>=$1 AND learner=$3) AS mine
      FROM progress WHERE completed_at>=$2`,
      start,
      before,
      learner ?? '',
    );
    const last = Number(row?.last ?? 0);
    return {
      start: start.slice(0, 10),
      stars: Number(row?.week ?? 0),
      goal: Math.max(50, Math.ceil((last * 1.1) / 10) * 10),
      mine: learner ? Number(row?.mine ?? 0) : undefined,
    };
  }
  private checkRevision(save: Save, revision: number) {
    if ((save.revision ?? 0) !== revision)
      throw new ConflictException({
        code: 'SAVE_CHANGED',
        message:
          'Your campaign changed in another window. Reopen this scene to see the latest orders.',
      });
  }
  async voyage(user: Learner, input: unknown, revision: number) {
    if (!user.paid) throw new ForbiddenException('Guild membership required.');
    return this.db.transaction(async (tx) => {
      const row = await tx.get<{ voyage: Save }>(
        'SELECT voyage FROM learners WHERE id=$1 AND paid=1 FOR UPDATE',
        user.id,
      );
      if (!row) throw new ForbiddenException();
      this.checkRevision(row.voyage, revision);
      const rows = await tx.all<RecordRow>(
        'SELECT quest,evidence FROM progress WHERE learner=$1 ORDER BY quest',
        user.id,
      );
      const next = updateVoyage(
        row.voyage,
        rows.map((r) => r.quest),
        input,
      );
      next.revision = revision + 1;
      await tx.run('UPDATE learners SET voyage=$2 WHERE id=$1', user.id, JSON.stringify(next));
      if (next.ending && !row.voyage.ending)
        await tx.run(
          'INSERT INTO completion_emails(learner) VALUES($1) ON CONFLICT DO NOTHING',
          user.id,
        );
      return { ...voyageView(next, rows), owner: user.id };
    });
  }
  async allowed(user: Learner, id: number) {
    if (!Number.isInteger(id) || !prerequisites[id]) throw new NotFoundException();
    if (!freeIds.includes(id) && !user.paid)
      throw new ForbiddenException('Join the guild to enter this constellation.');
    const done = await this.progress(user.id);
    const gateway = gateways[id];
    if (gateway !== undefined && !done.includes(gateway))
      throw new ForbiddenException(
        'Clear this constellation’s gateway quest in the Inference Atlas first.',
      );
    if (!prerequisites[id].every((p) => done.includes(p)))
      throw new ForbiddenException('Complete the preceding quests first.');
  }
  async death(user: Learner, id: number, event: string, at?: string) {
    await this.allowed(user, id);
    const parsed = z.uuid().safeParse(event);
    if (!parsed.success) throw new BadRequestException('Enter a valid death event UUID.');
    await this.db.run(
      'INSERT INTO quest_deaths(learner,quest,event,died_at) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      user.id,
      id,
      parsed.data.toLowerCase(),
      at ? Math.min(Date.now(), Date.parse(at)) : Date.now(),
    );
  }
  // Marks are personal bests reported by the client. They never affect access or the seal.
  /** Returns true only on the first transition to gold or higher. */
  private async raiseMark(tx: Queries, learner: string, id: number, mark: number) {
    const row = await tx.get<{ before: number; after: number }>(
      `UPDATE progress p SET mark=GREATEST(p.mark,$3) FROM (SELECT mark AS before FROM progress
        WHERE learner=$1 AND quest=$2 FOR UPDATE) old
      WHERE p.learner=$1 AND p.quest=$2 RETURNING old.before, p.mark AS after`,
      learner,
      id,
      mark,
    );
    return !!row && row.before < 3 && row.after >= 3;
  }
  private async award(tx: Queries, learner: string, points: number) {
    if (points > 0)
      await tx.run(
        'INSERT INTO board_points(learner,points) VALUES($1,$2)',
        learner,
        Math.min(points, 4),
      );
  }
  async answer(
    user: Learner,
    id: number,
    moves: number[],
    flare = false,
    revision?: number,
    mark = 1,
    day?: string,
  ) {
    await this.allowed(user, id);
    if (day) this.checkDay(day);
    return this.db.transaction(async (tx) => {
      const row = await tx.get<{ voyage: Save }>(
        'SELECT voyage FROM learners WHERE id=$1 FOR UPDATE',
        user.id,
      );
      if (!row) throw new UnauthorizedException();
      const save = row.voyage;
      if (revision !== undefined) this.checkRevision(save, revision);
      if (!correctMoves(id, moves, save)) return false;
      const fresh = !(await tx.get(
        'SELECT 1 FROM progress WHERE learner=$1 AND quest=$2',
        user.id,
        id,
      ));
      await this.complete(tx, user.id, id, new Date().toISOString(), true);
      // A flare or a recalled boss crew rules out a flawless run.
      const firstGold = await this.raiseMark(tx, user.id, id, flare ? Math.min(mark, 2) : mark);
      // Marks are reported by the player, so only a newly graded star scores on the board.
      if (fresh) await this.award(tx, user.id, 1);
      // Remember when gold was first earned; embers rekindle only from today's gold.
      if (firstGold)
        await tx.run(
          'UPDATE progress SET gold_at=COALESCE(gold_at, now()) WHERE learner=$1 AND quest=$2',
          user.id,
          id,
        );
      // New clients save the watch with the clear. A late watch response must never
      // overwrite an explanation submitted immediately after the victory screen opens.
      if (day) {
        const rhythm = enrol(await this.rhythm(user.id, tx), id, day);
        const kept = keepWatch(rhythm, day, firstGold);
        await tx.run(
          'UPDATE learners SET rhythm=$2 WHERE id=$1',
          user.id,
          JSON.stringify(kept.rhythm),
        );
      }
      if (id >= 8)
        await tx.run(
          'UPDATE progress SET moves=$3,evidence=$4 WHERE learner=$1 AND quest=$2',
          user.id,
          id,
          moves,
          JSON.stringify(evidenceFor(id, moves, save)),
        );
      if (save.turns?.length) save.tide = snapshot(save);
      const flares = new Set(save.flares);
      if (flare) flares.add(id);
      else flares.delete(id);
      save.flares = [...flares].sort((a, b) => a - b);
      if (id >= 8) rememberDecision(save, id, moves);
      if (id === 5) save.ash = moves.slice(3, 5).includes(4);
      if (id === 34) save.widePool = moves[0] === 2;
      if (id === 26) save.mirror = moves[0] === 2 ? 'fivefold' : 'double';
      save.revision = (save.revision ?? 0) + 1;
      await tx.run('UPDATE learners SET voyage=$2 WHERE id=$1', user.id, JSON.stringify(save));
      return true;
    });
  }
  private async complete(
    tx: Queries,
    learner: string,
    id: number,
    completedAt: string | null,
    graded = false,
  ) {
    await tx.run(
      'INSERT INTO progress(learner,quest,completed_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
      learner,
      id,
      completedAt,
    );
    if (id === 5 && graded)
      await tx.run(
        'UPDATE learners SET seal=COALESCE(seal,$1),issued=COALESCE(issued,$2) WHERE id=$3',
        randomUUID(),
        new Date().toISOString().slice(0, 10),
        learner,
      );
  }
  async merge(
    user: Learner,
    answers: number[],
    completionDates: (string | null)[] = [],
    deaths: Record<string, { event: string; at: string }[]> = {},
    flares: number[] = [],
    ash = false,
    marks: Record<string, number> = {},
  ) {
    const parsed = deathsSchema.safeParse(deaths);
    if (!parsed.success)
      throw new BadRequestException('Enter valid guest death events for quests 0 to 7.');
    if (!answers.length && !Object.keys(parsed.data).length) return;
    await this.db.transaction(async (tx) => {
      const saved = await tx.get<{ voyage: Save }>(
        'SELECT voyage FROM learners WHERE id=$1 FOR UPDATE',
        user.id,
      );
      const imported: number[] = [];
      const done = new Set(
        (await tx.all('SELECT quest FROM progress WHERE learner=$1', user.id)).map(
          (row) => row.quest,
        ),
      );
      for (const [index, id] of freeIds.entries()) {
        if (answers[index] === guestMarkers[index] && prerequisites[id].every((p) => done.has(p))) {
          await this.complete(tx, user.id, id, completionDates[index] ?? null);
          // A flare caps the mark at silver, as it does for a graded answer.
          const mark = marks[id] ?? 1;
          await this.raiseMark(tx, user.id, id, flares.includes(id) ? Math.min(mark, 2) : mark);
          if (!done.has(id)) imported.push(id);
          done.add(id);
        }
      }
      if (saved && imported.length) {
        const save = saved.voyage;
        if (imported.includes(5)) save.ash = ash;
        save.flares = [
          ...new Set([...(save.flares ?? []), ...imported.filter((id) => flares.includes(id))]),
        ];
        save.revision = (save.revision ?? 0) + 1;
        await tx.run('UPDATE learners SET voyage=$2 WHERE id=$1', user.id, JSON.stringify(save));
      }
      const events = Object.entries(parsed.data).flatMap(([quest, rows]) =>
        rows.map(({ event, at }) => ({ quest: Number(quest), event, died_at: Date.parse(at) })),
      );
      if (events.length)
        await tx.run(
          `INSERT INTO quest_deaths(learner,quest,event,died_at)
        SELECT $1,quest,event,died_at FROM jsonb_to_recordset($2::jsonb) AS deaths(quest int,event text,died_at bigint)
        ON CONFLICT DO NOTHING`,
          user.id,
          JSON.stringify(events),
        );
    });
  }
}
