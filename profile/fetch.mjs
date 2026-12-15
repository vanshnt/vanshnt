import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(await fs.readFile(path.join(here, "config.json"), "utf8"));
const headers = { Accept: "application/vnd.github+json", "User-Agent": "vansh-profile" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
async function get(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${url}`);
  return response.json();
}
const [user, repos, events] = await Promise.all([
  get(`https://api.github.com/users/${cfg.githubUsername}`),
  get(`https://api.github.com/users/${cfg.githubUsername}/repos?per_page=100&sort=updated`),
  get(`https://api.github.com/users/${cfg.githubUsername}/events/public?per_page=100`).catch(() => [])
]);
const totals = {
  repos: user.public_repos,
  followers: user.followers,
  stars: repos.reduce((sum, repo) => sum + repo.stargazers_count, 0),
  forks: repos.reduce((sum, repo) => sum + repo.forks_count, 0)
};
const pushActivity = events.filter(event => event.type === "PushEvent")
  .flatMap(event => (event.payload?.commits || []).map(commit => ({
    sha: (commit.sha || "").slice(0, 7),
    message: (commit.message || "").split("\n")[0].slice(0, 90),
    repo: event.repo?.name || "",
    date: event.created_at
  }))).slice(0, 7);
// Public events can be empty even when repositories exist. Fall back to the
// most recently updated public repositories so the activity card never looks broken.
const activity = pushActivity.length ? pushActivity : repos.slice(0, 7).map(repo => ({
  sha: "UPDATED",
  message: (repo.description || `Recently updated: ${repo.name}`).slice(0, 90),
  repo: repo.full_name,
  date: repo.updated_at
}));
const data = {
  fetchedAt: new Date().toISOString(),
  profile: { avatar: user.avatar_url, bio: user.bio || "", location: user.location || cfg.location },
  totals,
  activity
};
await fs.mkdir(path.join(here, "data"), { recursive: true });
await fs.writeFile(path.join(here, "data/github.json"), JSON.stringify(data, null, 2) + "\n");
console.log(`Fetched public profile data for @${cfg.githubUsername}`);
