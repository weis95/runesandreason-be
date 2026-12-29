import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
  StreamableFile,
  UnauthorizedException,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { promisify } from 'node:util';
import { z } from 'zod';
import { env } from '../config/env.config.js';
import { CourseStore, deathsSchema } from './course.store.js';
import type { Frame } from './encounter-frame.js';
import { encounter } from './encounters.js';
import { bossChallenge, explain, explainAsGuest, prompt } from './explanations.js';
import { collectFamiliar, familiars, sendFamiliar } from './familiars.js';
import { queuePaidInvoice } from './invoice-email.js';
import { inspectPlan } from './missions.js';
import { advanced, correctMoves, freeIds, resultNote, retryHint } from './quests.js';

import { SignedServiceWebhook } from '../security/submission.guard.js';

const derive = promisify(scrypt);
const credentials = z.object({
  email: z
    .email()
    .max(254)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(10).max(128),
  name: z.string().trim().min(1).max(70).optional(),
  answers: z.array(z.number().int()).max(freeIds.length).default([]),
  deaths: deathsSchema.default({}),
  ash: z.boolean().default(false),
  flares: z.array(z.int().min(0).max(7)).max(8).default([]),
  marks: z.record(z.string().regex(/^[0-7]$/), z.int().min(1).max(4)).default({}),
  completionDates: z
    .array(
      z.iso
        .datetime()
        .refine((date) => Date.parse(date) <= Date.now() + 60000)
        .nullable(),
    )
    .max(freeIds.length)
    .default([]),
});
const movesSchema = (id: number) =>
  z.object({
    moves: z.array(z.number().int().min(0).max(6)).max(id >= 8 ? 24 : 12),
    order: z.never().optional(),
    owner: z.uuid().optional(),
    revision: z.int().nonnegative().optional(),
    flare: z.boolean().default(false),
    mark: z.int().min(1).max(4).default(1),
    day: z.iso.date().optional(),
  });
function requireSamePlayer(id?: string, owner?: string) {
  if (id !== owner)
    throw new ConflictException({
      code: 'PLAYER_CHANGED',
      message: 'The signed-in player changed. Reopen the game before saving.',
    });
}
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};
const sessionToken = (cookie = '') =>
  cookie.match(/(?:^|;\s*)laerred_session=([a-f0-9]{64})(?:;|$)/)?.[1] ?? '';
const attempts = new Map<string, { count: number; until: number }>();
const checkoutSchema = z.object({
  id: z.string(),
  url: z.url().nullable(),
  status: z.string(),
  payment_status: z.string(),
  client_reference_id: z.string().nullable(),
  metadata: z.object({ laerred_product: z.string().optional() }).nullish(),
  amount_total: z.number().nullable(),
  currency: z.string().nullable(),
});
async function stripe(path: string, body?: URLSearchParams, key?: string) {
  if (!env.STRIPE_SECRET_KEY || !/^(sk|rk)_(test|live)_/.test(env.STRIPE_SECRET_KEY))
    throw new ServiceUnavailableException(
      env.NODE_ENV === 'development'
        ? 'Set STRIPE_SECRET_KEY in the backend to a Stripe secret or restricted API key.'
        : 'Checkout is awaiting payment setup. Your quest progress is saved.',
    );
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions' + path, {
    method: body ? 'POST' : 'GET',
    body,
    headers: {
      ...(key ? { 'Idempotency-Key': key } : {}),
      Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY,
    },
    signal: AbortSignal.timeout(10000),
  }).catch(() => {
    throw new ServiceUnavailableException('Checkout is temporarily unavailable.');
  });
  if (!res.ok) throw new ServiceUnavailableException('Checkout is temporarily unavailable.');
  return checkoutSchema.parse(await res.json());
}

@Controller('course')
export class CourseController {
  constructor(private readonly store: CourseStore) {}
  @Header('Cache-Control', 'private, no-store') @Get('me') async me(
    @Headers('cookie') cookie: string,
  ) {
    const user = await this.store.learner(sessionToken(cookie));
    return {
      account: user ? await this.store.view(user) : null,
      paymentPending: Boolean(user?.checkout && !user.paid),
      leaderboard: env.LEADERBOARD_ENABLED === 'true' || undefined,
    };
  }
  @Post('reconcile') async reconcile(@Headers('cookie') cookie: string) {
    const user = await this.store.require(sessionToken(cookie));
    let pending = false;
    if (user.checkout && !user.paid) {
      const session = await stripe('/' + encodeURIComponent(user.checkout));
      await this.fulfill(session, user.id);
      user.paid = (await this.store.byId(user.id))!.paid;
      pending =
        !user.paid &&
        session.status !== 'expired' &&
        !(await this.store.db.get('SELECT 1 FROM failed_checkouts WHERE session=$1', session.id));
    }
    return { account: await this.store.view(user), paymentPending: pending };
  }
  private async fulfill(
    session: z.infer<typeof checkoutSchema>,
    owner: string,
    eventTime?: number,
  ) {
    if (
      session.payment_status === 'paid' &&
      session.client_reference_id === owner &&
      session.amount_total === 2900 &&
      session.currency === 'eur'
    ) {
      const amount = session.amount_total;
      await this.store.db.transaction(async (db) => {
        const match = await db.run(
          'UPDATE learners SET paid=1 WHERE id=$1 AND (checkout=$2 OR $3)',
          owner,
          session.id,
          session.metadata?.laerred_product === 'lantern-guild',
        );
        if (match) await this.store.recordPayment(owner, amount, null, eventTime, db);
      });
    }
  }
  @SignedServiceWebhook()
  @Post('payments/webhook')
  async webhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature = '') {
    if (!env.STRIPE_WEBHOOK_SECRET)
      throw new ServiceUnavailableException('Webhook is not configured.');
    const parts = signature.split(',');
    const timestamp = parts.find((p) => p.startsWith('t='))?.slice(2);
    if (
      !req.rawBody ||
      !timestamp ||
      !/^\d+$/.test(timestamp) ||
      Math.abs(Date.now() / 1000 - Number(timestamp)) > 300
    )
      throw new BadRequestException('Invalid payment signature.');
    const expected = createHmac('sha256', env.STRIPE_WEBHOOK_SECRET)
      .update(timestamp + '.')
      .update(req.rawBody)
      .digest();
    if (
      !parts.some(
        (p) =>
          /^v1=[a-f0-9]{64}$/.test(p) && timingSafeEqual(expected, Buffer.from(p.slice(3), 'hex')),
      )
    )
      throw new BadRequestException('Invalid payment signature.');
    const event = z
      .object({
        type: z.string(),
        created: z.number().int().positive().max(253402300799).optional(),
        data: z.object({ object: z.unknown() }),
      })
      .parse(req.body);
    if (event.type === 'invoice.paid') {
      await queuePaidInvoice(this.store, event.data.object, event.created);
      return { received: true };
    }
    if (
      [
        'checkout.session.completed',
        'checkout.session.async_payment_succeeded',
        'checkout.session.async_payment_failed',
      ].includes(event.type)
    ) {
      const session = checkoutSchema.parse(event.data.object);
      if (session.client_reference_id) {
        const owner = await this.store.byId(session.client_reference_id);
        if (event.type === 'checkout.session.async_payment_failed') {
          if (
            owner?.checkout === session.id ||
            session.metadata?.laerred_product === 'lantern-guild'
          )
            await this.store.db.run(
              'INSERT INTO failed_checkouts VALUES($1) ON CONFLICT DO NOTHING',
              session.id,
            );
          return { received: true };
        }
        if (
          owner &&
          !owner.paid &&
          !owner.checkout &&
          session.metadata?.laerred_product !== 'lantern-guild'
        )
          throw new ServiceUnavailableException('Checkout is being recorded.');
        await this.fulfill(session, session.client_reference_id, event.created);
      }
    }
    return { received: true };
  }
  @Post('auth/:mode') async auth(
    @Param('mode') mode: string,
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data = credentials.safeParse(body);
    if (!data.success || !['register', 'login'].includes(mode))
      throw new BadRequestException('Enter a valid email and a password of 10–128 characters.');
    const { email, name, password, answers, completionDates, deaths } = data.data;
    const now = Date.now();
    for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
    const key = JSON.stringify([res.req.ip, email]);
    const window = attempts.get(key) ?? { count: 0, until: now + 60000 };
    attempts.set(key, window);
    if (++window.count > 20)
      throw new HttpException('Too many requests. Try again in a minute.', 429);
    let user = await this.store.byEmail(email);
    const salt = mode === 'login' && user ? user.salt : randomBytes(16).toString('hex');
    const hash = (await derive(password, salt, 64)) as Buffer;
    if (mode === 'register') {
      if (!name) throw new BadRequestException('Enter the name for your certificate.');
      user = await this.store.create(email, name, hash.toString('hex'), salt);
    } else if (!user || !timingSafeEqual(hash, Buffer.from(user.hash, 'hex')))
      throw new UnauthorizedException('Check your email and password.');
    await this.store.merge(
      user,
      answers,
      completionDates,
      deaths,
      data.data.flares,
      data.data.ash,
      data.data.marks,
    );
    if (mode === 'login') {
      await this.store.db.run(
        'INSERT INTO login_events(learner,occurred_at) VALUES($1,$2)',
        user.id,
        new Date().toISOString(),
      );
    }
    res.cookie('laerred_session', await this.store.session(user.id, user.hash), {
      ...cookieOptions,
      maxAge: 30 * 86400000,
    });
    return {
      account: await this.store.view(user),
      paymentPending: Boolean(user.checkout && !user.paid),
    };
  }
  @Post('logout') async logout(
    @Headers('cookie') cookie: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.store.db.run(
      'DELETE FROM sessions WHERE token=$1',
      this.store.digest(sessionToken(cookie)),
    );
    res.clearCookie('laerred_session', cookieOptions);
    return { ok: true };
  }
  @Post('checkout') async checkout(@Headers('cookie') cookie: string) {
    const user = await this.store.require(sessionToken(cookie));
    if (user.paid) throw new ForbiddenException('Your guild membership is active.');
    if (user.checkout) {
      const prior = await stripe('/' + encodeURIComponent(user.checkout));
      if (prior.payment_status === 'paid') {
        await this.fulfill(prior, user.id);
        const updated = (await this.store.byId(user.id))!;
        if (updated.paid) return { account: await this.store.view(updated) };
        throw new BadRequestException(
          'Payment received but membership could not be verified. Contact support@runeandreason.com.',
        );
      }
      if (
        prior.status === 'complete' &&
        !(await this.store.db.get('SELECT 1 FROM failed_checkouts WHERE session=$1', prior.id))
      )
        throw new BadRequestException(
          'Your payment is processing. Check membership again when it clears.',
        );
      if (prior.status === 'open' && prior.url) return { url: prior.url };
    }
    const params = new URLSearchParams({
      mode: 'payment',
      'invoice_creation[enabled]': 'true',
      'invoice_creation[invoice_data][metadata][laerred_product]': 'lantern-guild',
      'invoice_creation[invoice_data][metadata][learner]': user.id,
      'automatic_tax[enabled]': 'true',
      'metadata[laerred_product]': 'lantern-guild',
      client_reference_id: user.id,
      customer_email: user.email,
      success_url: new URL('/?guild=returned', env.SITE_URL).href,
      cancel_url: new URL('/', env.SITE_URL).href,
      'line_items[0][quantity]': '1',
    });
    if (env.STRIPE_PRICE_ID) {
      params.set('line_items[0][price]', env.STRIPE_PRICE_ID);
    } else {
      params.set('line_items[0][price_data][currency]', 'eur');
      params.set('line_items[0][price_data][tax_behavior]', 'inclusive');
      params.set('line_items[0][price_data][product_data][tax_code]', 'txcd_20060058');
      params.set('line_items[0][price_data][unit_amount]', '2900');
      params.set('line_items[0][price_data][product_data][name]', 'Lantern Guild membership');
    }
    const session = await stripe('', params, 'guild-' + user.id + '-' + (user.checkout ?? 'first'));
    if (!session.url || session.currency !== 'eur' || session.amount_total !== 2900)
      throw new ServiceUnavailableException(
        'The guild price could not be verified. Please contact support.',
      );
    await this.store.db.run(
      'UPDATE learners SET checkout=$1 WHERE id=$2 AND paid=0 AND checkout IS NOT DISTINCT FROM $3',
      session.id,
      user.id,
      user.checkout,
    );
    return { url: session.url };
  }
  @Header('Cache-Control', 'private, no-store')
  @Post('watch')
  async watch(@Headers('cookie') cookie: string, @Body() input: unknown) {
    const user = await this.store.require(sessionToken(cookie));
    const data = z
      .discriminatedUnion('kind', [
        z.object({
          kind: z.enum(['quest', 'omen']),
          day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          quest: z.int().min(0).max(103),
          correct: z.boolean().optional(),
          gold: z.boolean().optional(),
        }),
        z.object({
          kind: z.literal('adopt'),
          last: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          count: z.int().min(1).max(3650),
          best: z.int().min(1).max(3650),
          embers: z.int().min(0).max(2).optional(),
        }),
        z.object({
          kind: z.literal('remind'),
          remind: z.boolean(),
          offset: z.int().min(-840).max(840),
        }),
      ])
      .and(z.object({ owner: z.uuid() }))
      .safeParse(input);
    if (!data.success) throw new BadRequestException();
    const d = data.data;
    requireSamePlayer(user.id, d.owner);
    if (d.kind === 'remind') return { rhythm: await this.store.remind(user, d.remind, d.offset) };
    if (d.kind === 'adopt') return { rhythm: await this.store.adoptWatch(user, d) };
    return this.store.keep(user, d);
  }
  // Mail clients may POST (RFC 8058 one-click) or a person may open the link.
  @Post('reminders/stop') @HttpCode(200) async stopPost(
    @Query('learner') learner = '',
    @Query('token') token = '',
  ) {
    await this.store.stopReminders(learner, token);
    return { stopped: true };
  }
  @Get('reminders/stop') @Header('Content-Type', 'text/html; charset=utf-8') async stopGet(
    @Query('learner') learner = '',
    @Query('token') token = '',
  ) {
    await this.store.stopReminders(learner, token);
    return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reminders stopped · Rune &amp; Reason</title><body style="margin:0;background:#101315;color:#d8dbd5;font:16px/1.6 Arial,sans-serif"><main style="max-width:480px;margin:12vh auto;padding:24px"><p style="color:#e3be80;letter-spacing:2px;font-size:11px">RUNE &amp; REASON</p><h1 style="font:normal 30px Georgia,serif;color:#fff4df">Watch reminders stopped</h1><p>You won’t get any more watch reminders. You can turn them back on in the Quest journal.</p><p><a style="color:#e4c792" href="/">Return to the Atlas</a></p></main></body></html>`;
  }
  @Header('Cache-Control', 'no-store') @Get('guild-week') async guildWeek(
    @Headers('cookie') cookie: string,
  ) {
    const user = await this.store.learner(sessionToken(cookie));
    return this.store.guildWeek(user?.id);
  }
  @Header('Cache-Control', 'no-store') @Get('board') async board(
    @Headers('cookie') cookie: string,
    @Query('period') period = 'week',
  ) {
    if (env.LEADERBOARD_ENABLED !== 'true') throw new NotFoundException();
    const user = await this.store.learner(sessionToken(cookie));
    return this.store.board(user?.id, period === 'all' ? 'all' : 'week');
  }
  @Post('board/name') async boardName(@Headers('cookie') cookie: string, @Body() input: unknown) {
    if (env.LEADERBOARD_ENABLED !== 'true') throw new NotFoundException();
    const user = await this.store.require(sessionToken(cookie));
    const data = z
      .object({
        // Letters, digits, spaces and a few marks; no links, emails or markup.
        name: z
          .string()
          .trim()
          .regex(/^[\p{L}\p{N}][\p{L}\p{N} ._'-]{1,18}[\p{L}\p{N}]$/u)
          .nullable(),
      })
      .safeParse(input);
    if (!data.success)
      throw new BadRequestException(
        'Use 3 to 20 letters, numbers, spaces, dots, dashes or apostrophes.',
      );
    // NFKC folds look-alike forms (full-width letters, ligatures) before the case-insensitive unique index.
    const name = data.data.name?.normalize('NFKC') ?? null;
    if (name && !/^[\p{L}\p{N}][\p{L}\p{N} ._'-]{1,18}[\p{L}\p{N}]$/u.test(name))
      throw new BadRequestException(
        'Use 3 to 20 letters, numbers, spaces, dots, dashes or apostrophes.',
      );
    // One script per name, so a Cyrillic look-alike cannot pose as a Latin name.
    if (
      name &&
      /\p{Script=Latin}/u.test(name) &&
      /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(name)
    )
      throw new BadRequestException('Use letters from one alphabet.');
    return { name: await this.store.setBoardName(user, name) };
  }
  @Header('Cache-Control', 'private, no-store') @Get('familiars') async familiarView(
    @Headers('cookie') cookie: string,
  ) {
    return familiars(this.store, await this.store.require(sessionToken(cookie)));
  }
  @Post('familiars/send') async familiarSend(
    @Headers('cookie') cookie: string,
    @Body() input: unknown,
  ) {
    const user = await this.store.require(sessionToken(cookie));
    const data = z
      .object({
        slot: z.int().min(0).max(2),
        errand: z.string().max(40),
        choice: z.int().min(0).max(2),
        hours: z.union([z.literal(0.25), z.literal(3), z.literal(9)]),
        owner: z.uuid(),
      })
      .safeParse(input);
    if (!data.success) throw new BadRequestException();
    // The session decides who sends; the owner check stops a stale tab writing as another player.
    requireSamePlayer(user.id, data.data.owner);
    return sendFamiliar(this.store, user, data.data);
  }
  @Post('familiars/collect') async familiarCollect(
    @Headers('cookie') cookie: string,
    @Body() input: unknown,
  ) {
    const user = await this.store.require(sessionToken(cookie));
    const data = z.object({ slot: z.int().min(0).max(2), owner: z.uuid() }).safeParse(input);
    if (!data.success) throw new BadRequestException();
    requireSamePlayer(user.id, data.data.owner);
    return collectFamiliar(this.store, user, data.data.slot);
  }
  @Post('voyage')
  async voyage(@Headers('cookie') cookie: string, @Body() input: unknown) {
    const user = await this.store.require(sessionToken(cookie));
    const data = z
      .object({ owner: z.uuid().optional(), revision: z.int().nonnegative().optional() })
      .safeParse(input);
    if (!data.success) throw new BadRequestException();
    requireSamePlayer(user.id, data.data.owner);
    if (data.data.revision === undefined)
      throw new BadRequestException('Reopen the campaign before saving.');
    return this.store.voyage(user, input, data.data.revision);
  }
  @Header('Cache-Control', 'private, no-store') @Get('art/prior') portrait() {
    return new StreamableFile(createReadStream(new URL('./hollow-prior.jpg', import.meta.url)), {
      type: 'image/jpeg',
    });
  }
  @Header('Cache-Control', 'private, no-store') @Get('quest/:id') async quest(
    @Headers('cookie') cookie: string,
    @Param('id') raw: string,
  ) {
    const id = Number(raw);
    const learner = await this.store.learner(sessionToken(cookie));
    if (learner) await this.store.allowed(learner, id);
    else if (!freeIds.includes(id)) throw new NotFoundException();
    const data = advanced[id];
    if (!data) throw new NotFoundException();
    const frame = encounter(id, [], learner?.voyage);
    return {
      evidence: frame.mission?.board.title ?? data.evidence,
      encounter: frame,
      challenge: learner ? await bossChallenge(this.store, learner, id) : undefined,
      revision: learner?.voyage?.revision ?? 0,
      instruction: frame.mission?.board.task ?? data.instruction,
    };
  }
  @Post('quest/:id/play') async play(
    @Headers('cookie') cookie: string,
    @Param('id') raw: string,
    @Body() body: unknown,
  ): Promise<Frame> {
    const id = Number(raw);
    const learner = await this.store.learner(sessionToken(cookie));
    if (learner) await this.store.allowed(learner, id);
    else if (!freeIds.includes(id)) throw new NotFoundException();
    const data = movesSchema(id)
      .extend({ inspect: z.array(z.int().min(0).max(5)).min(1).max(6).optional() })
      .safeParse(body);
    if (!data.success) throw new BadRequestException();
    const frame = encounter(id, data.data.moves, learner?.voyage);
    if (data.data.inspect)
      frame.message = inspectPlan(id, frame, data.data.inspect, learner?.voyage);
    return frame;
  }
  @Post('quest/:id/death') async death(
    @Headers('cookie') cookie: string,
    @Param('id') raw: string,
    @Body() body: unknown,
  ) {
    const user = await this.store.require(sessionToken(cookie));
    const data = z
      .object({ event: z.uuid(), owner: z.uuid().optional(), at: z.iso.datetime().optional() })
      .safeParse(body);
    if (!data.success) throw new BadRequestException('Enter a valid death event UUID.');
    if (data.data.owner && data.data.owner !== user.id) throw new ForbiddenException();
    await this.store.death(user, Number(raw), data.data.event, data.data.at);
    return { account: await this.store.view(user) };
  }
  @Post('quest/:id') async answer(
    @Headers('cookie') cookie: string,
    @Param('id') raw: string,
    @Body() body: unknown,
  ) {
    const data = movesSchema(Number(raw)).safeParse(body);
    if (!data.success) throw new BadRequestException();
    const token = sessionToken(cookie),
      user = await this.store.learner(token),
      id = Number(raw);
    requireSamePlayer(user?.id, data.data.owner);
    if (!user && !freeIds.includes(id)) throw new NotFoundException();
    if (user && data.data.revision === undefined)
      throw new BadRequestException('Reopen the quest before saving.');
    const correct = user
      ? await this.store.answer(
          user,
          id,
          data.data.moves,
          data.data.flare,
          data.data.revision,
          data.data.mark,
          data.data.day,
        )
      : correctMoves(id, data.data.moves);
    return {
      correct,
      explanation: correct
        ? resultNote(id, user?.voyage, data.data.moves)
        : retryHint(id, user?.voyage, data.data.moves),
      // A correct answer brings the "why did that work?" prompt, without its answer key.
      explain: correct ? prompt(id, user?.id) : undefined,
      account: user ? await this.store.view(await this.store.require(token)) : null,
    };
  }
  /** The prompt for a quest the player has finished; guests may ask only for free quests. */
  @Header('Cache-Control', 'private, no-store') @Get('explain/:id') async explainPrompt(
    @Headers('cookie') cookie: string,
    @Param('id') raw: string,
  ) {
    const id = Number(raw);
    if (!Number.isInteger(id) || id < 0 || id > 103) throw new BadRequestException();
    const user = await this.store.learner(sessionToken(cookie));
    if (!user && !freeIds.includes(id)) throw new NotFoundException();
    if (user) {
      if (!user.paid && !freeIds.includes(id))
        throw new ForbiddenException('Join the guild first.');
      if (!(await this.store.progress(user.id)).includes(id))
        throw new ForbiddenException('Finish this quest first.');
    }
    const p = prompt(id, user?.id);
    if (!p) throw new NotFoundException();
    return p;
  }
  @Post('explain/:id') async explainAnswer(
    @Headers('cookie') cookie: string,
    @Param('id') raw: string,
    @Body() body: unknown,
  ) {
    const id = Number(raw);
    const data = z
      .object({
        choice: z.int().min(0).max(2),
        day: z.iso.date(),
        boss: z.int().min(0).max(103).optional(),
        owner: z.uuid().optional(),
      })
      .safeParse(body);
    if (!data.success || !Number.isInteger(id) || id < 0 || id > 103)
      throw new BadRequestException();
    const user = await this.store.learner(sessionToken(cookie));
    requireSamePlayer(user?.id, data.data.owner);
    if (!user) return explainAsGuest(id, data.data.choice);
    return explain(this.store, user, { quest: id, ...data.data });
  }
  @Get('certificate/:seal') async certificate(@Param('seal') seal: string) {
    const row = await this.store.db.get<{ id: string; name: string; issued: string; seal: string }>(
      'SELECT id,name,issued,seal FROM learners WHERE seal=$1',
      seal,
    );
    if (!row) throw new NotFoundException('Certificate unavailable.');
    // Only server-graded stars appear. Marks are reported by the client, so they stay off the record.
    const stars = await this.store.db.all<{ quest: number; completed_at: string | null }>(
      'SELECT quest,completed_at FROM progress WHERE learner=$1 ORDER BY quest',
      row.id,
    );
    const dates = stars.map((star) => star.completed_at);
    return {
      name: row.name,
      issued: row.issued,
      seal: row.seal,
      quests: stars.map((star) => star.quest),
      mastered:
        stars.length >= 104 && dates.every(Boolean) ? dates.sort().at(-1)!.slice(0, 10) : null,
    };
  }
}
