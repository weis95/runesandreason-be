import { expect, it } from 'vitest';
import { loadEnv } from './env.js';

const production = {
  NODE_ENV: 'production',
  SITE_URL: 'https://example.com',
  DATABASE_URL: 'postgresql://api:example@postgres.internal:5432/rune',
  DATABASE_CA_FILE: '/certs/rds.pem',
  CORS_ORIGINS: 'https://example.com',
  TRUSTED_PROXIES: '10.0.1.0/24,10.0.2.0/24',
  ADMIN_ALERT_EMAIL: 'owner@example.test',
  RECOVERY_FROM: 'support@example.test',
  RESEND_API_KEY: 'test',
};
it('accepts a TLS proxy and a single secure production origin', () => {
  expect(loadEnv(production).TRUSTED_PROXIES).toHaveLength(2);
});
it.each([
  { SITE_URL: 'http://example.com' },
  { SITE_URL: 'https://example.com/path' },
  { CORS_ORIGINS: '*' },
  { DATABASE_URL: undefined },
  { DATABASE_URL: 'postgresql://api:example@db.internal/rune?sslmode=disable' },
  { DATABASE_CA_FILE: undefined },
  { DATABASE_URL: 'postgresql://api:example@localhost/rune' },
  { TRUSTED_PROXIES: '0.0.0.0/0' },
  { ADMIN_ALERT_EMAIL: undefined },
  { RESEND_API_KEY: '' },
])('refuses unsafe production settings %j', (override) => {
  expect(() => loadEnv({ ...production, ...override })).toThrow();
});
