import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const cfg = JSON.parse(await fs.readFile(path.join(here, "config.json"), "utf8"));
let data = {};
try { data = JSON.parse(await fs.readFile(path.join(here, "data/github.json"), "utf8")); } catch {}
const out = path.join(here, "cards");
await fs.mkdir(out, { recursive: true });
const C = { bg:"#070707", panel:"#101010", line:"#26331b", green:"#b7ff3c", dim:"#a7b09b", white:"#eff7e8", muted:"#69745f" };
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rect = (x,y,w,h,fill,rx=0,extra="") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const text = (x,y,value,size=16,fill=C.white,weight=500,extra="") => `<text x="${x}" y="${y}" font-family="ui-monospace,SFMono-Regular,Consolas,monospace" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${esc(value)}</text>`;
const base = (w,h,body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#172012" stroke-width="1"/></pattern><filter id="glow"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${rect(0,0,w,h,C.bg)}${body}</svg>`;
async function write(name,svg){await fs.writeFile(path.join(out,name),svg);}
const avatar = data.profile?.avatar || "https://github.com/vanshnt.png";
const hero = base(1200,390,
  rect(0,0,1200,390,"url(#grid)") +
  rect(40,38,1120,314,"none",4,`stroke="${C.line}" stroke-width="2"`) +
  rect(64,64,310,262,C.panel,2) +
  `<image href="${esc(avatar)}" x="80" y="80" width="278" height="230" preserveAspectRatio="xMidYMid slice" style="image-rendering:pixelated" />` +
  `<path d="M80 80H358V310H80Z" fill="none" stroke="${C.green}" stroke-width="5" stroke-dasharray="8 8" opacity=".9"/>` +
  text(420,102,"// HELLO, WORLD",15,C.green,700) +
  text(410,220,cfg.name,104,C.green,900,`letter-spacing="-7" filter="url(#glow)"`) +
  text(420,262,cfg.headline,20,C.white,700) +
  text(420,300,cfg.role,13,C.dim,600) +
  text(420,330,cfg.location,13,C.muted,600) +
  text(64,375,"[ 01 ]  PERSONAL PROFILE",10,C.muted,600)
);
await write("hero.svg",hero);
const about = cfg.about || [];
let aboutBody = rect(40,28,1120,about.length*42+92,C.panel,5,`stroke="${C.line}"`) +
 text(68,68,"// WHO I AM",13,C.green,700) +
 text(68,100,"A LITTLE CONTEXT, BEFORE THE CODE.",17,C.white,800);
about.forEach((line,i)=>{
 const y=140+i*42;
 aboutBody += rect(70,y-12,9,9,C.green,0) + text(96,y,line,13,C.dim,550);
});
await write("about.svg",base(1200,about.length*42+165,aboutBody));
const activity = data.activity || [];
const fallback = [
  {sha:"BELUTIFY",message:"Building an Android music client",repo:"vanshnt/Belutify"},
  {sha:"IMCC-PDF",message:"Automating notes download workflows",repo:"vanshnt/pdf-maxxing"},
  {sha:"WEB-TOOLS",message:"Shipping small tools for everyday problems",repo:"vanshnt/web_todo-_list"}
];
const rows = (activity.length ? activity : fallback).slice(0,7);
let terminal = rect(40,28,1120,54,C.panel,5,`stroke="${C.line}"`) +
  [0,1,2].map(i=>rect(62+i*22,48,10,10,[C.green,"#8d2630","#53232a"][i],10)).join("") +
  text(150,64,"~/vansh  —  git log --oneline",14,C.white,700) +
  text(1050,64,"LIVE / PUBLIC",10,C.green,700);
terminal += rect(40,98,1120,rows.length*42+38,C.panel,5,`stroke="${C.line}"`);
rows.forEach((item,i)=>{
 const y=145+i*42;
 terminal += rect(78,y-12,12,12,C.green,1) +
   (i<rows.length-1 ? `<path d="M84 ${y}V${y+30}" stroke="${C.green}" stroke-width="2" opacity=".65"/>` : "") +
   text(112,y,item.sha || "commit",12,C.green,700) +
   text(235,y,(item.message || "Updated project").slice(0,88),13,C.white,600) +
   text(1000,y,(item.repo || "").split("/").pop().slice(0,18),10,C.muted,500);
});
terminal += text(64,rows.length*42+164,activity.length ? "$ status: public push activity loaded" : "$ status: waiting for public push events",11,C.dim,500);
await write("terminal.svg",base(1200,rows.length*42+190,terminal));
let stack = rect(40,28,1120,170,C.panel,5,`stroke="${C.line}"`) +
 text(68,68,"// TOOLKIT",13,C.green,700) +
 text(68,106,"LANGUAGES / FRAMEWORKS / TOOLS",19,C.white,800);
cfg.stack.forEach((item,i)=>{
 const x=68+(i%5)*215, y=130+Math.floor(i/5)*42;
 stack += rect(x,y,190,30,"#11170d",2,`stroke="#344a20"`) +
   rect(x,y,4,30,C.green) + text(x+16,y+20,item,12,C.white,700);
});
await write("stack.svg",base(1200,225,stack));
const stats = data.totals || {};
let statBody = rect(40,28,1120,148,C.panel,5,`stroke="${C.line}"`) +
 text(68,66,"// GITHUB SNAPSHOT",13,C.green,700);
[["PUBLIC REPOS",stats.repos],["FOLLOWERS",stats.followers],["STARS",stats.stars],["FORKS",stats.forks]].forEach(([label,value],i)=>{
 const x=68+i*270;
 statBody += text(x,118,value ?? "—",31,C.white,900) + text(x,146,label,10,C.muted,700);
});
statBody += text(970,66,"UPDATED",9,C.muted,600) + text(970,84,(data.fetchedAt || "").slice(0,10) || "—",10,C.dim,600);
await write("stats.svg",base(1200,205,statBody));
await write("prompt.svg",base(280,42,text(8,29,"// PROJECTS",22,C.green,900)));
const md = `<!-- Generated by profile/render.mjs. Edit profile/config.json and run the workflow. -->\n<div align="center">\n\n<img src="profile/cards/animated.svg" width="100%" alt="Animated neo-green pixel portrait of Vansh">\n\n### \`01 / ABOUT\`\n\nMCA student at IMCC, Pune. BCA graduate. Building Android experiences and useful tools, with an interest in product thinking, clean UX and practical engineering.\n\n<img src="profile/cards/terminal.svg" width="100%" alt="Git activity">\n\n### \`02 / SELECTED BUILDS\`\n\n| PROJECT | WHAT IT DOES | STACK |\n|:--|:--|:--|\n${cfg.projects.map(p=>`| [**${p.name}**](${p.url}) | ${p.description} | ${p.language} |`).join("\n")}\n\n<img src="profile/cards/stack.svg" width="100%" alt="Technology stack">\n\n<img src="profile/cards/stats.svg" width="100%" alt="GitHub stats">\n\n[LINKEDIN](${cfg.links.linkedin})　·　[GITHUB](${cfg.links.github})\n\n<sub>BUILT WITH PIXELS, CODE & TOO MUCH COFFEE · ${new Date().getFullYear()}</sub>\n\n</div>\n`;
await fs.writeFile(path.join(root,"README.md"),md);
console.log("Rendered the neon-green terminal profile and generated SVG sections.");
