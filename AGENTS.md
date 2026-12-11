# AGENTS.md

NestJS 12 (ESM-only, likely newer than your training data). Docs index: <https://docs.nestjs.com/llms.txt>

- Feature modules in `src/<feature>/` with colocated `*.spec.ts` (Vitest; import `describe/it/expect` from `vitest`).
- ESM: relative imports end in `.js`. Don't use `import type` for injected classes (DI needs runtime metadata).
- Config: import `env` from `src/config/env.config.ts`. Never read `process.env` directly.
- GraphQL is code-first; `schema.gql` is generated on start and committed (laerred-fe runs codegen against it).
- Before finishing: `pnpm check` (and `pnpm test:e2e` if behavior changed) must pass.
