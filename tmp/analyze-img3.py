import sys
from PIL import Image
import numpy as np

path = sys.argv[1]
img = Image.open(path).convert("RGB")
w, h = img.size
cols, rows = 130, 60
small = img.resize((cols, rows))
a = np.asarray(small, dtype=np.int32)
r, g, b = a[:,:,0], a[:,:,1], a[:,:,2]

def sym(pr, pg, pb):
    if pr < 90 and pg < 90 and pb < 90:
        return "#"          # dark (text/sidebar)
    if pb > 120 and pb > pr + 20 and pb >= pg + 10:
        return "B"          # blue
    if pr > 150 and pg < 110 and pb < 110:
        return "R"          # red
    if pr > 200 and pg > 200 and pb > 200:
        return "."          # near-white
    if pr < 190 and pg < 190 and pb < 190:
        return "o"          # gray/medium
    return " "              # light tint

lines = []
for y in range(rows):
    line = ""
    for x in range(cols):
        line += sym(r[y, x], g[y, x], b[y, x])
    lines.append(line)
print("\n".join(lines))

# Per-column stats for x bands
print("\nCOLUMN BANDS:")
for x0 in range(0, w, 130):
    band = a[:, x0:x0+130].reshape(-1, 3).mean(axis=0)
    print(f"  x{x0:4d}-{x0+130:4d}: rgb=({int(band[0])},{int(band[1])},{int(band[2])})")

print("\nROW BANDS (every 50px):")
for y0 in range(0, h, 50):
    band = a[y0:y0+50, :].reshape(-1, 3).mean(axis=0)
    print(f"  y{y0:4d}-{y0+50:4d}: rgb=({int(band[0])},{int(band[1])},{int(band[2])})")
