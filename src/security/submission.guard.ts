import { Injectable, SetMetadata, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { WriteLimit } from '../course/write-limit.js';

const signedWebhook = 'signed-service-webhook';
export const SignedServiceWebhook = () => SetMetadata(signedWebhook, true);
@Injectable()
export class SubmissionGuard implements CanActivate {
  private readonly attempts = new WriteLimit(180);
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext) {
    // GraphQL exposes only the read-only health query.
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<Request>();
    if (
      ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ||
      this.reflector.get<boolean>(signedWebhook, context.getHandler())
    )
      return true;
    this.attempts.check(req.ip ?? 'unknown');
    return true;
  }
}
