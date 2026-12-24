import { describe, expect, it, vi } from "vitest";
import { makeEvent, makeRepo, makeUser } from "./__fixtures__/factories";
import { fetchProfile, readRateLimit } from "./client";

const NOW = new Date("2026-12-24T10:00:00Z");

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

/** A fake fetch that answers by URL path, and records every call. */
function fakeGitHub(routes: Record<string, () => Response>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchFn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const path = url.replace("https://api.github.com", "").split("?")[0];
    const route = routes[path];
    return route ? route() : json({ message: "Not Found" }, 404);
  });
  return { fetch: fetchFn as unknown as typeof fetch, calls };
}

const happyRoutes = {
  "/users/octocat": () => json(makeUser({ login: "octocat", public_repos: 2 })),
  "/users/octocat/repos": () => json([makeRepo({ language: "Go", stargazers_count: 4 }), makeRepo()]),
  "/users/octocat/events/public": () => json([makeEvent("WatchEvent")]),
};

describe("fetchProfile", () => {
  it("builds a profile from the user, repos and events endpoints", async () => {
    const github = fakeGitHub(happyRoutes);

    const result = await fetchProfile("octocat", { fetch: github.fetch, now: () => NOW });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.profile.login).toBe("octocat");
    expect(result.profile.stats.totalStars).toBe(4);
    expect(result.profile.activity).toHaveLength(1);
    expect(result.profile.meta).toMatchObject({ source: "github", fetchedAt: NOW.toISOString() });
    expect(github.calls).toHaveLength(3);
  });

  it("sends the GitHub API headers, and the token only when one is set", async () => {
    const anonymous = fakeGitHub(happyRoutes);
    await fetchProfile("octocat", { fetch: anonymous.fetch });
    const anonHeaders = anonymous.calls[0].init?.headers as Record<string, string>;
    expect(anonHeaders.Accept).toBe("application/vnd.github+json");
    expect(anonHeaders["X-GitHub-Api-Version"]).toBe("2022-11-28");
    expect(anonHeaders.Authorization).toBeUndefined();

    const withToken = fakeGitHub(happyRoutes);
    await fetchProfile("octocat", { fetch: withToken.fetch, token: "test-token" });
    for (const call of withToken.calls) {
      expect((call.init?.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
    }
  });

  it("rejects an invalid username without calling GitHub", async () => {
    const github = fakeGitHub(happyRoutes);
    expect(await fetchProfile("../admin", { fetch: github.fetch })).toEqual({ ok: false, reason: "invalid_username" });
    expect(github.calls).toHaveLength(0);
  });

  it("reports a missing user as not_found", async () => {
    const github = fakeGitHub({});
    expect(await fetchProfile("nobody-here", { fetch: github.fetch })).toEqual({ ok: false, reason: "not_found" });
    expect(github.calls).toHaveLength(1);
  });

  it("reports the reset time when the rate limit is used up", async () => {
    const reset = Math.floor(NOW.getTime() / 1000) + 600;
    const github = fakeGitHub({
      "/users/octocat": () =>
        json({ message: "API rate limit exceeded" }, 403, {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(reset),
        }),
    });

    expect(await fetchProfile("octocat", { fetch: github.fetch, now: () => NOW })).toEqual({
      ok: false,
      reason: "rate_limited",
      resetAt: "2026-12-24T10:10:00.000Z",
    });
  });

  it("treats a 403 that is not a rate limit as an upstream error", async () => {
    const github = fakeGitHub({ "/users/octocat": () => json({ message: "Forbidden" }, 403) });
    expect(await fetchProfile("octocat", { fetch: github.fetch })).toEqual({
      ok: false,
      reason: "upstream_error",
      status: 403,
    });
  });

  it("reports a network failure as an upstream error", async () => {
    const failing = vi.fn(async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    expect(await fetchProfile("octocat", { fetch: failing })).toEqual({
      ok: false,
      reason: "upstream_error",
      status: null,
    });
  });

  it("still returns the profile when only the events call fails", async () => {
    const github = fakeGitHub({
      ...happyRoutes,
      "/users/octocat/events/public": () => json({ message: "Server Error" }, 500),
    });

    const result = await fetchProfile("octocat", { fetch: github.fetch });
    expect(result.ok && result.profile.activity).toEqual([]);
  });

  it("fails as rate limited when the events call hits the limit", async () => {
    const github = fakeGitHub({
      ...happyRoutes,
      "/users/octocat/events/public": () => json({}, 429, { "retry-after": "60" }),
    });

    const result = await fetchProfile("octocat", { fetch: github.fetch, now: () => NOW });
    expect(result).toEqual({ ok: false, reason: "rate_limited", resetAt: "2026-12-24T10:01:00.000Z" });
  });

  it("reads a second page of repositories for users with more than 100, and stops at two", async () => {
    const github = fakeGitHub({
      ...happyRoutes,
      "/users/octocat": () => json(makeUser({ login: "octocat", public_repos: 450 })),
      "/users/octocat/repos": () => json(Array.from({ length: 100 }, () => makeRepo())),
    });

    const result = await fetchProfile("octocat", { fetch: github.fetch });

    const repoCalls = github.calls.filter((c) => c.url.includes("/repos?"));
    expect(repoCalls.map((c) => new URL(c.url).searchParams.get("page"))).toEqual(["1", "2"]);
    expect(result.ok && result.profile.meta).toMatchObject({ reposAnalyzed: 200, reposTruncated: true });
  });
});

describe("readRateLimit", () => {
  const headers = (h: Record<string, string>, status = 403) => new Response(null, { status, headers: h });

  it("is undefined for ordinary responses", () => {
    expect(readRateLimit(new Response(null, { status: 200 }), NOW)).toBeUndefined();
    expect(readRateLimit(headers({ "x-ratelimit-remaining": "12" }), NOW)).toBeUndefined();
  });

  it("is null when the limit is reached but no reset time is given", () => {
    expect(readRateLimit(headers({ "x-ratelimit-remaining": "0" }), NOW)).toBeNull();
  });
});

describe("fetchProfile with a custom base URL", () => {
  it("calls the given API host instead of api.github.com", async () => {
    const calls: string[] = [];
    const fetchFn = (async (input: string | URL | Request) => {
      calls.push(String(input));
      return json({ message: "Not Found" }, 404);
    }) as typeof fetch;

    await fetchProfile("octocat", { fetch: fetchFn, baseUrl: "https://github.example.com/api/v3/" });
    expect(calls).toEqual(["https://github.example.com/api/v3/users/octocat"]);
  });
});
