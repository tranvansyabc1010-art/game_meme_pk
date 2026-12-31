"""Dung lai spritesheet Yasuo tu anh yasuo.png, giu nguyen khung 6x10 cu.

Chay: python tools/rebuild_yasuo_sheet.py
Sau do: python tools/optimize_images.py   (hoac chi de game dung file png khi mo file://)
"""
from PIL import Image

ROOT_SHEET = "assets/characters/yasuo/yasuo_spritesheet.png"
SRC = "assets/characters/yasuo/yasuo.png"
CELL_W, CELL_H = 544, 340
PIVOT_X, PIVOT_Y = 160, 290
COLS, ROWS = 6, 10

# So khung moi hang, giong yasuo_spritesheet.json
ROW_FRAMES = [6, 4, 2, 2, 2, 6, 6, 6, 6, 6]


def cutout():
    im = Image.open(SRC).convert("RGBA")
    # Anh goc quay sang trai; game ve huong phai roi lat bang facing.
    im = im.transpose(Image.FLIP_LEFT_RIGHT)
    bbox = im.getbbox()
    return im.crop(bbox)


def fit(sprite, max_h, max_w):
    scale = min(max_h / sprite.height, max_w / sprite.width)
    size = (max(1, round(sprite.width * scale)), max(1, round(sprite.height * scale)))
    return sprite.resize(size, Image.LANCZOS)


def paste_pose(sheet, sprite, col, row, dy=0, dx=0, scale=1.0):
    pose = sprite if scale == 1 else sprite.resize(
        (max(1, round(sprite.width * scale)), max(1, round(sprite.height * scale))), Image.LANCZOS
    )
    # Chan dat gan pivot, than nam quanh pivot X de o chon tuong cat dung mat.
    x = col * CELL_W + 18 + dx
    y = row * CELL_H + PIVOT_Y - pose.height + dy
    x = max(col * CELL_W + 4, min(x, (col + 1) * CELL_W - pose.width - 4))
    y = max(row * CELL_H + 2, min(y, (row + 1) * CELL_H - pose.height - 2))
    sheet.alpha_composite(pose, (x, y))


def main():
    base = fit(cutout(), 286, 500)
    sheet = Image.new("RGBA", (CELL_W * COLS, CELL_H * ROWS), (0, 0, 0, 0))
    bob = [0, -3, -5, -3, 0, 2]
    for row, count in enumerate(ROW_FRAMES):
        for col in range(count):
            dy = bob[col % len(bob)] if row in (0, 1) else 0
            dx = 8 if row == 1 and col % 2 else 0
            if row == 2:
                dy = -14 if col == 0 else -28
            if row == 3:
                dx = -6 if col == 0 else -12
            if row >= 5:
                dx = min(18, 4 * col)
            paste_pose(sheet, base, col, row, dy=dy, dx=dx)
    sheet.save(ROOT_SHEET)
    print("saved", ROOT_SHEET, sheet.size)


if __name__ == "__main__":
    main()
