# Rune & Reason backend

Use Node.js 24 and the pnpm version pinned in package.json.

Start Docker and run the following commands from this repository.

```sh
pnpm install --frozen-lockfile
pnpm db:start
pnpm db:migrate
pnpm start:dev
```

The development database runs on loopback port 55432 with a named volume.
Use `docker compose stop postgres` to pause it. Tests create and remove random
schemas in the local service and ignore the application database URL. Keep
the service running for `pnpm check`, `pnpm test:e2e` and the pre-push hook.

REST health is at <http://localhost:3001/health>
and GraphQL at <http://localhost:3001/graphql>. Run `pnpm test:e2e` to verify both endpoints.

Run `pnpm check` and `pnpm build` to verify the project.

## Course access

All eight Inference Atlas quests are open to guests. Guest progress is saved in
the browser. Creating an optional account transfers completed quests and lets
the learner claim a named certificate. The six outer constellations require Lantern Guild membership.
Configure `STRIPE_SECRET_KEY` and the public frontend `SITE_URL` for the one-time
EUR 29 checkout. The API verifies payment with Stripe before granting access.

Accounts, sessions, quest progress, and certificate records live in PostgreSQL.
Set `DATABASE_URL` using [.env.example](.env.example). The local default matches
Docker Compose. Migrations initialize a fresh database. Existing SQLite files
are left intact and no development accounts or keys are imported.

## Owner console and privacy

The private owner console at `/admin` accepts one passkey. Set `SITE_URL` to
the exact frontend origin (HTTPS in production, `http://localhost:3000` locally).
Use a separate persistent `DATABASE_URL` for each environment.

1. Run `pnpm admin:setup` in a private backend terminal with the API's database.
2. Open the private link within ten minutes and save the owner passkey.
   Keep the link private. Generating a new link invalidates the previous one.
3. Visit `/admin` and choose **Unlock with passkey** on later visits.

For recovery, run `pnpm admin:reset` and confirm with `RESET`. This immediately
revokes the owner passkey and sessions and prints a fresh enrollment link.
The previous owner email, password and authenticator settings are unused.

Owner sessions lock after five idle minutes and expire after 15 minutes even
during active use. The API checks both limits on every private request. Writes
require the exact frontend origin. The owner cookie is HttpOnly, SameSite=Strict
and Secure in production.

The `owner_audit` table retains security events for 90 days. Failed
attempts and rejected origins are counted per minute without storing addresses,
tokens or request contents. The same worker that delivers course mail sends
login, enrollment and reset alerts to `ADMIN_ALERT_EMAIL` through Resend.
Failed deliveries retry after one minute. Protect this mailbox with MFA.

### Moving the owner to another database

A localhost passkey cannot sign in to a production hostname. Enroll once on
the final HTTPS hostname. To move that registration between databases using
the same hostname, use the local transfer tool with private database copies.
The tool is excluded from Git and production builds. Keep the source database
and the destination database separate. Use the latest export before switching over.

1. With the source database selected, run `pnpm admin:export /private/path/owner.json`. Use a new
   path outside the repository. Save the printed SHA-256 fingerprint separately.
2. Transfer the file privately. It contains the public credential, hostname and
   signature counter. The private key remains in your passkey manager.
3. Set `SITE_URL` and `DATABASE_URL` for the destination database. Run
   `pnpm admin:import /private/path/owner.json <fingerprint>` with the fingerprint
   from the source terminal. A different hostname, an existing owner or a pending
   enrollment blocks import. No sessions are copied.

### Owner reports

The owner overview shows lifetime memberships, verified gross payments and
progress with the most recent dated quest for each short learner reference.
A single record per member combines verified checkout, signed event and invoice
data. Invoice payment times take priority over Stripe confirmation times and
local verification times. Older memberships without a record have no invented
date or amount. Gross excludes adjustments for refunds and fees.

Choose 7, 30 or 90 calendar days in UTC for activity and campaign results.
Campaigns group opted-in journeys by their tagged visit and show first quest
starts and completions. Download the counts for the marketing agent.
Campaign records remain separate from learner and payment records.
The console also shows planned posts, including links with no opted-in visits.
To refresh the list after planning new campaigns, run
`node scripts/campaign-plan.mjs /path/to/marketing_agent/campaigns`
and `pnpm exec prettier --write src/course/campaign-plan.json` before building.
Only campaign, channel and post labels are imported. Traffic from other
tagged links appears automatically. Publishing status stays in the local agent.

The console shows login timestamps needed for account support. It never exposes passwords, password hashes, stored visitor IP addresses, or
device fingerprints. Visitor counts require explicit analytics consent and use
a random first-party browser identifier; analytics and login history are pruned
after 90 days. Bug reports are kept for 180 days; the reply email is optional.
Analytics can be declined or changed from the site footer.

These are technical controls and a data-minimizing design. They do not by
themselves establish ISO/IEC 27001 conformity or the legal basis for processing.
Before production, document the ISMS scope, risk treatment, privacy notice,
retention decisions, access review, and incident/backup procedures.

Only set `TRUSTED_PROXIES` to the addresses or CIDRs of controlled proxies after
configuring the ingress to replace incoming forwarded addresses with verified
client addresses. Forwarded addresses are ignored by default.

## Launch configuration

Start with the [AWS deployment guide](docs/aws-deployment.md). The production
API requires a trusted HTTPS proxy, a verified TLS connection to PostgreSQL, matching site
and CORS origins, and configured email alerts.

Set the HTTPS frontend origin in `SITE_URL`. Configure a Stripe webhook for
`POST /course/payments/webhook` (or its frontend proxy at
`/api/course/payments/webhook`). Subscribe to `checkout.session.completed`,
`checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `invoice.paid` and set `STRIPE_WEBHOOK_SECRET`
to that endpoint's signing secret. Use test-mode keys and a test-mode endpoint
together for the staging checkout. Set `STRIPE_PRICE_ID` to the guild product’s
one-time EUR 29 tax-inclusive price in that environment. Configure the self-study web-based training tax code on the Stripe product and the relevant registrations in Stripe Tax. New Checkout Sessions request automatic tax and a paid Stripe invoice. Resend sends a separate guild invoice email with the PDF after the signed invoice.paid event. Disable Stripe’s successful-payment emails if this Stripe account uses Rune & Reason for delivery.

Set `RESEND_API_KEY` and `RECOVERY_FROM` to enable password reset emails from
your verified sending domain. Reset links expire after 30 minutes. Changing the
password invalidates existing sessions and preserves the learner's progress.

The same Resend credentials deliver the congratulations email when a learner completes every quest.
The API queues it with the final completion, retries pending deliveries, and directs feedback to
<support@runeandreason.com>.

Enable RDS automated backups. Test point-in-time restore to a separate private
instance with outbound mail disabled. Verify membership, progress and certificates
before switching traffic. Invalidate restored sessions and pending setup links.

## Bug report verification

The API issues a one-use raven riddle for each bug report. Riddles expire after ten minutes.
Issuing riddles and submitting reports are rate limited. No external provider or key is required.
