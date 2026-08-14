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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
  const evaluate = async (expression) => {
    const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    return res.result.result.value;
  };
  // The page is authorized now. Type product code into the entry row and press Enter
  for (const code of ["PAPR-A4-80", "NOTE-A5-100", "ART-PERF-03002"]) {
    await evaluate(`(() => {
      const input = document.querySelector(".articles-table .entry-row input") || document.querySelector(".articles-table tbody tr:last-child input");
      if (!input) return "no-input";
      input.focus();
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(input, ${JSON.stringify(code)});
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      input.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
      return "typed";
    })()`);
    await sleep(1200);
  }
  const result = await evaluate(`(() => {
    const rows = Array.from(document.querySelectorAll(".articles-table tbody tr"));
    const shell = document.querySelector(".table-shell");
    const r = shell.getBoundingClientRect();
    return {
      rowCount: rows.length,
      filledRows: rows.filter((tr) => !tr.className.includes("entry-row")).length,
      designations: Array.from(document.querySelectorAll(".articles-table tbody tr td:nth-child(4)")).map((td) => td.innerText.slice(0, 30)),
      shell: { h: Math.round(r.height), scrollH: shell.scrollHeight, scrollable: shell.scrollHeight > r.height + 1 },
      summary: (document.querySelector(".summary") || {}).innerText || "",
    };
  })()`);
  console.log("LINES:", JSON.stringify(result));
  socket.destroy();
  process.exit(0);
})();
