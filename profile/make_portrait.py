import json
import math
import random
from pathlib import Path
from urllib.request import Request, urlopen

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "cards"
DATA = json.loads((ROOT / "data" / "github.json").read_text())
URL = DATA["profile"]["avatar"]
OUT.mkdir(parents=True, exist_ok=True)

# Always fetch the current GitHub avatar. Do not recolour-key or erase green
# pixels: green details in the actual PFP are part of the picture.
request = Request(URL, headers={"User-Agent": "vansh-profile-readme"})
with urlopen(request, timeout=30) as response:
    raw = np.frombuffer(response.read(), dtype=np.uint8)
bgr = cv2.imdecode(raw, cv2.IMREAD_COLOR)
if bgr is None:
    raise RuntimeError("Could not decode the current GitHub avatar")
h, w = bgr.shape[:2]

# Segment the subject from the avatar background with GrabCut. The edge band
# is the background seed; the central portrait is the probable foreground.
mask = np.full((h, w), cv2.GC_PR_FGD, np.uint8)
margin = max(3, int(min(w, h) * 0.035))
mask[:margin, :] = cv2.GC_BGD
mask[-margin:, :] = cv2.GC_BGD
mask[:, :margin] = cv2.GC_BGD
mask[:, -margin:] = cv2.GC_BGD
# A narrow outer band is definite background; keep all inner pixels eligible.
bgd = np.zeros((1, 65), np.float64)
fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(bgr, mask, None, bgd, fgd, 7, cv2.GC_INIT_WITH_MASK)
alpha = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# Clean small detached background islands and soften only the silhouette edge.
count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8), 8)
if count > 1:
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    alpha = np.where(labels == largest, 255, 0).astype(np.uint8)
alpha = cv2.GaussianBlur(alpha, (3, 3), 0.55)
ys, xs = np.where(alpha > 12)
if len(xs) == 0:
    raise RuntimeError("Avatar cutout failed; refusing to publish a broken portrait")
x0, x1 = max(0, xs.min()-5), min(w, xs.max()+6)
y0, y1 = max(0, ys.min()-5), min(h, ys.max()+6)
rgba = cv2.cvtColor(bgr[y0:y1, x0:x1], cv2.COLOR_BGR2RGBA)
rgba[:, :, 3] = alpha[y0:y1, x0:x1]
subject = Image.fromarray(rgba)

# Pixel LED treatment: preserve the entire cutout and its natural colours,
# with a restrained neo-green luminance tint and crisp square LED cells.
subject.thumbnail((330, 350), Image.Resampling.LANCZOS)
target_w = 108
target_h = max(1, round(subject.height * target_w / subject.width))
small = subject.resize((target_w, target_h), Image.Resampling.LANCZOS)
arr = np.asarray(small).astype(np.float32)
rgb = arr[:, :, :3]
a = arr[:, :, 3] / 255.0
lum = (0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]) / 255.0
# Four luminous green phosphor levels, retaining shadow and highlight structure.
levels = np.clip(np.round(lum * 4), 0, 4)
palette = np.array([[5, 8, 4], [29, 45, 15], [65, 93, 26], [133, 190, 48], [205, 255, 104]], dtype=np.uint8)
led_rgb = palette[levels.astype(np.uint8)]
cell, gap = 3, 1
pw, ph = target_w * (cell + gap), target_h * (cell + gap)
led = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
draw = ImageDraw.Draw(led)
for yy in range(target_h):
    for xx in range(target_w):
        opacity = int(a[yy, xx] * 255)
        if opacity < 24:
            continue
        col = tuple(int(v) for v in led_rgb[yy, xx]) + (opacity,)
        px, py = xx * (cell + gap), yy * (cell + gap)
        draw.rectangle((px, py, px + cell - 1, py + cell - 1), fill=col)
# Enlarge without smoothing: every LED remains a distinct square.
led = led.resize((pw * 2, ph * 2), Image.Resampling.NEAREST)

W, H = 960, 390
portrait_x, portrait_y = 42, (H - led.height) // 2
if portrait_x + led.width > 420:
    scale = 370 / led.width
    led = led.resize((370, int(led.height * scale)), Image.Resampling.NEAREST)
    portrait_y = (H - led.height) // 2
frames = []
rng = random.Random(139705158)
# Sparse drifting pixels around the cutout, never scattered over the face.
particles = []
for i in range(27):
    particles.append((rng.uniform(18, 430), rng.uniform(28, H-28),
                      rng.uniform(0, math.tau), rng.choice([2, 3, 4, 5]),
                      rng.uniform(2.0, 5.0)))
try:
    title_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 72)
    label_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15)
    small_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 12)
except OSError:
    title_font = label_font = small_font = ImageFont.load_default()

for frame_no in range(24):
    canvas = Image.new("RGBA", (W, H), (5, 7, 6, 255))
    # A faint halo behind the isolated silhouette; no rectangle, border or grid.
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    glow_mask = led.getchannel("A").resize((led.width, led.height))
    halo = Image.new("RGBA", led.size, (183, 255, 60, 0))
    halo.putalpha(glow_mask.point(lambda p: int(p * 0.18)))
    halo = halo.filter(ImageFilter.GaussianBlur(22))
    canvas.alpha_composite(halo, (portrait_x, portrait_y))
    canvas.alpha_composite(led, (portrait_x, portrait_y))
    d = ImageDraw.Draw(canvas)
    t = frame_no / 24 * math.tau
    for i, (px, py, phase, size, speed) in enumerate(particles):
        wave = (math.sin(t * (0.75 + (i % 4) * 0.16) + phase) + 1) / 2
        x = int(px + math.sin(t + phase) * speed * 2.2)
        y = int(py + math.cos(t * 0.8 + phase) * speed * 1.8)
        if 8 < x < 430 and 8 < y < H - 8 and wave > 0.18:
            s = max(2, int(size * (0.65 + wave * 0.4)))
            d.rectangle((x, y, x+s, y+s), fill=(183, 255, 60, int(30 + wave*180)))
    d.text((445, 73), "// VANSH.BUILD", font=small_font, fill=(183, 255, 60, 255))
    d.text((435, 116), "VANSH", font=title_font, fill=(183, 255, 60, 255),
           stroke_width=1, stroke_fill=(183, 255, 60, 130))
    d.text((450, 213), "MCA STUDENT / SOFTWARE BUILDER", font=label_font, fill=(235, 245, 220, 255))
    d.text((450, 247), "CREATOR · EDITOR · DEVELOPER IN PROGRESS", font=small_font, fill=(157, 171, 143, 255))
    d.text((450, 274), "PUNE, INDIA / @VANSHNT", font=small_font, fill=(112, 128, 98, 255))
    d.line((450, 311, 900, 311), fill=(49, 73, 27, 255), width=2)
    sweep = 35 + int((frame_no / 23) * 415)
    d.line((450, 311, min(900, sweep + 450), 311), fill=(183, 255, 60, 255), width=2)
    d.text((450, 337), "BUILDING THINGS THAT FEEL GOOD TO USE", font=small_font, fill=(183, 255, 60, 255))
    frames.append(canvas.convert("P", palette=Image.Palette.ADAPTIVE, colors=128))

frames[0].save(OUT / "hero.gif", save_all=True, append_images=frames[1:],
               duration=110, loop=0, optimize=False, disposal=2)
print(f"Generated LED portrait from current GitHub avatar: {URL}")
