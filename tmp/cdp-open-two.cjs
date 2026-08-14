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
      socket.on("data", (chunk) => {
        ws.buffer = Buffer.concat([ws.buffer, chunk]);
        ws.parse();
      });
      ws.sendText = (payload) => {
        const data = Buffer.from(payload, "utf8");
        const mask = crypto.randomBytes(4);
        const masked = Buffer.alloc(data.length);
        for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
        const header = Buffer.alloc(14);
        let off = 0;
        header[off++] = 0x81;
        if (data.length < 126) header[off++] = 0x80 | data.length;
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
          let len = b[1] & 0x7f;
          let off = 2;
          if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
          else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
          if (b.length < off + len) return;
          let payload = b.slice(off, off + len);
          ws.buffer = b.slice(off + len);
          if (opcode === 0x09) { ws.sendText(""); continue; }
          if (opcode === 0x08) return;
          try {
            const msg = JSON.parse(payload.toString("utf8"));
            if (msg.id && ws.callbacks.has(msg.id)) { const cb = ws.callbacks.get(msg.id); ws.callbacks.delete(msg.id); cb(msg); }
          } catch (e) {}
        }
      };
      ws.evaluate = (expression) => new Promise((resolve, reject) => {
        const id = ws.nextId++;
        const timer = setTimeout(() => { ws.callbacks.delete(id); reject(new Error("timeout")); }, 20000);
        ws.callbacks.set(id, (msg) => { clearTimeout(timer); if (msg.error) return reject(new Error(JSON.stringify(msg.error))); resolve(msg.result && msg.result.result ? msg.result.result.value : msg.result); });
        ws.sendText(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, returnByValue: true, awaitPromise: true } }));
      });
      resolve(ws);
    });
    req.on("error", reject);
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function probe(t) {
  console.log("\n===== TARGET: " + t.url + " =====");
  let w;
  try {
    w = await wsConnect(t.webSocketDebuggerUrl);
    const val = await w.evaluate(`(async () => {
      await new Promise(r => setTimeout(r, 1500));
      const text = (document.body && document.body.innerText || "");
      return JSON.stringify({
        url: location.href,
        textLen: text.length,
        bodyText: text.slice(0, 260),
        hasMain: !!document.querySelector('main'),
        hasSidebar: !!document.querySelector('.sidebar'),
        boot: !!document.querySelector('.boot-screen'),
        auth: !!document.querySelector('.auth-page, .auth-shell'),
        panels: document.querySelectorAll('.panel').length,
        productEditor: !!document.querySelector('.product-editor, .product-editor-window'),
        rootChildren: (document.getElementById('root')||{children:[]}).children.length,
        bodyBg: getComputedStyle(document.body).backgroundColor,
      });
    })()`);
    console.log(val);
  } catch (e) {
    console.log("ERR: " + e.message);
  } finally {
    if (w && w.socket) w.socket.destroy();
  }
}

(async () => {
  const targets = (await getTargets()).filter((t) => t.type === "page");
  const main = targets.find((t) => !t.url.includes("standalone")) || targets[0];
  console.log("MAIN: " + main.url);

  // open articles (products) new window — mirror what the sidebar does
  let ws = await wsConnect(main.webSocketDebuggerUrl);
  await ws.evaluate(`window.desktopBridge && window.desktopBridge.openSectionWindow('products', { standalone: '1' }); 'opened'`);
  ws.socket.destroy();
  await sleep(4000);
  for (const t of (await getTargets()).filter((x) => x.type === "page")) await probe(t);

  // open stock window
  ws = await wsConnect(main.webSocketDebuggerUrl);
  await ws.evaluate(`window.desktopBridge && window.desktopBridge.openSectionWindow('stock', { standalone: '1' }); 'opened'`);
  ws.socket.destroy();
  await sleep(4000);
  for (const t of (await getTargets()).filter((x) => x.type === "page")) await probe(t);

  process.exit(0);
})().catch((e) => { console.error("FATAL", e.message); process.exit(1); });
