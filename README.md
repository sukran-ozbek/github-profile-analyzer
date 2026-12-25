# GitHub Profile Analyzer

[![CI](https://github.com/sukran-ozbek/github-profile-analyzer/actions/workflows/ci.yml/badge.svg)](https://github.com/sukran-ozbek/github-profile-analyzer/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4)

**Live demo: https://github-profile-analyzer-one-mocha.vercel.app** · **Try it without GitHub:** [the `/demo` page](https://github-profile-analyzer-one-mocha.vercel.app/demo)

Type a GitHub username and see, on one page, **which languages they use**, their **most starred
repositories** and **what they have been doing lately**. Built with the Next.js App Router: the data
is fetched on the server, cached so the GitHub rate limit isn't wasted, and streamed into a page
whose layout is served instantly.

<!-- Screenshot: open your own profile on the live site, save it as docs/screenshot.png, then uncomment:
![Profile page for a GitHub user](docs/screenshot.png)
-->

## Features

- **Search** by username, `@username` or a pasted `github.com/...` link. Invalid names are caught in
  the browser before any request is made.
- **Profile header**: avatar, name, bio, company, location, website, join date, followers.
- **Stats**: public repositories, stars earned, times forked, top language.
- **Language breakdown**: a donut chart (Recharts) and a legend with counts and percentages. The six
  biggest languages are shown, the rest are grouped as "Other".
- **Most starred repositories**: six cards with description, language, stars, forks and last push.
- **Recent activity**: the latest ten public events in plain English ("Merged pull request #14",
  "Pushed 3 commits to main") with relative times.
- **Loading, empty and error states**: a skeleton while data streams in, a page for unknown users,
  a clear message with the reset time when GitHub's rate limit is reached, and a retry button for
  unexpected errors.
- **Demo profile** at `/demo` with made-up data: works with no network and no token.
- Responsive from phone to desktop, dark mode, keyboard and screen reader friendly.

## How it works

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js (server)
    participant C as Cache (1 hour)
    participant G as GitHub REST API

    B->>N: GET /u/octocat
    N-->>B: static shell: search bar + skeleton (instant)
    N->>C: getProfile("octocat")
    alt cached
        C-->>N: profile
    else not cached
        C->>G: GET /users/octocat
        par
            C->>G: GET /users/octocat/repos (1-2 pages)
        and
            C->>G: GET /users/octocat/events/public
        end
        G-->>C: JSON
        C->>C: buildProfile(): languages, top repos, activity
        C-->>N: profile (or not_found / rate_limited / upstream_error)
    end
    N-->>B: profile streams into the page
```

- `src/lib/github/client.ts` calls the API with a timeout, reads GitHub's rate limit headers and
  returns a typed result: `ok`, `not_found`, `rate_limited` (with the reset time) or
  `upstream_error`. If only the activity call fails, the profile still renders without it.
- `src/lib/github/transform.ts` turns the raw JSON into what the page shows. These are pure
  functions, which is why most of the tests live there.
- `src/lib/github/data.ts` wraps the client in `"use cache"`. Expected failures come back as values
  instead of exceptions, because errors lose their type when they leave a cached function.
- `src/app/u/[username]/page.tsx` never awaits `params` outside `<Suspense>`, so the search bar and
  skeleton are prerendered as a static shell (Partial Prerendering) and each profile is stored as
  its own page after the first visit.

## Staying inside the rate limit

Without a token GitHub allows **60 requests per hour per IP address**; with any token it's 5,000.

| Decision | Why |
| --- | --- |
| A profile costs 3 requests (4 for users with over 100 repositories) | Languages come from each repository's main language, not `/languages` per repository, which would cost up to 100 more calls |
| Successful results are cached for an hour, misses for minutes, rate limit and server errors for seconds | Popular profiles cost nothing after the first visit, and a temporary failure isn't remembered for long |
| One cache entry per lowercase username | `/u/Octocat` and `/u/octocat` share it |
| Optional `GITHUB_TOKEN` read on the server only | The token never reaches the browser or the repository |

On Vercel, functions share outgoing IP addresses with other projects, so the anonymous limit can run
out quickly. Setting `GITHUB_TOKEN` there is recommended (see below).

## Run it locally

Requires Node.js 22.12 or later (`.nvmrc` pins 24).

```bash
npm install
npm run dev          # http://localhost:3000
```

Optional: copy `.env.example` to `.env.local` and set `GITHUB_TOKEN` to a
[fine-grained token](https://github.com/settings/personal-access-tokens/new) with **Public
repositories (read-only)** access and no other permissions.

Working offline, or don't want to touch the real API? Run the included stub instead:

```bash
node scripts/github-stub.mjs                       # fake API on http://127.0.0.1:4010
GITHUB_API_URL=http://127.0.0.1:4010 npm run dev   # then open /u/octocat, /u/ratelimited, /u/broken
```

## Tests

```bash
npm run lint         # ESLint (Next.js core web vitals + TypeScript rules)
npm run typecheck    # route types + tsc --noEmit
npm test             # Vitest: client and transformations
npm run build && npm run test:smoke   # production build against the local GitHub stub
```

- **Unit tests (Vitest)**: language grouping and percentages, top repository ordering, stats,
  every activity sentence, website link cleaning, username validation, number and date formatting,
  and the API client with a fake `fetch`: headers and token, 404, primary and secondary rate limits,
  network failure, partial failure of the activity call, and pagination.
- **Smoke test**: starts `next start` with the stub API and checks the home page, the demo, a real
  profile, a mixed-case username, the rate limit message, an upstream error and unknown users.

CI runs all of it on every push and pull request. No test calls the real GitHub API.

## Deploy to Vercel

1. Push this repository to GitHub.
2. On [vercel.com](https://vercel.com), choose **Add New → Project** and import the repository.
   Vercel detects Next.js; keep the default build settings.
3. Optional but recommended: under **Environment Variables**, add `GITHUB_TOKEN` (the fine-grained
   token described above) for Production and Preview.
4. Click **Deploy**. When it finishes, open `/demo` and your own profile on the new URL.
5. Put the URL at the top of this README and in the repository's **About → Website** field.

Every push to `main` deploys to production, and every pull request gets its own preview URL.

## Project structure

```
src/
  app/
    page.tsx                 home: search and examples
    demo/page.tsx            static demo profile (sample data)
    u/[username]/page.tsx    profile page (static shell + streamed data)
    u/[username]/not-found.tsx, error.tsx
  components/                ProfileView, LanguageChart, SearchForm, RelativeTime, ...
  lib/
    github/client.ts         GitHub REST calls and error handling
    github/transform.ts      raw JSON → view model (pure functions)
    github/data.ts           cached entry point used by pages
    github/demo.ts           made-up demo profile
    format.ts                number and date formatting
scripts/
  github-stub.mjs            fake GitHub API for offline work and the smoke test
  smoke.sh                   end-to-end check of the production build
```

## Deliberately left out

Signing in, a database, and comparing two users side by side. Language shares are by repository
count, not lines of code, to keep each profile at three API calls.

## License

[MIT](LICENSE). Not affiliated with GitHub. Profile data comes from the public GitHub REST API.
