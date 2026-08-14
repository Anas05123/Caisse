import sys
from PIL import Image
import numpy as np

path = sys.argv[1]
img = Image.open(path).convert("RGB")
w, h = img.size
a = np.asarray(img, dtype=np.int32)

def render(x0, y0, x1, y1, cols, rows):
    crop = img.crop((x0, y0, x1, y1))
    small = crop.resize((cols, rows))
    arr = np.asarray(small, dtype=np.int32)
    r, g, b = arr[:,:,0], arr[:,:,1], arr[:,:,2]
    out = []
    for y in range(rows):
        line = ""
        for x in range(cols):
            pr, pg, pb = r[y,x], g[y,x], b[y,x]
            if pr < 100 and pg < 100 and pb < 110:
                line += "#"
            elif pb > 110 and pb > pr + 25 and pb >= pg + 15:
                line += "B"
            elif pr > 200 and pg > 200 and pb > 200:
                line += "."
            else:
                line += "o"
        out.append(line)
    return "\n".join(out)

print("=== LEFT EDGE x0-120, y360-800 (screenshot 2) ===")
print(render(0, 360, 120, 800, 60, 44))
print("\n=== CENTER x500-680, y360-430 ===")
print(render(500, 360, 680, 430, 90, 35))
print("\n=== TOP x0-1304, y0-40 ===")
print(render(0, 0, 1304, 40, 130, 20))
