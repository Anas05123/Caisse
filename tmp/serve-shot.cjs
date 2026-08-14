const http = require("http");
const fs = require("fs");
const path = require("path");

const dir = __dirname;
const port = 8199;

http
  .createServer((req, res) => {
    let p = req.url.split("?")[0];
    if (p === "/") p = "/screenshot-view.html";
    const file = path.join(dir, path.basename(p));
    try {
      const data = fs.readFileSync(file);
      const ext = path.extname(file);
      const type = ext === ".html" ? "text/html" : ext === ".png" ? "image/png" : "application/octet-stream";
      res.writeHead(200, { "Content-Type": type });
      res.end(data);
    } catch (e) {
      res.writeHead(404);
      res.end("not found");
    }
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`serving on http://localhost:${port}`);
  });
