# Rune & Reason information security readiness review

Reviewed on 10 December 2026 against ISO/IEC 27001:2022. The review covered the
frontend and backend source trees, dependency lock files, local Git hook configuration,
CI workflow definitions and automated tests. The production environment,
provider dashboards and organizational records were outside the available
evidence. Organizational conformity and certification remain unverified.

## Repository evidence

| Area                                    | Evidence inspected                                                                                                                                                                                                        | Follow-up evidence for production                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Technical vulnerabilities (Annex A 8.8) | Both pre-push hooks and CI jobs call the same dependency audit. The policy includes development dependencies, blocks moderate or higher advisories and has an empty allowlist. Dependabot is configured in both projects. | Retain CI results and remediation decisions. Verify that branch protection requires the CI check in the hosted repository.           |
| Access rights (Annex A 5.18)            | Backend tests exercise course entitlement, recovery links and session invalidation.                                                                                                                                       | Review administrator access to Git hosting, infrastructure, payment and mail providers. Record the owner and review date.            |
| Backup (Annex A 8.13)                   | The backend store test restores a SQLite backup and checks membership, sessions, progress and certificate lookup. The backend README explains the backup procedure.                                                       | Verify off-server storage and access controls. Run a restore in staging, measure recovery time and compare it with an agreed target. |
| Supplier security (Annex A 5.19)        | The backend contains Stripe and Resend integrations. Configuration and automated integration tests cover payment and account recovery.                                                                                    | Record supplier owners, data handled, security dependencies and incident contacts. Review the hosting and backup providers too.      |

## Findings closed in this review

The initial scan found three advisories against `cross-spawn` 7.0.6
(one critical and two high) and one low advisory against `minimatch` 11.0.9.
Both projects now resolve the affected packages to 7.1.2 and 11.0.12
respectively. The final registry reports returned zero advisories at every
severity, including development dependencies. The frontend hook path was
also activated locally. Hosted branch protection remains unverified.

## Organizational evidence to collect

1. **Scope and accountability, clauses 4 and 5.** Define the information security
   management system boundary, interested parties, security policy and accountable
   owners. Include learner records, certificates, payments and recovery email.
2. **Risk treatment, clause 6.** Record the risk assessment method, risk owners,
   treatment decisions, residual risk acceptance and Statement of Applicability.
   Map these technical checks to the controls selected for Rune & Reason.
3. **Operation, clauses 7 and 8.** Retain evidence of access reviews, security
   awareness, supplier reviews, incident exercises and restore drills.
4. **Evaluation and improvement, clauses 9 and 10.** Retain internal audit
   results, management reviews and evidence that corrective actions were closed.

## Repeating the dependency check

Run `pnpm install --frozen-lockfile` in each service checkout. The prepare script
installs Husky. Run `git config --get core.hooksPath` to verify `.husky/_`.
Run `pnpm run audit` for the registry check or `git hook run pre-push` for the
audit followed by the existing quality checks. Both commands need registry
access. CI runs its own audit because local hooks can be bypassed.

The registry check finds published advisories for the resolved dependency tree.
Application code, infrastructure configuration and operational controls require
their own review. [ISO standard overview](https://www.iso.org/standard/27001)
