import { languageColor, OTHER_COLOR } from "./languages";
import type {
  ActivityItem,
  ActivityKind,
  GitHubEvent,
  GitHubRepo,
  GitHubUser,
  LanguageSlice,
  Profile,
  ProfileStats,
  RepoCard,
} from "./types";

/** At most this many slices in the language chart; the rest are grouped as "Other". */
export const MAX_LANGUAGE_SLICES = 6;
export const TOP_REPO_COUNT = 6;
export const ACTIVITY_COUNT = 10;

/** Forks mostly hold other people's code, so the analysis looks at own repositories only. */
export function ownRepos(repos: GitHubRepo[]): GitHubRepo[] {
  return repos.filter((repo) => !repo.fork);
}

/**
 * Language share by repository count, using each repository's main language.
 * Byte counts per language would need one extra request per repository, which
 * would use up the anonymous rate limit after a single profile.
 */
export function summarizeLanguages(
  repos: GitHubRepo[],
  maxSlices: number = MAX_LANGUAGE_SLICES,
): LanguageSlice[] {
  const counts = new Map<string, number>();
  for (const repo of ownRepos(repos)) {
    if (!repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }

  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  if (total === 0) return [];

  const sorted = [...counts.entries()].sort(
    ([nameA, a], [nameB, b]) => b - a || nameA.localeCompare(nameB),
  );

  // Keep the list readable: show the biggest ones and fold the long tail into "Other".
  const visible = sorted.length > maxSlices ? sorted.slice(0, maxSlices - 1) : sorted;
  const rest = sorted.slice(visible.length);

  const slices: LanguageSlice[] = visible.map(([name, count]) => ({
    name,
    repos: count,
    percent: toPercent(count, total),
    color: languageColor(name),
  }));

  if (rest.length > 0) {
    const otherCount = rest.reduce((sum, [, n]) => sum + n, 0);
    slices.push({
      name: "Other",
      repos: otherCount,
      percent: toPercent(otherCount, total),
      color: OTHER_COLOR,
    });
  }

  return slices;
}

function toPercent(part: number, total: number): number {
  return Math.round((part / total) * 1000) / 10;
}

/** Most starred own repositories; ties go to more forks, then the most recently pushed. */
export function pickTopRepos(repos: GitHubRepo[], count: number = TOP_REPO_COUNT): RepoCard[] {
  return ownRepos(repos)
    .toSorted(
      (a, b) =>
        b.stargazers_count - a.stargazers_count ||
        b.forks_count - a.forks_count ||
        timeOf(b.pushed_at) - timeOf(a.pushed_at),
    )
    .slice(0, count)
    .map((repo) => ({
      name: repo.name,
      url: repo.html_url,
      description: repo.description,
      language: repo.language,
      languageColor: repo.language ? languageColor(repo.language) : null,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      archived: repo.archived,
      pushedAt: repo.pushed_at,
    }));
}

function timeOf(iso: string | null): number {
  if (!iso) return 0;
  const time = Date.parse(iso);
  return Number.isNaN(time) ? 0 : time;
}

export function computeStats(repos: GitHubRepo[], languages: LanguageSlice[]): ProfileStats {
  const own = ownRepos(repos);
  const top = languages.find((slice) => slice.name !== "Other");
  return {
    totalStars: own.reduce((sum, repo) => sum + repo.stargazers_count, 0),
    totalForks: own.reduce((sum, repo) => sum + repo.forks_count, 0),
    ownRepos: own.length,
    forkedRepos: repos.length - own.length,
    topLanguage: top?.name ?? null,
  };
}

/* ---------- Activity ---------- */

type Payload = Record<string, unknown>;

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function obj(value: unknown): Payload {
  return value !== null && typeof value === "object" ? (value as Payload) : {};
}

/** Branch and tag names are user content: keep them short so a long one can't break the layout. */
function clip(value: string, max = 60): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function branchOf(ref: unknown): string | null {
  const value = str(ref);
  return value ? clip(value.replace(/^refs\/(heads|tags)\//, "")) : null;
}

function withNumber(label: string, n: number | null): string {
  return n === null ? label : `${label} #${n}`;
}

const PR_VERBS: Record<string, string> = {
  opened: "Opened",
  reopened: "Reopened",
  edited: "Edited",
  ready_for_review: "Marked ready for review:",
  converted_to_draft: "Converted to draft:",
};

/** Turns one public event into a sentence, or null for events not worth showing. */
export function describeEvent(event: GitHubEvent): ActivityItem | null {
  const payload = obj(event.payload);
  const action = str(payload.action);
  let kind: ActivityKind = "other";
  let summary: string;

  switch (event.type) {
    case "PushEvent": {
      kind = "push";
      const branch = branchOf(payload.ref);
      // Since 2025 GitHub may leave out the commit count, so it is optional here.
      const size = num(payload.size) ?? num(payload.distinct_size);
      const commits = size === null ? "" : ` ${size} ${size === 1 ? "commit" : "commits"}`;
      summary = `Pushed${commits}${branch ? ` to ${branch}` : ""}`;
      break;
    }
    case "PullRequestEvent": {
      kind = "pull_request";
      const pr = obj(payload.pull_request);
      const n = num(payload.number) ?? num(pr.number);
      const verb =
        action === "closed" ? (pr.merged === true ? "Merged" : "Closed") : (PR_VERBS[action ?? ""] ?? "Updated");
      summary = withNumber(`${verb} pull request`, n);
      break;
    }
    case "PullRequestReviewEvent": {
      kind = "review";
      summary = withNumber("Reviewed pull request", num(obj(payload.pull_request).number));
      break;
    }
    case "PullRequestReviewCommentEvent": {
      kind = "comment";
      summary = withNumber("Commented on pull request", num(obj(payload.pull_request).number));
      break;
    }
    case "IssuesEvent": {
      kind = "issue";
      summary = withNumber(`${capitalize(action ?? "updated")} issue`, num(obj(payload.issue).number));
      break;
    }
    case "IssueCommentEvent": {
      kind = "comment";
      const issue = obj(payload.issue);
      const target = issue.pull_request ? "pull request" : "issue";
      summary = withNumber(`Commented on ${target}`, num(issue.number));
      break;
    }
    case "CreateEvent": {
      kind = "create";
      const refType = str(payload.ref_type);
      const ref = branchOf(payload.ref);
      summary =
        refType === "repository" || !ref
          ? "Created the repository"
          : `Created ${refType ?? "branch"} ${ref}`;
      break;
    }
    case "DeleteEvent": {
      kind = "delete";
      summary = `Deleted ${str(payload.ref_type) ?? "branch"} ${branchOf(payload.ref) ?? ""}`.trim();
      break;
    }
    case "WatchEvent":
      kind = "star";
      summary = "Starred";
      break;
    case "ForkEvent":
      kind = "fork";
      summary = "Forked";
      break;
    case "ReleaseEvent": {
      kind = "release";
      const tag = str(obj(payload.release).tag_name);
      summary = tag ? `Published release ${clip(tag)}` : "Published a release";
      break;
    }
    case "PublicEvent":
      summary = "Made the repository public";
      break;
    case "GollumEvent":
      summary = "Updated the wiki";
      break;
    case "MemberEvent":
      summary = "Added a collaborator";
      break;
    default:
      return null;
  }

  return {
    id: event.id,
    kind,
    summary,
    repo: event.repo.name,
    repoUrl: `https://github.com/${event.repo.name}`,
    createdAt: event.created_at,
  };
}

function capitalize(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function summarizeActivity(events: GitHubEvent[], count: number = ACTIVITY_COUNT): ActivityItem[] {
  const items: ActivityItem[] = [];
  for (const event of events) {
    const item = describeEvent(event);
    if (item) items.push(item);
    if (items.length === count) break;
  }
  return items;
}

/* ---------- Profile ---------- */

/** The "blog" field is free text: accept only http(s) links and add https:// when it's missing. */
export function normalizeWebsite(value: string | null): string | null {
  const text = value?.trim();
  if (!text) return null;
  const withProtocol = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withProtocol);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export interface BuildOptions {
  source: Profile["meta"]["source"];
  fetchedAt: string;
}

export function buildProfile(
  user: GitHubUser,
  repos: GitHubRepo[],
  events: GitHubEvent[],
  options: BuildOptions,
): Profile {
  const languages = summarizeLanguages(repos);
  return {
    login: user.login,
    name: user.name?.trim() || null,
    avatarUrl: user.avatar_url,
    url: user.html_url,
    isOrganization: user.type === "Organization",
    bio: user.bio?.trim() || null,
    company: user.company?.trim() || null,
    location: user.location?.trim() || null,
    website: normalizeWebsite(user.blog),
    followers: user.followers,
    following: user.following,
    publicRepos: user.public_repos,
    joinedAt: user.created_at,
    stats: computeStats(repos, languages),
    languages,
    topRepos: pickTopRepos(repos),
    activity: summarizeActivity(events),
    meta: {
      source: options.source,
      reposAnalyzed: repos.length,
      reposTruncated: user.public_repos > repos.length,
      fetchedAt: options.fetchedAt,
    },
  };
}
