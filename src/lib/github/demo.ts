import { buildProfile } from "./transform";
import type { GitHubEvent, GitHubRepo, GitHubUser, Profile } from "./types";

/**
 * A made-up profile so the app can be tried without calling GitHub at all
 * (no network, no token, no rate limit). Every name and number here is fictional.
 */
const DEMO_LOGIN = "demo-developer";

const user: GitHubUser = {
  login: DEMO_LOGIN,
  name: "Demo Developer",
  avatar_url: "/demo-avatar.svg",
  html_url: "https://github.com",
  type: "User",
  bio: "Full stack developer. .NET on the server, Angular and React in the browser. This profile is sample data.",
  company: "Example Labs",
  location: "Remote",
  blog: "example.com",
  public_repos: 16,
  followers: 128,
  following: 41,
  created_at: "2019-03-14T09:20:00Z",
};

let nextId = 1;
function repo(
  name: string,
  language: string | null,
  stars: number,
  forks: number,
  pushedAt: string,
  description: string | null,
  extra: Partial<GitHubRepo> = {},
): GitHubRepo {
  return {
    id: nextId++,
    name,
    full_name: `${DEMO_LOGIN}/${name}`,
    html_url: "https://github.com",
    description,
    fork: false,
    archived: false,
    language,
    stargazers_count: stars,
    forks_count: forks,
    pushed_at: pushedAt,
    updated_at: pushedAt,
    ...extra,
  };
}

const repos: GitHubRepo[] = [
  repo("taskflow-api", "C#", 84, 12, "2026-12-20T18:02:00Z", "Task management REST API with tests and CI."),
  repo("planning-poker", "TypeScript", 61, 9, "2026-12-19T15:40:00Z", "Real-time planning poker with SignalR and Angular."),
  repo("url-shortener", "C#", 47, 6, "2026-12-12T10:11:00Z", "Short links with Redis caching and rate limiting."),
  repo("weather-dashboard", "TypeScript", 33, 4, "2026-11-28T08:30:00Z", "React weather dashboard with a small Node API."),
  repo("rate-alerts", "C#", 29, 3, "2026-11-20T12:00:00Z", "Background service that emails exchange rate alerts."),
  repo("cv-matcher", "TypeScript", 22, 2, "2026-12-22T21:15:00Z", "Compares a CV with a job ad and suggests edits."),
  repo("dotfiles", "Shell", 8, 1, "2026-10-02T07:45:00Z", "Terminal and editor settings."),
  repo("angular-ui-kit", "TypeScript", 14, 2, "2026-12-23T11:05:00Z", "Five accessible Angular components with Storybook."),
  repo("sql-snippets", "TSQL", 11, 3, "2026-06-18T16:20:00Z", "Stored procedures and views I keep reusing."),
  repo("portfolio", "HTML", 5, 0, "2026-12-01T09:00:00Z", "Personal site."),
  repo("todo-react", "JavaScript", 3, 0, "2026-07-29T19:10:00Z", "First React project: a to-do list."),
  repo("bouquet-builder", "TypeScript", 6, 1, "2026-08-10T13:30:00Z", "Pick flowers, get a bouquet design."),
  repo("scss-utilities", "SCSS", 2, 0, "2025-11-04T10:00:00Z", null),
  repo("legacy-angularjs-demo", "JavaScript", 1, 0, "2024-05-12T10:00:00Z", "Notes from an AngularJS migration.", {
    archived: true,
  }),
  repo("python-scripts", "Python", 4, 0, "2026-04-22T17:00:00Z", "Small automation scripts."),
  repo("awesome-dotnet", "C#", 0, 0, "2025-09-09T09:09:00Z", "Fork of a curated list.", { fork: true }),
];

function event(id: number, type: string, repoName: string, createdAt: string, payload: Record<string, unknown>): GitHubEvent {
  return { id: String(id), type, created_at: createdAt, repo: { name: `${DEMO_LOGIN}/${repoName}` }, payload };
}

const events: GitHubEvent[] = [
  event(12, "PushEvent", "angular-ui-kit", "2026-12-23T11:05:00Z", { ref: "refs/heads/main", size: 3 }),
  event(11, "ReleaseEvent", "cv-matcher", "2026-12-22T21:20:00Z", { action: "published", release: { tag_name: "v1.0.0" } }),
  event(10, "PullRequestEvent", "cv-matcher", "2026-12-22T21:15:00Z", {
    action: "closed",
    number: 14,
    pull_request: { number: 14, merged: true },
  }),
  event(9, "PushEvent", "taskflow-api", "2026-12-20T18:02:00Z", { ref: "refs/heads/feature/pagination", size: 2 }),
  event(8, "IssuesEvent", "planning-poker", "2026-12-19T16:00:00Z", { action: "opened", issue: { number: 7 } }),
  event(7, "PullRequestReviewEvent", "planning-poker", "2026-12-19T15:40:00Z", {
    action: "created",
    pull_request: { number: 6 },
  }),
  event(6, "CreateEvent", "angular-ui-kit", "2026-12-18T09:00:00Z", { ref_type: "repository", ref: null }),
  event(5, "IssueCommentEvent", "url-shortener", "2026-12-12T10:30:00Z", { action: "created", issue: { number: 3 } }),
  event(4, "WatchEvent", "url-shortener", "2026-12-11T08:00:00Z", { action: "started" }),
  event(3, "PushEvent", "url-shortener", "2026-12-12T10:11:00Z", { ref: "refs/heads/main", size: 1 }),
];

export const DEMO_FETCHED_AT = "2026-12-24T00:00:00Z";

export function getDemoProfile(): Profile {
  return buildProfile(user, repos, events, { source: "demo", fetchedAt: DEMO_FETCHED_AT });
}
