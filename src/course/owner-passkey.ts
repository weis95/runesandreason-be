import { UnauthorizedException } from '@nestjs/common';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env.config.js';
import type { Database } from '../database/database.js';
import { digest, idleMs, ownerSite, recordOwnerEvent } from './owner-setup.js';

const secret = z.string().regex(/^[a-f0-9]{64}$/);
const start = z.object({ setup: secret.optional() });
const common = z.object({
  id: z.string().min(1),
  rawId: z.string(),
  type: z.literal('public-key'),
  clientExtensionResults: z.object({}),
});
const finish = start.extend({
  id: secret,
  response: common.extend({
    response: z.object({ clientDataJSON: z.string(), attestationObject: z.string() }).or(
      z.object({
        clientDataJSON: z.string(),
        authenticatorData: z.string(),
        signature: z.string(),
      }),
    ),
  }),
});
const denied = () =>
  new UnauthorizedException('Passkey verification failed. Try again or check your setup link.');

async function owner(db: Database, setup?: string) {
  const row = await db.get('SELECT * FROM owner_passkey WHERE slot=1');
  if (
    !row ||
    (row.rp_id !== null && row.rp_id !== ownerSite(env.SITE_URL).hostname) ||
    (setup ? row.setup !== digest(setup) || Number(row.expires) <= Date.now() : !row.credential)
  )
    throw denied();
  return row;
}

export async function beginPasskey(db: Database, body: unknown) {
  const input = start.safeParse(body);
  if (!input.success) throw denied();
  const { setup } = input.data;
  const row = await owner(db, setup);
  const rpID = ownerSite(env.SITE_URL).hostname;
  const options = setup
    ? await generateRegistrationOptions({
        rpID,
        rpName: 'Rune & Reason',
        userName: 'Owner',
        userDisplayName: 'Rune & Reason owner',
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        attestationType: 'none',
      })
    : await generateAuthenticationOptions({ rpID, userVerification: 'required' });
  const id = randomBytes(32).toString('hex');
  await db.run('DELETE FROM owner_challenges WHERE expires<=$1', Date.now());
  await db.run(
    'INSERT INTO owner_challenges VALUES($1,$2,$3,$4)',
    id,
    options.challenge,
    row.revision,
    Date.now() + 120000,
  );
  return { id, options };
}

export async function finishPasskey(db: Database, body: unknown) {
  const input = finish.safeParse(body);
  if (!input.success) throw denied();
  const { id, response, setup } = input.data;
  const row = await owner(db, setup);
  const pending = await db.get(
    'DELETE FROM owner_challenges WHERE id=$1 AND revision=$2 AND expires>$3 RETURNING challenge',
    id,
    row.revision,
    Date.now(),
  );
  if (!pending) throw denied();
  const site = ownerSite(env.SITE_URL);
  const expected = {
    expectedChallenge: String(pending.challenge),
    expectedOrigin: site.origin,
    expectedRPID: site.hostname,
    requireUserVerification: true,
  };
  let credential: string;
  let publicKey: Uint8Array;
  let counter: number;
  if (setup) {
    if (!('attestationObject' in response.response)) throw denied();
    const result = await verifyRegistrationResponse({
      ...expected,
      response: { ...response, response: response.response },
    }).catch(() => {
      throw denied();
    });
    if (!result.verified) throw denied();
    const key = result.registrationInfo.credential;
    credential = key.id;
    publicKey = key.publicKey;
    counter = key.counter;
  } else {
    if (response.id !== row.credential || !(row.public_key instanceof Uint8Array)) throw denied();
    credential = response.id;
    publicKey = row.public_key;
    if (!('signature' in response.response)) throw denied();
    const result = await verifyAuthenticationResponse({
      ...expected,
      response: { ...response, response: response.response },
      credential: {
        id: credential,
        publicKey: Uint8Array.from(publicKey),
        counter: Number(row.counter),
      },
    }).catch(() => {
      throw denied();
    });
    if (!result.verified) throw denied();
    counter = result.authenticationInfo.newCounter;
  }
  const token = randomBytes(32).toString('hex');
  const expiry = Date.now() + 900000;
  // A reset or another successful ceremony while verification awaited invalidates this attempt.
  await db.transaction(async (tx) => {
    const updated = await tx.run(
      `UPDATE owner_passkey SET revision=$1,credential=$2,public_key=$3,counter=$4,rp_id=$5,setup=NULL,expires=NULL
      WHERE slot=1 AND revision=$6 AND (expires IS NULL OR expires>$7)`,
      randomBytes(32).toString('hex'),
      credential,
      publicKey,
      counter,
      site.hostname,
      row.revision,
      Date.now(),
    );
    if (!updated) throw denied();
    await tx.exec('DELETE FROM admin_sessions; DELETE FROM owner_challenges');
    await tx.run(
      'INSERT INTO admin_sessions(token,expires,idle_until) VALUES($1,$2,$3)',
      digest(token),
      expiry,
      Date.now() + idleMs,
    );
    await recordOwnerEvent(tx, setup ? 'registration' : 'login');
  });
  return { token, expiry };
}
