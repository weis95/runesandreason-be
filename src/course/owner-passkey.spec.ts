import { afterEach, beforeEach, expect, it } from 'vitest';
import { testDatabase } from '../../test/database.js';
import { testPasskey } from '../../test/passkey.js';
import { env } from '../config/env.config.js';
import type { Database } from '../database/database.js';
import { beginPasskey, finishPasskey } from './owner-passkey.js';
import { issueSetup } from './owner-setup.js';
import { exportOwner, importOwner } from './owner-transfer.js';

let db: Database;
const device = testPasskey(new URL(env.SITE_URL).origin);
beforeEach(async () => {
  db = await testDatabase();
});
afterEach(async () => db.close());

it('rejects replaced or expired setup links and expired challenges', async () => {
  const old = await issueSetup(db);
  const setup = await issueSetup(db);
  await expect(beginPasskey(db, { setup: old })).rejects.toThrow();
  const { id, options } = await beginPasskey(db, { setup });
  await db.exec('UPDATE owner_challenges SET expires=0');
  await expect(
    finishPasskey(db, { id, setup, response: device(options.challenge, true) }),
  ).rejects.toThrow();
  await db.exec('UPDATE owner_passkey SET expires=0');
  await expect(beginPasskey(db, { setup })).rejects.toThrow();
});

it('requires the correct site and verification, and revokes sessions on terminal reset', async () => {
  const setup = await issueSetup(db);
  const registration = await beginPasskey(db, { setup });
  await finishPasskey(db, {
    setup,
    id: registration.id,
    response: device(registration.options.challenge, true),
  });
  for (const [origin, verified] of [
    ['https://other.example', true],
    [undefined, false],
  ] as const) {
    const { id, options } = await beginPasskey(db, {});
    await expect(
      finishPasskey(db, { id, response: device(options.challenge, false, origin, verified) }),
    ).rejects.toThrow();
  }
  const pending = await beginPasskey(db, {});
  expect(await db.get('SELECT 1 FROM admin_sessions')).toBeDefined();
  const next = await issueSetup(db, true);
  expect(await db.get('SELECT 1 FROM admin_sessions')).toBeUndefined();
  await expect(
    finishPasskey(db, { id: pending.id, response: device(pending.options.challenge) }),
  ).rejects.toThrow();
  await expect(beginPasskey(db, {})).rejects.toThrow();
  await expect(beginPasskey(db, { setup: next })).resolves.toBeDefined();
});

it('transfers only the verified public credential and signs in on the same domain', async () => {
  const setup = await issueSetup(db);
  const registration = await beginPasskey(db, { setup });
  await finishPasskey(db, {
    setup,
    id: registration.id,
    response: device(registration.options.challenge, true),
  });
  const hostname = new URL(env.SITE_URL).hostname;
  const saved = await exportOwner(db, hostname);
  expect(Object.keys(saved).sort()).toEqual([
    'counter',
    'credential',
    'publicKey',
    'rpId',
    'version',
  ]);
  const destination = await testDatabase();
  try {
    await expect(importOwner(destination, 'other.example', saved)).rejects.toThrow('domain');
    await expect(importOwner(destination, hostname, { ...saved, setup })).rejects.toThrow(
      'Invalid',
    );
    await importOwner(destination, hostname, saved);
    expect(await destination.all('SELECT * FROM admin_sessions')).toHaveLength(0);
    await expect(importOwner(destination, hostname, saved)).rejects.toThrow('already');
    const login = await beginPasskey(destination, {});
    await expect(
      finishPasskey(destination, { id: login.id, response: device(login.options.challenge) }),
    ).resolves.toHaveProperty('token');
  } finally {
    await destination.close();
  }
});

it('refuses to assign a live domain to an older localhost key', async () => {
  await db.exec(
    "INSERT INTO owner_passkey(slot, revision,credential,public_key) VALUES(1,'revision','id',decode('00','hex'))",
  );
  await expect(exportOwner(db, 'runeandreason.com')).rejects.toThrow('original site');
});
