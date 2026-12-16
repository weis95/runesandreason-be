import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import pg from 'pg';

// PostgreSQL returns bigint counts and epoch milliseconds as strings by default.
pg.types.setTypeParser(pg.types.builtins.INT8, (value) => {
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new RangeError('Database integer exceeds safe range');
  return number;
});

export class Queries {
  private readonly client: pg.Pool | pg.PoolClient;
  constructor(client: pg.Pool | pg.PoolClient) {
    this.client = client;
  }

  async all<T extends pg.QueryResultRow = Record<string, unknown>>(
    sql: string,
    ...args: unknown[]
  ) {
    return (await this.client.query<T>(sql, args)).rows;
  }
  async get<T extends pg.QueryResultRow = Record<string, unknown>>(
    sql: string,
    ...args: unknown[]
  ) {
    return (await this.all<T>(sql, ...args))[0] as T | undefined;
  }
  async run(sql: string, ...args: unknown[]) {
    return (await this.client.query(sql, args)).rowCount ?? 0;
  }
  async exec(sql: string) {
    await this.client.query(sql);
  }
}

export class Database extends Queries {
  private readonly pool: pg.Pool;

  constructor(config: { DATABASE_URL: string; DATABASE_CA_FILE?: string }, schema = 'public') {
    if (!/^[a-z][a-z0-9_]*$/.test(schema)) throw new Error('Invalid database schema.');
    const url = new URL(config.DATABASE_URL);
    const pool = new pg.Pool({
      host: url.hostname,
      port: Number(url.port || 5432),
      database: url.pathname.slice(1),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      ssl: config.DATABASE_CA_FILE
        ? { ca: readFileSync(config.DATABASE_CA_FILE, 'utf8'), rejectUnauthorized: true }
        : false,
      options: '-c search_path=' + schema,
      max: 10,
      connectionTimeoutMillis: 5000,
      idle_in_transaction_session_timeout: 30000,
      statement_timeout: 30000,
    });
    pool.on('error', () => process.emitWarning('Idle PostgreSQL connection lost.'));
    super(pool);
    this.pool = pool;
  }

  async transaction<T>(work: (tx: Queries) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    let discard = false;
    try {
      await client.query('BEGIN');
      const value = await work(new Queries(client));
      await client.query('COMMIT');
      return value;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        discard = true;
      }
      throw error;
    } finally {
      client.release(discard);
    }
  }

  close() {
    return this.pool.end();
  }
}

export async function migrate(db: Database) {
  const dir = new URL('./migrations/', import.meta.url);
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .sort();
  if (!files.length) throw new Error('No database migrations found.');
  await db.transaction(async (tx) => {
    await tx.exec(
      "SELECT pg_advisory_xact_lock(hashtext(current_schema()), hashtext('rune-migrations'))",
    );
    await tx.exec(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())',
    );
    for (const file of files) {
      const sql = readFileSync(new URL(file, dir), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const applied = await tx.get('SELECT checksum FROM schema_migrations WHERE name=$1', file);
      if (applied) {
        if (applied.checksum !== checksum) throw new Error('Modified migration: ' + file);
        continue;
      }
      await tx.exec(sql);
      await tx.run('INSERT INTO schema_migrations(name,checksum) VALUES ($1,$2)', file, checksum);
    }
  });
}
