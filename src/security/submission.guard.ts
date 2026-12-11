import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { env } from '../config/env.config.js';
import { CourseStore } from '../course/course.store.js';
import { WriteLimit } from '../course/write-limit.js';

const signedWebhook = 'signed-service-webhook';
export const SignedServiceWebhook = () => SetMetadata(signedWebhook, true);
const localSecret = '1x0000000000000000000000000000000AA';
const unavailable = () =>
  new ServiceUnavailableException('The security check is unavailable. Please try again.');
const rejected = () => new ForbiddenException('The security check did not pass. Please try again.');

@Injectable()
export class SubmissionGuard implements CanActivate {
  private readonly attempts = new WriteLimit(180);
  constructor(
    private readonly reflector: Reflector,
    private readonly store: CourseStore,
  ) {}
  async canActivate(context: ExecutionContext) {
    // GraphQL exposes only the read-only health query.
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<Request>();
    if (
      ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ||
      this.reflector.get<boolean>(signedWebhook, context.getHandler())
    )
      return true;
    this.attempts.check(req.ip ?? 'unknown');
    const hostname = new URL(env.SITE_URL).hostname;
    const localDev =
      env.NODE_ENV === 'development' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
    const secret = env.TURNSTILE_SECRET_KEY || (localDev ? localSecret : undefined);
    const demo = localDev && secret === localSecret;
    if (!secret || (!demo && /^[123]x0{20,}/.test(secret))) throw unavailable();
    const token = req.get('x-captcha-token');
    if (!token || token.length > 2048)
      throw new BadRequestException('Complete the security check and try again.');
    const action = req.path.replace(/^\/course\//, '').replaceAll('/', '_');
    const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(6000),
    })
      .then(async (response) => {
        if (!response.ok) throw unavailable();
        return (await response.json()) as { success?: boolean; action?: string; hostname?: string };
      })
      .catch(() => {
        throw unavailable();
      });
    if (
      result?.success !== true ||
      (!demo && (result.action !== action || result.hostname !== hostname))
    )
      throw rejected();
    // Test widgets reuse a constant dummy token. Live proofs are atomically consumed across workers.
    if (!demo) {
      this.store.db.prepare('DELETE FROM captcha_tokens WHERE expires<=?').run(Date.now());
      const inserted = this.store.db
        .prepare('INSERT OR IGNORE INTO captcha_tokens(digest,expires) VALUES(?,?)')
        .run(this.store.digest(token), Date.now() + 300000);
      if (!inserted.changes) throw rejected();
    }
    return true;
  }
}
