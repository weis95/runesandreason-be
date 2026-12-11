# Rune & Reason backend

Use Node.js 24 and the pnpm version pinned in package.json.

Run `pnpm install` and `pnpm start:dev`. REST health is at <http://localhost:3001/health>
and GraphQL at <http://localhost:3001/graphql>. Run `pnpm test:e2e` to verify both endpoints.

Run `pnpm check` and `pnpm build` to verify the project.

## Course access

All eight Inference Atlas quests are open to guests. Guest progress is saved in
the browser. Creating an optional account transfers completed quests and lets
the learner claim a named certificate. The six outer constellations require Lantern Guild membership.
Configure `STRIPE_SECRET_KEY` and the public frontend `SITE_URL` for the one-time
EUR 29 checkout. The API verifies payment with Stripe before granting access.

Accounts, sessions, quest progress, and certificate records live in SQLite.
Set `COURSE_DB` to a persistent path when deploying the backend.

## Owner console and privacy

The private owner console is at `/admin`. It stays locked unless all four
server-only settings are configured: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`,
`ADMIN_PASSWORD_SALT`, and `ADMIN_TOTP_SECRET`. Generate them with
`pnpm admin:hash` in an interactive terminal. Use a unique password and enroll
the printed TOTP secret in your authenticator app. Keep these values in the
deployment secret store; never put them in the frontend or commit them.
Owner sessions last 15 minutes and use an HttpOnly, SameSite=Strict cookie.
The API rechecks the owner session for every private data request.

The admin view exposes aggregate visitor counts and a short learner reference,
membership state, progress count, and login timestamps needed for account and
billing support. It never exposes passwords, password hashes, stored visitor IP addresses, or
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

Set the HTTPS frontend origin in `SITE_URL`. Configure a Stripe webhook for
`POST /course/payments/webhook` (or its frontend proxy at
`/api/course/payments/webhook`). Subscribe to `checkout.session.completed`,
`checkout.session.async_payment_succeeded` and `checkout.session.async_payment_failed` and set `STRIPE_WEBHOOK_SECRET`
to that endpoint's signing secret. Use test-mode keys and a test-mode endpoint
together for the staging checkout.

Set `RESEND_API_KEY` and `RECOVERY_FROM` to enable password reset emails from
your verified sending domain. Reset links expire after 30 minutes. Changing the
password invalidates existing sessions and preserves the learner's progress.

Use an online SQLite backup (for example the sqlite3 shell's `.backup`
command) on the persistent database. Store backups outside the application
volume. Restore a backup to a separate database path and verify sign-in,
membership and certificate lookup before switching deployments.

## Submission verification

Create a Managed Cloudflare Turnstile widget for the public site hostname.
Set its public key as `NEXT_PUBLIC_TURNSTILE_SITE_KEY` before building the frontend.
Set `TURNSTILE_SECRET_KEY` and `SITE_URL` on the API. Restart after changing secrets.
The API verifies the hostname and action and consumes the proof before each browser write.
Stripe webhooks use their Stripe signature. Health queries and local guest moves are read-only
or stay in the browser. Background visitor counts are skipped if interaction is needed.

Local development on localhost or 127.0.0.1 uses Cloudflare's public test key pair
by default. It requires network access to Cloudflare and simulates a successful challenge.
Use a real widget for any shared environment. Production rejects missing or dummy secrets.
