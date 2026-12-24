#!/usr/bin/env bash
# Checks the production build end to end against scripts/github-stub.mjs,
# so no request reaches the real GitHub API.
# Usage: npm run build && npm run test:smoke
set -euo pipefail

APP=http://127.0.0.1:3000
LOGS=$(mktemp -d)

node scripts/github-stub.mjs >"$LOGS/stub.log" 2>&1 &
STUB=$!
GITHUB_API_URL=http://127.0.0.1:4010 GITHUB_TOKEN= ./node_modules/.bin/next start -p 3000 -H 127.0.0.1 >"$LOGS/next.log" 2>&1 &
NEXT=$!
cleanup() {
  kill "$STUB" "$NEXT" 2>/dev/null || true
  pkill -P "$NEXT" 2>/dev/null || true
}
trap cleanup EXIT

for _ in $(seq 1 30); do
  curl -sf -o /dev/null "$APP/" && break
  sleep 1
done

fail=0
# Read the whole page first: piping curl into "grep -q" can cut curl off mid-stream.
page() { curl -sf -m 20 "$APP$1" || true; }
expect() {
  if grep -q -- "$2" <<<"$(page "$1")"; then echo "ok    $1 has \"$2\""; else echo "FAIL  $1 should have \"$2\""; fail=1; fi
}
expect_not() {
  if grep -q -- "$2" <<<"$(page "$1")"; then echo "FAIL  $1 should not have \"$2\""; fail=1; else echo "ok    $1 has no \"$2\""; fi
}

expect     /               "A GitHub profile at a glance"
expect     /demo           ">Demo Developer<"
expect     /demo           "taskflow-api"
expect     /u/octocat      ">The Octocat<"
expect     /u/octocat      "hello-world"
expect     /u/octocat      "Pushed 2 commits to main"
expect_not /u/octocat      "noindex"
expect     /u/OctoCat      ">The Octocat<"
expect     /u/ratelimited  ">GitHub needs a short break<"
expect     /u/broken       "GitHub didn"
# A missing user streams the not-found page, which Next.js marks noindex.
expect     /u/nobody-here  "noindex"
expect     /u/bad--name    "noindex"

if [ "$fail" -ne 0 ]; then
  echo "--- next.log"; cat "$LOGS/next.log"
fi
exit $fail
