import { Injectable } from '@nestjs/common';
import type { HealthCheck } from './health.types.js';

@Injectable()
export class HealthService {
  check(): HealthCheck {
    return { status: 'ok', service: 'rune-and-reason-be', timestamp: new Date().toISOString() };
  }
}
