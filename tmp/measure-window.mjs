const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function listTargets() {
  const res = await fetch("http://localhost:9222/json/list");
  return res.json();
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();
    ws.onopen = () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => {
          const msgId = ++id;
          pending.set(msgId, { res, rej });
          ws.send(JSON.stringify({ id: msgId, method, params }));
          setTimeout(() => { if (pending.has(msgId)) { pending.delete(msgId); rej(new Error("cdp timeout " + method)); } }, 10000);
        });
      },
    });
    ws.onerror = () => reject(new Error("ws error"));
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      }
    };
  });
}

async function evalIn(cdp, expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true });
  return r.result?.value;
}

async function waitForTarget(predicate, tries = 40) {
  for (let i = 0; i < tries; i++) {
    const targets = await listTargets();
    const t = targets.find((x) => x.type === "page" && predicate(x));
    if (t) return t;
    await sleep(1000);
  }
  return null;
}

// 1. Find main dashboard window
const main = await waitForTarget((x) => x.url === "http://localhost:5173/");
if (!main) { console.log("no main window"); process.exit(1); }
console.log("main window:", main.url);

const cdp = await connect(main.webSocketDebuggerUrl);
await cdp.send("Runtime.enable");
await sleep(3000);

// 2. Click Articles
const clicked = await evalIn(cdp, `(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const b = btns.find(x => (x.textContent || '').trim() === 'Articles');
  if (!b) return 'no button; body=' + document.body.innerText.slice(0, 80);
  b.click();
  return 'clicked';
})()`);
console.log("click:", clicked);

// 3. Wait for the products window and measure
await sleep(6000);
const products = await waitForTarget((x) => x.url.includes("section=products"));
if (!products) {
  console.log("no products window. targets:", JSON.stringify((await listTargets()).map((t) => t.url)));
  process.exit(1);
}
console.log("products window:", products.url);
const cdpP = await connect(products.webSocketDebuggerUrl);
await cdpP.send("Runtime.enable");
await sleep(3000);
const dims = await evalIn(cdpP, `({
  inner: window.innerWidth + 'x' + window.innerHeight,
  outer: window.outerWidth + 'x' + window.outerHeight,
  screen: screen.width + 'x' + screen.height,
  avail: screen.availWidth + 'x' + screen.availHeight,
  devicePixelRatio: window.devicePixelRatio,
  maximizedGuess: window.outerWidth >= screen.availWidth - 8 && window.outerHeight >= screen.availHeight - 8,
})`);
console.log("PRODUCTS WINDOW DIMENSIONS:", JSON.stringify(dims, null, 2));
process.exit(0);
