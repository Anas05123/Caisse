const http = require("http");
const crypto = require("crypto");

function getTargets() {
  return new Promise((resolve, reject) => {
    http.get("http://127.0.0.1:9222/json", (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve(JSON.parse(d)));
    }).on("error", reject);
  });
}

function wsConnect(wsUrl) {
  return new Promise((resolve, reject) => {
    const u = new URL(wsUrl);
    const key = crypto.randomBytes(16).toString("base64");
    const req = http.request({
      hostname: u.hostname, port: u.port, path: u.pathname + u.search,
      headers: { Connection: "Upgrade", Upgrade: "websocket", "Sec-WebSocket-Key": key, "Sec-WebSocket-Version": "13" },
    });
    req.on("upgrade", (res, socket) => {
      const ws = { socket, buffer: Buffer.alloc(0), callbacks: new Map(), nextId: 1 };
      socket.on("data", (chunk) => { ws.buffer = Buffer.concat([ws.buffer, chunk]); ws.parse(); });
      ws.sendText = (payload) => {
        const data = Buffer.from(payload, "utf8");
        const mask = crypto.randomBytes(4);
        const masked = Buffer.alloc(data.length);
        for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
        const header = Buffer.alloc(14);
        let off = 0;
        header[off++] = 0x81;
        if (data.length < 126) { header[off++] = 0x80 | data.length; }
        else if (data.length < 65536) { header[off++] = 0x80 | 126; header.writeUInt16BE(data.length, off); off += 2; }
        else { header[off++] = 0x80 | 127; header.writeBigUInt64BE(BigInt(data.length), off); off += 8; }
        mask.copy(header, off); off += 4;
        socket.write(Buffer.concat([header.slice(0, off), masked]));
      };
      ws.parse = () => {
        while (true) {
          const b = ws.buffer;
          if (b.length < 2) return;
          const opcode = b[0] & 0x0f;
          const masked = (b[1] & 0x80) !== 0;
          let len = b[1] & 0x7f;
          let off = 2;
          if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
          else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
          const maskKey = masked ? b.slice(off, off + 4) : null;
          if (masked) off += 4;
          if (b.length < off + len) return;
          let payload = b.slice(off, off + len);
          if (maskKey) { const out = Buffer.alloc(len); for (let i = 0; i < len; i++) out[i] = payload[i] ^ maskKey[i % 4]; payload = out; }
          ws.buffer = b.slice(off + len);
          if (opcode === 0x09) { ws.sendText(""); continue; }
          if (opcode === 0x08) return;
          const text = payload.toString("utf8");
          try {
            const msg = JSON.parse(text);
            if (msg.id && ws.callbacks.has(msg.id)) { const cb = ws.callbacks.get(msg.id); ws.callbacks.delete(msg.id); cb(msg); }
          } catch (e) {}
        }
      };
      ws.evaluate = (expression) =>
        new Promise((resolve, reject) => {
          const id = ws.nextId++;
          const timer = setTimeout(() => { ws.callbacks.delete(id); reject(new Error("eval timeout")); }, 20000);
          ws.callbacks.set(id, (msg) => {
            clearTimeout(timer);
            if (msg.error) return reject(new Error(JSON.stringify(msg.error)));
            resolve(msg.result && msg.result.result ? msg.result.result.value : msg.result);
          });
          ws.sendText(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, returnByValue: true, awaitPromise: true } }));
        });
      ws.capture = () =>
        new Promise((resolve, reject) => {
          const id = ws.nextId++;
          ws.callbacks.set(id, (msg) => {
            if (msg.error) return reject(new Error(JSON.stringify(msg.error)));
            resolve(msg.result.data);
          });
          ws.sendText(JSON.stringify({ id, method: "Page.captureScreenshot", params: { format: "png" } }));
        });
      resolve(ws);
    });
    req.on("error", reject);
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fs = require("fs");

(async () => {
  // Open the standalone products window from the main window
  let targets = (await getTargets()).filter((t) => t.type === "page");
  const main = targets.find((t) => !t.url.includes("window=login"));
  if (!main) { console.log("no main window"); process.exit(0); }
  const mws = await wsConnect(main.webSocketDebuggerUrl);
  await mws.evaluate(`window.desktopBridge.openSectionWindow('products', { standalone: '1' })`);
  console.log("openSectionWindow(products) invoked");
  mws.socket.destroy();

  await sleep(8000);

  targets = (await getTargets()).filter((t) => t.type === "page");
  console.log("targets:", targets.map((t) => t.url.replace("http://localhost:5173", "")).join(" || "));
  const prod = targets.find((t) => t.url.includes("section=products"));
  if (!prod) { console.log("no products window"); process.exit(0); }

  const ws = await wsConnect(prod.webSocketDebuggerUrl);
  const probe = await ws.evaluate(`(() => {
    const out = { vw: innerWidth, vh: innerHeight };
    out.docScroll = document.documentElement.scrollHeight > document.documentElement.clientHeight;
    out.docScrollH = document.documentElement.scrollHeight;
    out.docClientH = document.documentElement.clientHeight;
    const els = [...document.querySelectorAll('*')];
    out.scrollables = els.filter(el => {
      const cs = getComputedStyle(el);
      const oy = cs.overflowY;
      return (oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 2;
    }).map(el => {
      const r = el.getBoundingClientRect();
      return {
        cls: (el.className && el.className.toString ? el.className.toString() : '').slice(0, 55),
        scrollH: el.scrollHeight, clientH: el.clientHeight,
        top: Math.round(r.top), bottom: Math.round(r.bottom),
        width: Math.round(r.width)
      };
    });
    // right-edge geometry: where is the page content right edge vs viewport
    const body = document.body;
    out.bodyClientW = body.clientWidth;
    out.bodyScrollW = body.scrollWidth;
    return JSON.stringify(out, null, 1);
  })()`);
  console.log("PROBE:", probe);

  const shot = await ws.capture();
  fs.writeFileSync("tmp/products-window.png", Buffer.from(shot, "base64"));
  console.log("screenshot saved: tmp/products-window.png");
  ws.socket.destroy();
  process.exit(0);
})().catch((e) => { console.error("FATAL", e.message); process.exit(1); });
