const http = require("http");
const crypto = require("crypto");

function getTargets() {
  return new Promise((resolve, reject) => {
    http
      .get("http://127.0.0.1:9222/json", (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => resolve(JSON.parse(d)));
      })
      .on("error", reject);
  });
}

function wsConnect(wsUrl) {
  return new Promise((resolve, reject) => {
    const u = new URL(wsUrl);
    const key = crypto.randomBytes(16).toString("base64");
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      headers: {
        Connection: "Upgrade",
        Upgrade: "websocket",
        "Sec-WebSocket-Key": key,
        "Sec-WebSocket-Version": "13",
      },
    });
    req.on("upgrade", (res, socket) => {
      const ws = {
        socket,
        buffer: Buffer.alloc(0),
        callbacks: new Map(),
        nextId: 1,
      };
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
        if (data.length < 126) {
          header[off++] = 0x80 | data.length;
        } else if (data.length < 65536) {
          header[off++] = 0x80 | 126;
          header.writeUInt16BE(data.length, off);
          off += 2;
        } else {
          header[off++] = 0x80 | 127;
          header.writeBigUInt64BE(BigInt(data.length), off);
          off += 8;
        }
        mask.copy(header, off);
        off += 4;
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
          if (len === 126) {
            if (b.length < 4) return;
            len = b.readUInt16BE(2);
            off = 4;
          } else if (len === 127) {
            if (b.length < 10) return;
            len = Number(b.readBigUInt64BE(2));
            off = 10;
          }
          const maskKey = masked ? b.slice(off, off + 4) : null;
          if (masked) off += 4;
          if (b.length < off + len) return;
          let payload = b.slice(off, off + len);
          if (maskKey) {
            const out = Buffer.alloc(len);
            for (let i = 0; i < len; i++) out[i] = payload[i] ^ maskKey[i % 4];
            payload = out;
          }
          ws.buffer = b.slice(off + len);
          if (opcode === 0x09) {
            ws.sendText("");
            continue;
          }
          if (opcode === 0x08) return;
          const text = payload.toString("utf8");
          try {
            const msg = JSON.parse(text);
            if (msg.id && ws.callbacks.has(msg.id)) {
              const cb = ws.callbacks.get(msg.id);
              ws.callbacks.delete(msg.id);
              cb(msg);
            }
          } catch (e) {}
        }
      };
      ws.evaluate = (expression) =>
        new Promise((resolve, reject) => {
          const id = ws.nextId++;
          const timer = setTimeout(() => {
            ws.callbacks.delete(id);
            reject(new Error("eval timeout"));
          }, 20000);
          ws.callbacks.set(id, (msg) => {
            clearTimeout(timer);
            if (msg.error) return reject(new Error(JSON.stringify(msg.error)));
            resolve(msg.result && msg.result.result ? msg.result.result.value : msg.result);
          });
          ws.sendText(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, returnByValue: true, awaitPromise: true } }));
        });
      resolve(ws);
    });
    req.on("error", reject);
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connectTo(urlMatch) {
  const targets = (await getTargets()).filter((t) => t.type === "page");
  const t = targets.find((x) => x.url.includes(urlMatch));
  if (!t) throw new Error("no target matching " + urlMatch + " — targets: " + targets.map((x) => x.url).join(", "));
  return wsConnect(t.webSocketDebuggerUrl);
}

(async () => {
  const summary = () =>
    getTargets().then((ts) =>
      ts
        .filter((t) => t.type === "page")
        .map((t) => t.url.replace("http://localhost:5173", ""))
        .join(" || ")
    );

  console.log("STEP 1 — windows at start:", await summary());

  // --- Login through the login window (skip if already logged in) ---
  const startTargets = (await getTargets()).filter((t) => t.type === "page");
  const hasLoginWindow = startTargets.some((t) => t.url.includes("window=login"));

  if (hasLoginWindow) {
    console.log("STEP 2 — logging in through the login window...");
    let loginWs = await connectTo("window=login");
    const loginExpr = `(async () => {
      const email = document.querySelector('input[type="email"]');
      const pwd = document.querySelector('input[type="password"]');
      if (!pwd) return 'NO FORM: ' + (document.body.innerText||'').slice(0,120);
      if (!email.value) { email.value = 'admin@grossiste.local'; email.dispatchEvent(new Event('input', {bubbles:true})); }
      pwd.value = '55';
      pwd.dispatchEvent(new Event('input', {bubbles:true}));
      await new Promise(r => setTimeout(r, 200));
      const btn = document.querySelector('.auth-submit, button[type="submit"]');
      btn.click();
      return 'login submitted';
    })()`;
    console.log("   login:", await loginWs.evaluate(loginExpr));
    loginWs.socket.destroy();

    await sleep(10000);
    console.log("STEP 3 — windows after login:", await summary());
  } else {
    console.log("STEP 2 — already logged in (no login window), skipping login.");
  }

  // --- Logout from the dashboard window ---
  console.log("STEP 4 — triggering logout from the dashboard window...");
  const targets = (await getTargets()).filter((t) => t.type === "page");
  const mainTarget = targets.find((t) => !t.url.includes("window=login"));
  if (!mainTarget) {
    console.log("   NO MAIN WINDOW FOUND — targets:", targets.map((t) => t.url).join(", "));
    process.exit(0);
  }
  const mainWs = await wsConnect(mainTarget.webSocketDebuggerUrl);
  const beforeLogout = await mainWs.evaluate(
    `JSON.stringify({ url: location.href, hasLogoutBtn: !!(document.body.innerText||'').includes('Deconnexion') || !!(document.body.innerText||'').includes('Se deconnecter') })`
  );
  console.log("   main window state:", beforeLogout);
  const logoutRes = await mainWs.evaluate(
    `(async () => { try { await window.desktopBridge.logout(); return 'logout invoked'; } catch(e) { return 'ERR ' + e.message; } })()`
  );
  console.log("   logout:", logoutRes);
  mainWs.socket.destroy();

  await sleep(6000);
  console.log("STEP 5 — windows after logout:", await summary());

  // --- Confirm the login window is really the separate one ---
  const finalTargets = (await getTargets()).filter((t) => t.type === "page");
  for (const t of finalTargets) {
    if (t.url.includes("window=login")) {
      const ws = await wsConnect(t.webSocketDebuggerUrl);
      const state = await ws.evaluate(
        `JSON.stringify({ url: location.href, auth: !!document.querySelector('.auth-page, .auth-shell'), body: (document.body.innerText||'').slice(0,100) })`
      );
      console.log("   login window state:", state);
      ws.socket.destroy();
    }
  }
  process.exit(0);
})().catch((e) => {
  console.error("FATAL", e.message);
  process.exit(1);
});
