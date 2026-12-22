import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from rembg import remove, new_session

NENDO_DIR = r"C:\Users\tianh\.gemini\antigravity\scratch\thanos-rocket-pet\model-studio\candidates\nendoroid"
OUT_DIR = r"C:\Users\tianh\.gemini\antigravity\scratch\thanos-rocket-pet\public\assets\pets"
os.makedirs(OUT_DIR, exist_ok=True)

SESSION = new_session("u2net")


def ai_cutout(im: Image.Image) -> Image.Image:
    return remove(im.convert("RGBA"), session=SESSION, alpha_matting=False)


def floodfill_bg(im: Image.Image, target_mode: str = "white", tol: float = 34.0) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.float32)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3]
    if target_mode == "white":
        dist = np.sqrt(np.sum((rgb - np.array([255.0, 255.0, 255.0])) ** 2, axis=2))
        is_bg = dist < tol
    else:
        dist = np.sqrt(np.sum(rgb ** 2, axis=2))
        is_bg = dist < tol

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

    near_bg = np.zeros_like(visited)
    near_bg[1:, :] |= visited[:-1, :]
    near_bg[:-1, :] |= visited[1:, :]
    near_bg[:, 1:] |= visited[:, :-1]
    near_bg[:, :-1] |= visited[:, 1:]
    lum = rgb.mean(axis=2)
    if target_mode == "black":
        arr[near_bg & (~visited) & (lum < 38), 3] *= 0.35
    else:
        arr[near_bg & (~visited) & (lum > 225), 3] *= 0.35
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def crop_stand_bottom(im: Image.Image, keep_top_ratio: float) -> Image.Image:
    w, h = im.size
    return im.crop((0, 0, w, int(h * keep_top_ratio)))


def remove_clear_acrylic(im: Image.Image, y_start_ratio: float = 0.80) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.int16)
    h, w, _ = arr.shape
    y0 = int(h * y_start_ratio)
    sub = arr[y0:, :, :]
    rgb = sub[:, :, :3]
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    lum = rgb.mean(axis=2)
    stand_mask = (sat < 22) & (lum > 88)
    sub[stand_mask, 3] = 0
    arr[y0:, :, :] = sub
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def crop_to_content(im: Image.Image, alpha_thresh: int = 24) -> Image.Image:
    arr = np.array(im.convert("RGBA"))
    ys, xs = np.where(arr[:, :, 3] > alpha_thresh)
    if len(xs) == 0:
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def polish(im: Image.Image, sat=1.08, contrast=1.06) -> Image.Image:
    r, g, b, a = im.convert("RGBA").split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = ImageEnhance.Color(rgb).enhance(sat)
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    rgb = ImageEnhance.Sharpness(rgb).enhance(1.12)
    return Image.merge("RGBA", (*rgb.split(), a))


def fit_canvas(im: Image.Image, size=512, height_ratio=0.88, bottom_pad=14, flip_x=False, rotate_deg=0.0, offset=(0, 0)) -> Image.Image:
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


def draw_snap_burst(base: Image.Image, cx, cy, r_outer=92, r_inner=17) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for rad, alpha, col in [
        (r_outer * 1.15, 50, (192, 132, 252)),
        (r_outer * 0.82, 82, (250, 204, 21)),
        (r_outer * 0.44, 165, (255, 250, 215)),
    ]:
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(*col, alpha))
    pts = []
    for i in range(16):
        ang = (i * math.pi) / 8 - math.pi / 2
        rad = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, fill=(255, 245, 160, 238))
    d.ellipse([cx - r_outer * 0.84, cy - r_outer * 0.84, cx + r_outer * 0.84, cy + r_outer * 0.84],
              outline=(254, 240, 138, 225), width=5)
    d.ellipse([cx - r_outer * 0.62, cy - r_outer * 0.28, cx + r_outer * 0.62, cy + r_outer * 0.28],
              outline=(192, 132, 252, 220), width=4)
    overlay = overlay.filter(ImageFilter.GaussianBlur(0.8))
    return Image.alpha_composite(base, overlay)


def draw_rainbow_aura(base: Image.Image, cx, cy) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    colors = [(192, 77, 255), (59, 130, 246), (239, 68, 68), (249, 115, 22), (253, 224, 71), (34, 197, 94)]
    for i, col in enumerate(colors):
        ang = i * (2 * math.pi / 6) - math.pi / 3
        px = cx + math.cos(ang) * 50
        py = cy + math.sin(ang) * 44
        r = 14 if i == 4 else 10
        d.ellipse([px - r, py - r, px + r, py + r], fill=(*col, 145))
        d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=(255, 255, 255, 235))
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.8))
    return Image.alpha_composite(base, overlay)


def draw_glare_mood(base: Image.Image) -> Image.Image:
    arr = np.array(base.convert("RGBA"), dtype=np.float32)
    m = arr[:, :, 3] > 20
    arr[m, 0] = np.clip(arr[m, 0] * 0.80 + 18, 0, 255)
    arr[m, 1] = np.clip(arr[m, 1] * 0.62, 0, 255)
    arr[m, 2] = np.clip(arr[m, 2] * 0.90 + 28, 0, 255)
    out = Image.fromarray(arr.astype(np.uint8), "RGBA")

    aura = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(aura)
    d.ellipse([80, 50, 432, 470], fill=(92, 24, 145, 95))
    aura = aura.filter(ImageFilter.GaussianBlur(24))
    out = Image.alpha_composite(aura, out)

    vd = ImageDraw.Draw(out)
    vx, vy = 326, 152
    vd.line([(vx - 14, vy - 4), (vx - 4, vy - 4), (vx - 4, vy - 14)], fill=(239, 68, 68, 250), width=5)
    vd.line([(vx + 14, vy - 4), (vx + 4, vy - 4), (vx + 4, vy - 14)], fill=(239, 68, 68, 250), width=5)
    vd.line([(vx - 14, vy + 4), (vx - 4, vy + 4), (vx - 4, vy + 14)], fill=(239, 68, 68, 250), width=5)
    vd.line([(vx + 14, vy + 4), (vx + 4, vy + 4), (vx + 4, vy + 14)], fill=(239, 68, 68, 250), width=5)
    return out


def draw_motion_lines(base: Image.Image, color=(255, 232, 130, 235)) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.arc([24, 120, 102, 265], start=115, end=245, fill=color, width=6)
    d.arc([8, 140, 82, 245], start=120, end=240, fill=(*color[:3], 175), width=4)
    d.arc([410, 120, 488, 265], start=-65, end=65, fill=color, width=6)
    d.arc([430, 140, 504, 245], start=-60, end=60, fill=(*color[:3], 175), width=4)
    return Image.alpha_composite(base, overlay)


def draw_sweat_drop(base: Image.Image, cx, cy) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.polygon([(cx, cy - 20), (cx - 10, cy + 6), (cx + 10, cy + 6)], fill=(96, 165, 250, 245))
    d.ellipse([cx - 10, cy - 2, cx + 10, cy + 18], fill=(96, 165, 250, 245))
    d.ellipse([cx - 5, cy + 1, cx - 1, cy + 8], fill=(224, 242, 254, 245))
    return Image.alpha_composite(base, overlay)


def draw_slash_arc(base: Image.Image) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # Positioned tight over Thanos's charging double-bladed sword swing
    d.arc([16, 122, 466, 486], start=188, end=330, fill=(192, 132, 252, 185), width=26)
    d.arc([28, 134, 454, 474], start=194, end=324, fill=(250, 204, 21, 232), width=14)
    d.arc([38, 144, 444, 464], start=200, end=318, fill=(255, 255, 240, 245), width=6)
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.1))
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

    rng = np.random.default_rng(11)
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    cols = [(161, 161, 170), (212, 212, 216), (113, 113, 122), (196, 181, 253), (253, 230, 138)]
    for i in range(95):
        px = int(rng.uniform(210, 488))
        py = int(rng.uniform(44, 462))
        s = int(rng.uniform(6, 17))
        col = cols[i % len(cols)]
        d.rectangle([px, py, px + s, py + s], fill=(*col, int(rng.uniform(120, 235))))
    return Image.alpha_composite(out, overlay)


def load_img(name):
    return Image.open(os.path.join(NENDO_DIR, name)).convert("RGBA")


print("Processing Thanos Nendoroid #1247...")
nt_idle = polish(floodfill_bg(load_img("nt_00.jpg"), "white", tol=36))
nt_drag = polish(remove_clear_acrylic(floodfill_bg(crop_stand_bottom(load_img("nt_02.jpg"), 0.89), "black", tol=32), 0.82))
nt_gaunt = polish(remove_clear_acrylic(floodfill_bg(crop_stand_bottom(load_img("nt_03.jpg"), 0.90), "black", tol=32), 0.82))
nt_glare_src = polish(remove_clear_acrylic(floodfill_bg(crop_stand_bottom(load_img("nt_01.jpg"), 0.90), "black", tol=32), 0.82))
nt_slash_src = polish(remove_clear_acrylic(floodfill_bg(crop_stand_bottom(load_img("nt_05.jpg"), 0.90), "black", tol=32), 0.82))

print("Processing Rocket Nendoroid #1764 (AI cutout for slate-blue backgrounds)...")
nr_idle = polish(floodfill_bg(load_img("nr_00.jpg"), "white", tol=38))
nr_drag_src = polish(ai_cutout(crop_stand_bottom(load_img("nr_04.jpg"), 0.84)))

nr_06 = load_img("nr_06.jpg")
nr_06_crop = nr_06.crop((int(nr_06.width * 0.34), 0, nr_06.width, int(nr_06.height * 0.88)))
nr_steal_src = polish(ai_cutout(nr_06_crop))

nr_05 = load_img("nr_05.jpg")
nr_05_crop = nr_05.crop((0, 0, int(nr_05.width * 0.67), int(nr_05.height * 0.92)))
nr_laugh_src = polish(ai_cutout(nr_05_crop))

nr_salute_src = polish(ai_cutout(crop_stand_bottom(load_img("nr_02.jpg"), 0.86)))
nr_shoot_src = polish(ai_cutout(crop_stand_bottom(load_img("nr_03.jpg"), 0.86)))

# === SAVE ALL 13 NENDOROID SPRITES ===
fit_canvas(nt_idle, height_ratio=0.88, bottom_pad=14).save(os.path.join(OUT_DIR, "thanos-idle.png"))

draw_sweat_drop(
    draw_motion_lines(fit_canvas(nt_drag, height_ratio=0.84, bottom_pad=30, rotate_deg=-6)),
    158, 128,
).save(os.path.join(OUT_DIR, "thanos-drag.png"))

draw_snap_burst(
    fit_canvas(nt_gaunt, height_ratio=0.88, bottom_pad=14),
    126, 200, r_outer=92, r_inner=17,
).save(os.path.join(OUT_DIR, "thanos-snap.png"))

draw_glare_mood(
    fit_canvas(nt_glare_src, height_ratio=0.88, bottom_pad=14),
).save(os.path.join(OUT_DIR, "thanos-glare.png"))

draw_rainbow_aura(
    fit_canvas(nt_gaunt, height_ratio=0.88, bottom_pad=14),
    124, 208,
).save(os.path.join(OUT_DIR, "thanos-flex.png"))

draw_slash_arc(
    fit_canvas(nt_slash_src, height_ratio=0.86, bottom_pad=14, rotate_deg=-3),
).save(os.path.join(OUT_DIR, "thanos-slash.png"))

fit_canvas(nr_idle, height_ratio=0.88, bottom_pad=14).save(os.path.join(OUT_DIR, "rocket-idle.png"))

draw_sweat_drop(
    draw_motion_lines(fit_canvas(nr_drag_src, height_ratio=0.82, bottom_pad=42, rotate_deg=11), color=(253, 186, 116, 235)),
    378, 118,
).save(os.path.join(OUT_DIR, "rocket-drag.png"))

draw_sparkle_stars(
    fit_canvas(nr_steal_src, height_ratio=0.86, bottom_pad=18),
    [(108, 198, 22, (253, 224, 71, 240)), (152, 148, 14, (255, 255, 255, 225))],
).save(os.path.join(OUT_DIR, "rocket-steal.png"))

draw_dust_variant(
    fit_canvas(nr_idle, height_ratio=0.86, bottom_pad=18, rotate_deg=-9),
).save(os.path.join(OUT_DIR, "rocket-dust.png"))

draw_sparkle_stars(
    fit_canvas(nr_laugh_src, height_ratio=0.88, bottom_pad=14),
    [(378, 118, 22, (253, 224, 71, 240)), (418, 158, 14, (251, 146, 60, 230)), (108, 134, 16, (125, 211, 252, 230))],
).save(os.path.join(OUT_DIR, "rocket-laugh.png"))

draw_sparkle_stars(
    fit_canvas(nr_salute_src, height_ratio=0.88, bottom_pad=14),
    [(136, 116, 22, (254, 240, 138, 245)), (386, 142, 18, (255, 255, 255, 235))],
).save(os.path.join(OUT_DIR, "rocket-salute.png"))

fit_canvas(nr_shoot_src, height_ratio=0.86, bottom_pad=20).save(os.path.join(OUT_DIR, "rocket-shoot.png"))

# === BUILD VISUAL PREVIEW POSTER ===
names_t = ["thanos-idle.png", "thanos-drag.png", "thanos-snap.png", "thanos-glare.png", "thanos-flex.png", "thanos-slash.png"]
names_r = ["rocket-idle.png", "rocket-drag.png", "rocket-steal.png", "rocket-dust.png", "rocket-laugh.png", "rocket-salute.png", "rocket-shoot.png"]

cell = 230
cols = 7
sheet = Image.new("RGBA", (cols * cell, 2 * cell + 44), (30, 26, 42, 255))
d = ImageDraw.Draw(sheet)
for i, fn in enumerate(names_t):
    im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
    im.thumbnail((cell - 16, cell - 26), Image.Resampling.LANCZOS)
    x0, y0 = i * cell, 22
    d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(48, 42, 64, 255), outline=(170, 132, 64, 255))
    sheet.alpha_composite(im, (x0 + (cell - im.width) // 2, y0 + cell - 22 - im.height))
    d.text((x0 + 10, y0 + cell - 20), fn, fill=(253, 224, 71, 255))

x0, y0 = 6 * cell, 22
d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(48, 42, 64, 255), outline=(250, 204, 21, 255))
pt = Image.open(os.path.join(OUT_DIR, "thanos-idle.png")).convert("RGBA").resize((152, 152), Image.Resampling.LANCZOS)
pr = Image.open(os.path.join(OUT_DIR, "rocket-idle.png")).convert("RGBA").resize((76, 76), Image.Resampling.LANCZOS)
sheet.alpha_composite(pt, (x0 + 6, y0 + cell - 26 - 152))
sheet.alpha_composite(pr, (x0 + 138, y0 + cell - 30 - 76))
d.text((x0 + 14, y0 + cell - 20), "PAIR PREVIEW (2:1)", fill=(167, 243, 208, 255))

for i, fn in enumerate(names_r):
    im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
    im.thumbnail((cell - 16, cell - 26), Image.Resampling.LANCZOS)
    x0, y0 = i * cell, cell + 26
    d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(48, 42, 64, 255), outline=(170, 132, 64, 255))
    sheet.alpha_composite(im, (x0 + (cell - im.width) // 2, y0 + cell - 22 - im.height))
    d.text((x0 + 10, y0 + cell - 20), fn, fill=(253, 186, 116, 255))

preview = os.path.join(NENDO_DIR, "nendoroid_final_preview.png")
sheet.save(preview)
print("SAVED_AI_CUTOUT:", preview)
