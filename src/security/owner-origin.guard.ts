import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { env } from '../config/env.config.js';
import { CourseStore } from '../course/course.store.js';
import { recordOwnerEvent } from '../course/owner-setup.js';

@Injectable()
export class OwnerOriginGuard implements CanActivate {
  constructor(private readonly store: CourseStore) {}

  async canActivate(context: ExecutionContext) {
    const { headers, method } = context.switchToHttp().getRequest<Request>();
    // Same-origin browser reads often omit Origin. Writes must always carry it.
    const read = method === 'GET' || method === 'HEAD';
    const site = headers['sec-fetch-site'];
    const valid =
      ((read && headers.origin === undefined) || headers.origin === new URL(env.SITE_URL).origin) &&
      (site === undefined || site === 'same-origin');
    if (!valid) await recordOwnerEvent(this.store.db, 'origin_rejected');
    return valid;
  }
}
