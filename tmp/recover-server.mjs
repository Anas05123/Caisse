import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("tmp/recovery");
fs.mkdirSync(OUT, { recursive: true });
const parts = {}; // name -> { count, chunks: [] }

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  let body = "";
  req.on("data", (c) => { body += c; if (body.length > 10_000_000) req.destroy(); });
  req.on("end", () => {
    try {
      const { name, index, total, data } = JSON.parse(body);
      const rec = (parts[name] ??= { count: 0, chunks: [] });
      rec.chunks[index] = data;
      rec.count++;
      const done = rec.count === total;
      if (done) {
        const full = rec.chunks.join("");
        fs.writeFileSync(path.join(OUT, name), full, "utf8");
        console.log(`SAVED ${name} (${full.length} chars)`);
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ received: rec.count, total, done }));
    } catch (e) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: String(e) }));
    }
  });
});

server.listen(8000, () => console.log("recovery collector listening on 8000"));
