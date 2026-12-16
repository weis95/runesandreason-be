import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Database, Queries } from '../database/database.js';

export const digest = (value: string) => createHash('sha256').update(value).digest('hex');

export function ownerSite(url: string) {
  const site = new URL(url);
  if (site.protocol !== 'https:' && !(site.protocol === 'http:' && site.hostname === 'localhost'))
    throw new Error('SITE_URL must use HTTPS or http://localhost for development.');
  return site;
}

export const idleMs = 5 * 60 * 1000;

type OwnerEvent =
  'setup' | 'reset' | 'registration' | 'login' | 'login_failed' | 'logout' | 'origin_rejected';

export async function recordOwnerEvent(db: Queries, event: OwnerEvent) {
  const now = Date.now();
  const notify = event === 'reset' || event === 'login' || event === 'registration';
  // Count failures per minute without storing client identifiers or request contents.
  const id =
    event === 'login_failed' || event === 'origin_rejected'
      ? event + '-' + Math.floor(now / 60000)
      : randomUUID();
  await db.run(
    `INSERT INTO owner_audit(id,event,occurred_at,retry_at) VALUES($1,$2,$3,$4)
    ON CONFLICT(id) DO UPDATE SET occurrences=owner_audit.occurrences+1`,
    id,
    event,
    now,
    notify ? now : null,
  );
}

export async function issueSetup(database: Database, reset = false) {
  const token = randomBytes(32).toString('hex');
  return database.transaction(async (db) => {
    const changed = await db.run(
      `INSERT INTO owner_passkey(slot, revision, setup, expires)
        VALUES(1, $1, $2, $3) ON CONFLICT(slot) DO UPDATE SET revision=excluded.revision,
        setup=excluded.setup, expires=excluded.expires, credential=NULL, public_key=NULL,
        counter=NULL, rp_id=NULL WHERE owner_passkey.credential IS NULL OR $4`,
      randomBytes(32).toString('hex'),
      digest(token),
      Date.now() + 600000,
      reset,
    );
    if (!changed) throw new Error('An owner passkey is already registered.');
    await recordOwnerEvent(db, reset ? 'reset' : 'setup');
    await db.exec('DELETE FROM owner_challenges; DELETE FROM admin_sessions');
    return token;
  });
}
