"""Draw the app icon (deep green tile with a gold arch and an open book) as PNGs, no libraries needed.
Run: python3 -I tools/make_icons.py
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "app", "icons")

BG = (47, 93, 80)
GOLD = (214, 178, 98)
PAPER = (244, 239, 230)


def inside(x, y):
    """Return colour at normalised point (0..1), or None for background."""
    cx = 0.5
    # arch (mihrab outline): band between outer and inner arch
    def arch(x, y, half_w, top, bottom):
        r = half_w
        if y >= top + r:
            return abs(x - cx) <= half_w and y <= bottom
        return (x - cx) ** 2 + (y - (top + r)) ** 2 <= r * r
    outer = arch(x, y, 0.30, 0.16, 0.80)
    inner = arch(x, y, 0.245, 0.215, 0.80)
    # open book at the bottom: two pages as gentle curves
    bx = x - cx
    page_top = 0.62 + 0.05 * (abs(bx) / 0.27) ** 1.6 - 0.03
    in_book = abs(bx) <= 0.27 and page_top <= y <= page_top + 0.13 and abs(bx) > 0.012
    if in_book:
        return PAPER
    if outer and not inner:
        return GOLD
    return None


def render(size, ss=4):
    rows = []
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            acc = [0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    x = (px + (sx + 0.5) / ss) / size
                    y = (py + (sy + 0.5) / ss) / size
                    c = inside(x, y) or BG
                    acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]
            n = ss * ss
            row += bytes((acc[0] // n, acc[1] // n, acc[2] // n))
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


os.makedirs(OUT, exist_ok=True)
for s in (180, 192, 512):
    with open(os.path.join(OUT, f"icon-{s}.png"), "wb") as f:
        f.write(render(s, ss=3 if s > 200 else 4))
    print("icon", s)
