# Rune & Reason deployment on AWS

After setup, a push to the backend `main` runs tests with PostgreSQL, builds
the API image once and rolls out the tested image to ECS. A push to the frontend
`main` builds and publishes the website through Amplify. These releases are
independent. Ship backward-compatible API changes before a frontend that needs them.

Use separate resources and hostnames for staging and production. Keep the
database, API, logs and backups in one EU region such as Frankfurt. Set budget
alerts before creating resources. None of the following setup runs on a push.

## 1. Network and database

1. Prepare a VPC spanning at least two availability zones. Place the Application
   Load Balancer (ALB) and Fargate in public-a and public-b with an internet
   gateway route. Enable public IP assignment on the ECS service for outbound
   access to ECR, CloudWatch, Secrets Manager, Stripe and Resend. Skip NAT.
   Keep RDS in an isolated DB subnet group. Keep DNS pointing to the ALB.
2. Create an encrypted Amazon RDS for PostgreSQL instance with database `rune`.
   Use PostgreSQL 15 for parity with the test service. Disable public access.
   Allow port 5432 from the task security group and a tightly controlled
   administration path only. Enable deletion protection, TLS, automated backups
   and point-in-time recovery. Start with 14 days of backups and enable Multi-AZ
   for automatic standby failover when availability warrants the added cost.
3. Create two PostgreSQL login roles, `rune_migrate` and `rune_api`, with
   separate random passwords. Keep the RDS master account out of both tasks.
   In the dedicated database grant the following privileges. Run the default
   privilege statements as `rune_migrate` before the first release.

```sql
-- Database administrator
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO rune_migrate;
GRANT USAGE ON SCHEMA public TO rune_api;

-- Connected as rune_migrate
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO rune_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE ON SEQUENCES TO rune_api;
```

Store each connection URL in a separate Secrets Manager secret using the
RDS hostname and a URL-encoded password. Use the form
`postgresql://ROLE:PASSWORD@ENDPOINT:5432/rune` without query parameters.
The image includes the [RDS CA bundle](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.SSL.html)
and sets `DATABASE_CA_FILE=/app/rds.pem`. Production verifies the server
certificate and hostname. Refresh the image before CA rotation.

## 2. Backend and HTTPS

- Create an ECR private repository with immutable tags, scanning and a retention
  policy that keeps revisions needed for rollback. Create an ECS cluster and
  two Fargate task definitions for Linux x86-64. Give them different family
  names, a single essential container named `api`, port 3001, and CloudWatch
  logging. Use the ECR URI with a placeholder tag for the initial definitions.
  The workflow substitutes the published digest before starting either task.
- Give each definition its own execution role with permission to pull ECR
  images, write its logs and read only its referenced secrets. Leave the task
  role empty. Use Secrets Manager references for sensitive values. Never put
  credentials in literal task environment values, images, GitHub or Amplify.
- The migration definition receives the `rune_migrate` URL as `DATABASE_URL`
  and uses command `["node","scripts/migrate.mjs"]`. The API definition
  receives the `rune_api` URL, Stripe and Resend values. Leave its command
  empty to start the compiled API. Both run with `NODE_ENV=production`.
- Configure an ALB IP target group on HTTP 3001 with health path `/health`.
  Allow inbound traffic to the tasks only from the ALB security group.
  Request an ACM certificate for `api.runeandreason.com` in the same region.
  Forward HTTPS 443 to the target group, redirect HTTP to HTTPS and set a
  Route 53 alias to the ALB.
- Create Fargate service `rune-prod-api` with the API definition, both public
  subnets, public IP enabled and only `rune-prod-api-sg`. The migration task
  inherits these settings. Attach the existing ALB target group to `api:3001`,
  use a 60-second health check grace period and enable ECS rolling deployment
  with circuit breaker and rollback. Start
  with desired count zero. The first release starts one task. Later releases
  preserve a positive desired count. Keep capacity for overlapping tasks and
  allow for up to ten database connections per task. The API processes
  database-backed mail queues in the background.

Set these API variables, replacing the example ranges with the ALB
subnet ranges. Keep the same settings available for the private owner terminal.

```dotenv
NODE_ENV=production
BE_PORT=3001
SITE_URL=https://runeandreason.com
CORS_ORIGINS=https://runeandreason.com
TRUSTED_PROXIES=10.0.1.0/24,10.0.2.0/24
RECOVERY_FROM=support@runeandreason.com
ADMIN_ALERT_EMAIL=support@runeandreason.com
```

Inject `RESEND_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` and
`STRIPE_WEBHOOK_SECRET` from the correct environment. Verify the sender in
Resend. Use a restricted Stripe key and a dedicated webhook destination
at `https://api.runeandreason.com/course/payments/webhook`. Follow the
[Stripe event and invoice settings](../README.md#launch-configuration).

The API checks the TLS status reported by the trusted proxy. Use HTTP
`GET /health` for the target group health check. Monitor unhealthy targets,
5xx responses, database space, connections, backup age, WAF blocks and failed security alerts
with CloudWatch and SNS. Set AWS Budgets notifications before launch.

## 3. Backend release on push

1. Protect `main` in `weis95/runesandreason-be` and require the GitHub
   `check` job. Restrict changes to release scripts and workflows. Create
   the GitHub IAM OIDC provider once with URL
   `https://token.actions.githubusercontent.com` and audience `sts.amazonaws.com`.
2. Deploy [infra/github-deploy.yaml](../infra/github-deploy.yaml) in the API
   region with IAM capabilities. Supply the cluster name, service name, ECR
   repository name, migration family name and both execution role ARNs.
   Set `GitHubSubject` to the exact [GitHub OIDC subject](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws).
   For immutable claims use `repo:weis95@OWNER_ID/runesandreason-be@REPO_ID:ref:refs/heads/main`
   with numeric IDs. For older repository claims use
   `repo:weis95/runesandreason-be:ref:refs/heads/main`. This job uses a branch
   subject. Adding a GitHub environment would change it.
3. In repository Settings → Secrets and variables → Actions → Variables, set
   `AWS_REGION`, `ECR_REPOSITORY`, `ECS_CLUSTER`, `ECS_SERVICE` and
   `ECS_MIGRATION_TASK` (the migration family and pinned template revision,
   for example `rune-migrate:1`). Finally set `AWS_DEPLOY_ROLE_ARN` to the
   stack output `DeployRoleArn`. No long-lived AWS keys are needed.
4. Push to `main`. Check [the workflow](../.github/workflows/ci.yml) and
   CloudWatch. Without the role variable the checks run and publishing stays
   off. Pull requests and `dev` never deploy. During activation, confirm the
   service runs the expected task definition and check `/health`.

The [release script](../infra/release.sh) serializes deployments through
GitHub Actions, skips superseded commits, runs one migration task on the
service network and requires a zero exit code before updating ECS. A migration
failure leaves the existing service in place. After the service stabilizes,
the script checks that the new revision is primary and its rollout is
complete. It allows up to 24 retries, five seconds apart, for ECS to report
completion. These checks only read the service state.

ECS can roll back a failed rollout once there is a prior completed
deployment. On the first deployment, fix any
failure and push again. To revert later, revert the commit on `main` or
update the service to the previous task definition recorded in the job log.
A timeout requires checking the actual ECS state before retrying.

Always append numbered SQL files to `src/database/migrations`. Keep previous
files unchanged. Use additive changes compatible with old and new tasks.
Remove obsolete columns only after all older readers have been retired.
Application rollback leaves the database in place. Restore a backup to a
separate RDS instance for a data recovery exercise.

## 4. Frontend

Connect `weis95/runesandreason-fe` at its repository root to
[Amplify Hosting in Frankfurt](https://docs.aws.amazon.com/amplify/hosting/userguide/ssr-deployment-specification.html)
and map the production environment to `main`. Enable automatic Git deployments.
The repository's `amplify.yml` installs a flat dependency tree for Next.js
standalone server packaging and runs the audit, tests, build and content checks.
Set these values at build time
and for server rendering. Point the apex domain at the frontend and redirect
www to the apex. Keep API calls on the frontend's same-origin rewrite at
`/api/course/*` to preserve the admin cookie and browser Origin.

```dotenv
SITE_URL=https://runeandreason.com
BE_URL=https://api.runeandreason.com
NEXT_PUBLIC_GRAPHQL_URL=https://api.runeandreason.com/graphql
```

Do not cache `/admin`, `/api/course/*` or responses with Set-Cookie at the
edge. Preserve Origin, Cookie, Set-Cookie and the response security policy.
Check that repeated loads of the admin page have different script nonces.

## 5. Rate limits

The [CloudFormation template](../infra/admin-waf.yaml) limits passkey requests
to 20 and all admin requests to 180 per source IP per minute. AWS WAF rate
limits are approximate. They return HTTP 429 and publish CloudWatch metrics.
Request sampling is off. The application also limits authentication attempts.
Proxied requests may share an IP at the regional layer. Watch the metrics before
adjusting thresholds. Keep the public learner routes outside these rules.

Deploy the regional stack in the ALB region. Supply the actual ARN in the
shell variable. If a web ACL already protects the ALB, merge the rules into it
instead of replacing the existing association.

```sh
aws cloudformation deploy --region eu-central-1 \
  --stack-name rune-api-admin-waf --template-file infra/admin-waf.yaml \
  --parameter-overrides Scope=REGIONAL LoadBalancerArn="$ALB_ARN"
```

For Amplify, create a second global ACL in US East (N. Virginia). Associate it
with the app through the AWS WAF console and verify the association. Creating
the global stack alone does not attach it. If both services use the same ALB,
the single regional stack covers both path formats.

```sh
aws cloudformation deploy --region us-east-1 \
  --stack-name rune-web-admin-waf --template-file infra/admin-waf.yaml \
  --parameter-overrides Scope=CLOUDFRONT
```

## 6. Launch checks

1. Confirm production HTTPS, the redirect, API health and the correct RDS
   endpoint. Confirm the private overview returns 401 when signed out.
2. Run `node scripts/admin-setup.mjs` once on the final hostname in a private terminal
   against that database. Protect terminal recordings and setup links. A
   localhost passkey cannot be reused. Save the new passkey in Proton Pass.
3. Confirm registration and login alerts actually arrive. Check the audit
   table and delivery status, then verify idle lock, manual lock and expiry.
   Test `node scripts/admin-setup.mjs --reset` only in staging. It revokes the existing passkey.
4. Verify learner registration, recovery, saved progress, a sandbox payment,
   webhook handling, welcome email and invoice in staging. Switch all Stripe
   settings together for launch.
5. Restore a backup to an isolated database with mail disabled and verify the expected
   learner, payment and certificate records. Record recovery time and acceptable
   data loss before accepting customers.

## Network configuration

See the [Terraform network and import instructions](../infra/terraform/README.md) for adopting the manual setup after creating the S3 gateway endpoint.
