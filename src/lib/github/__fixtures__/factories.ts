import type { GitHubEvent, GitHubRepo, GitHubUser } from "../types";

let id = 1;

export function makeRepo(overrides: Partial<GitHubRepo> = {}): GitHubRepo {
  const n = id++;
  return {
    id: n,
    name: `repo-${n}`,
    full_name: `someone/repo-${n}`,
    html_url: `https://github.com/someone/repo-${n}`,
    description: null,
    fork: false,
    archived: false,
    language: "TypeScript",
    stargazers_count: 0,
    forks_count: 0,
    pushed_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

export function makeUser(overrides: Partial<GitHubUser> = {}): GitHubUser {
  return {
    login: "someone",
    name: "Some One",
    avatar_url: "https://avatars.githubusercontent.com/u/1",
    html_url: "https://github.com/someone",
    type: "User",
    bio: null,
    company: null,
    location: null,
    blog: null,
    public_repos: 3,
    followers: 10,
    following: 2,
    created_at: "2020-05-01T00:00:00Z",
    ...overrides,
  };
}

export function makeEvent(type: string, payload: Record<string, unknown> = {}, overrides: Partial<GitHubEvent> = {}): GitHubEvent {
  return {
    id: String(id++),
    type,
    created_at: "2026-12-01T12:00:00Z",
    repo: { name: "someone/project" },
    payload,
    ...overrides,
  };
}
