import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env.config.js';
import { Database, type Queries } from '../database/database.js';
import { isBossOrder } from './encounters.js';

import { freeIds, gateways, guestMarkers, prerequisites, winningMoves } from './quests.js';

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
  checkout: string | null;
  seal: string | null;
  issued: string | null;
}
@Injectable()
export class CourseStore {
  private retentionTimer?: NodeJS.Timeout;
  constructor(readonly db = new Database(env)) {}
  async onModuleInit() {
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
  async view(user: Learner) {
    const rows = await this.db.all<{ quest: number; completed_at: string | null }>(
      'SELECT quest,completed_at FROM progress WHERE learner=$1 ORDER BY quest',
      user.id,
    );
    const completed = rows.map((row) => row.quest);
    const completionDates: Record<number, string | null> = Object.fromEntries(
      rows.map((row) => [row.quest, row.completed_at]),
    );
    const deathCounts: Record<number, number> = {},
      respawnAt: Record<number, number> = {};
    for (const row of await this.db.all(
      'SELECT quest,COUNT(*) AS deaths,MAX(died_at) AS latest FROM quest_deaths WHERE learner=$1 GROUP BY quest',
      user.id,
    )) {
      const id = Number(row.quest),
        deadline = Number(row.latest) + 30000;
      deathCounts[id] = Number(row.deaths);
      if (deadline > Date.now()) respawnAt[id] = deadline;
    }
    return {
      id: user.id,
      name: user.name,
      paid: Boolean(user.paid),
      completed,
      completionDates,
      deathCounts,
      respawnAt,
      seal: (await this.byId(user.id))?.seal ?? null,
    };
  }
  async allowed(user: Learner, id: number, checkCooldown = true) {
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
    if (checkCooldown) {
      const latest = (
        await this.db.get(
          'SELECT MAX(died_at) AS latest FROM quest_deaths WHERE learner=$1 AND quest=$2',
          user.id,
          id,
        )
      )?.latest;
      if (latest !== null && latest !== undefined && Number(latest) + 30000 > Date.now())
        throw new HttpException(
          'You have fallen. Wait for the 30-second respawn cooldown before trying this quest again.',
          429,
        );
    }
  }
  async death(user: Learner, id: number, event: string, at?: string) {
    await this.allowed(user, id, false);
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
  async answer(user: Learner, id: number, moves: number[], order: number[] = [0, 1, 2, 3, 4]) {
    await this.allowed(user, id);
    if (!isBossOrder(order))
      throw new BadRequestException('Boss order must contain each trial from 0 to 4 exactly once.');
    const expected = id === 5 ? order.map((i) => winningMoves[5][i]) : winningMoves[id];
    if (JSON.stringify(moves) !== JSON.stringify(expected)) return false;
    await this.db.transaction(async (tx) => {
      await tx.get('SELECT id FROM learners WHERE id=$1 FOR UPDATE', user.id);
      await this.complete(tx, user.id, id, new Date().toISOString(), true);
    });
    return true;
  }
  private async complete(
    tx: Queries,
    learner: string,
    id: number,
    completedAt: string | null,
    graded = false,
  ) {
    const inserted = await tx.run(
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
    if (inserted)
      await tx.run(
        `INSERT INTO completion_emails(learner)
      SELECT learner FROM progress WHERE learner=$1 AND quest BETWEEN 0 AND $2
      GROUP BY learner HAVING COUNT(*)=$3 ON CONFLICT DO NOTHING`,
        learner,
        prerequisites.length - 1,
        prerequisites.length,
      );
  }
  async merge(
    user: Learner,
    answers: number[],
    completionDates: (string | null)[] = [],
    deaths: Record<string, { event: string; at: string }[]> = {},
  ) {
    const parsed = deathsSchema.safeParse(deaths);
    if (!parsed.success)
      throw new BadRequestException('Enter valid guest death events for quests 0 to 7.');
    if (!answers.length && !Object.keys(parsed.data).length) return;
    await this.db.transaction(async (tx) => {
      await tx.get('SELECT id FROM learners WHERE id=$1 FOR UPDATE', user.id);
      const done = new Set(
        (await tx.all('SELECT quest FROM progress WHERE learner=$1', user.id)).map(
          (row) => row.quest,
        ),
      );
      for (const [index, id] of freeIds.entries()) {
        if (answers[index] === guestMarkers[index] && prerequisites[id].every((p) => done.has(p))) {
          await this.complete(tx, user.id, id, completionDates[index] ?? null);
          done.add(id);
        }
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
