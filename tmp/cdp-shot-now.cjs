const http = require("http");
function get(path) {
  return new Promise((res, rej) => {
    http.get({ host: "127.0.0.1", port: 9333, path }, (r) => {
      let d = ""; r.on("data", (c) => (d += c)); r.on("end", () => res(JSON.parse(d)));
    }).on("error", rej);
  });
}
async function main() {
  const list = await get("/json/list");
  const page = list.find((t) => t.type === "page");
  if (!page) { console.log("NO PAGE"); return; }
  const ws = new (require("ws"))(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  ws.on("message", (m) => { const msg = JSON.parse(m); if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); } });
  const send = (method, params = {}) => new Promise((res) => { pending.set(++id, res); ws.send(JSON.stringify({ id, method, params })); });
  await new Promise((r) => ws.on("open", r));
  const r = await send("Page.captureScreenshot", { format: "png" });
  require("fs").writeFileSync("tmp/bl-now.png", Buffer.from(r.data, "base64"));
  console.log("saved", require("fs").statSync("tmp/bl-now.png").size);
  process.exit(0);
}
main();
