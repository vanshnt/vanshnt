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

const portraitPaths = {"#0f0e0f":"M120,0h24v12h-24z M168,0h12v12h-12z M120,12h36v12h-36z M120,24h48v12h-48z M120,36h48v12h-48z M132,48h36v12h-36z M132,60h48v12h-48z M120,72h72v12h-72z M108,84h96v12h-96z M96,96h96v12h-96z M204,96h12v12h-12z M96,108h12v12h-12z M120,108h12v12h-12z M204,108h24v12h-24z M60,120h12v12h-12z M96,120h36v12h-36z M60,132h12v12h-12z M108,132h12v12h-12z M60,144h12v12h-12z M84,144h12v12h-12z M60,156h48v12h-48z M120,156h24v12h-24z M60,168h48v12h-48z M168,168h12v12h-12z M216,168h12v12h-12z M60,180h48v12h-48z M60,192h60v12h-60z M144,192h24v12h-24z M60,204h48v12h-48z M84,216h24v12h-24z M84,264h12v12h-12z M156,264h24v12h-24z M12,276h12v12h-12z M156,276h48v12h-48z M0,288h60v12h-60z M96,288h12v12h-12z M72,300h24v12h-24z M132,300h36v12h-36z M96,312h48v12h-48z M180,312h24v12h-24z M132,324h12v12h-12z M156,336h24v12h-24z M192,348h12v12h-12z M180,372h12v12h-12z M84,396h12v12h-12z M192,396h24v12h-24z M132,408h12v12h-12z M180,408h12v12h-12z M216,408h12v12h-12z M132,420h12v12h-12z M132,432h12v12h-12z M72,444h12v12h-12z M132,444h12v12h-12z M156,444h24v12h-24z M72,456h12v12h-12z M132,456h24v12h-24z M168,456h12v12h-12z M132,468h24v12h-24z M168,468h12v12h-12z M204,468h12v12h-12z M96,480h96v12h-96z M204,480h12v12h-12z M228,480h12v12h-12z M276,480h12v12h-12z M72,492h48v12h-48z M132,492h60v12h-60z M276,492h12v12h-12z M144,504h48v12h-48z M204,504h12v12h-12z M264,504h24v12h-24z M0,516h12v12h-12z M108,516h72v12h-72z M204,516h12v12h-12z M48,528h36v12h-36z M108,528h84v12h-84z M264,528h12v12h-12z M72,540h108v12h-108z M240,540h12v12h-12z M84,552h168v12h-168z M60,564h12v12h-12z M84,564h168v12h-168z M84,576h168v12h-168z M84,588h144v12h-144z M120,600h12v12h-12z M72,612h12v12h-12z M120,612h12v12h-12z M120,624h24v12h-24z M120,636h36v12h-36z M0,648h12v12h-12z M120,648h36v12h-36z M96,660h12v12h-12z","#33322c":"M144,0h12v12h-12z M168,12h12v12h-12z M192,24h12v12h-12z M168,108h24v12h-24z M132,120h12v12h-12z M156,120h24v12h-24z M120,132h12v12h-12z M120,144h12v12h-12z M144,156h12v12h-12z M180,156h12v12h-12z M204,156h12v12h-12z M228,156h12v12h-12z M204,168h12v12h-12z M144,180h24v12h-24z M204,180h12v12h-12z M120,204h12v12h-12z M144,204h24v12h-24z M192,204h12v12h-12z M120,216h12v12h-12z M144,216h12v12h-12z M180,216h24v12h-24z M216,216h12v12h-12z M120,228h48v12h-48z M72,240h12v12h-12z M108,240h12v12h-12z M144,240h12v12h-12z M180,240h12v12h-12z M96,252h48v12h-48z M168,252h12v12h-12z M60,264h12v12h-12z M96,264h36v12h-36z M180,264h12v12h-12z M60,276h24v12h-24z M108,276h36v12h-36z M204,276h12v12h-12z M108,288h36v12h-36z M156,288h12v12h-12z M180,288h12v12h-12z M144,312h24v12h-24z M204,312h12v12h-12z M60,324h12v12h-12z M156,324h12v12h-12z M48,336h36v12h-36z M108,336h48v12h-48z M204,336h24v12h-24z M36,348h12v12h-12z M60,348h24v12h-24z M96,348h12v12h-12z M144,348h24v12h-24z M12,360h48v12h-48z M72,360h12v12h-12z M96,360h24v12h-24z M180,360h48v12h-48z M0,372h120v12h-120z M0,384h84v12h-84z M168,384h36v12h-36z M12,396h24v12h-24z M48,396h36v12h-36z M96,396h12v12h-12z M120,396h12v12h-12z M156,396h24v12h-24z M36,408h48v12h-48z M120,408h12v12h-12z M156,408h24v12h-24z M192,408h24v12h-24z M228,408h24v12h-24z M0,420h84v12h-84z M96,420h24v12h-24z M168,420h12v12h-12z M228,420h24v12h-24z M0,432h12v12h-12z M36,432h24v12h-24z M84,432h36v12h-36z M240,432h12v12h-12z M0,444h12v12h-12z M24,444h24v12h-24z M84,444h36v12h-36z M216,444h12v12h-12z M240,444h36v12h-36z M0,456h12v12h-12z M24,456h24v12h-24z M60,456h12v12h-12z M96,456h24v12h-24z M180,456h12v12h-12z M36,468h12v12h-12z M60,468h12v12h-12z M12,480h48v12h-48z M252,480h12v12h-12z M0,492h24v12h-24z M36,492h24v12h-24z M252,492h12v12h-12z M36,504h12v12h-12z M24,516h12v12h-12z M60,516h12v12h-12z M12,528h12v12h-12z M0,540h24v12h-24z M48,540h12v12h-12z M0,552h24v12h-24z M0,564h24v12h-24z M12,576h24v12h-24z M12,588h36v12h-36z M24,600h48v12h-48z M24,612h24v12h-24z M60,612h12v12h-12z M156,612h36v12h-36z M0,624h12v12h-12z M36,624h12v12h-12z M156,624h48v12h-48z M0,636h24v12h-24z M48,636h24v12h-24z M72,636h12v12h-12z M168,636h12v12h-12z M12,648h60v12h-60z M24,660h24v12h-24z M60,660h24v12h-24z","#20201d":"M156,0h12v12h-12z M156,12h12v12h-12z M180,12h12v12h-12z M120,48h12v12h-12z M120,60h12v12h-12z M84,108h12v12h-12z M132,108h36v12h-36z M192,108h12v12h-12z M72,120h24v12h-24z M204,120h24v12h-24z M72,132h24v12h-24z M204,132h12v12h-12z M72,144h12v12h-12z M108,144h12v12h-12z M204,144h24v12h-24z M108,156h12v12h-12z M216,156h12v12h-12z M108,168h36v12h-36z M192,168h12v12h-12z M108,180h12v12h-12z M216,180h12v12h-12z M204,192h24v12h-24z M108,204h12v12h-12z M204,204h24v12h-24z M60,216h24v12h-24z M108,216h12v12h-12z M204,216h12v12h-12z M60,228h60v12h-60z M192,228h12v12h-12z M60,240h12v12h-12z M84,240h24v12h-24z M120,240h24v12h-24z M60,252h36v12h-36z M180,252h12v12h-12z M72,264h12v12h-12z M144,264h12v12h-12z M192,264h24v12h-24z M24,276h36v12h-36z M84,276h24v12h-24z M60,288h36v12h-36z M144,288h12v12h-12z M192,288h12v12h-12z M0,300h72v12h-72z M96,300h36v12h-36z M168,300h12v12h-12z M0,312h96v12h-96z M168,312h12v12h-12z M0,324h60v12h-60z M72,324h60v12h-60z M144,324h12v12h-12z M0,336h48v12h-48z M84,336h24v12h-24z M180,336h24v12h-24z M0,348h36v12h-36z M48,348h12v12h-12z M84,348h12v12h-12z M108,348h24v12h-24z M168,348h24v12h-24z M204,348h24v12h-24z M0,360h12v12h-12z M60,360h12v12h-12z M84,360h12v12h-12z M120,360h60v12h-60z M120,372h60v12h-60z M84,384h12v12h-12z M120,384h48v12h-48z M0,396h12v12h-12z M132,396h24v12h-24z M180,396h12v12h-12z M0,408h36v12h-36z M84,408h24v12h-24z M144,408h12v12h-12z M84,420h12v12h-12z M120,420h12v12h-12z M144,420h24v12h-24z M216,420h12v12h-12z M72,432h12v12h-12z M120,432h12v12h-12z M144,432h36v12h-36z M216,432h24v12h-24z M252,432h12v12h-12z M120,444h12v12h-12z M144,444h12v12h-12z M228,444h12v12h-12z M12,456h12v12h-12z M84,456h12v12h-12z M120,456h12v12h-12z M156,456h12v12h-12z M192,456h72v12h-72z M0,468h24v12h-24z M72,468h60v12h-60z M156,468h12v12h-12z M180,468h24v12h-24z M216,468h48v12h-48z M0,480h12v12h-12z M60,480h36v12h-36z M192,480h12v12h-12z M216,480h12v12h-12z M240,480h12v12h-12z M264,480h12v12h-12z M60,492h12v12h-12z M120,492h12v12h-12z M192,492h60v12h-60z M264,492h12v12h-12z M0,504h36v12h-36z M48,504h24v12h-24z M96,504h48v12h-48z M192,504h12v12h-12z M216,504h48v12h-48z M12,516h24v12h-24z M36,516h24v12h-24z M96,516h12v12h-12z M180,516h24v12h-24z M216,516h60v12h-60z M0,528h12v12h-12z M84,528h24v12h-24z M192,528h72v12h-72z M180,540h60v12h-60z M0,576h12v12h-12z M60,576h12v12h-12z M0,588h12v12h-12z M60,588h12v12h-12z M228,588h12v12h-12z M0,600h24v12h-24z M132,600h108v12h-108z M0,612h24v12h-24z M132,612h24v12h-24z M192,612h36v12h-36z M12,624h24v12h-24z M72,624h12v12h-12z M144,624h12v12h-12z M24,636h24v12h-24z M156,636h12v12h-12z M84,648h12v12h-12z M12,660h12v12h-12z M48,660h12v12h-12z M84,660h12v12h-12z","#4f5545":"M144,120h12v12h-12z M180,120h24v12h-24z M132,132h72v12h-72z M132,144h72v12h-72z M156,156h24v12h-24z M192,156h12v12h-12z M144,168h24v12h-24z M120,180h24v12h-24z M168,180h36v12h-36z M120,192h24v12h-24z M168,192h36v12h-36z M132,204h12v12h-12z M168,204h24v12h-24z M132,216h12v12h-12z M156,216h24v12h-24z M168,228h24v12h-24z M156,240h24v12h-24z M144,252h24v12h-24z M192,252h12v12h-12z M48,264h12v12h-12z M132,264h12v12h-12z M144,276h12v12h-12z M168,288h12v12h-12z M180,300h36v12h-36z M216,312h12v12h-12z M168,324h60v12h-60z M132,348h12v12h-12z M192,372h36v12h-36z M96,384h24v12h-24z M204,384h24v12h-24z M36,396h12v12h-12z M108,396h12v12h-12z M216,396h24v12h-24z M108,408h12v12h-12z M180,420h36v12h-36z M12,432h24v12h-24z M60,432h12v12h-12z M180,432h36v12h-36z M12,444h12v12h-12z M48,444h24v12h-24z M180,444h36v12h-36z M48,456h12v12h-12z M264,456h24v12h-24z M24,468h12v12h-12z M48,468h12v12h-12z M264,468h24v12h-24z M24,492h12v12h-12z M72,504h24v12h-24z M72,516h24v12h-24z M24,528h24v12h-24z M24,540h24v12h-24z M24,552h36v12h-36z M24,564h36v12h-36z M36,576h24v12h-24z M48,588h12v12h-12z M48,612h12v12h-12z M48,624h24v12h-24z M60,636h12v12h-12z M72,648h12v12h-12z"};
const portraitMarkup = Object.entries(portraitPaths).map(([fill,d]) => `<path fill="${fill}" d="${d}"/>`).join("");
const particleMarkup = Array.from({length:58},(_,i)=>{
 const x=55+((i*137+31)%345), y=22+((i*83+17)%470), size=3+((i*7)%7);
 const dur=2.2+((i*13)%31)/10, delay=-((i*17)%43)/10, dx=((i*19)%35)-17, dy=-8-((i*11)%28);
 const fill=i%5===0?"#eaffd0":"#b7ff3c";
 return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${fill}" opacity="0"><animate attributeName="opacity" values="0;${0.35+(i%5)*0.12};0" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${dx} ${dy};0 0" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/></rect>`;
}).join("");
const animated = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520"><defs><pattern id="pixelText" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#b7ff3c"/></pattern><filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><linearGradient id="fade" x1="0" x2="1"><stop stop-color="#b7ff3c" stop-opacity=".05"/><stop offset=".5" stop-color="#b7ff3c"/><stop offset="1" stop-color="#b7ff3c" stop-opacity=".05"/></linearGradient></defs><g transform="translate(120 18) scale(.68 .68)">${portraitMarkup}</g>${particleMarkup}<text x="430" y="116" fill="#b7ff3c" font-family="monospace" font-size="14" letter-spacing="4">// VANSH.BUILD</text><text x="414" y="250" fill="url(#pixelText)" font-family="monospace" font-size="112" font-weight="900" letter-spacing="-9" filter="url(#glow)">VANSH</text><text x="432" y="292" fill="#eaffd0" font-family="monospace" font-size="18" letter-spacing="1">MCA STUDENT / SOFTWARE BUILDER</text><text x="432" y="326" fill="#a7b09b" font-family="monospace" font-size="13">CREATOR · EDITOR · DEVELOPER IN PROGRESS</text><text x="432" y="360" fill="#69745f" font-family="monospace" font-size="12">PUNE, INDIA / @VANSHNT</text><rect x="432" y="388" width="390" height="2" fill="#26331b"/><rect x="432" y="388" width="390" height="2" fill="url(#fade)"><animate attributeName="width" values="12;390;12" dur="6s" repeatCount="indefinite"/></rect><text x="432" y="420" fill="#b7ff3c" font-family="monospace" font-size="11" letter-spacing="2">BUILDING THINGS THAT FEEL GOOD TO USE</text><text x="432" y="470" fill="#69745f" font-family="monospace" font-size="11">01 / ANDROID 02 / WEB TOOLS 03 / PRODUCT</text></svg>`;
await write("animated.svg", animated);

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
const md = `<!-- Generated by profile/render.mjs. Edit profile/config.json and run the workflow. -->
<div align="center">

<img src="profile/cards/animated.svg" width="100%" alt="Animated floating pixel portrait of Vansh with neo-green particles">

### MCA STUDENT · SOFTWARE BUILDER

Building Android experiences and useful tools. Interested in product thinking, clean UX and practical engineering.

---

### SELECTED BUILDS

[**Belutify**](https://github.com/vanshnt/Belutify) · Android music client with offline playback and thoughtful UX.

[**IMCC Notes Downloader**](https://github.com/vanshnt/pdf-maxxing) · Chrome extension for downloading and organising study notes.

[**To-Do List**](https://github.com/vanshnt/web_todo-_list) · Lightweight browser-based task manager.

[**Password Manager**](https://github.com/vanshnt/password_manager) · Password manager with web and terminal implementations.

### TOOLKIT

${cfg.stack.join(" · ")}

<img src="profile/cards/stats.svg" width="100%" alt="GitHub stats">

[LINKEDIN] (${cfg.links.linkedin}) · [GITHUB] (${cfg.links.github})

<sub>BUILT WITH PIXELS, CODE & TOO MUCH COFFEE · ${new Date().getFullYear()}</sub>

</div>
`;
await fs.writeFile(path.join(root,"README.md"),md);
await fs.writeFile(path.join(root,"README.md"),md);
console.log("Rendered the neon-green terminal profile and generated SVG sections.");
