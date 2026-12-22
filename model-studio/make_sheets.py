import glob
import os
from PIL import Image, ImageDraw

cand = r"C:\Users\tianh\.gemini\antigravity\scratch\thanos-rocket-pet\model-studio\candidates"


def make_sheet(prefix, cols, out_name):
    files = sorted(glob.glob(os.path.join(cand, f"{prefix}_*.png")))
    cell = 280
    rows = max(1, (len(files) + cols - 1) // cols)
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (36, 36, 48, 255))
    draw = ImageDraw.Draw(sheet)
    for idx, f in enumerate(files):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell, r * cell
        draw.rectangle(
            [x0 + 4, y0 + 4, x0 + cell - 4, y0 + cell - 4],
            fill=(54, 54, 70, 255),
            outline=(120, 110, 90, 255),
        )
        try:
            im = Image.open(f).convert("RGBA")
            ow, oh = im.size
            im.thumbnail((cell - 24, cell - 40), Image.Resampling.LANCZOS)
            px = x0 + (cell - im.width) // 2
            py = y0 + (cell - 22 - im.height) // 2
            sheet.alpha_composite(im, (px, py))
            label = f"{os.path.basename(f)} ({ow}x{oh})"
        except Exception:
            label = f"{os.path.basename(f)} ERR"
        draw.text((x0 + 10, y0 + cell - 22), label, fill=(255, 232, 160, 255))
    out = os.path.join(cand, out_name)
    sheet.save(out)
    print(f"Saved {out} ({len(files)} items)")


make_sheet("t", 4, "thanos_sheet.png")
make_sheet("r", 4, "rocket_sheet.png")
