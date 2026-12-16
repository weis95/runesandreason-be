import { cose, decodeCredentialPublicKey } from '@simplewebauthn/server/helpers';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { Database } from '../database/database.js';

const record = z.strictObject({
  version: z.literal(1),
  rpId: z.string().min(1),
  credential: z.base64url().min(1).max(2048),
  publicKey: z.base64url().min(1).max(8192),
  counter: z.uint32(),
});

function validate(input: unknown, hostname: string) {
  const result = record.safeParse(input);
  if (!result.success) throw new Error('Invalid owner export.');
  const data = result.data;
  if (data.rpId !== hostname) throw new Error('Passkey domain does not match SITE_URL.');
  const key = decodeCredentialPublicKey(Buffer.from(data.publicKey, 'base64url'));
  if (!cose.isCOSEKty(key.get(cose.COSEKEYS.kty)) || !cose.isCOSEAlg(key.get(cose.COSEKEYS.alg)))
    throw new Error('Invalid owner public key.');
  return data;
}

export async function exportOwner(db: Database, hostname: string) {
  const row = await db.get('SELECT * FROM owner_passkey WHERE slot=1');
  if (!row || !(row.public_key instanceof Uint8Array)) throw new Error('No registered owner.');
  // Legacy credentials predate domain tracking. Never assign a production domain by inference.
  if (!row.rp_id && hostname !== 'localhost')
    throw new Error('Sign in on the original site before exporting this older passkey.');
  return validate(
    {
      version: 1,
      rpId: row.rp_id ?? 'localhost',
      credential: row.credential,
      publicKey: Buffer.from(row.public_key).toString('base64url'),
      counter: row.counter,
    },
    hostname,
  );
}

export async function importOwner(database: Database, hostname: string, input: unknown) {
  const data = validate(input, hostname);
  await database.transaction(async (db) => {
    const changed = await db.run(
      `INSERT INTO owner_passkey(slot,revision,rp_id,credential,public_key,counter)
      VALUES(1,$1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,
      randomBytes(32).toString('hex'),
      data.rpId,
      data.credential,
      Buffer.from(data.publicKey, 'base64url'),
      data.counter,
    );
    if (!changed) throw new Error('Destination already has an owner or pending setup.');
    await db.exec('DELETE FROM owner_challenges; DELETE FROM admin_sessions');
  });
}
