import type { LogLevel } from '@nestjs/common';
import { loadEnv } from './env.js';

export const env = loadEnv();

const LOG_LEVELS: LogLevel[] = ['fatal', 'error', 'warn', 'log', 'debug', 'verbose'];

export const logLevels = LOG_LEVELS.slice(0, LOG_LEVELS.indexOf(env.LOG_LEVEL) + 1);
