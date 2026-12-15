import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here=path.dirname(fileURLToPath(import.meta.url));
const cfg=JSON.parse(await fs.readFile(path.join(here,"config.json"),"utf8"));
const headers={"Accept":"application/vnd.github+json","User-Agent":"vansh-pixel-profile"};
if(process.env.GITHUB_TOKEN) headers.Authorization=`Bearer ${process.env.GITHUB_TOKEN}`;
async function get(url){const r=await fetch(url,{headers});if(!r.ok)throw new Error(`GitHub API ${r.status}: ${url}`);return r.json();}
const [user,repos]=await Promise.all([get(`https://api.github.com/users/${cfg.githubUsername}`),get(`https://api.github.com/users/${cfg.githubUsername}/repos?per_page=100&sort=updated`)]);
const langs={};for(const r of repos){if(!r.fork&&r.language)langs[r.language]=(langs[r.language]||0)+1;}
let calendar=[];
try{const html=await fetch(`https://github.com/users/${cfg.githubUsername}/contributions`,{headers:{"User-Agent":"vansh-pixel-profile"}}).then(r=>r.text());for(const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-count="(\d+)"/g))calendar.push({date:m[1],count:+m[2]});}catch{}
const data={fetchedAt:new Date().toISOString(),profile:{name:user.name||cfg.name,login:user.login,avatarUrl:user.avatar_url,location:user.location||cfg.location,followers:user.followers},totals:{publicRepos:user.public_repos,followers:user.followers,stars:repos.reduce((s,r)=>s+r.stargazers_count,0),forks:repos.reduce((s,r)=>s+r.forks_count,0)},languages:Object.entries(langs).sort((a,b)=>b[1]-a[1]).slice(0,6),calendar};
await fs.mkdir(path.join(here,"data"),{recursive:true});await fs.writeFile(path.join(here,"data/github.json"),JSON.stringify(data,null,2)+"\n");
console.log(`Fetched public GitHub data for @${cfg.githubUsername}`);
