import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { env } from '../config/env.config.js';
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
  readonly db: DatabaseSync;
  private readonly retentionTimer: NodeJS.Timeout;
  constructor(path = env.NODE_ENV === 'test' ? ':memory:' : env.COURSE_DB) {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS learners(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT,hash TEXT,salt TEXT,paid INTEGER DEFAULT 0,checkout TEXT,seal TEXT UNIQUE,issued TEXT,created_at TEXT);
      CREATE TABLE IF NOT EXISTS failed_checkouts(session TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS recovery(learner TEXT PRIMARY KEY, digest TEXT UNIQUE, expires INTEGER);
      CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,learner TEXT,expires INTEGER);
      CREATE TABLE IF NOT EXISTS progress(learner TEXT,quest INTEGER,completed_at TEXT,PRIMARY KEY(learner,quest));
      CREATE TABLE IF NOT EXISTS guild_invoice_emails(invoice TEXT PRIMARY KEY, recipient TEXT, number TEXT, pdf TEXT,
        retry_at INTEGER DEFAULT 0, sent_at INTEGER);
      CREATE TABLE IF NOT EXISTS guild_welcomes(learner TEXT PRIMARY KEY, retry_at INTEGER DEFAULT 0, sent_at INTEGER);
      CREATE TRIGGER IF NOT EXISTS queue_guild_welcome AFTER UPDATE OF paid ON learners
        WHEN OLD.paid=0 AND NEW.paid=1 BEGIN
          INSERT OR IGNORE INTO guild_welcomes(learner) VALUES(NEW.id);
        END;
      CREATE TABLE IF NOT EXISTS completion_emails(learner TEXT PRIMARY KEY, retry_at INTEGER DEFAULT 0, sent_at INTEGER);
      CREATE TABLE IF NOT EXISTS quest_deaths(learner TEXT,quest INTEGER,event TEXT,died_at INTEGER,PRIMARY KEY(learner,event));
      CREATE TABLE IF NOT EXISTS login_events(id INTEGER PRIMARY KEY,learner TEXT NOT NULL,occurred_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS visitor_events(id TEXT PRIMARY KEY,visitor TEXT NOT NULL,page TEXT NOT NULL,occurred_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS visitor_events_date ON visitor_events(occurred_at);
      CREATE TABLE IF NOT EXISTS bug_reports(id TEXT PRIMARY KEY,message TEXT NOT NULL,email TEXT,created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS login_events_learner_date ON login_events(learner,occurred_at);
      DROP TABLE IF EXISTS captcha_tokens;
      CREATE TABLE IF NOT EXISTS raven_riddles(id TEXT PRIMARY KEY, answer INTEGER NOT NULL, expires INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS raven_riddle_expiry ON raven_riddles(expires);
      CREATE TABLE IF NOT EXISTS owner_codes(slot INTEGER PRIMARY KEY,step INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS admin_sessions(token TEXT PRIMARY KEY,expires INTEGER NOT NULL);`);
    if (
      !this.db
        .prepare('PRAGMA table_info(learners)')
        .all()
        .some((row) => row.name === 'created_at')
    )
      this.db.exec('ALTER TABLE learners ADD COLUMN created_at TEXT');

    if (
      !this.db
        .prepare('PRAGMA table_info(progress)')
        .all()
        .some((row) => row.name === 'completed_at')
    )
      this.db.exec('ALTER TABLE progress ADD COLUMN completed_at TEXT');
    this.prune();
    this.retentionTimer = setInterval(() => this.prune(), 3600000).unref();
  }
  private prune() {
    this.db
      .exec(`DELETE FROM visitor_events WHERE occurred_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days');
      DELETE FROM login_events WHERE occurred_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days');
      DELETE FROM bug_reports WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-180 days');`);
    this.db.prepare('DELETE FROM raven_riddles WHERE expires<=?').run(Date.now());
    this.db.prepare('DELETE FROM admin_sessions WHERE expires<=?').run(Date.now());
  }
  onModuleDestroy() {
    clearInterval(this.retentionTimer);
    this.db.close();
  }
  create(email: string, name: string, hash: string, salt: string) {
    const id = randomUUID();
    const result = this.db
      .prepare(
        'INSERT OR IGNORE INTO learners(id,email,name,hash,salt,created_at) VALUES(?,?,?,?,?,?)',
      )
      .run(id, email, name, hash, salt, new Date().toISOString());
    if (!result.changes)
      throw new BadRequestException('This email is already registered. Sign in to continue.');
    return this.byEmail(email)!;
  }
  byId(id: string) {
    return this.db.prepare('SELECT * FROM learners WHERE id=?').get(id) as unknown as
      Learner | undefined;
  }
  byEmail(email: string) {
    return this.db.prepare('SELECT * FROM learners WHERE email=?').get(email) as unknown as
      Learner | undefined;
  }
  session(id: string) {
    const token = randomBytes(32).toString('hex');
    this.db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
    this.db
      .prepare('INSERT INTO sessions VALUES(?,?,?)')
      .run(this.digest(token), id, Date.now() + 30 * 86400000);
    return token;
  }
  digest(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
  learner(token: string) {
    return this.db
      .prepare(
        'SELECT learners.* FROM learners JOIN sessions ON learners.id=sessions.learner WHERE token=? AND expires>?',
      )
      .get(this.digest(token), Date.now()) as unknown as Learner | undefined;
  }
  require(token: string) {
    const user = this.learner(token);
    if (!user) throw new UnauthorizedException('Sign in to continue.');
    return user;
  }
  progress(id: string) {
    return this.db
      .prepare('SELECT quest FROM progress WHERE learner=? ORDER BY quest')
      .all(id)
      .map((row) => Number(row.quest));
  }
  view(user: Learner) {
    const completed = this.progress(user.id);
    const completionDates: Record<number, string | null> = Object.fromEntries(
      this.db
        .prepare('SELECT quest,completed_at FROM progress WHERE learner=?')
        .all(user.id)
        .map((row) => [Number(row.quest), row.completed_at as string | null]),
    );
    const deathCounts: Record<number, number> = {},
      respawnAt: Record<number, number> = {};
    for (const row of this.db
      .prepare(
        'SELECT quest,COUNT(*) AS deaths,MAX(died_at) AS latest FROM quest_deaths WHERE learner=? GROUP BY quest',
      )
      .all(user.id)) {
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
      seal: this.byId(user.id)?.seal ?? null,
    };
  }
  allowed(user: Learner, id: number, checkCooldown = true) {
    if (!Number.isInteger(id) || !prerequisites[id]) throw new NotFoundException();
    if (!freeIds.includes(id) && !user.paid)
      throw new ForbiddenException('Join the guild to enter this constellation.');
    const done = this.progress(user.id);
    const gateway = gateways[id];
    if (gateway !== undefined && !done.includes(gateway))
      throw new ForbiddenException(
        'Clear this constellation’s gateway quest in the Inference Atlas first.',
      );
    if (!prerequisites[id].every((p) => done.includes(p)))
      throw new ForbiddenException('Complete the preceding quests first.');
    if (checkCooldown) {
      const latest = this.db
        .prepare('SELECT MAX(died_at) AS latest FROM quest_deaths WHERE learner=? AND quest=?')
        .get(user.id, id)?.latest;
      if (latest !== null && latest !== undefined && Number(latest) + 30000 > Date.now())
        throw new HttpException(
          'You have fallen. Wait for the 30-second respawn cooldown before trying this quest again.',
          429,
        );
    }
  }
  death(user: Learner, id: number, event: string, at?: string) {
    this.allowed(user, id, false);
    const parsed = z.uuid().safeParse(event);
    if (!parsed.success) throw new BadRequestException('Enter a valid death event UUID.');
    this.db
      .prepare('INSERT OR IGNORE INTO quest_deaths(learner,quest,event,died_at) VALUES(?,?,?,?)')
      .run(
        user.id,
        id,
        parsed.data.toLowerCase(),
        at ? Math.min(Date.now(), Date.parse(at)) : Date.now(),
      );
  }
  answer(user: Learner, id: number, moves: number[], order: number[] = [0, 1, 2, 3, 4]) {
    this.allowed(user, id);
    if (!isBossOrder(order))
      throw new BadRequestException('Boss order must contain each trial from 0 to 4 exactly once.');
    const expected = id === 5 ? order.map((i) => winningMoves[5][i]) : winningMoves[id];
    if (JSON.stringify(moves) !== JSON.stringify(expected)) return false;
    this.complete(user, id, new Date().toISOString(), true);
    return true;
  }
  private issueSeal(id: string) {
    const row = this.db
      .prepare(
        'UPDATE learners SET seal=COALESCE(seal,?),issued=COALESCE(issued,?) WHERE id=? RETURNING seal',
      )
      .get(randomUUID(), new Date().toISOString().slice(0, 10), id);
    return String(row!.seal);
  }
  private complete(user: Learner, id: number, completedAt: string | null, graded = false) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const inserted = this.db
        .prepare('INSERT OR IGNORE INTO progress(learner,quest,completed_at) VALUES(?,?,?)')
        .run(user.id, id, completedAt);
      if (id === 5 && graded) this.issueSeal(user.id);
      if (inserted.changes) {
        this.db
          .prepare(
            `INSERT OR IGNORE INTO completion_emails(learner)
          SELECT learner FROM progress WHERE learner=? AND quest BETWEEN 0 AND ?
          GROUP BY learner HAVING COUNT(*)=?`,
          )
          .run(user.id, prerequisites.length - 1, prerequisites.length);
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
  merge(
    user: Learner,
    answers: number[],
    completionDates: (string | null)[] = [],
    deaths: Record<string, { event: string; at: string }[]> = {},
  ) {
    const parsed = deathsSchema.safeParse(deaths);
    if (!parsed.success)
      throw new BadRequestException('Enter valid guest death events for quests 0 to 7.');
    for (const [index, id] of freeIds.entries())
      if (
        answers[index] === guestMarkers[index] &&
        prerequisites[id].every((p) => this.progress(user.id).includes(p))
      )
        this.complete(user, id, completionDates[index] ?? null);
    const insert = this.db.prepare(
      'INSERT OR IGNORE INTO quest_deaths(learner,quest,event,died_at) VALUES(?,?,?,?)',
    );
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const [id, events] of Object.entries(parsed.data))
        for (const { event, at } of events) insert.run(user.id, Number(id), event, Date.parse(at));
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
