import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

CAND_DIR = r"C:\Users\tianh\.gemini\antigravity\scratch\thanos-rocket-pet\model-studio\candidates"
CHIBI_DIR = os.path.join(CAND_DIR, "chibi")
OUT_DIR = r"C:\Users\tianh\.gemini\antigravity\scratch\thanos-rocket-pet\public\assets\pets"
os.makedirs(OUT_DIR, exist_ok=True)


def remove_checkerboard_or_white(im: Image.Image, sat_max=22, lum_min=192) -> Image.Image:
    """Cleanly strip white or gray/white checkerboard preview backgrounds via border flood-fill.
    Interior features (like Thanos's teeth/eyes or Rocket's white muzzle) are fully enclosed and protected."""
    arr = np.array(im.convert("RGBA"), dtype=np.int16)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3]
    cmax = rgb.max(axis=2)
    cmin = rgb.min(axis=2)
    sat = cmax - cmin
    lum = rgb.mean(axis=2)

    is_bg = (arr[:, :, 3] < 24) | ((sat <= sat_max) & (lum >= lum_min))

    visited = np.zeros((h, w), dtype=bool)
    stack = []
    for x in range(w):
        if is_bg[0, x]:
            stack.append((0, x))
        if is_bg[h - 1, x]:
            stack.append((h - 1, x))
    for y in range(h):
        if is_bg[y, 0]:
            stack.append((y, 0))
        if is_bg[y, w - 1]:
            stack.append((y, w - 1))

    while stack:
        y, x = stack.pop()
        if visited[y, x]:
            continue
        visited[y, x] = True
        arr[y, x, 3] = 0
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg[ny, nx]:
                stack.append((ny, nx))

    # 1px soft halo cleanup along newly transparent edge
    alpha = arr[:, :, 3]
    bg_mask = visited
    for _ in range(1):
        # dilate visited by 1px manually using shifts
        near_bg = np.zeros_like(bg_mask)
        near_bg[1:, :] |= bg_mask[:-1, :]
        near_bg[:-1, :] |= bg_mask[1:, :]
        near_bg[:, 1:] |= bg_mask[:, :-1]
        near_bg[:, :-1] |= bg_mask[:, 1:]
        fringe = near_bg & (~bg_mask) & (sat <= 34) & (lum >= 180)
        arr[fringe, 3] = (arr[fringe, 3] * 0.25).astype(np.int16)

    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def crop_to_content(im: Image.Image, alpha_thresh=24) -> Image.Image:
    arr = np.array(im.convert("RGBA"))
    ys, xs = np.where(arr[:, :, 3] > alpha_thresh)
    if len(xs) == 0:
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def polish_chibi(im: Image.Image, sat=1.10, contrast=1.06) -> Image.Image:
    r, g, b, a = im.convert("RGBA").split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = ImageEnhance.Color(rgb).enhance(sat)
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    rgb = ImageEnhance.Sharpness(rgb).enhance(1.12)
    return Image.merge("RGBA", (*rgb.split(), a))


def fit_canvas(im: Image.Image, size=512, height_ratio=0.86, bottom_pad=18, flip_x=False, rotate_deg=0.0, offset=(0, 0)) -> Image.Image:
    im = crop_to_content(im)
    if flip_x:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if abs(rotate_deg) > 0.01:
        im = im.rotate(rotate_deg, resample=Image.Resampling.BICUBIC, expand=True)
        im = crop_to_content(im)
    target_h = int(size * height_ratio)
    target_w = int(size * 0.90)
    scale = min(target_w / im.width, target_h / im.height)
    nw = max(1, int(im.width * scale))
    nh = max(1, int(im.height * scale))
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = (size - nw) // 2 + offset[0]
    py = size - bottom_pad - nh + offset[1]
    canvas.alpha_composite(resized, (px, py))
    return canvas


def draw_snap_burst(base: Image.Image, cx, cy, r_outer=96, r_inner=18) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for rad, alpha, col in [
        (r_outer * 1.18, 52, (192, 132, 252)),
        (r_outer * 0.85, 85, (250, 204, 21)),
        (r_outer * 0.45, 165, (255, 252, 220)),
    ]:
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(*col, alpha))
    pts = []
    rays = 8
    for i in range(rays * 2):
        ang = (i * math.pi) / rays - math.pi / 2
        rad = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, fill=(255, 245, 160, 238))
    d.ellipse([cx - r_outer * 0.86, cy - r_outer * 0.86, cx + r_outer * 0.86, cy + r_outer * 0.86],
              outline=(254, 240, 138, 225), width=5)
    d.ellipse([cx - r_outer * 0.65, cy - r_outer * 0.3, cx + r_outer * 0.65, cy + r_outer * 0.3],
              outline=(192, 132, 252, 220), width=4)
    overlay = overlay.filter(ImageFilter.GaussianBlur(0.8))
    return Image.alpha_composite(base, overlay)


def draw_rainbow_aura(base: Image.Image, cx, cy) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    colors = [
        (192, 77, 255),
        (59, 130, 246),
        (239, 68, 68),
        (249, 115, 22),
        (253, 224, 71),
        (34, 197, 94),
    ]
    for i, col in enumerate(colors):
        ang = i * (2 * math.pi / 6) - math.pi / 3
        px = cx + math.cos(ang) * 52
        py = cy + math.sin(ang) * 44
        r = 14 if i == 4 else 10
        d.ellipse([px - r, py - r, px + r, py + r], fill=(*col, 145))
        d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=(255, 255, 255, 235))
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.8))
    return Image.alpha_composite(base, overlay)


def draw_glare_mood(base: Image.Image) -> Image.Image:
    arr = np.array(base.convert("RGBA"), dtype=np.float32)
    m = arr[:, :, 3] > 20
    arr[m, 0] = np.clip(arr[m, 0] * 0.78 + 20, 0, 255)
    arr[m, 1] = np.clip(arr[m, 1] * 0.58, 0, 255)
    arr[m, 2] = np.clip(arr[m, 2] * 0.90 + 30, 0, 255)
    out = Image.fromarray(arr.astype(np.uint8), "RGBA")

    aura = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(aura)
    d.ellipse([85, 50, 427, 468], fill=(92, 24, 145, 95))
    aura = aura.filter(ImageFilter.GaussianBlur(24))
    out = Image.alpha_composite(aura, out)

    # Cute angry comic vein mark on forehead upper-right!
    vd = ImageDraw.Draw(out)
    vx, vy = 352, 118
    for dx, dy in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
        vd.arc(
            [vx + dx * 6 - 10, vy + dy * 6 - 10, vx + dx * 6 + 10, vy + dy * 6 + 10],
            start=0,
            end=360,
            fill=(0, 0, 0, 0),
        )
    # 4 curved cross marks for classic anime anger vein 💢
    vd.line([(vx - 14, vy - 4), (vx - 4, vy - 4), (vx - 4, vy - 14)], fill=(239, 68, 68, 250), width=5)
    vd.line([(vx + 14, vy - 4), (vx + 4, vy - 4), (vx + 4, vy - 14)], fill=(239, 68, 68, 250), width=5)
    vd.line([(vx - 14, vy + 4), (vx - 4, vy + 4), (vx - 4, vy + 14)], fill=(239, 68, 68, 250), width=5)
    vd.line([(vx + 14, vy + 4), (vx + 4, vy + 4), (vx + 4, vy + 14)], fill=(239, 68, 68, 250), width=5)
    return out


def draw_motion_lines(base: Image.Image, color=(255, 232, 130, 235)) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.arc([28, 120, 108, 265], start=115, end=245, fill=color, width=6)
    d.arc([10, 140, 86, 245], start=120, end=240, fill=(*color[:3], 175), width=4)
    d.arc([404, 120, 484, 265], start=-65, end=65, fill=color, width=6)
    d.arc([426, 140, 502, 245], start=-60, end=60, fill=(*color[:3], 175), width=4)
    return Image.alpha_composite(base, overlay)


def draw_slash_arc(base: Image.Image) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.arc([28, 42, 484, 456], start=200, end=350, fill=(192, 132, 252, 185), width=30)
    d.arc([40, 54, 472, 444], start=206, end=344, fill=(250, 204, 21, 230), width=16)
    d.arc([50, 64, 462, 434], start=212, end=338, fill=(255, 255, 240, 245), width=7)
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.2))
    return Image.alpha_composite(base, overlay)


def draw_sparkle_stars(base: Image.Image, pts) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for (cx, cy, r, col) in pts:
        star = []
        for i in range(8):
            a = i * math.pi / 4
            rad = r if i % 2 == 0 else r * 0.28
            star.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad))
        d.polygon(star, fill=col)
    return Image.alpha_composite(base, overlay)


def draw_dust_variant(base: Image.Image) -> Image.Image:
    arr = np.array(base.convert("RGBA"), dtype=np.float32)
    h, w, _ = arr.shape
    gray = 0.3 * arr[:, :, 0] + 0.59 * arr[:, :, 1] + 0.11 * arr[:, :, 2]
    for c in range(3):
        arr[:, :, c] = arr[:, :, c] * 0.35 + gray * 0.65
    xs = np.linspace(0, 1, w)[None, :]
    fade = np.clip(1.0 - (xs - 0.32) * 1.15, 0.25, 0.88)
    arr[:, :, 3] = arr[:, :, 3] * fade
    out = Image.fromarray(arr.astype(np.uint8), "RGBA")

    rng = np.random.default_rng(7)
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    cols = [(161, 161, 170), (212, 212, 216), (113, 113, 122), (196, 181, 253), (253, 230, 138)]
    for i in range(90):
        px = int(rng.uniform(210, 488))
        py = int(rng.uniform(48, 460))
        s = int(rng.uniform(6, 17))
        col = cols[i % len(cols)]
        d.rectangle([px, py, px + s, py + s], fill=(*col, int(rng.uniform(120, 235))))
    return Image.alpha_composite(out, overlay)


def draw_muzzle_blast(base: Image.Image) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    cx, cy = 104, 354
    for rad, alpha, col in [
        (60, 68, (14, 165, 233)),
        (38, 130, (56, 189, 248)),
        (20, 230, (224, 242, 254)),
    ]:
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(*col, alpha))
    d.polygon([(cx + 10, cy - 12), (cx - 66, cy - 26), (cx + 10, cy + 14)], fill=(125, 211, 252, 230))
    d.ellipse([cx - 8, cy - 22, cx + 16, cy + 22], outline=(240, 249, 255, 240), width=4)
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.0))
    return Image.alpha_composite(base, overlay)


def draw_sweat_drop(base: Image.Image, cx, cy) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.polygon([(cx, cy - 20), (cx - 10, cy + 6), (cx + 10, cy + 6)], fill=(96, 165, 250, 245))
    d.ellipse([cx - 10, cy - 2, cx + 10, cy + 18], fill=(96, 165, 250, 245))
    d.ellipse([cx - 5, cy + 1, cx - 1, cy + 8], fill=(224, 242, 254, 245))
    return Image.alpha_composite(base, overlay)


# === LOAD MATCHING CHIBI / FUNKO POP Q-VERSION SOURCE FIGURES ===
# 1. Funko Pop Infinity War Thanos (Q-version 3D vinyl figurine!)
thanos_funko_raw = Image.open(os.path.join(CHIBI_DIR, "ct_00.png")).convert("RGBA")
thanos_funko = polish_chibi(remove_checkerboard_or_white(thanos_funko_raw))

# 2. Cute cartoon waving Thanos (bonus fun pose!)
thanos_wave_raw = Image.open(os.path.join(CHIBI_DIR, "ct_01.png")).convert("RGBA")
thanos_wave = polish_chibi(remove_checkerboard_or_white(thanos_wave_raw))

# 3. Matching Funko Pop Rocket Raccoon! (Crop right half of r2_03.png where the loose figurine stands!)
rocket_pair = Image.open(os.path.join(CAND_DIR, "r2_03.png")).convert("RGBA")
rw, rh = rocket_pair.size
rocket_funko_raw = rocket_pair.crop((int(rw * 0.56), 0, rw, rh))
rocket_funko = polish_chibi(remove_checkerboard_or_white(rocket_funko_raw))

# 4. Also prep cute chibi cartoon Rocket (r_00.png full-body grinning!)
r_cute_raw = Image.open(os.path.join(CAND_DIR, "r_00.png")).convert("RGBA")
# Mask out yellow "LADIES~" speech bubble on top-left of r_00.png cleanly
r_cute_arr = np.array(r_cute_raw)
r_cute_arr[:int(r_cute_arr.shape[0] * 0.44), :int(r_cute_arr.shape[1] * 0.41), 3] = 0
r_cute = polish_chibi(Image.fromarray(r_cute_arr, "RGBA"))

# === GENERATE ALL 13 MATCHING Q-VERSION FUNKO POP SPRITES ===
# Thanos (6 Q-version actions!)
t_idle = fit_canvas(thanos_funko, height_ratio=0.88, bottom_pad=14)
t_idle.save(os.path.join(OUT_DIR, "thanos-idle.png"))

t_drag = draw_sweat_drop(
    draw_motion_lines(fit_canvas(thanos_funko, height_ratio=0.84, bottom_pad=32, rotate_deg=-8)),
    152,
    138,
)
t_drag.save(os.path.join(OUT_DIR, "thanos-drag.png"))

# Snap uses raised gauntlet on right side of Funko Thanos with radiant star burst!
t_snap = draw_snap_burst(fit_canvas(thanos_funko, height_ratio=0.88, bottom_pad=14), 372, 248, r_outer=96, r_inner=18)
t_snap.save(os.path.join(OUT_DIR, "thanos-snap.png"))

t_glare = draw_glare_mood(fit_canvas(thanos_funko, height_ratio=0.88, bottom_pad=14))
t_glare.save(os.path.join(OUT_DIR, "thanos-glare.png"))

t_flex = draw_rainbow_aura(fit_canvas(thanos_wave, height_ratio=0.86, bottom_pad=16), 378, 224)
t_flex.save(os.path.join(OUT_DIR, "thanos-flex.png"))

t_slash = draw_slash_arc(fit_canvas(thanos_funko, height_ratio=0.86, bottom_pad=14, rotate_deg=7))
t_slash.save(os.path.join(OUT_DIR, "thanos-slash.png"))

# Rocket (7 matching Q-version Funko Pop actions!)
r_idle = fit_canvas(rocket_funko, height_ratio=0.86, bottom_pad=16)
r_idle.save(os.path.join(OUT_DIR, "rocket-idle.png"))

r_drag = draw_sweat_drop(
    draw_motion_lines(fit_canvas(rocket_funko, height_ratio=0.82, bottom_pad=46, rotate_deg=15), color=(253, 186, 116, 235)),
    375,
    120,
)
r_drag.save(os.path.join(OUT_DIR, "rocket-drag.png"))

r_steal = draw_sparkle_stars(
    fit_canvas(rocket_funko, height_ratio=0.82, bottom_pad=16, rotate_deg=-13, offset=(-14, 0)),
    [(105, 190, 22, (253, 224, 71, 240)), (150, 145, 14, (255, 255, 255, 225))],
)
r_steal.save(os.path.join(OUT_DIR, "rocket-steal.png"))

r_dust = draw_dust_variant(fit_canvas(rocket_funko, height_ratio=0.84, bottom_pad=22, rotate_deg=-10))
r_dust.save(os.path.join(OUT_DIR, "rocket-dust.png"))

r_laugh = draw_sparkle_stars(
    fit_canvas(r_cute, height_ratio=0.86, bottom_pad=16, flip_x=True, rotate_deg=4),
    [(372, 118, 22, (253, 224, 71, 240)), (418, 160, 14, (251, 146, 60, 230)), (112, 130, 16, (125, 211, 252, 230))],
)
r_laugh.save(os.path.join(OUT_DIR, "rocket-laugh.png"))

r_salute = draw_sparkle_stars(
    fit_canvas(rocket_funko, height_ratio=0.88, bottom_pad=16, rotate_deg=-4),
    [(142, 118, 22, (254, 240, 138, 245)), (382, 140, 18, (255, 255, 255, 235))],
)
r_salute.save(os.path.join(OUT_DIR, "rocket-salute.png"))

r_shoot = draw_muzzle_blast(fit_canvas(rocket_funko, height_ratio=0.86, bottom_pad=16, rotate_deg=4, offset=(22, 0)))
r_shoot.save(os.path.join(OUT_DIR, "rocket-shoot.png"))

# === BUILD VISUAL PREVIEW POSTER (including true 2.35:1 side-by-side size check!) ===
names_t = ["thanos-idle.png", "thanos-drag.png", "thanos-snap.png", "thanos-glare.png", "thanos-flex.png", "thanos-slash.png"]
names_r = ["rocket-idle.png", "rocket-drag.png", "rocket-steal.png", "rocket-dust.png", "rocket-laugh.png", "rocket-salute.png", "rocket-shoot.png"]

cell = 230
cols = 7
sheet = Image.new("RGBA", (cols * cell, 2 * cell + 40), (30, 26, 40, 255))
d = ImageDraw.Draw(sheet)
for i, fn in enumerate(names_t):
    im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
    im.thumbnail((cell - 16, cell - 26), Image.Resampling.LANCZOS)
    x0, y0 = i * cell, 20
    d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(48, 42, 62, 255), outline=(170, 132, 64, 255))
    sheet.alpha_composite(im, (x0 + (cell - im.width) // 2, y0 + cell - 22 - im.height))
    d.text((x0 + 10, y0 + cell - 20), fn, fill=(253, 224, 71, 255))

# Add side-by-side pairing preview in top-right slot!
x0, y0 = 6 * cell, 20
d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(48, 42, 62, 255), outline=(250, 204, 21, 255))
pt = Image.open(os.path.join(OUT_DIR, "thanos-idle.png")).convert("RGBA").resize((145, 145), Image.Resampling.LANCZOS)
pr = Image.open(os.path.join(OUT_DIR, "rocket-idle.png")).convert("RGBA").resize((76, 76), Image.Resampling.LANCZOS)
sheet.alpha_composite(pt, (x0 + 14, y0 + cell - 26 - 145))
sheet.alpha_composite(pr, (x0 + 136, y0 + cell - 30 - 76))
d.text((x0 + 14, y0 + cell - 20), "PAIR PREVIEW (SIZE)", fill=(167, 243, 208, 255))

for i, fn in enumerate(names_r):
    im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
    im.thumbnail((cell - 16, cell - 26), Image.Resampling.LANCZOS)
    x0, y0 = i * cell, cell + 24
    d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(48, 42, 62, 255), outline=(170, 132, 64, 255))
    sheet.alpha_composite(im, (x0 + (cell - im.width) // 2, y0 + cell - 22 - im.height))
    d.text((x0 + 10, y0 + cell - 20), fn, fill=(253, 186, 116, 255))

preview = os.path.join(CHIBI_DIR, "chibi_final_preview.png")
sheet.save(preview)
print("SAVED:", preview)
