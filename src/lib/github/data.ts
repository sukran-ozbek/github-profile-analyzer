import { cacheLife, cacheTag } from "next/cache";
import { fetchProfile } from "./client";
import type { ProfileResult } from "./types";

/**
 * Cached entry point used by pages. A profile costs up to 4 GitHub requests,
 * so a successful result is kept for an hour: repeated visits and prefetches
 * don't touch the rate limit. Failures are cached only briefly so a profile
 * can recover as soon as GitHub allows it again.
 *
 * Expected failures come back as values, not exceptions, because errors thrown
 * inside "use cache" lose their type on the way out.
 */
export async function getProfile(username: string): Promise<ProfileResult> {
  "use cache";
  // GitHub logins are case-insensitive: "Octocat" and "octocat" share one entry.
  const login = username.toLowerCase();
  cacheTag(`github-profile-${login}`);

  const result = await fetchProfile(login, {
    token: process.env.GITHUB_TOKEN || undefined,
    baseUrl: process.env.GITHUB_API_URL || undefined,
  });

  if (result.ok) cacheLife("hours");
  else if (result.reason === "not_found" || result.reason === "invalid_username") cacheLife("minutes");
  else cacheLife("seconds");

  return result;
}
