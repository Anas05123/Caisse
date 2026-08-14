// Analyze screenshot bands: find horizontal band boundaries by color transitions
const fs = require("fs");
const zlib = require("zlib");
const file = process.argv[2] || "tmp/bl-desktop-shot.png";
const data = fs.readFileSync(file);
let pos = 8;
function readChunk() {
  const len = data.readUInt32BE(pos);
  const type = data.toString("ascii", pos + 4, pos + 8);
  const body = data.subarray(pos + 8, pos + 8 + len);
  pos += 12 + len;
  return { type, body };
}
const chunks = [];
while (pos < data.length) chunks.push(readChunk());
const ihdr = chunks.find((c) => c.type === "IHDR").body;
const w = ihdr.readUInt32BE(0), h = ihdr.readUInt32BE(4);
const bitDepth = ihdr[8], colorType = ihdr[9];
let bpp;
if (colorType === 6) bpp = 4;      // RGBA
else if (colorType === 2) bpp = 3; // RGB
else if (colorType === 0) bpp = 1; // grayscale
else { console.log("unsupported colorType", colorType); process.exit(1); }
const idat = Buffer.concat(chunks.filter((c) => c.type === "IDAT").map((c) => c.body));
const raw = zlib.inflateSync(idat);
const stride = w * bpp + 1;
const px = Buffer.alloc(w * h * bpp);
for (let y = 0; y < h; y++) {
  const rowStart = y * stride;
  const filter = raw[rowStart];
  const rowData = raw.subarray(rowStart + 1, rowStart + stride);
  const out = Buffer.alloc(w * bpp);
  for (let x = 0; x < w * bpp; x++) {
    const a = x >= bpp ? out[x - bpp] : 0;
    const b = y > 0 ? px[((y - 1) * w * bpp) + x] : 0;
    const c = x >= bpp && y > 0 ? px[((y - 1) * w * bpp) + (x - bpp)] : 0;
    let val = rowData[x];
    if (filter === 1) val = (val + a) & 0xff;
    else if (filter === 2) val = (val + b) & 0xff;
    else if (filter === 3) val = (val + ((a + b) >> 1)) & 0xff;
    else if (filter === 4) val = (val + (a + b - c)) & 0xff;
    out[x] = val;
  }
  out.copy(px, y * w * bpp);
}
function sample(x, y) {
  const i = (y * w + x) * bpp;
  if (bpp === 1) return [px[i], px[i], px[i]];
  return [px[i], px[i + 1], px[i + 2]];
}
function rowAvg(y) {
  let r = 0, g = 0, b = 0;
  for (let x = 0; x < w; x += 8) {
    const [pr, pg, pb] = sample(x, y);
    r += pr; g += pg; b += pb;
  }
  const n = Math.ceil(w / 8);
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}
console.log("size", w, "x", h, "colorType", colorType);
for (let y = 0; y < h; y += 12) {
  const [r, g, b] = rowAvg(y);
  console.log(y, r + "," + g + "," + b);
}
