import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import { join } from 'node:path';
import { env } from './config/env.config.js';
import { AdminController } from './course/admin.controller.js';
import { AnalyticsController } from './course/analytics.controller.js';
import { CompletionMailer } from './course/completion-mailer.js';
import { CourseController } from './course/course.controller.js';
import { CourseStore } from './course/course.store.js';
import { RecoveryController } from './course/recovery.controller.js';
import { HealthModule } from './health/health.module.js';
import { SubmissionGuard } from './security/submission.guard.js';

@Module({
  controllers: [CourseController, RecoveryController, AdminController, AnalyticsController],
  providers: [
    CompletionMailer,
    SubmissionGuard,
    { provide: APP_GUARD, useExisting: SubmissionGuard },
    { provide: CourseStore, useFactory: () => new CourseStore() },
  ],
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: env.NODE_ENV === 'development' ? join(process.cwd(), 'schema.gql') : true,
      sortSchema: true,
      introspection: env.NODE_ENV !== 'production',
    }),
    HealthModule,
  ],
})
export class AppModule {}
