import { describe, expect, it } from "vitest";
import { makeEvent, makeRepo, makeUser } from "./__fixtures__/factories";
import { OTHER_COLOR, languageColor } from "./languages";
import {
  buildProfile,
  computeStats,
  describeEvent,
  normalizeWebsite,
  pickTopRepos,
  summarizeActivity,
  summarizeLanguages,
} from "./transform";

describe("summarizeLanguages", () => {
  it("counts each own repository's main language and sorts by count", () => {
    const repos = [
      makeRepo({ language: "C#" }),
      makeRepo({ language: "TypeScript" }),
      makeRepo({ language: "C#" }),
      makeRepo({ language: "C#" }),
    ];

    expect(summarizeLanguages(repos)).toEqual([
      { name: "C#", repos: 3, percent: 75, color: languageColor("C#") },
      { name: "TypeScript", repos: 1, percent: 25, color: languageColor("TypeScript") },
    ]);
  });

  it("ignores forks and repositories without a language", () => {
    const repos = [
      makeRepo({ language: "Go" }),
      makeRepo({ language: "Rust", fork: true }),
      makeRepo({ language: null }),
    ];

    expect(summarizeLanguages(repos).map((s) => s.name)).toEqual(["Go"]);
  });

  it("returns an empty list when nothing has a language", () => {
    expect(summarizeLanguages([makeRepo({ language: null })])).toEqual([]);
    expect(summarizeLanguages([])).toEqual([]);
  });

  it("groups the long tail into Other so there are at most six slices", () => {
    const languages = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const repos = languages.flatMap((language, i) =>
      Array.from({ length: languages.length - i }, () => makeRepo({ language })),
    );

    const slices = summarizeLanguages(repos);

    expect(slices).toHaveLength(6);
    expect(slices.map((s) => s.name)).toEqual(["A", "B", "C", "D", "E", "Other"]);
    // F, G and H have 3 + 2 + 1 repositories.
    expect(slices.at(-1)).toMatchObject({ repos: 6, color: OTHER_COLOR });
  });

  it("does not add Other when exactly six languages are used", () => {
    const repos = ["A", "B", "C", "D", "E", "F"].map((language) => makeRepo({ language }));
    expect(summarizeLanguages(repos).map((s) => s.name)).not.toContain("Other");
  });

  it("breaks ties alphabetically so the order is stable", () => {
    const repos = [makeRepo({ language: "Python" }), makeRepo({ language: "Go" })];
    expect(summarizeLanguages(repos).map((s) => s.name)).toEqual(["Go", "Python"]);
  });

  it("rounds percentages to one decimal", () => {
    const repos = [makeRepo({ language: "A" }), makeRepo({ language: "B" }), makeRepo({ language: "C" })];
    expect(summarizeLanguages(repos).map((s) => s.percent)).toEqual([33.3, 33.3, 33.3]);
  });
});

describe("pickTopRepos", () => {
  it("orders by stars, then forks, then the latest push", () => {
    const repos = [
      makeRepo({ name: "few-stars", stargazers_count: 1 }),
      makeRepo({ name: "popular", stargazers_count: 50 }),
      makeRepo({ name: "tie-old", stargazers_count: 5, forks_count: 1, pushed_at: "2025-01-01T00:00:00Z" }),
      makeRepo({ name: "tie-more-forks", stargazers_count: 5, forks_count: 4 }),
      makeRepo({ name: "tie-new", stargazers_count: 5, forks_count: 1, pushed_at: "2026-06-01T00:00:00Z" }),
    ];

    expect(pickTopRepos(repos).map((r) => r.name)).toEqual([
      "popular",
      "tie-more-forks",
      "tie-new",
      "tie-old",
      "few-stars",
    ]);
  });

  it("returns at most six and skips forks", () => {
    const repos = [
      makeRepo({ name: "a-fork", stargazers_count: 1000, fork: true }),
      ...Array.from({ length: 8 }, (_, i) => makeRepo({ stargazers_count: i })),
    ];

    const top = pickTopRepos(repos);
    expect(top).toHaveLength(6);
    expect(top.map((r) => r.name)).not.toContain("a-fork");
  });

  it("handles a missing push date", () => {
    const repos = [makeRepo({ name: "never", pushed_at: null }), makeRepo({ name: "pushed" })];
    expect(pickTopRepos(repos).map((r) => r.name)).toEqual(["pushed", "never"]);
  });

  it("maps to the card shape with the language colour", () => {
    const [card] = pickTopRepos([makeRepo({ name: "x", language: "Go", stargazers_count: 2, forks_count: 1 })]);
    expect(card).toMatchObject({ name: "x", language: "Go", languageColor: languageColor("Go"), stars: 2, forks: 1 });
  });
});

describe("computeStats", () => {
  it("sums stars and forks of own repositories and counts forks separately", () => {
    const repos = [
      makeRepo({ stargazers_count: 10, forks_count: 2 }),
      makeRepo({ stargazers_count: 5, forks_count: 1 }),
      makeRepo({ stargazers_count: 100, forks_count: 50, fork: true }),
    ];

    expect(computeStats(repos, summarizeLanguages(repos))).toEqual({
      totalStars: 15,
      totalForks: 3,
      ownRepos: 2,
      forkedRepos: 1,
      topLanguage: "TypeScript",
    });
  });

  it("has no top language when there are no languages", () => {
    expect(computeStats([], []).topLanguage).toBeNull();
  });
});

describe("describeEvent", () => {
  it.each([
    ["PushEvent", { ref: "refs/heads/main", size: 3 }, "Pushed 3 commits to main"],
    ["PushEvent", { ref: "refs/heads/dev", size: 1 }, "Pushed 1 commit to dev"],
    ["PushEvent", { ref: "refs/heads/main" }, "Pushed to main"],
    ["PullRequestEvent", { action: "opened", number: 12 }, "Opened pull request #12"],
    ["PullRequestEvent", { action: "closed", number: 12, pull_request: { merged: true } }, "Merged pull request #12"],
    ["PullRequestEvent", { action: "closed", pull_request: { number: 9, merged: false } }, "Closed pull request #9"],
    ["PullRequestEvent", { action: "ready_for_review", number: 4 }, "Marked ready for review: pull request #4"],
    ["PullRequestEvent", { action: "synchronize", number: 4 }, "Updated pull request #4"],
    ["PullRequestReviewEvent", { pull_request: { number: 5 } }, "Reviewed pull request #5"],
    ["IssuesEvent", { action: "closed", issue: { number: 2 } }, "Closed issue #2"],
    ["IssueCommentEvent", { issue: { number: 8 } }, "Commented on issue #8"],
    ["IssueCommentEvent", { issue: { number: 8, pull_request: {} } }, "Commented on pull request #8"],
    ["CreateEvent", { ref_type: "repository", ref: null }, "Created the repository"],
    ["CreateEvent", { ref_type: "branch", ref: "feature/x" }, "Created branch feature/x"],
    ["CreateEvent", { ref_type: "tag", ref: "v2.0" }, "Created tag v2.0"],
    ["DeleteEvent", { ref_type: "branch", ref: "old" }, "Deleted branch old"],
    ["WatchEvent", { action: "started" }, "Starred"],
    ["ForkEvent", {}, "Forked"],
    ["ReleaseEvent", { release: { tag_name: "v1.0.0" } }, "Published release v1.0.0"],
    ["ReleaseEvent", {}, "Published a release"],
    ["PublicEvent", {}, "Made the repository public"],
  ])("%s %j → %s", (type, payload, summary) => {
    expect(describeEvent(makeEvent(type, payload))?.summary).toBe(summary);
  });

  it("links the repository and keeps the time", () => {
    const item = describeEvent(
      makeEvent("ForkEvent", {}, { repo: { name: "octo/cat" }, created_at: "2026-02-03T04:05:06Z" }),
    );
    expect(item).toMatchObject({
      kind: "fork",
      repo: "octo/cat",
      repoUrl: "https://github.com/octo/cat",
      createdAt: "2026-02-03T04:05:06Z",
    });
  });

  it("skips event types it doesn't know", () => {
    expect(describeEvent(makeEvent("SponsorshipEvent"))).toBeNull();
  });

  it("survives a payload with unexpected types", () => {
    const item = describeEvent(makeEvent("PullRequestEvent", { action: 42, number: "7", pull_request: "x" }));
    expect(item?.summary).toBe("Updated pull request");
  });

  it("shortens very long branch names", () => {
    const item = describeEvent(makeEvent("PushEvent", { ref: `refs/heads/${"b".repeat(100)}` }));
    expect(item!.summary.length).toBeLessThan(80);
    expect(item!.summary.endsWith("…")).toBe(true);
  });
});

describe("summarizeActivity", () => {
  it("keeps the first ten known events in order", () => {
    const events = [
      makeEvent("SponsorshipEvent"),
      ...Array.from({ length: 12 }, (_, i) => makeEvent("PushEvent", { size: i, ref: "refs/heads/main" })),
    ];

    const items = summarizeActivity(events);
    expect(items).toHaveLength(10);
    expect(items[0].summary).toBe("Pushed 0 commits to main");
  });
});

describe("normalizeWebsite", () => {
  it.each([
    ["example.com", "https://example.com/"],
    ["  https://example.com/blog ", "https://example.com/blog"],
    ["http://example.com", "http://example.com/"],
    ["", null],
    [null, null],
    ["javascript:alert(1)", null],
    ["ftp://example.com", null],
    ["not a url with spaces", null],
  ])("%j → %j", (input, expected) => {
    expect(normalizeWebsite(input)).toBe(expected);
  });
});

describe("buildProfile", () => {
  it("assembles the view model and flags a truncated repository list", () => {
    const user = makeUser({ public_repos: 250, type: "Organization", name: "  ", bio: " Hello " });
    const repos = [makeRepo({ language: "Go", stargazers_count: 3 })];
    const events = [makeEvent("WatchEvent")];

    const profile = buildProfile(user, repos, events, { source: "github", fetchedAt: "2026-12-24T00:00:00Z" });

    expect(profile).toMatchObject({
      login: "someone",
      name: null,
      bio: "Hello",
      isOrganization: true,
      stats: { totalStars: 3, topLanguage: "Go" },
      meta: { source: "github", reposAnalyzed: 1, reposTruncated: true },
    });
    expect(profile.languages).toHaveLength(1);
    expect(profile.topRepos).toHaveLength(1);
    expect(profile.activity).toHaveLength(1);
  });
});
