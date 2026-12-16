import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { loadEnv } from '../src/config/env.ts';
import { issueSetup, ownerSite } from '../src/course/owner-setup.ts';
import { Database } from '../src/database/database.ts';

if (!stdin.isTTY || !stdout.isTTY) throw new Error('Use a private interactive terminal.');
const config = loadEnv();
const site = ownerSite(config.SITE_URL);
const reset = process.argv[2] === '--reset';
if (reset) {
  const prompt = createInterface({ input: stdin, output: stdout });
  const reply = await prompt.question(
    `Revoke the owner passkey and all owner sessions for ${site.origin}? Type RESET to confirm: `,
  );
  prompt.close();
  if (reply !== 'RESET') process.exit(1);
}
const db = new Database(config);
try {
  const token = await issueSetup(db, reset);
  console.log(
    'Open this private link within 10 minutes. Anyone with the link can claim owner access.',
  );
  console.log(`${site.origin}/admin#setup=${token}`);
} finally {
  await db.close();
}
