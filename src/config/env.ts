import { existsSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { z } from 'zod';

const commaSeparatedList = z.string().transform((value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean),
);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'log', 'debug', 'verbose']).default('log'),

  LEADERBOARD_ENABLED: z.enum(['true', 'false']).default('false'),
  TRUSTED_PROXIES: commaSeparatedList.default([]),
  DATABASE_URL: z.string().optional(),
  DATABASE_CA_FILE: z.string().optional(),
  SITE_URL: z.url().default('http://localhost:3000'),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  RECOVERY_FROM: z.string().optional(),
  ADMIN_ALERT_EMAIL: z.email().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_PRICE_ID: z
    .string()
    .regex(/^price_[a-zA-Z0-9]+$/)
    .optional(),
  BE_PORT: z.coerce.number().int().positive().default(3001),
  CORS_ORIGINS: commaSeparatedList.default(['http://localhost:3000']),
});

type Env = z.infer<typeof envSchema> & { DATABASE_URL: string };

export function databaseConfig(source: NodeJS.ProcessEnv = process.env) {
  if (source === process.env && existsSync('.env')) process.loadEnvFile('.env');
  const local = 'postgresql://rune:local-only@127.0.0.1:55432/rune';
  const production = source.NODE_ENV === 'production';
  const config = {
    DATABASE_CA_FILE: source.DATABASE_CA_FILE,
    DATABASE_URL: source.DATABASE_URL ?? (production ? '' : local),
  };
  // Only accept credentials and the endpoint. URL options could override TLS settings.
  const database = URL.parse(config.DATABASE_URL);
  if (
    !database ||
    !['postgresql:', 'postgres:'].includes(database.protocol) ||
    !database.hostname ||
    !database.username ||
    !database.password ||
    !/^\/[a-zA-Z0-9_-]+$/.test(database.pathname) ||
    database.search ||
    database.hash
  )
    throw new Error('Set DATABASE_URL to a PostgreSQL connection URL without query options.');
  if (
    production &&
    (!config.DATABASE_CA_FILE ||
      !isAbsolute(config.DATABASE_CA_FILE) ||
      ['localhost', '127.0.0.1', '[::1]'].includes(database.hostname))
  )
    throw new Error(
      'Production requires a remote PostgreSQL endpoint and an absolute DATABASE_CA_FILE.',
    );
  return config;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env, envFile = '.env'): Env {
  if (source === process.env && existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }

  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  const config = {
    ...result.data,
    ...databaseConfig({
      NODE_ENV: result.data.NODE_ENV,
      DATABASE_URL: result.data.DATABASE_URL,
      DATABASE_CA_FILE: result.data.DATABASE_CA_FILE,
    }),
  };
  if (config.NODE_ENV === 'production') {
    const site = new URL(config.SITE_URL);
    if (
      site.protocol !== 'https:' ||
      site.origin !== config.SITE_URL ||
      site.hostname === 'localhost'
    )
      throw new Error(
        'Production SITE_URL must be the exact public HTTPS origin without a trailing slash.',
      );
    if (config.CORS_ORIGINS.length !== 1 || config.CORS_ORIGINS[0] !== site.origin)
      throw new Error('Production CORS_ORIGINS must match SITE_URL.');
    if (
      !config.RESEND_API_KEY?.trim() ||
      !config.RECOVERY_FROM?.trim() ||
      !config.ADMIN_ALERT_EMAIL
    )
      throw new Error('Production requires RESEND_API_KEY, RECOVERY_FROM and ADMIN_ALERT_EMAIL.');
    if (
      !config.TRUSTED_PROXIES.length ||
      config.TRUSTED_PROXIES.some((value) => value.endsWith('/0') || value === '*')
    )
      throw new Error('Set TRUSTED_PROXIES to the dedicated TLS proxy addresses or subnets.');
  }
  return config;
}
