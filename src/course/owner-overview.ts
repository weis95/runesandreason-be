import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import type { Database } from '../database/database.js';
import campaignPlan from './campaign-plan.json' with { type: 'json' };
import { winningMoves } from './quests.js';

const pageSize = 20;
const filters = z.object({
  page: z.coerce.number().int().min(1).max(10000000).default(1),
  membership: z.enum(['all', 'paid', 'free']).default('all'),
  sort: z.enum(['payment', 'progress', 'least', 'joined']).default('payment'),
  reference: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-f0-9-]{0,13}$/)
    .default(''),
});
const accounts = `FROM learners l LEFT JOIN guild_payments g ON g.learner=l.id`;
const customer = '(l.paid=1 OR g.learner IS NOT NULL)';
const recorded = 'COALESCE(g.invoice_paid_at,g.event_at,g.confirmed_at)';
const questCount =
  '(SELECT COUNT(*) FROM progress p WHERE p.learner=l.id AND p.quest BETWEEN 0 AND ' +
  (winningMoves.length - 1) +
  ')';
export async function customerPage(db: Database, query: unknown) {
  const result = filters.safeParse(query);
  if (!result.success) throw new BadRequestException('Check your learner reference or filters.');
  const { membership, reference, page, sort } = result.data;
  const order = {
    payment: '"isCustomer" DESC, "recordedAt" DESC NULLS LAST',
    progress: '"completedQuests" DESC',
    least: '"completedQuests"',
    joined: 'l.created_at DESC',
  }[sort];
  const where = `WHERE substr(l.id,1,13) LIKE $1 AND ($2='all' OR ${customer}=($2='paid'))`;
  const args = [reference + '%', membership];
  const count = Number((await db.get(`SELECT COUNT(*) AS n ${accounts} ${where}`, ...args))!.n);
  const learners = await db.all(
    `SELECT substr(l.id,1,13) AS reference,l.paid,l.created_at,
      ${customer}::integer AS "isCustomer", g.amount_cents AS "amountCents", ${recorded} AS "recordedAt",
      CASE WHEN g.invoice_paid_at IS NOT NULL THEN 'invoice' WHEN g.event_at IS NOT NULL THEN 'stripe'
        WHEN g.confirmed_at IS NOT NULL THEN 'verified' END AS "timeSource",
      ${questCount} AS "completedQuests",
      (SELECT quest FROM progress p WHERE p.learner=l.id AND completed_at IS NOT NULL ORDER BY completed_at DESC,quest DESC LIMIT 1) AS "lastQuest",
      (SELECT MAX(completed_at) FROM progress p WHERE p.learner=l.id) AS "lastCompletion",
      (SELECT COUNT(*) FROM login_events e WHERE e.learner=l.id) AS "loginCount",
      (SELECT MAX(occurred_at) FROM login_events e WHERE e.learner=l.id) AS "lastLogin"
      ${accounts} ${where} ORDER BY ${order},l.created_at DESC,l.id LIMIT $3 OFFSET $4`,
    ...args,
    pageSize,
    (page - 1) * pageSize,
  );
  return { learners, matchCount: count, page, pageSize };
}

export async function overviewData(db: Database, range: unknown) {
  const period = z.enum(['7', '30', '90']).default('30').safeParse(range);
  if (!period.success) throw new BadRequestException('Choose 7, 30 or 90 days.');
  const days = Number(period.data);
  const now = new Date();
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1),
  ).toISOString();
  const counts = async (sql: string, ...args: string[]) =>
    (await db.get<Record<string, number>>(sql, ...args))!;
  const users = await counts(
    `SELECT COUNT(*) AS total,
      COUNT(*) FILTER(WHERE l.created_at>=$1) AS joined,
      COUNT(*) FILTER(WHERE ${customer}) AS customers,
      COUNT(*) FILTER(WHERE g.learner IS NOT NULL) AS verified,
      COUNT(*) FILTER(WHERE g.learner IS NOT NULL AND l.paid=0) AS "awaitingAccess",
      COUNT(*) FILTER(WHERE ${recorded}>=$1) AS "newPayments",
      COALESCE(SUM(g.amount_cents),0) AS gross,
      COALESCE(SUM(g.amount_cents) FILTER(WHERE ${recorded}>=$1),0) AS "recentGross",
      COALESCE(SUM(${questCount}::integer) FILTER(WHERE ${customer}),0) AS "paidQuests",
      COUNT(*) FILTER(WHERE ${customer} AND ${questCount}=${winningMoves.length}) AS finished,
      COUNT(*) FILTER(WHERE l.checkout IS NOT NULL AND NOT ${customer} AND NOT EXISTS
        (SELECT 1 FROM failed_checkouts f WHERE f.session=l.checkout)) AS pending
      ${accounts}`,
    start,
  );
  const visitors = await counts(
    'SELECT COUNT(DISTINCT visitor) AS browsers, COUNT(*) AS views FROM visitor_events WHERE occurred_at>=$1',
    start,
  );
  // Anchor each funnel to its visit to avoid counting orphaned stages or mixing different posts.
  const campaigns = await db.all(
    `
      SELECT v.campaign,v.source,v.content,COUNT(*) AS visits,
        COUNT(s.journey) AS starts,COUNT(c.journey) AS completions
      FROM campaign_events v
      LEFT JOIN campaign_events s ON s.journey=v.journey AND s.stage='start'
        AND s.campaign=v.campaign AND s.source=v.source AND s.content=v.content
      LEFT JOIN campaign_events c ON c.journey=v.journey AND c.stage='complete'
        AND c.campaign=v.campaign AND c.source=v.source AND c.content=v.content
      WHERE v.stage='visit' AND v.occurred_at>=$1
      GROUP BY v.campaign,v.source,v.content ORDER BY completions DESC,visits DESC,v.campaign,v.source,v.content`,
    start,
  );
  return {
    generatedAt: now.toISOString(),
    days,
    retentionDays: { analytics: 90, loginHistory: 90, bugReports: 180 },
    visitors: {
      unique: visitors.browsers,
      views: visitors.views,
      campaigns,
      plan: campaignPlan.map(([campaign, source, post, content]) => ({
        campaign,
        source,
        post,
        content,
      })),
      daily: await db.all(
        `SELECT substr(occurred_at,1,10) AS day,COUNT(DISTINCT visitor) AS visitors,COUNT(*) AS views
         FROM visitor_events WHERE occurred_at>=$1 GROUP BY day ORDER BY day`,
        start,
      ),
      topPages: await db.all(
        `SELECT page,COUNT(*) AS views,COUNT(DISTINCT visitor) AS visitors
         FROM visitor_events WHERE occurred_at>=$1 GROUP BY page ORDER BY views DESC LIMIT 10`,
        start,
      ),
    },
    users: {
      ...(await customerPage(db, {})),
      total: users.total,
      joined: users.joined,
      questTotal: winningMoves.length,
      paidQuests: users.paidQuests,
      finished: users.finished,
      logins: (await counts('SELECT COUNT(*) AS n FROM login_events WHERE occurred_at>=$1', start))
        .n,
      recentLogins: await db.all(
        `SELECT substr(l.id,1,13) AS reference,e.occurred_at AS "occurredAt" FROM login_events e
        JOIN learners l ON l.id=e.learner WHERE e.occurred_at>=$1 ORDER BY e.occurred_at DESC LIMIT 100`,
        start,
      ),
    },
    billing: {
      customers: users.customers,
      verified: users.verified,
      awaitingAccess: users.awaitingAccess,
      newPayments: users.newPayments,
      grossCents: users.gross,
      recentGrossCents: users.recentGross,
      pendingPayments: users.pending,
      failedCheckoutsRecorded: (await counts('SELECT COUNT(*) AS n FROM failed_checkouts')).n,
      daily: await db.all(
        `SELECT substr(${recorded},1,10) AS day, COUNT(*) AS payments,SUM(g.amount_cents) AS "grossCents"
        FROM guild_payments g WHERE ${recorded}>=$1 GROUP BY day ORDER BY day`,
        start,
      ),
    },
    bugReports: await db.all(
      'SELECT id,message,email,created_at AS "createdAt" FROM bug_reports ORDER BY created_at DESC LIMIT 100',
    ),
  };
}
