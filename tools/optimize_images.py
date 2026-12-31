"""Nen anh goc (PNG/JPG) sang WebP cho ban web.

Chay lai moi khi sua anh goc hoac chay tools/slice_*.ps1:
    python tools/optimize_images.py        (can: pip install pillow)

Anh goc duoc giu nguyen tren may, chi file .webp duoc dua len web.
"""
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SPRITE_QUALITY = 88
UI_QUALITY = 88
UI_MAX_WIDTH = 640
BG_QUALITY = 82


def convert(src, quality, max_width=None):
    dst = src.with_suffix(".webp")
    with Image.open(src) as im:
        im = im.convert("RGBA" if "A" in im.getbands() or "transparency" in im.info else "RGB")
        if max_width and im.width > max_width:
            im = im.resize((max_width, round(im.height * max_width / im.width)), Image.LANCZOS)
        im.save(dst, "WEBP", quality=quality, alpha_quality=100, method=6)
    return src.stat().st_size, dst.stat().st_size


def point_metadata_to_webp(sheet_png):
    for ext in (".js", ".json"):
        meta = sheet_png.with_suffix(ext)
        text = meta.read_bytes().decode("utf-8")
        new = re.sub(r'("image":\s*"[^"]+)\.png"', r'\1.webp"', text)
        if new != text:
            meta.write_bytes(new.encode("utf-8"))


def main():
    groups = {"sprite": [0, 0], "ui": [0, 0], "map": [0, 0]}

    def add(name, sizes):
        groups[name][0] += sizes[0]
        groups[name][1] += sizes[1]

    for png in sorted(ASSETS.glob("characters/*/*_spritesheet.png")):
        add("sprite", convert(png, SPRITE_QUALITY))
        point_metadata_to_webp(png)
    for png in sorted((ASSETS / "ui").glob("*.png")):
        add("ui", convert(png, UI_QUALITY, UI_MAX_WIDTH))
    for jpg in sorted((ASSETS / "bg").glob("*.jpg")):
        add("map", convert(jpg, BG_QUALITY))

    for name, (before, after) in groups.items():
        print(f"{name:7} {before / 1048576:6.1f} MB -> {after / 1048576:5.1f} MB")


if __name__ == "__main__":
    main()
