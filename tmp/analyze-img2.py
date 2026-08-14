import sys
from PIL import Image
import numpy as np

path = sys.argv[1]
img = Image.open(path).convert("RGB")
w, h = img.size
a = np.asarray(img, dtype=np.int32)
r, g, b = a[:,:,0], a[:,:,1], a[:,:,2]

print(f"SIZE: {w}x{h}")

# Blue-ish pixels (panels have blue stripe #0d63c7)
blue = (b > 120) & (b > r + 30) & (b > g + 10)
print(f"blue px: {blue.sum()}  ({100*blue.sum()/(w*h):.2f}%)")
ys, xs = np.where(blue)
if len(ys):
    print(f"  blue bbox: x {xs.min()}-{xs.max()}, y {ys.min()}-{ys.max()}")

# Dark pixels
dark = (r < 110) & (g < 110) & (b < 110)
print(f"dark px: {dark.sum()}  ({100*dark.sum()/(w*h):.2f}%)")
ys, xs = np.where(dark)
if len(ys):
    print(f"  dark bbox: x {xs.min()}-{xs.max()}, y {ys.min()}-{ys.max()}")
    # dark distribution per column band
    for x0 in range(0, w, 130):
        cnt = dark[:, x0:x0+130].sum()
        if cnt:
            print(f"  dark x{x0}-{x0+130}: {cnt}")

# text-ish pixels: medium dark
txt = (r < 130) & (g < 130) & (b < 130)
row_density = txt.mean(axis=1)
col_density = txt.mean(axis=0)
print("\ntext row bands (density>0.005):")
prev = None
for y in range(0, h, 2):
    d = row_density[y]
    on = d > 0.005
    if on and prev != "on":
        print(f"  y={y} start")
        prev = "on"
    elif not on and prev == "on":
        print(f"  y={y} end")
        prev = None
print("text col bands (density>0.01):")
prev = None
for x in range(0, w, 2):
    d = col_density[x]
    on = d > 0.01
    if on and prev != "on":
        print(f"  x={x} start")
        prev = "on"
    elif not on and prev == "on":
        print(f"  x={x} end")
        prev = None

# Zoomed ASCII: left 100px column
print("\nLEFT COLUMN zoom (0-100px x, full height / 60):")
small = img.crop((0, 0, 100, h)).resize((50, 60))
ga = np.asarray(small.convert("L"), dtype=np.float32)
chars = " .:-=+*#%@"
for y in range(60):
    print("".join(chars[min(9, int(ga[y, x] / 25.6))] for x in range(50)))
