const http = require("http");
const crypto = require("crypto");
function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = ""; res.on("data", (c) => (d += c));
      res.on("end", () => resolve(JSON.parse(d)));
    }).on("error", reject);
  });
}
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const u = new URL(wsUrl);
    const key = crypto.randomBytes(16).toString("base64");
    const req = http.request({
      host: u.hostname, port: u.port, path: u.pathname + u.search,
      headers: { Connection: "Upgrade", Upgrade: "websocket", "Sec-WebSocket-Version": 13, "Sec-WebSocket-Key": key },
    });
    req.on("upgrade", (res, socket) => resolve(socket));
    req.on("error", reject);
    req.end();
  });
}
function encodeFrame(payload) {
  const data = Buffer.from(payload);
  const header = Buffer.alloc(8);
  let offset = 0;
  header[offset++] = 0x81;
  if (data.length < 126) header[offset++] = 0x80 | data.length;
  else if (data.length < 65536) { header[offset++] = 0x80 | 126; header.writeUInt16BE(data.length, offset); offset += 2; }
  else { header[offset++] = 0x80 | 127; header.writeBigUInt64BE(BigInt(data.length), offset); offset += 8; }
  const mask = crypto.randomBytes(4);
  mask.copy(header, offset);
  const masked = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
  return Buffer.concat([header.subarray(0, offset + 4), masked]);
}
function decodeFrames(socket, onMessage) {
  let buf = Buffer.alloc(0);
  socket.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b1 = buf[1];
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (buf.length < off + len) break;
      const payload = buf.subarray(off, off + len);
      buf = buf.subarray(off + len);
      try { onMessage(JSON.parse(payload.toString("utf8"))); } catch {}
    }
  });
}
(async () => {
  const pages = await getJson(`http://localhost:9333/json`);
  const page = pages.find((p) => p.type === "page");
  const socket = await connect(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  decodeFrames(socket, (msg) => {
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  const send = (method, params) => new Promise((resolve) => {
    const msgId = ++id;
    pending.set(msgId, resolve);
    socket.write(encodeFrame(JSON.stringify({ id: msgId, method, params })));
  });
  const expr = `(() => {
    const m = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) }; };
    const tabs = [...document.querySelectorAll(".bl-tab")].map((t) => ({ label: t.innerText, ...m(t) }));
    const toolbar = m(document.querySelector(".bl-toolbar"));
    const tbBtns = [...document.querySelectorAll(".bl-toolbar .bl-btn")].map((b) => ({ label: b.innerText.trim().slice(0, 14), ...m(b) }));
    const linesHead = m(document.querySelector(".bl-lines-head"));
    const search = m(document.querySelector(".bl-lines-search"));
    const addBtn = m(document.querySelector(".bl-lines-head .bl-btn-add"));
    const removeBtn = m(document.querySelector(".bl-lines-head .bl-btn:not(.bl-btn-add)"));
    const instances = m(document.querySelector(".bl-instances-checkbox"));
    const stockBadge = m(document.querySelector(".bl-stock-badge"));
    const actionToolbar = m(document.querySelector(".bl-action-toolbar"));
    return { tabs, toolbar, tbBtns, linesHead, search, addBtn, removeBtn, instances, stockBadge, actionToolbar };
  })()`;
  const res = await send("Runtime.evaluate", { expression: expr, returnByValue: true });
  console.log(JSON.stringify(res.result.result.value, null, 1));
  socket.destroy();
  process.exit(0);
})();
