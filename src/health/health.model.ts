import { Field, ObjectType } from '@nestjs/graphql';
import type { HealthCheck, HealthStatus } from './health.types.js';

@ObjectType({ description: 'Service health' })
export class Health implements HealthCheck {
  @Field(() => String, { description: 'ok | degraded | down' })
  status: HealthStatus;

  @Field(() => String)
  service: string;

  @Field(() => String, { description: 'ISO-8601 timestamp' })
  timestamp: string;
}
