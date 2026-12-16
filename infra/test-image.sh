#!/usr/bin/env bash
# Run only against the disposable PostgreSQL service used by CI.
set -euo pipefail
docker run --rm -i --network host -e NODE_ENV=test -e DATABASE_CA_FILE= rune-api:checked node --input-type=module <<'JS'
import { existsSync, readFileSync } from 'node:fs';
import { X509Certificate } from 'node:crypto';
if (process.getuid() === 0 || ['.env', 'scripts/admin-transfer.mjs', 'dist/course/owner-transfer.js'].some(existsSync))
  throw new Error('Unexpected image permissions or files.');
new X509Certificate(readFileSync('/app/rds.pem'));
await import('./scripts/migrate.mjs');
await import('./dist/main.js');
const health = await fetch('http://127.0.0.1:3001/health');
const account = await fetch('http://127.0.0.1:3001/course/me');
if (!health.ok || (await health.json()).status !== 'ok' || !account.ok) throw new Error('API startup failed.');
process.exit(0);
JS
