import { existsSync } from 'node:fs';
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

  TRUSTED_PROXIES: commaSeparatedList.default([]),
  COURSE_DB: z.string().default('laerred.sqlite'),
  SITE_URL: z.url().default('http://localhost:3000'),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  RECOVERY_FROM: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_PRICE_ID: z
    .string()
    .regex(/^price_[a-zA-Z0-9]+$/)
    .optional(),
  ADMIN_EMAIL: z
    .email()
    .transform((value) => value.toLowerCase())
    .optional(),
  ADMIN_PASSWORD_HASH: z
    .string()
    .regex(/^[a-f0-9]{128}$/i)
    .optional(),
  ADMIN_PASSWORD_SALT: z
    .string()
    .regex(/^[a-f0-9]{32}$/i)
    .optional(),
  ADMIN_TOTP_SECRET: z
    .string()
    .regex(/^[A-Z2-7]{32}$/i)
    .optional(),
  BE_PORT: z.coerce.number().int().positive().default(3001),
  CORS_ORIGINS: commaSeparatedList.default(['http://localhost:3000']),
});

type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env, envFile = '.env'): Env {
  if (source === process.env && existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }

  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
