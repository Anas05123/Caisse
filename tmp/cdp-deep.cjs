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
      const ws = { socket, buffer: Buffer.alloc(0), callbacks: new Map(), nextId: 1, consoleMsgs: [] };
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
          const text = payload.toString("utf8");
          try {
            const msg = JSON.parse(text);
            if (msg.method === "Runtime.consoleAPICalled" && msg.params && msg.params.type === "error") {
              ws.consoleMsgs.push(JSON.stringify(msg.params.args || []).slice(0, 300));
            }
            if (msg.method === "Runtime.exceptionThrown") {
              ws.consoleMsgs.push("EXC: " + (msg.params.exceptionDetails ? msg.params.exceptionDetails.text : "") + " " + (msg.params.exceptionDetails && msg.params.exceptionDetails.exception ? JSON.stringify(msg.params.exceptionDetails.exception).slice(0, 200) : ""));
            }
            if (msg.id && ws.callbacks.has(msg.id)) { const cb = ws.callbacks.get(msg.id); ws.callbacks.delete(msg.id); cb(msg); }
          } catch (e) {}
        }
      };
      ws.command = (method, params) => new Promise((resolve, reject) => {
        const id = ws.nextId++;
        const timer = setTimeout(() => { ws.callbacks.delete(id); reject(new Error("timeout " + method)); }, 15000);
        ws.callbacks.set(id, (msg) => { clearTimeout(timer); if (msg.error) return reject(new Error(JSON.stringify(msg.error))); resolve(msg.result); });
        ws.sendText(JSON.stringify({ id, method, params: params || {} }));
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
    await w.command("Runtime.enable");
    const val = await w.command("Runtime.evaluate", {
      expression: `(async () => {
        await new Promise(r => setTimeout(r, 2000));
        const text = (document.body && document.body.innerText || "");
        return JSON.stringify({
          url: location.href,
          textLen: text.length,
          bodyText: text.slice(0, 220),
          boot: !!document.querySelector('.boot-screen'),
          auth: !!document.querySelector('.auth-page, .auth-shell'),
          panels: document.querySelectorAll('.panel').length,
          editor: !!document.querySelector('.product-editor, .product-editor-window, .product-identity-grid'),
          tableRows: document.querySelectorAll('table tbody tr').length,
        });
      })()`,
      returnByValue: true,
      awaitPromise: true,
    });
    await sleep(500);
    console.log("STATE: " + (val.result ? val.result.value : "?"));
    if (w.consoleMsgs.length) {
      console.log("CONSOLE ERRORS (" + w.consoleMsgs.length + "):");
      w.consoleMsgs.slice(0, 6).forEach((m) => console.log("  " + m));
    } else {
      console.log("CONSOLE: no errors");
    }
  } catch (e) {
    console.log("ERR: " + e.message);
  } finally {
    if (w && w.socket) w.socket.destroy();
  }
}

(async () => {
  const targets = (await getTargets()).filter((t) => t.type === "page");
  const main = targets.find((t) => !t.url.includes("standalone")) || targets[0];
  const ws = await wsConnect(main.webSocketDebuggerUrl);
  await ws.command("Runtime.enable");
  await ws.command("Page.enable");

  // navigate main window to products in-place (openSection path used in browser)
  for (const [label, url] of [
    ["products editor view=new", "/?standalone=1&section=products&view=new"],
    ["products editor view=edit", "/?standalone=1&section=products&view=edit&entityId=cmrttzvte000xul1cfa3uukm8"],
    ["stock main-inplace", "/#/dashboard/stock"],
    ["products main-inplace", "/#/dashboard/products"],
  ]) {
    await ws.command("Page.navigate", { url: "http://localhost:5173" + url });
    await sleep(5000);
    const val = await ws.command("Runtime.evaluate", {
      expression: `(async () => {
        const text = (document.body && document.body.innerText || "");
        return JSON.stringify({
          url: location.href,
          textLen: text.length,
          bodyText: text.slice(0, 180),
          boot: !!document.querySelector('.boot-screen'),
          editor: !!document.querySelector('.product-editor, .product-editor-window'),
          panels: document.querySelectorAll('.panel').length,
        });
      })()`,
      returnByValue: true,
      awaitPromise: true,
    });
    await sleep(300);
    console.log("\n===== NAV " + label + " → " + url + " =====");
    console.log("STATE: " + (val.result ? val.result.value : "?"));
    if (ws.consoleMsgs.length) {
      console.log("CONSOLE ERRORS (" + ws.consoleMsgs.length + "):");
      ws.consoleMsgs.slice(0, 8).forEach((m) => console.log("  " + m));
      ws.consoleMsgs = [];
    } else {
      console.log("CONSOLE: no errors");
    }
  }
  ws.socket.destroy();
  process.exit(0);
})().catch((e) => { console.error("FATAL", e.message); process.exit(1); });
