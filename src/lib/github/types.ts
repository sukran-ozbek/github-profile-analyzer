/**
 * The small subset of GitHub REST API fields this app reads.
 * Full shapes: https://docs.github.com/en/rest/users and /repos and /activity/events
 */

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  type: "User" | "Organization" | string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  fork: boolean;
  archived: boolean;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  pushed_at: string | null;
  updated_at: string;
}

export interface GitHubEvent {
  id: string;
  type: string;
  created_at: string;
  repo: { name: string };
  payload: Record<string, unknown>;
}

/* ---------- View model: what the page renders ---------- */

export interface LanguageSlice {
  name: string;
  /** Number of own (non-fork) repositories whose main language is this one. */
  repos: number;
  /** Share of all own repositories that have a language, 0 to 100, rounded to one decimal. */
  percent: number;
  color: string;
}

export interface RepoCard {
  name: string;
  url: string;
  description: string | null;
  language: string | null;
  languageColor: string | null;
  stars: number;
  forks: number;
  archived: boolean;
  pushedAt: string | null;
}

export interface ActivityItem {
  id: string;
  /** Short, human readable sentence such as "Pushed 3 commits to main". */
  summary: string;
  repo: string;
  repoUrl: string;
  createdAt: string;
  kind: ActivityKind;
}

export type ActivityKind =
  | "push"
  | "pull_request"
  | "issue"
  | "review"
  | "comment"
  | "create"
  | "delete"
  | "star"
  | "fork"
  | "release"
  | "other";

export interface ProfileStats {
  totalStars: number;
  totalForks: number;
  ownRepos: number;
  forkedRepos: number;
  topLanguage: string | null;
}

export interface Profile {
  login: string;
  name: string | null;
  avatarUrl: string;
  url: string;
  isOrganization: boolean;
  bio: string | null;
  company: string | null;
  location: string | null;
  website: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  joinedAt: string;
  stats: ProfileStats;
  languages: LanguageSlice[];
  topRepos: RepoCard[];
  activity: ActivityItem[];
  meta: {
    source: "github" | "demo";
    /** How many repositories were analysed (GitHub caps a page at 100). */
    reposAnalyzed: number;
    /** True when the user has more public repositories than were analysed. */
    reposTruncated: boolean;
    fetchedAt: string;
  };
}

export type ProfileResult =
  | { ok: true; profile: Profile }
  | { ok: false; reason: "invalid_username" | "not_found" }
  | { ok: false; reason: "rate_limited"; resetAt: string | null }
  | { ok: false; reason: "upstream_error"; status: number | null };
