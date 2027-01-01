import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(await fs.readFile(path.join(here, "config.json"), "utf8"));

const headers = { Accept: "application/vnd.github+json", "User-Agent": "vansh-profile" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function getJson(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${url}`);
  return response.json();
}

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let best = 0;
  let run = 0;
  for (const day of sorted) {
    if (day.count > 0 || day.level > 0) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  let current = 0;
  // Walk backwards from most recent day; allow today to be 0 if yesterday was active.
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const active = sorted[i].count > 0 || sorted[i].level > 0;
    if (active) {
      current += 1;
    } else if (i === sorted.length - 1) {
      continue;
    } else {
      break;
    }
  }
  return { current, best };
}

async function fetchContributions(username) {
  if (process.env.GITHUB_TOKEN) {
    try {
      const query = `
        query($login: String!) {
          user(login: $login) {
            pullRequests { totalCount }
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                    contributionLevel
                  }
                }
              }
            }
          }
        }
      `;
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { login: username } })
      });
      if (res.ok) {
        const json = await res.json();
        const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
        const prs = json?.data?.user?.pullRequests?.totalCount ?? null;
        if (cal?.weeks) {
          const levelMap = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
          const days = cal.weeks.flatMap(w =>
            w.contributionDays.map(d => ({
              date: d.date,
              count: d.contributionCount,
              level: levelMap[d.contributionLevel] ?? (d.contributionCount > 0 ? 1 : 0)
            }))
          ).sort((a, b) => a.date.localeCompare(b.date));
          const streaks = computeStreaks(days);
          return { total: cal.totalContributions, prs, days, ...streaks };
        }
      }
    } catch {}
  }

  try {
    const html = await fetch(`https://github.com/users/${username}/contributions`, {
      headers: { "User-Agent": "vansh-profile" }
    }).then(r => (r.ok ? r.text() : ""));
    if (html) {
      const countsById = new Map();
      const tipRe = /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
      for (const m of html.matchAll(tipRe)) {
        const text = m[2].trim();
        const num = text.match(/^(\d+)\s+contribution/i);
        countsById.set(m[1], num ? Number(num[1]) : 0);
      }
      const days = [];
      const tdRe = /<td\b[^>]*>/g;
      for (const m of html.matchAll(tdRe)) {
        const tag = m[0];
        const date = tag.match(/data-date="([^"]+)"/)?.[1];
        const level = tag.match(/data-level="(\d+)"/)?.[1];
        const id = tag.match(/id="([^"]+)"/)?.[1];
        if (date && level !== undefined) {
          const lvl = Number(level);
          const count = id && countsById.has(id) ? countsById.get(id) : lvl;
          days.push({ date, count, level: lvl });
        }
      }
      const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
      const total = totalMatch
        ? Number(totalMatch[1].replace(/,/g, ""))
        : days.reduce((s, d) => s + d.count, 0);
      days.sort((a, b) => a.date.localeCompare(b.date));
      const streaks = computeStreaks(days);
      let prs = null;
      try {
        const prRes = await getJson(`https://api.github.com/search/issues?q=author:${username}+type:pr&per_page=1`);
        if (typeof prRes?.total_count === "number") prs = prRes.total_count;
      } catch {}
      return { total, prs, days, ...streaks };
    }
  } catch {}

  return { total: 0, prs: null, days: [], current: 0, best: 0 };
}

function mapWeatherCode(code) {
  if (code === 0) return { condition: "clear", label: "Clear" };
  if (code === 1 || code === 2) return { condition: "partly-cloudy", label: "Partly cloudy" };
  if (code === 3) return { condition: "cloudy", label: "Cloudy" };
  if (code === 45 || code === 48) return { condition: "fog", label: "Foggy" };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { condition: "rain", label: "Rainy" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { condition: "snow", label: "Snowy" };
  if (code >= 95) return { condition: "storm", label: "Stormy" };
  return { condition: "clear", label: "Clear" };
}

async function fetchWeather(rawLocation) {
  const city = String(rawLocation || "Pune").split(",")[0].trim() || "Pune";
  try {
    const geo = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
    ).then(r => (r.ok ? r.json() : null));
    const place = geo?.results?.[0];
    if (!place) return { city, tempC: null, code: 0, condition: "clear", label: "Clear", isDay: true, time: "" };
    const wx = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,is_day&timezone=auto`
    ).then(r => (r.ok ? r.json() : null));
    const cur = wx?.current;
    if (!cur) return { city: place.name || city, tempC: null, code: 0, condition: "clear", label: "Clear", isDay: true, time: "" };
    const mapped = mapWeatherCode(Number(cur.weather_code ?? 0));
    return {
      city: place.name || city,
      tempC: Math.round(Number(cur.temperature_2m)),
      code: Number(cur.weather_code ?? 0),
      condition: mapped.condition,
      label: mapped.label,
      isDay: cur.is_day !== 0,
      time: cur.time || ""
    };
  } catch {
    return { city, tempC: null, code: 0, condition: "clear", label: "Clear", isDay: true, time: "" };
  }
}

const [user, repos, events, contributions] = await Promise.all([
  getJson(`https://api.github.com/users/${cfg.githubUsername}`),
  getJson(`https://api.github.com/users/${cfg.githubUsername}/repos?per_page=100&sort=pushed`),
  getJson(`https://api.github.com/users/${cfg.githubUsername}/events/public?per_page=100`).catch(() => []),
  fetchContributions(cfg.githubUsername)
]);

const weather = await fetchWeather(user.location || cfg.location || "Pune, India");

const totals = {
  repos: user.public_repos,
  followers: user.followers,
  stars: repos.reduce((sum, repo) => sum + repo.stargazers_count, 0),
  forks: repos.reduce((sum, repo) => sum + repo.forks_count, 0)
};

// Collect recent commits from PushEvents first, then enrich from recently-pushed repos.
const commitMap = new Map();
for (const event of events) {
  if (event.type !== "PushEvent") continue;
  const repoShort = (event.repo?.name || "").split("/").pop() || "";
  for (const commit of event.payload?.commits || []) {
    const sha = (commit.sha || "").slice(0, 7);
    const message = (commit.message || "").split("\n")[0].trim();
    if (!message || message.includes("[skip ci]") || commitMap.has(sha || message)) continue;
    commitMap.set(sha || message, {
      sha,
      repo: repoShort,
      fullRepo: event.repo?.name || "",
      message,
      date: event.created_at || ""
    });
  }
}

if (commitMap.size < 10) {
  const recentRepos = repos.filter(r => !r.fork && r.name.toLowerCase() !== cfg.githubUsername.toLowerCase()).slice(0, 6);
  const repoCommits = await Promise.all(
    recentRepos.map(r =>
      getJson(`https://api.github.com/repos/${r.full_name}/commits?per_page=4`)
        .then(list => list.map(item => ({
          sha: (item.sha || "").slice(0, 7),
          repo: r.name,
          fullRepo: r.full_name,
          message: (item.commit?.message || "").split("\n")[0].trim(),
          date: item.commit?.author?.date || r.pushed_at || ""
        })))
        .catch(() => [])
    )
  );
  for (const list of repoCommits) {
    for (const c of list) {
      if (!c.message || c.message.includes("[skip ci]") || commitMap.has(c.sha || c.message)) continue;
      commitMap.set(c.sha || c.message, c);
    }
  }
}

const commits = [...commitMap.values()]
  .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
  .slice(0, 10);

// Aggregate primary languages across non-fork repositories for the pixel bookshelf.
const langCounts = new Map();
for (const repo of repos) {
  if (repo.fork || !repo.language) continue;
  langCounts.set(repo.language, (langCounts.get(repo.language) || 0) + 1);
}
const languages = [...langCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([name, count]) => ({ name, count }))
  .slice(0, 8);

const repoIndex = new Map(repos.map(r => [r.name.toLowerCase(), r]));

const data = {
  fetchedAt: new Date().toISOString(),
  profile: {
    login: user.login,
    name: user.name || cfg.name || user.login,
    avatar: user.avatar_url,
    bio: user.bio || "",
    location: user.location || cfg.location || ""
  },
  totals,
  weather,
  contributions,
  languages,
  commits,
  repos: repos.filter(r => !r.fork).slice(0, 12).map(r => ({
    name: r.name,
    fullName: r.full_name,
    url: r.html_url,
    description: r.description || "",
    language: r.language || "",
    stars: r.stargazers_count,
    forks: r.forks_count,
    pushedAt: r.pushed_at
  })),
  featured: (cfg.projects || []).map(p => {
    const slug = (p.url || "").split("/").pop()?.toLowerCase() || "";
    const live = repoIndex.get(slug);
    return {
      name: live?.name || p.name,
      url: live?.html_url || p.url,
      description: live?.description || p.description || "",
      language: live?.language || p.language || "",
      stars: live?.stargazers_count ?? 0,
      forks: live?.forks_count ?? 0
    };
  })
};

await fs.mkdir(path.join(here, "data"), { recursive: true });
await fs.writeFile(path.join(here, "data/github.json"), JSON.stringify(data, null, 2) + "\n");
console.log(`Fetched public profile data for @${cfg.githubUsername}: ${commits.length} commits, ${contributions.total} yearly contributions`);
