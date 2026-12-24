// A tiny stand-in for the GitHub REST API, used by the CI smoke test and for
// working offline. Start it, then run the app with GITHUB_API_URL pointing here:
//
//   node scripts/github-stub.mjs            # listens on http://127.0.0.1:4010
//   GITHUB_API_URL=http://127.0.0.1:4010 npm run dev
//
// Users: "octocat" (a normal profile), "ratelimited" (answers like an exhausted
// rate limit), "broken" (answers 500). Everyone else is a 404.
import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? 4010);
const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

const user = {
  login: "octocat",
  name: "The Octocat",
  avatar_url: "https://avatars.githubusercontent.com/u/583231",
  html_url: "https://github.com/octocat",
  type: "User",
  bio: "Stub profile served by scripts/github-stub.mjs",
  company: "@github",
  location: "San Francisco",
  blog: "github.blog",
  public_repos: 4,
  followers: 1200,
  following: 9,
  created_at: "2011-01-25T18:44:36Z",
};

const repo = (id, name, language, stars, forks, daysAgo, extra = {}) => ({
  id,
  name,
  full_name: `octocat/${name}`,
  html_url: `https://github.com/octocat/${name}`,
  description: `Stub repository ${name}`,
  fork: false,
  archived: false,
  language,
  stargazers_count: stars,
  forks_count: forks,
  pushed_at: iso(daysAgo),
  updated_at: iso(daysAgo),
  ...extra,
});

const repos = [
  repo(1, "hello-world", "Ruby", 2500, 2400, 30),
  repo(2, "spoon-knife", "HTML", 1300, 150000, 60),
  repo(3, "linguist", "TypeScript", 400, 90, 2),
  repo(4, "a-fork", "Go", 5, 0, 1, { fork: true }),
];

const events = [
  { id: "1", type: "PushEvent", created_at: iso(0.1), repo: { name: "octocat/linguist" }, payload: { ref: "refs/heads/main", size: 2 } },
  { id: "2", type: "WatchEvent", created_at: iso(1), repo: { name: "someone/else" }, payload: { action: "started" } },
];

const routes = {
  "/users/octocat": () => [200, user],
  "/users/octocat/repos": () => [200, repos],
  "/users/octocat/events/public": () => [200, events],
};

createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const login = path.split("/")[2];
  const headers = { "content-type": "application/json" };

  if (login === "ratelimited") {
    res.writeHead(403, {
      ...headers,
      "x-ratelimit-remaining": "0",
      "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 900),
    });
    return res.end(JSON.stringify({ message: "API rate limit exceeded" }));
  }
  if (login === "broken") {
    res.writeHead(500, headers);
    return res.end(JSON.stringify({ message: "Server Error" }));
  }

  const route = routes[path];
  const [status, body] = route ? route() : [404, { message: "Not Found" }];
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}).listen(PORT, "127.0.0.1", () => console.log(`GitHub stub on http://127.0.0.1:${PORT}`));
