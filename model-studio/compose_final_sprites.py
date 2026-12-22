import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

CAND_DIR = r"C:\Users\tianh\.gemini\antigravity\scratch\thanos-rocket-pet\model-studio\candidates"
OUT_DIR = r"C:\Users\tianh\.gemini\antigravity\scratch\thanos-rocket-pet\public\assets\pets"
os.makedirs(OUT_DIR, exist_ok=True)


def remove_faint_bg_box(im: Image.Image, color_tol=26, alpha_thresh=18) -> Image.Image:
    """Remove solid/faint rectangular backgrounds (like t_03.png's faint gray frame) cleanly via border floodfill."""
    arr = np.array(im.convert("RGBA"), dtype=np.int16)
    h, w, _ = arr.shape
    # Sample corners
    corners = [arr[2, 2], arr[2, w - 3], arr[h - 3, 2], arr[h - 3, w - 3]]
    bg_rgb = np.median([c[:3] for c in corners], axis=0)
    corner_alpha = np.median([c[3] for c in corners])
    if corner_alpha <= alpha_thresh:
        # Already transparent; just zero out ultra-faint edge haze
        mask = arr[:, :, 3] < 12
        arr[mask, 3] = 0
        return Image.fromarray(arr.astype(np.uint8), "RGBA")

    # Flood fill from all borders where color is close to corner bg
    rgb = arr[:, :, :3]
    dist = np.sqrt(np.sum((rgb - bg_rgb) ** 2, axis=2))
    is_bg = (dist < color_tol) | (arr[:, :, 3] <= alpha_thresh)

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

    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def crop_to_content(im: Image.Image, alpha_thresh=18) -> Image.Image:
    arr = np.array(im.convert("RGBA"))
    ys, xs = np.where(arr[:, :, 3] > alpha_thresh)
    if len(xs) == 0:
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def cartoon_stylize(im: Image.Image, sat=1.18, contrast=1.10, outline=True) -> Image.Image:
    """Subtle crisp cartoon-illustration polish while keeping original Thanos likeness 100% intact."""
    rgba = im.convert("RGBA")
    r, g, b, a = rgba.split()
    rgb = Image.merge("RGB", (r, g, b))
    # Gentle edge-preserving smooth via light median/unsharp blend
    smooth = rgb.filter(ImageFilter.SMOOTH_MORE)
    blended = Image.blend(rgb, smooth, 0.25)
    blended = ImageEnhance.Color(blended).enhance(sat)
    blended = ImageEnhance.Contrast(blended).enhance(contrast)
    blended = ImageEnhance.Sharpness(blended).enhance(1.18)

    if outline:
        # Subtle crisp comic ink silhouette border
        a_arr = np.array(a)
        dilated = np.array(a.filter(ImageFilter.MaxFilter(5)))
        ring = np.clip(dilated.astype(np.int16) - a_arr.astype(np.int16), 0, 255).astype(np.uint8)
        ink_layer = Image.new("RGBA", rgba.size, (18, 12, 28, 0))
        ink_alpha = Image.fromarray((ring * 0.72).astype(np.uint8), "L")
        ink_layer.putalpha(ink_alpha)
        base = Image.merge("RGBA", (*blended.split(), a))
        return Image.alpha_composite(ink_layer, base)

    return Image.merge("RGBA", (*blended.split(), a))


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


def draw_star_burst(draw_layer: Image.Image, cx, cy, r_outer=115, r_inner=22, color=(255, 240, 140, 235), rays=8):
    overlay = Image.new("RGBA", draw_layer.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # Soft radial glow circles
    for rad, alpha, col in [
        (r_outer * 1.15, 55, (192, 132, 252)),
        (r_outer * 0.85, 85, (250, 204, 21)),
        (r_outer * 0.50, 145, (255, 250, 210)),
    ]:
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(*col, alpha))
    # Star spikes
    pts = []
    for i in range(rays * 2):
        ang = (i * math.pi) / rays - math.pi / 2
        rad = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, fill=color)
    # Energy rings
    d.ellipse([cx - r_outer * 0.82, cy - r_outer * 0.82, cx + r_outer * 0.82, cy + r_outer * 0.82],
              outline=(254, 240, 138, 220), width=5)
    d.ellipse([cx - r_outer * 0.62, cy - r_outer * 0.30, cx + r_outer * 0.62, cy + r_outer * 0.30],
              outline=(192, 132, 252, 215), width=4)
    overlay = overlay.filter(ImageFilter.GaussianBlur(0.8))
    return Image.alpha_composite(draw_layer, overlay)


def draw_slash_arc(base: Image.Image) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # Sweeping golden-violet crescent blade arc across top/front
    d.arc([36, 40, 480, 440], start=195, end=345, fill=(192, 132, 252, 180), width=28)
    d.arc([48, 52, 468, 428], start=200, end=340, fill=(250, 204, 21, 225), width=16)
    d.arc([56, 60, 460, 420], start=208, end=334, fill=(255, 255, 235, 245), width=7)
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.2))
    return Image.alpha_composite(base, overlay)


def add_glowing_eyes_and_glare(base: Image.Image) -> Image.Image:
    """Dark ominous mood for 「灭建国 -> 扎啤吧」 glare pose."""
    arr = np.array(base.convert("RGBA"), dtype=np.float32)
    mask = arr[:, :, 3] > 20
    # Darken & tint violet ominously
    arr[mask, 0] = np.clip(arr[mask, 0] * 0.78 + 18, 0, 255)
    arr[mask, 1] = np.clip(arr[mask, 1] * 0.62, 0, 255)
    arr[mask, 2] = np.clip(arr[mask, 2] * 0.90 + 28, 0, 255)
    out = Image.fromarray(arr.astype(np.uint8), "RGBA")

    # Menacing purple aura ring behind character
    aura = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(aura)
    d.ellipse([95, 55, 417, 465], fill=(88, 28, 135, 85))
    aura = aura.filter(ImageFilter.GaussianBlur(26))
    return Image.alpha_composite(aura, out)


def add_rainbow_stone_shimmer(base: Image.Image, cx, cy) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    colors = [
        (192, 77, 255, 220),
        (59, 130, 246, 220),
        (239, 68, 68, 220),
        (249, 115, 22, 220),
        (253, 224, 71, 235),
        (34, 197, 94, 220),
    ]
    for i, col in enumerate(colors):
        ang = i * (2 * math.pi / 6) - math.pi / 4
        px = cx + math.cos(ang) * 58
        py = cy + math.sin(ang) * 44
        r = 16 if i == 4 else 11
        d.ellipse([px - r, py - r, px + r, py + r], fill=(col[0], col[1], col[2], 125))
        d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=(255, 255, 255, 235))
    overlay = overlay.filter(ImageFilter.GaussianBlur(2.2))
    return Image.alpha_composite(base, overlay)


def add_motion_lines(base: Image.Image, color=(255, 238, 150, 230)) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # Comic frantic shake arcs on left and right
    d.arc([34, 110, 110, 240], start=115, end=245, fill=color, width=6)
    d.arc([16, 130, 88, 225], start=120, end=240, fill=(*color[:3], 170), width=4)
    d.arc([402, 110, 478, 240], start=-65, end=65, fill=color, width=6)
    d.arc([424, 130, 496, 225], start=-60, end=60, fill=(*color[:3], 170), width=4)
    return Image.alpha_composite(base, overlay)


def make_dust_variant(base: Image.Image) -> Image.Image:
    arr = np.array(base.convert("RGBA"), dtype=np.float32)
    h, w, _ = arr.shape
    # Desaturate + fade right side into drifting ash squares!
    gray = 0.3 * arr[:, :, 0] + 0.59 * arr[:, :, 1] + 0.11 * arr[:, :, 2]
    for c in range(3):
        arr[:, :, c] = arr[:, :, c] * 0.35 + gray * 0.65
    xs = np.linspace(0, 1, w)[None, :]
    fade = np.clip(1.0 - (xs - 0.35) * 1.15, 0.25, 0.85)
    arr[:, :, 3] = arr[:, :, 3] * fade
    out = Image.fromarray(arr.astype(np.uint8), "RGBA")

    rng = np.random.default_rng(42)
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    ash_cols = [(161, 161, 170), (212, 212, 216), (113, 113, 122), (196, 181, 253), (253, 230, 138)]
    for i in range(95):
        px = int(rng.uniform(220, 490))
        py = int(rng.uniform(40, 455))
        s = int(rng.uniform(5, 16))
        col = ash_cols[i % len(ash_cols)]
        alpha = int(rng.uniform(115, 235))
        d.rectangle([px, py, px + s, py + s], fill=(*col, alpha))
    return Image.alpha_composite(out, overlay)


def add_muzzle_blast(base: Image.Image) -> Image.Image:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # Aligned directly with the barrel tip of r_05.png pointing upper-left
    cx, cy = 78, 162
    for rad, alpha, col in [
        (68, 65, (14, 165, 233)),
        (44, 120, (56, 189, 248)),
        (22, 220, (224, 242, 254)),
    ]:
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(*col, alpha))
    d.polygon([(cx + 16, cy - 10), (cx - 72, cy - 58), (cx - 6, cy + 20)], fill=(125, 211, 252, 225))
    d.ellipse([cx - 12, cy - 32, cx + 18, cy + 32], outline=(240, 249, 255, 235), width=4)
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.0))
    return Image.alpha_composite(base, overlay)


def add_sparkle_stars(base: Image.Image, pts) -> Image.Image:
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


# Load & clean real classic/cartoon Thanos & Rocket source images
t_classic_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "t_03.png")))  # Classic stylized cartoon blue+gold Thanos!
t_iw_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "t_06.png")))       # Classic Infinity War Thanos + Gauntlet!
t_eg_sword_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "t_04.png"))) # Endgame armored Thanos + double blade!
t_eg_both_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "t_09.png")))  # Endgame armor + blade + glowing gauntlet!
r_stand_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "r2_06.png")))   # Standing classic orange Rocket w/ rifle!
r_leap_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "r2_09.png")))    # Dynamic leaping/sneaking Rocket!
r_cartoon_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "r2_00.png"))) # Stylized grinning cartoon Rocket!
r_cocky_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "r2_01.png")))   # Cocky standing Rocket!
r_game_raw = remove_faint_bg_box(Image.open(os.path.join(CAND_DIR, "r_05.png")))     # Firing giant plasma cannon!

# Apply crisp subtle cartoon stylization
t_classic = cartoon_stylize(t_classic_raw, sat=1.18, contrast=1.12, outline=True)
t_iw = cartoon_stylize(t_iw_raw, sat=1.22, contrast=1.12, outline=True)
t_eg_sword = cartoon_stylize(t_eg_sword_raw, sat=1.18, contrast=1.14, outline=True)
t_eg_both = cartoon_stylize(t_eg_both_raw, sat=1.20, contrast=1.12, outline=True)
r_stand = cartoon_stylize(r_stand_raw, sat=1.20, contrast=1.10, outline=True)
r_leap = cartoon_stylize(r_leap_raw, sat=1.20, contrast=1.10, outline=True)
r_cartoon = cartoon_stylize(r_cartoon_raw, sat=1.16, contrast=1.10, outline=True)
r_cocky = cartoon_stylize(r_cocky_raw, sat=1.18, contrast=1.10, outline=True)
r_game = cartoon_stylize(r_game_raw, sat=1.20, contrast=1.10, outline=True)

# === THANOS 6 POSES (Unmistakably Iconic Cartoonized Thanos!) ===
t_idle = fit_canvas(t_iw, height_ratio=0.88, bottom_pad=14)
t_idle.save(os.path.join(OUT_DIR, "thanos-idle.png"))

t_drag = add_motion_lines(fit_canvas(t_iw, height_ratio=0.84, bottom_pad=32, rotate_deg=-7))
t_drag.save(os.path.join(OUT_DIR, "thanos-drag.png"))

t_snap_base = fit_canvas(t_classic, height_ratio=0.88, bottom_pad=14)
# Smaller radiant burst centered cleanly right over the raised left gauntlet fingers
t_snap = draw_star_burst(t_snap_base, 366, 134, r_outer=88, r_inner=17)
t_snap.save(os.path.join(OUT_DIR, "thanos-snap.png"))

t_glare = add_glowing_eyes_and_glare(fit_canvas(t_iw, height_ratio=0.88, bottom_pad=14))
t_glare.save(os.path.join(OUT_DIR, "thanos-glare.png"))

t_flex_base = fit_canvas(t_eg_both, height_ratio=0.88, bottom_pad=14)
t_flex = add_rainbow_stone_shimmer(t_flex_base, 358, 286)
t_flex.save(os.path.join(OUT_DIR, "thanos-flex.png"))

t_slash_base = fit_canvas(t_eg_sword, height_ratio=0.86, bottom_pad=14, flip_x=False, rotate_deg=-5)
t_slash = draw_slash_arc(t_slash_base)
t_slash.save(os.path.join(OUT_DIR, "thanos-slash.png"))

# === ROCKET 7 DISTINCT POSES (Iconic Stylized Marvel Rocket Raccoon!) ===
r_idle = fit_canvas(r_stand, height_ratio=0.86, bottom_pad=16)
r_idle.save(os.path.join(OUT_DIR, "rocket-idle.png"))

r_drag = add_motion_lines(fit_canvas(r_leap, height_ratio=0.80, bottom_pad=46, flip_x=True, rotate_deg=14), color=(253, 186, 116, 235))
r_drag.save(os.path.join(OUT_DIR, "rocket-drag.png"))

r_steal_base = fit_canvas(r_leap, height_ratio=0.82, bottom_pad=18, flip_x=True, rotate_deg=6, offset=(-10, 0))
r_steal = add_sparkle_stars(r_steal_base, [(98, 200, 22, (253, 224, 71, 240)), (135, 148, 14, (255, 255, 255, 220))])
r_steal.save(os.path.join(OUT_DIR, "rocket-steal.png"))

r_dust = make_dust_variant(fit_canvas(r_stand, height_ratio=0.84, bottom_pad=22, rotate_deg=-10))
r_dust.save(os.path.join(OUT_DIR, "rocket-dust.png"))

r_laugh_base = fit_canvas(r_cartoon, height_ratio=0.84, bottom_pad=20, rotate_deg=-4)
r_laugh = add_sparkle_stars(r_laugh_base, [(376, 112, 22, (253, 224, 71, 235)), (418, 152, 14, (251, 146, 60, 225)), (118, 128, 16, (125, 211, 252, 225))])
r_laugh.save(os.path.join(OUT_DIR, "rocket-laugh.png"))

r_salute_base = fit_canvas(r_cocky, height_ratio=0.86, bottom_pad=16, flip_x=True)
r_salute = add_sparkle_stars(r_salute_base, [(150, 120, 22, (254, 240, 138, 240)), (368, 142, 18, (255, 255, 255, 230))])
r_salute.save(os.path.join(OUT_DIR, "rocket-salute.png"))

r_shoot_base = fit_canvas(r_game, height_ratio=0.82, bottom_pad=20, rotate_deg=2, offset=(16, 0))
r_shoot = add_muzzle_blast(r_shoot_base)
r_shoot.save(os.path.join(OUT_DIR, "rocket-shoot.png"))

# === BUILD VISUAL PREVIEW POSTER ===
names_t = ["thanos-idle.png", "thanos-drag.png", "thanos-snap.png", "thanos-glare.png", "thanos-flex.png", "thanos-slash.png"]
names_r = ["rocket-idle.png", "rocket-drag.png", "rocket-steal.png", "rocket-dust.png", "rocket-laugh.png", "rocket-salute.png", "rocket-shoot.png"]

cell = 230
cols = 7
sheet = Image.new("RGBA", (cols * cell, 2 * cell + 40), (26, 22, 34, 255))
d = ImageDraw.Draw(sheet)
for i, fn in enumerate(names_t):
    im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
    im.thumbnail((cell - 16, cell - 26), Image.Resampling.LANCZOS)
    x0, y0 = i * cell, 20
    d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(42, 36, 54, 255), outline=(140, 110, 56, 255))
    sheet.alpha_composite(im, (x0 + (cell - im.width) // 2, y0 + cell - 22 - im.height))
    d.text((x0 + 10, y0 + cell - 20), fn, fill=(253, 224, 71, 255))

for i, fn in enumerate(names_r):
    im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
    im.thumbnail((cell - 16, cell - 26), Image.Resampling.LANCZOS)
    x0, y0 = i * cell, cell + 24
    d.rectangle([x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4], fill=(42, 36, 54, 255), outline=(140, 110, 56, 255))
    sheet.alpha_composite(im, (x0 + (cell - im.width) // 2, y0 + cell - 22 - im.height))
    d.text((x0 + 10, y0 + cell - 20), fn, fill=(253, 186, 116, 255))

preview_path = os.path.join(CAND_DIR, "final_preview.png")
sheet.save(preview_path)
print("ALL_13_SPRITES_AND_PREVIEW_SAVED:", preview_path)
