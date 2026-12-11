import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';
import type { HealthCheck } from './health.types.js';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  check(): HealthCheck {
    return this.healthService.check();
  }
}
