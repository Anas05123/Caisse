import sys
from PIL import Image
import numpy as np

path = sys.argv[1]
img = Image.open(path).convert("RGB")
w, h = img.size
print(f"SIZE: {w}x{h}")
a = np.asarray(img, dtype=np.float32)

# Region average colors
def avg(x0, y0, x1, y1):
    r = a[y0:y1, x0:x1].reshape(-1, 3).mean(axis=0)
    return f"({int(r[0])},{int(r[1])},{int(r[2])})"

print(f"top-left    {avg(0,0,w//5,60)}   top-center {avg(w//3,0,2*w//3,60)}   top-right  {avg(w*4//5,0,w,60)}")
print(f"mid-left    {avg(0,h//3,90,h//3+60)}   center     {avg(w//3,h//2,2*w//3,h//2+60)}   mid-right  {avg(w-90,h//3,w,h//3+60)}")
print(f"bot-left    {avg(0,h-80,90,h)}   bottom     {avg(w//3,h-60,2*w//3,h)}   bot-right  {avg(w-90,h-80,w,h)}")

# Left column band - check sidebar
print(f"left col 0-90px: {avg(0,0,90,h)}")
# Header band
print(f"header 0-50px: {avg(0,0,w,50)}")

# Coarse ASCII luminance map
cols, rows = 110, 44
small = img.resize((cols, rows))
ga = np.asarray(small.convert("L"), dtype=np.float32)
chars = " .:-=+*#%@"
out = []
for y in range(rows):
    line = ""
    for x in range(cols):
        v = ga[y, x]
        line += chars[min(9, int(v / 25.6))]
    out.append(line)
print("\n".join(out))

# Detect rows with dark text (text lines)
g = np.asarray(img.convert("L"), dtype=np.float32)
dark = g < 120
row_density = dark.mean(axis=1)
lines = []
in_line = False
for y in range(0, h, 4):
    d = row_density[y]
    if d > 0.02 and not in_line:
        in_line = True
        start = y
    elif d <= 0.02 and in_line:
        in_line = False
        if y - start > 12:
            lines.append((start, y))
if in_line:
    lines.append((start, h))
print(f"\nTEXT ROWS ({len(lines)}):")
for s, e in lines[:40]:
    print(f"  y={s}-{e}  (h={e-s})")
