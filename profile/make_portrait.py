import json
import math
import random
from pathlib import Path
from urllib.request import Request, urlopen
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "cards"
DATA = json.loads((ROOT / "data" / "github.json").read_text())
URL = DATA["profile"]["avatar"]
OUT.mkdir(parents=True, exist_ok=True)

req = Request(URL, headers={"User-Agent": "vansh-profile-readme"})
with urlopen(req, timeout=30) as response:
    source = Image.open(response).convert("RGBA")

# Remove the saturated green backdrop from the current profile photo while
# preserving the dark subject and neutral highlights.
pixels = source.load()
for y in range(source.height):
    for x in range(source.width):
        r, g, b, a = pixels[x, y]
        green_screen = g > 58 and g > r * 1.22 and g > b * 1.18 and (g - max(r, b)) > 22
        if green_screen:
            pixels[x, y] = (r, g, b, 0)

# Crop to the subject's non-transparent bounds, then create a crisp pixel-art
# treatment. No frame, grid, dot overlay, or rectangular photo panel.
alpha = source.getchannel("A")
bbox = alpha.getbbox()
if bbox:
    source = source.crop(bbox)
source.thumbnail((260, 290), Image.Resampling.LANCZOS)
pixel_w = 76
pixel_h = max(1, round(source.height * pixel_w / source.width))
small = source.resize((pixel_w, pixel_h), Image.Resampling.BOX)
small = ImageEnhance.Contrast(small).enhance(1.16)
small = ImageEnhance.Color(small).enhance(0.72)
portrait = small.resize((pixel_w * 4, pixel_h * 4), Image.Resampling.NEAREST)

W, H = 960, 390
portrait_x, portrait_y = 54, (H - portrait.height) // 2
frames = []
rng = random.Random(139705158)
particles = []
for i in range(92):
    angle = rng.random() * math.tau
    radius = rng.uniform(8, 185)
    particles.append((portrait_x + portrait.width / 2 + math.cos(angle) * radius,
                      H / 2 + math.sin(angle) * radius,
                      rng.uniform(0.0, math.tau),
                      rng.uniform(2.0, 6.5),
                      rng.uniform(2.0, 5.5)))

try:
    title_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 72)
    label_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15)
    small_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 12)
except OSError:
    title_font = label_font = small_font = ImageFont.load_default()

for frame_no in range(24):
    canvas = Image.new("RGBA", (W, H), (5, 7, 6, 255))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((portrait_x + 15, 42, portrait_x + portrait.width - 8, H - 32),
               fill=(183, 255, 60, 22))
    glow = glow.filter(ImageFilter.GaussianBlur(42))
    canvas = Image.alpha_composite(canvas, glow)
    canvas.alpha_composite(portrait, (portrait_x, portrait_y))
    d = ImageDraw.Draw(canvas)
    for i, (px, py, phase, size, speed) in enumerate(particles):
        t = frame_no / 24 * math.tau
        wave = (math.sin(t * (0.7 + (i % 5) * 0.13) + phase) + 1) / 2
        drift_x = math.sin(t + phase) * speed * 2.8
        drift_y = math.cos(t * 0.8 + phase) * speed * 2.0
        opacity = int(18 + wave * 210)
        s = max(2, int(size * (0.65 + wave * 0.55)))
        x, y = int(px + drift_x), int(py + drift_y)
        if 8 < x < 430 and 8 < y < H - 8:
            d.rectangle((x, y, x + s, y + s), fill=(183, 255, 60, opacity))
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
print(f"Generated animated hero from {URL}")
