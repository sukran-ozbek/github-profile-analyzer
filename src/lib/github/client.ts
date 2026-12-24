import { buildProfile } from "./transform";
import type { GitHubEvent, GitHubRepo, GitHubUser, ProfileResult } from "./types";
import { isValidUsername } from "./username";

export const GITHUB_API = "https://api.github.com";

/** GitHub returns at most 100 repositories per page. Two pages keep a profile at 4 requests or fewer. */
export const MAX_REPO_PAGES = 2;
const PER_PAGE = 100;
const EVENTS_PER_PAGE = 30;
const TIMEOUT_MS = 8_000;

export interface ClientOptions {
  /** Optional token. Without it GitHub allows 60 requests per hour per IP address. */
  token?: string;
  /** API base URL, for GitHub Enterprise Server or a local stub. */
  baseUrl?: string;
  fetch?: typeof fetch;
  now?: () => Date;
}

class RateLimitedError extends Error {
  constructor(readonly resetAt: string | null) {
    super("GitHub rate limit reached");
  }
}

class UpstreamError extends Error {
  constructor(readonly status: number | null) {
    super(`GitHub request failed${status ? ` with status ${status}` : ""}`);
  }
}

class NotFoundError extends Error {}

/**
 * GitHub signals an exhausted limit with 403 or 429 plus either
 * `x-ratelimit-remaining: 0` (primary limit) or `retry-after` (secondary limit).
 * Returns the reset time as an ISO string, null when unknown, or undefined when
 * the response is not a rate limit at all.
 */
export function readRateLimit(response: Response, now: Date): string | null | undefined {
  if (response.status !== 403 && response.status !== 429) return undefined;

  const remaining = response.headers.get("x-ratelimit-remaining");
  const retryAfter = response.headers.get("retry-after");
  if (remaining !== "0" && retryAfter === null) return undefined;

  const reset = Number(response.headers.get("x-ratelimit-reset"));
  if (remaining === "0" && Number.isFinite(reset) && reset > 0) {
    return new Date(reset * 1000).toISOString();
  }
  const seconds = Number(retryAfter);
  if (retryAfter !== null && Number.isFinite(seconds)) {
    return new Date(now.getTime() + seconds * 1000).toISOString();
  }
  return null;
}

export async function fetchProfile(username: string, options: ClientOptions = {}): Promise<ProfileResult> {
  if (!isValidUsername(username)) return { ok: false, reason: "invalid_username" };

  const doFetch = options.fetch ?? fetch;
  const baseUrl = (options.baseUrl ?? GITHUB_API).replace(/\/$/, "");
  const now = options.now ?? (() => new Date());
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "github-profile-analyzer",
  };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  async function get<T>(path: string): Promise<T> {
    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        headers,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new UpstreamError(null);
    }

    const resetAt = readRateLimit(response, now());
    if (resetAt !== undefined) throw new RateLimitedError(resetAt);
    if (response.status === 404) throw new NotFoundError();
    if (!response.ok) throw new UpstreamError(response.status);
    return (await response.json()) as T;
  }

  const user = encodeURIComponent(username);

  try {
    const profile = await get<GitHubUser>(`/users/${user}`);

    const pages = Math.min(MAX_REPO_PAGES, Math.max(1, Math.ceil(profile.public_repos / PER_PAGE)));
    const repoPages = Array.from({ length: pages }, (_, i) =>
      get<GitHubRepo[]>(`/users/${user}/repos?per_page=${PER_PAGE}&page=${i + 1}&sort=pushed`),
    );

    // Activity is a nice extra: if only that call fails, the profile still renders without it.
    const eventsRequest = get<GitHubEvent[]>(`/users/${user}/events/public?per_page=${EVENTS_PER_PAGE}`).catch(
      (error: unknown) => {
        if (error instanceof RateLimitedError) throw error;
        return [] as GitHubEvent[];
      },
    );

    const [repos, events] = await Promise.all([Promise.all(repoPages).then((all) => all.flat()), eventsRequest]);

    return {
      ok: true,
      profile: buildProfile(profile, repos, events, { source: "github", fetchedAt: now().toISOString() }),
    };
  } catch (error) {
    if (error instanceof NotFoundError) return { ok: false, reason: "not_found" };
    if (error instanceof RateLimitedError) return { ok: false, reason: "rate_limited", resetAt: error.resetAt };
    if (error instanceof UpstreamError) return { ok: false, reason: "upstream_error", status: error.status };
    throw error;
  }
}
