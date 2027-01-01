import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const cfg = JSON.parse(await fs.readFile(path.join(here, "config.json"), "utf8"));

let data = {};
try {
  data = JSON.parse(await fs.readFile(path.join(here, "data/github.json"), "utf8"));
} catch {}

const out = path.join(here, "cards");
await fs.mkdir(out, { recursive: true });

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const rect = (x, y, w, h, fill, rx = 0, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ""} fill="${fill}"${extra ? ` ${extra}` : ""}/>`;

const text = (x, y, value, size = 14, fill = "#eef3fb", weight = 600, extra = "") =>
  `<text x="${x}" y="${y}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra ? ` ${extra}` : ""}>${esc(value)}</text>`;

const wrapText = (str, maxChars, maxLines = 2) => {
  const words = String(str || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length <= maxChars) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = w.length > maxChars ? `${w.slice(0, maxChars - 1)}…` : w;
      if (lines.length === maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
  }
  return lines;
};

// 5x7 crisp bitmap pixel font for the wall sign & badges.
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"]
};

function renderPixelText(str, startX, startY, px, fill) {
  const chars = String(str).toUpperCase().split("");
  let outSvg = "";
  let cx = startX;
  for (const ch of chars) {
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[" "];
    for (let r = 0; r < glyph.length; r += 1) {
      for (let c = 0; c < glyph[r].length; c += 1) {
        if (glyph[r][c] === "1") {
          outSvg += rect(cx + c * px, startY + r * px, px, px, fill);
        }
      }
    }
    cx += 6 * px;
  }
  return outSvg;
}

const LANG_COLORS = {
  Kotlin: "#a97bff",
  Python: "#3572a5",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Java: "#b07219",
  HTML: "#e34c26",
  CSS: "#563d7c",
  PHP: "#4f5d95",
  "Jupyter Notebook": "#da5b0b",
  Shell: "#89e051",
  C: "#555555",
  "C++": "#f34b7d"
};

const THEMES = {
  dark: {
    bg: "#0d1117",
    cardBg: "#121824",
    cardBorder: "#263147",
    panelBg: "#0b1019",
    wallA: "#161c2b",
    wallB: "#1b2234",
    baseboard: "#0f141f",
    floorA: "#3b2517",
    floorB: "#472d1c",
    floorLine: "#28180e",
    wood: "#70482a",
    woodDark: "#53341d",
    woodHi: "#875936",
    signFrame: "#090c12",
    signFace: "#f2ead7",
    signInk: "#161b24",
    text: "#eef3fb",
    muted: "#8e9cb8",
    accent: "#6cb8ff",
    green: "#7ee787",
    gold: "#ffd54f",
    heat: ["#1b2333", "#1e4b35", "#297a4b", "#39ab64", "#56d37e"]
  },
  light: {
    bg: "#f6f8fa",
    cardBg: "#ffffff",
    cardBorder: "#d0d7de",
    panelBg: "#f3f6fa",
    wallA: "#e6ecf5",
    wallB: "#dde5f0",
    baseboard: "#c7d2e2",
    floorA: "#7b5235",
    floorB: "#8b5d3d",
    floorLine: "#5e3d26",
    wood: "#855635",
    woodDark: "#633f26",
    woodHi: "#9e6942",
    signFrame: "#1f2328",
    signFace: "#fffaf0",
    signInk: "#1f2328",
    text: "#1f2328",
    muted: "#57606a",
    accent: "#0969da",
    green: "#1a7f37",
    gold: "#d97706",
    heat: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"]
  }
};

const wrapSvg = (w, h, body, style = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${style ? `<style>${style}</style>` : ""}${body}</svg>`;

async function writeSvg(name, content) {
  await fs.writeFile(path.join(out, name), content);
}

const commits = (data.commits && data.commits.length
  ? data.commits
  : [
      { repo: "Belutify", message: "Tune fluid artwork gradient contrast" },
      { repo: "leetcode-practice", message: "Add LeetCode 242 - Valid Anagram" },
      { repo: "pdf-maxxing", message: "Bulk download study notes" }
    ]
).slice(0, 8);

const languages = (data.languages && data.languages.length
  ? data.languages
  : [{ name: "Kotlin" }, { name: "Python" }, { name: "JavaScript" }, { name: "HTML" }, { name: "CSS" }]
).slice(0, 7);

function buildPixelRoom(mode) {
  const t = THEMES[mode];
  const W = 960;
  const H = 480;
  const floorY = 382;
  const wx = data.weather || { city: "Pune", tempC: 22, condition: "clear", label: "Clear", isDay: true, time: "" };
  const isDay = wx.isDay !== false;
  const cond = wx.condition || "clear";

  let body = `<defs><clipPath id="roomClip"><rect x="0" y="0" width="${W}" height="${H}" rx="14"/></clipPath><clipPath id="screenClip"><rect x="364" y="176" width="232" height="108"/></clipPath><clipPath id="winClip"><rect x="62" y="62" width="176" height="144"/></clipPath></defs>`;
  let scene = "";

  // Wallpaper vertical stripes
  for (let x = 0; x < W; x += 28) {
    scene += rect(x, 0, 28, floorY, (x / 28) % 2 === 0 ? t.wallA : t.wallB);
  }
  scene += rect(0, floorY - 8, W, 8, t.baseboard);

  // Wooden plank floor
  scene += rect(0, floorY, W, H - floorY, t.floorA);
  for (let row = 0; row < 3; row += 1) {
    const py = floorY + row * 33;
    scene += rect(0, py, W, 2, t.floorLine);
    const offset = row % 2 === 0 ? 0 : 75;
    for (let px = offset; px < W; px += 150) {
      scene += rect(px, py, 2, 33, t.floorLine);
      if ((px + row) % 300 === 0) scene += rect(px + 2, py + 2, 148, 31, t.floorB);
    }
  }

  // 4-Pane Window (left) driven by live city weather
  scene += rect(44, 214, 212, 14, t.wood);
  scene += rect(44, 224, 212, 4, t.woodDark);
  scene += rect(54, 54, 192, 160, t.signFrame);

  let skyColor = isDay ? "#6db8ff" : "#152340";
  if (cond === "cloudy" || cond === "fog") skyColor = isDay ? "#7e95ad" : "#1c2638";
  if (cond === "rain" || cond === "storm") skyColor = isDay ? "#4f6885" : "#111a2e";

  let winInner = rect(62, 62, 176, 144, skyColor);
  if (!isDay) {
    // Twinkling night pixel stars + crescent moon
    const stars = [[78, 78], [110, 94], [134, 72], [86, 152], [122, 178], [176, 156], [220, 172]];
    stars.forEach(([sx, sy], i) => {
      winInner += rect(sx, sy, 4, 4, i % 2 === 0 ? "#f8fafc" : "#cbd5e1");
    });
    if (cond === "clear" || cond === "partly-cloudy") {
      winInner += rect(196, 76, 22, 22, "#fde68a");
      winInner += rect(204, 76, 14, 16, skyColor);
    }
  } else if (cond === "clear" || cond === "partly-cloudy") {
    // Pixel sun in top-right pane
    winInner += rect(194, 80, 28, 28, "#f7c948");
    winInner += rect(198, 76, 20, 36, "#ffd859");
    winInner += rect(190, 84, 36, 20, "#ffd859");
  }

  if (cond === "clear" || cond === "partly-cloudy") {
    winInner += `<g class="cloud-drift">${rect(172, 74, 34, 12, isDay ? "#ffffff" : "#94a3b8")}${rect(180, 68, 18, 6, isDay ? "#ffffff" : "#94a3b8")}${rect(176, 86, 28, 4, isDay ? "#dcebfa" : "#64748b")}</g>`;
  }
  if (cond === "partly-cloudy" || cond === "cloudy" || cond === "fog") {
    winInner += `<g class="cloud-drift">${rect(74, 84, 46, 14, isDay ? "#f1f5f9" : "#64748b")}${rect(86, 76, 24, 8, isDay ? "#ffffff" : "#94a3b8")}</g>`;
  }
  if (cond === "cloudy" || cond === "rain" || cond === "storm" || cond === "snow") {
    const cloudCol = cond === "rain" || cond === "storm" ? "#64748b" : "#cbd5e1";
    const cloudTop = cond === "rain" || cond === "storm" ? "#94a3b8" : "#f8fafc";
    winInner += `<g class="cloud-drift">${rect(162, 74, 58, 16, cloudCol)}${rect(174, 66, 32, 8, cloudTop)}${rect(76, 80, 52, 14, cloudCol)}${rect(88, 72, 26, 8, cloudTop)}</g>`;
  }
  if (cond === "fog") {
    winInner += rect(66, 160, 168, 6, "rgba(255,255,255,0.28)");
    winInner += rect(74, 180, 152, 6, "rgba(255,255,255,0.22)");
  }
  if (cond === "rain" || cond === "storm") {
    const drops = [[78, 102], [102, 118], [126, 98], [166, 108], [192, 122], [216, 102], [86, 156], [118, 168], [174, 152], [208, 166]];
    winInner += `<g class="rain-fall">${drops.map(([dx, dy]) => rect(dx, dy, 3, 12, "#93c5fd")).join("")}</g>`;
  }
  if (cond === "storm") {
    winInner += `<polygon class="lightning" points="194,94 184,116 194,116 186,136 206,110 196,110" fill="#fde047"/>`;
  }
  if (cond === "snow") {
    const flakes = [[82, 104], [114, 126], [174, 110], [206, 132], [94, 162], [130, 178], [182, 166], [216, 184]];
    winInner += `<g class="rain-fall">${flakes.map(([fx, fy]) => rect(fx, fy, 5, 5, "#ffffff")).join("")}</g>`;
  }

  scene += `<g clip-path="url(#winClip)">${winInner}</g>`;
  // Window crossbars over weather scene
  scene += rect(146, 62, 8, 144, t.signFrame);
  scene += rect(62, 130, 176, 8, t.signFrame);

  // Subtle city weather badge below windowsill
  const wxText = `${String(wx.city || "Pune").toUpperCase()} · ${wx.tempC !== null && wx.tempC !== undefined ? `${wx.tempC}°C ` : ""}${String(wx.label || "Clear").toUpperCase()}`;
  scene += text(54, 245, wxText, 10.5, t.muted, 700);

  // Wall plaque with pixel-art username
  const label = (data.profile?.login || cfg.githubUsername || "VANSHNT").toUpperCase();
  const pxSize = 4;
  const textW = (label.length * 6 - 1) * pxSize;
  const signW = Math.max(180, textW + 40);
  const signX = Math.round((W - signW) / 2);
  scene += rect(signX, 46, signW, 56, t.signFrame);
  scene += rect(signX + 6, 52, signW - 12, 44, t.signFace);
  scene += renderPixelText(label, Math.round(signX + (signW - textW) / 2), 60, pxSize, t.signInk);

  // Wall clock (top-right) synced to local city time
  const cx = 804;
  const cy = 96;
  scene += rect(cx - 28, cy - 34, 56, 68, t.signFrame);
  scene += rect(cx - 34, cy - 28, 68, 56, t.signFrame);
  scene += rect(cx - 24, cy - 28, 48, 56, t.signFace);
  scene += rect(cx - 28, cy - 24, 56, 48, t.signFace);
  const timeMatch = String(wx.time || "").match(/T(\d{2}):(\d{2})/);
  const hr = timeMatch ? Number(timeMatch[1]) % 12 : 10;
  const min = timeMatch ? Number(timeMatch[2]) : 10;
  const hrAngle = ((hr + min / 60) * 30 - 90) * (Math.PI / 180);
  const minAngle = (min * 6 - 90) * (Math.PI / 180);
  scene += `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(hrAngle) * 12).toFixed(1)}" y2="${(cy + Math.sin(hrAngle) * 12).toFixed(1)}" stroke="${t.signInk}" stroke-width="3.5" stroke-linecap="square"/>`;
  scene += `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(minAngle) * 18).toFixed(1)}" y2="${(cy + Math.sin(minAngle) * 18).toFixed(1)}" stroke="${t.signInk}" stroke-width="2.5" stroke-linecap="square"/>`;
  scene += rect(cx - 2, cy - 2, 4, 4, t.signInk);

  // Desk lamp + subtle light cone
  scene += `<polygon points="310,192 346,192 372,298 284,298" fill="${mode === "dark" ? "rgba(255,220,120,0.08)" : "rgba(255,215,100,0.14)"}" />`;
  scene += rect(308, 174, 40, 14, "#e6b84c");
  scene += `<polygon points="306,188 350,188 364,244 292,244" fill="#3a404d"/>`;
  scene += rect(324, 244, 8, 54, "#272c36");
  scene += rect(308, 294, 40, 6, "#272c36");

  // Desk
  scene += rect(278, 300, 406, 18, t.wood);
  scene += rect(278, 318, 406, 6, t.woodDark);
  scene += rect(296, 324, 18, 58, t.woodDark);
  scene += rect(648, 324, 18, 58, t.woodDark);

  // Monitor + Stand
  scene += rect(464, 290, 32, 10, "#242b38");
  scene += rect(446, 296, 68, 4, "#1b202b");
  scene += rect(354, 146, 252, 146, "#2c3444");
  scene += rect(364, 156, 232, 128, "#0b1626");
  scene += rect(364, 156, 232, 20, "#122138");
  scene += text(372, 170, "$ git log --oneline", 11, "#93a8c7", 700);

  // Scrolling live commits inside monitor screen
  const commitLines = commits.map(c => {
    const short = `${c.repo}: ${c.message}`.slice(0, 33);
    return short;
  });
  const doubled = [...commitLines, ...commitLines];
  const rowH = 16;
  const scrollDist = commitLines.length * rowH;
  let commitRows = "";
  doubled.forEach((line, idx) => {
    commitRows += text(372, 192 + idx * rowH, line, 10.5, idx % 2 === 0 ? "#7ee787" : "#a5f3ab", 500);
  });
  scene += `<g clip-path="url(#screenClip)"><g class="commit-scroll">${commitRows}</g></g>`;

  // Coffee mug + pixel steam on desk
  scene += rect(600, 276, 22, 24, "#ece6d8");
  scene += rect(622, 282, 6, 12, "#ece6d8");
  scene += rect(622, 285, 3, 6, mode === "dark" ? t.wallA : t.wallA);
  scene += `<g class="steam-rise">${rect(606, 264, 4, 6, "rgba(255,255,255,0.45)")}${rect(614, 258, 4, 8, "rgba(255,255,255,0.35)")}</g>`;

  // Pixel chair in foreground
  scene += rect(452, 334, 60, 12, "#202734");
  scene += rect(496, 270, 16, 68, "#293242");
  scene += rect(476, 346, 10, 36, "#1a202c");
  scene += rect(456, 376, 50, 6, "#1a202c");

  // Potted plant (left of desk)
  scene += rect(166, 338, 42, 44, "#945432");
  scene += rect(160, 332, 54, 10, "#ab643d");
  scene += rect(183, 258, 8, 74, "#2ea043");
  scene += rect(154, 282, 29, 12, "#3fb950");
  scene += rect(191, 264, 30, 12, "#3fb950");
  scene += rect(162, 254, 22, 10, "#2ea043");
  scene += rect(191, 296, 24, 10, "#2ea043");

  // Floating bookshelves (right)
  scene += rect(714, 206, 174, 12, t.wood);
  scene += rect(714, 218, 174, 4, t.woodDark);
  scene += rect(714, 294, 174, 12, t.wood);
  scene += rect(714, 306, 174, 4, t.woodDark);

  // Colored pixel books on top shelf (one per top language!)
  let bx = 724;
  languages.forEach((lang, idx) => {
    const bw = idx % 3 === 0 ? 18 : 14;
    const bh = 36 + ((idx * 7) % 14);
    const by = 206 - bh;
    const color = LANG_COLORS[lang.name] || "#6cb8ff";
    scene += rect(bx, by, bw, bh, color);
    scene += rect(bx + 2, by + 6, bw - 4, 4, "rgba(255,255,255,0.4)");
    scene += rect(bx, by, 3, bh, "rgba(0,0,0,0.18)");
    bx += bw + 4;
  });

  // Sleeping pixel cat on the floor (bottom-right)
  scene += rect(738, 354, 62, 28, "#d99246");
  scene += rect(792, 342, 26, 28, "#e39f54");
  scene += rect(792, 334, 8, 8, "#d99246");
  scene += rect(810, 334, 8, 8, "#d99246");
  scene += rect(718, 370, 22, 8, "#c77d34");
  scene += rect(752, 354, 6, 10, "#b86d28");
  scene += rect(766, 354, 6, 10, "#b86d28");
  scene += rect(800, 354, 6, 3, "#543214");
  scene += `<g class="cat-z">${text(828, 326, "Z", 14, t.muted, 700)}${text(842, 310, "z", 11, t.muted, 700)}</g>`;

  body += `<g clip-path="url(#roomClip)">${scene}</g>`;
  body += rect(1, 1, W - 2, H - 2, "none", 14, `stroke="${t.cardBorder}" stroke-width="2"`);

  const css = `
    .commit-scroll { animation: scrollLog ${Math.max(10, commitLines.length * 2.2)}s linear infinite; }
    .cloud-drift { animation: drift 9s ease-in-out infinite alternate; }
    .rain-fall { animation: rainDrop 1.2s linear infinite; }
    .lightning { animation: flash 4s infinite; }
    .steam-rise { animation: steam 3.2s ease-in-out infinite; }
    .cat-z { animation: sleepZ 2.6s ease-in-out infinite; }
    @keyframes scrollLog { from { transform: translateY(0px); } to { transform: translateY(-${scrollDist}px); } }
    @keyframes drift { from { transform: translateX(-8px); } to { transform: translateX(8px); } }
    @keyframes rainDrop { from { transform: translateY(-10px); opacity: 0.9; } to { transform: translateY(14px); opacity: 0.2; } }
    @keyframes flash { 0%,92%,100% { opacity: 0; } 94%,98% { opacity: 1; } }
    @keyframes steam { 0%,100% { transform: translateY(0px); opacity: 0.7; } 50% { transform: translateY(-6px); opacity: 0.25; } }
    @keyframes sleepZ { 0%,100% { transform: translateY(0px); opacity: 0.85; } 50% { transform: translateY(-5px); opacity: 0.35; } }
  `;
  return wrapSvg(W, H, body, css);
}

function buildStudioAbout(mode) {
  const t = THEMES[mode];
  const W = 960;
  const H = 116;
  const p = data.profile || {};
  const tot = data.totals || {};
  const handle = p.login || cfg.githubUsername;
  const headline = cfg.about?.[1] || "Building Android experiences and useful tools.";
  const sub = `${tot.followers ?? 0} followers  ·  ${tot.repos ?? 0} repositories  ·  ★ ${tot.stars ?? 0} stars  ·  ${p.location || cfg.location || "INDIA"}`;

  let body = rect(1, 1, W - 2, H - 2, t.cardBg, 12, `stroke="${t.cardBorder}" stroke-width="2"`);
  body += rect(22, 22, 72, 72, t.panelBg, 10, `stroke="${t.cardBorder}" stroke-width="1.5"`);
  body += renderPixelText(handle.slice(0, 1), 46, 40, 5, t.accent);
  body += text(114, 44, `${handle}`, 20, t.text, 800);
  body += rect(218, 28, 178, 20, t.panelBg, 5, `stroke="${t.cardBorder}"`);
  body += text(228, 42, "MCA · SOFTWARE BUILDER", 11, t.accent, 700);
  body += text(114, 70, headline, 13.5, t.muted, 500);
  body += text(114, 94, sub, 12.5, t.green, 600);
  return wrapSvg(W, H, body);
}

function buildPixelHud(mode) {
  const t = THEMES[mode];
  const W = 960;
  const H = 92;
  const c = data.contributions || {};
  const tot = data.totals || {};
  const items = [
    { label: "CONTRIBUTIONS (1Y)", value: String(c.total ?? 0), color: t.green },
    { label: "PUBLIC REPOS", value: String(tot.repos ?? 0), color: t.accent },
    { label: "TOTAL STARS", value: String(tot.stars ?? 0), color: t.gold },
    { label: "BEST STREAK", value: `${c.best ?? 0} days`, color: t.text }
  ];

  let body = "";
  const gap = 14;
  const boxW = (W - gap * 3) / 4;
  items.forEach((item, i) => {
    const x = Math.round(i * (boxW + gap));
    body += rect(x + 1, 1, Math.round(boxW) - 2, H - 2, t.cardBg, 10, `stroke="${t.cardBorder}" stroke-width="2"`);
    body += rect(x + 14, 16, 6, 6, item.color);
    body += text(x + 28, 23, item.label, 11, t.muted, 700);
    body += text(x + 16, 66, item.value, 28, item.color, 800);
  });
  return wrapSvg(W, H, body);
}

function buildPixelHeader(mode) {
  const t = THEMES[mode];
  const W = 960;
  const H = 44;
  let body = rect(1, 1, W - 2, H - 2, t.cardBg, 8, `stroke="${t.cardBorder}" stroke-width="2"`);
  body += rect(16, 15, 8, 14, t.accent);
  body += text(34, 27, "> FEATURED PROJECTS", 14, t.text, 800);
  body += text(W - 170, 27, "PIXEL STUDIO · LIVE", 11, t.muted, 600);
  return wrapSvg(W, H, body);
}

function buildPixelCard(mode, proj) {
  const t = THEMES[mode];
  const W = 472;
  const H = 146;
  const langColor = LANG_COLORS[proj.language] || t.accent;
  const lines = wrapText(proj.description || "Project in progress.", 52, 2);

  let body = rect(1, 1, W - 2, H - 2, t.cardBg, 10, `stroke="${t.cardBorder}" stroke-width="2"`);
  body += rect(18, 20, 10, 10, langColor, 2);
  body += text(36, 30, proj.name, 16, t.text, 800);
  lines.forEach((line, idx) => {
    body += text(18, 60 + idx * 20, line, 12.5, t.muted, 500);
  });
  body += rect(18, 114, 10, 10, langColor, 5);
  body += text(36, 123, proj.language || "Code", 12, t.text, 600);
  body += text(W - 84, 123, `★ ${proj.stars ?? 0}`, 12.5, t.gold, 700);
  return wrapSvg(W, H, body);
}

function buildStudioLog(mode) {
  const t = THEMES[mode];
  const W = 960;
  const H = 190;
  const c = data.contributions || {};
  const days = [...(c.days || [])].sort((a, b) => a.date.localeCompare(b.date));

  // Group chronologically into Sunday-Saturday weeks and take the last 52 weeks.
  const weeks = [];
  let currentWeek = new Array(7).fill(null);
  for (const d of days) {
    const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
    if (dow === 0 && currentWeek.some(Boolean)) {
      weeks.push(currentWeek);
      currentWeek = new Array(7).fill(null);
    }
    currentWeek[dow] = d;
  }
  if (currentWeek.some(Boolean)) weeks.push(currentWeek);
  const recentWeeks = weeks.slice(-52);

  let body = rect(1, 1, W - 2, H - 2, t.cardBg, 12, `stroke="${t.cardBorder}" stroke-width="2"`);
  body += text(38, 30, "CONTRIBUTION LOG · LAST 52 WEEKS", 12, t.muted, 700);
  body += text(W - 348, 30, `${c.total ?? 0} total  ·  streak ${c.current ?? 0}d  ·  best ${c.best ?? 0}d`, 12, t.green, 700);

  const cols = recentWeeks.length || 52;
  const cell = 13;
  const gap = 4;
  const gridW = cols * (cell + gap) - gap;
  const startX = Math.round((W - gridW) / 2);
  const startY = 48;

  for (let col = 0; col < cols; col += 1) {
    const week = recentWeeks[col] || [];
    for (let row = 0; row < 7; row += 1) {
      const d = week[row];
      if (!d) continue;
      const lvl = Math.min(4, Math.max(0, d.level ?? (d.count > 0 ? 1 : 0)));
      const x = startX + col * (cell + gap);
      const y = startY + row * (cell + gap);
      body += rect(x, y, cell, cell, t.heat[lvl], 2);
    }
  }

  // Legend
  body += text(W - 180, 176, "Less", 10.5, t.muted, 600);
  t.heat.forEach((col, i) => {
    body += rect(W - 146 + i * 16, 167, 11, 11, col, 2);
  });
  body += text(W - 62, 176, "More", 10.5, t.muted, 600);

  return wrapSvg(W, H, body);
}

const featured = (data.featured && data.featured.length ? data.featured : cfg.projects || []).slice(0, 4);

for (const mode of ["dark", "light"]) {
  await writeSvg(`pixel-room-${mode}.svg`, buildPixelRoom(mode));
  await writeSvg(`studio-about-${mode}.svg`, buildStudioAbout(mode));
  await writeSvg(`pixel-hud-${mode}.svg`, buildPixelHud(mode));
  await writeSvg(`pixel-header-${mode}.svg`, buildPixelHeader(mode));
  await writeSvg(`studio-log-${mode}.svg`, buildStudioLog(mode));
  for (let i = 0; i < featured.length; i += 1) {
    await writeSvg(`pixel-card-${i}-${mode}.svg`, buildPixelCard(mode, featured[i]));
  }
}

const pic = (file, alt, width = "100%") =>
  `<picture>\n  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${file}-light.svg" />\n  <img src="profile/cards/${file}-dark.svg" width="${width}" alt="${esc(alt)}" />\n</picture>`;

const cardRows = [];
for (let i = 0; i < featured.length; i += 2) {
  const row = featured.slice(i, i + 2).map((p, offset) => {
    const idx = i + offset;
    return `<a href="${esc(p.url)}"><picture><source media="(prefers-color-scheme: light)" srcset="profile/cards/pixel-card-${idx}-light.svg" /><img src="profile/cards/pixel-card-${idx}-dark.svg" width="49%" alt="${esc(p.name)}: ${esc(p.description)}" /></picture></a>`;
  });
  cardRows.push(row.join(" "));
}

const wx = data.weather || { city: "Pune", tempC: null, label: "Clear" };
const wxSummary = wx.tempC !== null && wx.tempC !== undefined ? ` (${wx.tempC}°C, ${wx.label})` : "";

const md = `<a href="${esc(cfg.links?.github || `https://github.com/${cfg.githubUsername}`)}">${pic("pixel-room", `${cfg.githubUsername}'s pixel studio`)}</a>

<sub>The window shows the weather in ${esc(wx.city || "Pune")} right now${esc(wxSummary)}. The monitor scrolls my latest commits; the shelf holds a book for each language I write.</sub>

<a href="${esc(cfg.links?.github || `https://github.com/${cfg.githubUsername}`)}">GitHub</a> · <a href="${esc(cfg.links?.linkedin || "#")}">LinkedIn</a>

${pic("studio-about", `About ${cfg.githubUsername}: MCA student and software builder`)}

${pic("pixel-hud", "Contributions, repositories, stars and best streak")}

${pic("pixel-header", "Featured Projects")}

${cardRows.join("\n\n")}

${pic("studio-log", "Last 52 weeks of contributions and streaks")}

<sub>Pixel Studio · self-hosted SVG generator · last updated ${esc((data.fetchedAt || "").slice(0, 10))}</sub>
`;

await fs.writeFile(path.join(root, "README.md"), md);
console.log(`Rendered Pixel Studio theme (${featured.length} project cards, dark + light SVGs).`);
