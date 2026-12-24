# GitHub Profile Analyzer

## Goal
A small, production-quality portfolio project built in one day: a Next.js site that shows a
GitHub user's language breakdown, most starred repositories and recent activity, deployed on
Vercel with a live URL. Scope is fixed; anything in "Out of scope" must not be built.

## Stack
- Next.js 16 (App Router, Cache Components, Partial Prefetching), React 19, TypeScript (strict)
- Tailwind CSS 4, Recharts 3 for the language chart
- GitHub REST API called from server code only (optional `GITHUB_TOKEN` for a higher rate limit)
- Tests: Vitest for the GitHub client and data transformations; a smoke test that runs the
  production build against a local GitHub stub (`scripts/github-stub.mjs`)
- GitHub Actions: lint, type check, unit tests, build, smoke test

## Conventions
- Code, comments, commit messages and README in English.
- Small, focused commits using Conventional Commits (feat:, fix:, test:, docs:, ci:, chore:).
- No secrets in the repo. Use `.env.local` (with a committed `.env.example`).
- Prefer clarity over cleverness; explain non-obvious decisions in short comments.
- Next.js APIs: read the version-matched docs in `node_modules/next/dist/docs/` before writing
  Next.js code (see AGENTS.md).
- Data access goes through `getProfile()` in `src/lib/github/data.ts` ("use cache"). Expected
  failures (not found, rate limited, upstream error) are returned as values, never thrown,
  because errors lose their type when they leave a cached function.
- `src/lib/github/client.ts` and `transform.ts` must stay free of Next.js imports so Vitest can
  test them directly.
- Never `await params` in a page or layout body: await it inside a `<Suspense>` boundary so the
  static shell can be prerendered.

## Workflow rules
- Before writing code for a step, state the plan in 3-5 bullets.
- After each step: lint, test, build, fix failures, then summarise what changed.
- Never disable or skip a failing test to make the build green.
- Ask before adding a new package.

## Commands
- Dev: `npm run dev` → http://localhost:3000
- Lint / type check: `npm run lint && npm run typecheck`
- Test: `npm test`
- Build: `npm run build`
- Smoke test (after a build): `npm run test:smoke`
- Offline: `node scripts/github-stub.mjs` and `GITHUB_API_URL=http://127.0.0.1:4010 npm run dev`

## Out of scope
- Login, database, comparing two users
