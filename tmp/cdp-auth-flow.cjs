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
  // 1. Check the actual table entry input disabled state
  const step1 = await evaluate(`(() => {
    const entry = document.querySelector(".articles-table .entry-row input") || document.querySelector(".articles-table tbody input");
    const saveBtn = Array.from(document.querySelectorAll(".actionbar .btn")).find((b) => b.textContent.includes("Enregistrer"));
    const clientInput = document.querySelector(".client-card .input-actions input");
    return {
      entryDisabled: entry ? entry.disabled : "no-entry",
      saveDisabled: saveBtn ? saveBtn.disabled : "no-btn",
      clientDisabled: clientInput ? clientInput.disabled : "no-client",
      authText: (document.querySelector(".bl-auth") || {}).innerText || "",
    };
  })()`);
  console.log("STEP1 locked state:", JSON.stringify(step1));
  // 2. Fill password and click "Autoriser saisie"
  await evaluate(`(() => {
    const pw = document.querySelector(".bl-auth input[type=password]");
    if (pw) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(pw, "admin123");
      pw.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return !!pw;
  })()`);
  await sleep(200);
  await evaluate(`(() => {
    const btn = Array.from(document.querySelectorAll(".bl-auth button")).find((b) => b.textContent.includes("Autoriser") || b.textContent.includes("Autorise"));
    if (btn) btn.click();
    return !!btn;
  })()`);
  await sleep(2500);
  const step2 = await evaluate(`(() => {
    const entry = document.querySelector(".articles-table .entry-row input") || document.querySelector(".articles-table tbody input");
    const saveBtn = Array.from(document.querySelectorAll(".actionbar .btn")).find((b) => b.textContent.includes("Enregistrer"));
    return {
      authText: (document.querySelector(".bl-auth") || {}).innerText || "",
      authCls: (document.querySelector(".bl-auth") || {}).className || "",
      entryDisabled: entry ? entry.disabled : "no-entry",
      saveDisabled: saveBtn ? saveBtn.disabled : "no-btn",
    };
  })()`);
  console.log("STEP2 authorized state:", JSON.stringify(step2));
  socket.destroy();
  process.exit(0);
})();
