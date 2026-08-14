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
    const consoleEvents = [];
    const timer = setTimeout(() => reject(new Error("connect timeout")), 8000);
    ws.onopen = () => {
      clearTimeout(timer);
      resolve({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const msgId = ++id;
            pending.set(msgId, { res, rej });
            ws.send(JSON.stringify({ id: msgId, method, params }));
            setTimeout(() => { if (pending.has(msgId)) { pending.delete(msgId); rej(new Error("cdp timeout " + method)); } }, 10000);
          });
        },
      });
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("ws error")); };
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      } else if (msg.method === "Runtime.consoleAPICalled") {
        consoleEvents.push({ type: msg.params.type, args: msg.params.args.map((a) => a.value !== undefined ? a.value : (a.description ?? "")).join(" ") });
      } else if (msg.method === "Runtime.exceptionThrown") {
        consoleEvents.push({ type: "exception", args: (msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text) });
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

console.log("STEP 1: waiting for login window...");
let login = await waitForTarget((x) => x.url.includes("window=login"));
if (!login) {
  login = await waitForTarget((x) => x.url.includes("localhost:5173"));
}
if (!login) { console.log("FAIL: no window"); process.exit(1); }
console.log("login window:", login.url);

const cdp = await connect(login.webSocketDebuggerUrl);
await cdp.send("Runtime.enable");
await sleep(1500);

const state = await evalIn(cdp, `(() => {
  const body = document.body ? document.body.innerText : '';
  return { hasLogin: body.includes('Connexion') || body.includes('Se connecter') || body.includes('Sign In'), preview: body.slice(0, 100) };
})()`);
console.log("state:", JSON.stringify(state));

if (state.hasLogin) {
  await evalIn(cdp, `(() => {
    const inputs = Array.from(document.querySelectorAll('input'));
    const email = inputs.find(i => i.type === 'email') || inputs[0];
    const pw = inputs.find(i => i.type === 'password') || inputs[1];
    const set = (el, val) => {
      if (!el) return;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    set(email, 'admin@grossiste.local');
    set(pw, '55');
    return 'filled';
  })()`);
  const clicked = await evalIn(cdp, `(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const submit = btns.find(b => /Se connecter|Sign In/.test(b.textContent || ''));
    if (!submit) return 'no submit';
    submit.click();
    return 'clicked';
  })()`);
  console.log("login submit:", clicked);
} else {
  console.log("already logged in (no login page)");
}

console.log("STEP 2: waiting for dashboard window...");
await sleep(5000);
const dashboard = await waitForTarget((x) => !x.url.includes("window=login") && !x.url.includes("section="));
if (!dashboard) {
  console.log("FAIL: no dashboard. targets:", JSON.stringify((await listTargets()).map((t) => t.url)));
  process.exit(1);
}
console.log("dashboard:", dashboard.url);

console.log("STEP 3: clicking Comptabilite...");
const cdpD = await connect(dashboard.webSocketDebuggerUrl);
await cdpD.send("Runtime.enable");
await sleep(3000);
const clickResult = await evalIn(cdpD, `(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const b = btns.find(x => (x.textContent || '').trim() === 'Comptabilite');
  if (!b) return 'no button; body=' + document.body.innerText.slice(0, 80);
  b.click();
  return 'clicked';
})()`);
console.log("click:", clickResult);

console.log("STEP 4: waiting for accounting window...");
await sleep(5000);
const acct = await waitForTarget((x) => x.url.includes("section=accounting"));
if (!acct) {
  console.log("FAIL: no accounting window. targets:", JSON.stringify((await listTargets()).map((t) => t.url)));
  process.exit(1);
}
console.log("accounting:", acct.url);

console.log("STEP 5: inspecting accounting window...");
const cdpA = await connect(acct.webSocketDebuggerUrl);
await cdpA.send("Runtime.enable");
await sleep(4000);
const result = await evalIn(cdpA, `(() => {
  const root = document.querySelector('#root');
  const bodyText = document.body ? document.body.innerText : '';
  return {
    rootLen: root ? root.innerHTML.length : -1,
    bodyTextPreview: bodyText.slice(0, 300),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    hasTva: bodyText.includes('TVA collecte'),
    hasConnexion: bodyText.includes('Connexion'),
    hasChargement: bodyText.includes('Chargement'),
  };
})()`);
console.log("RESULT:", JSON.stringify(result, null, 2));
console.log("CONSOLE:", JSON.stringify(cdpA.consoleEvents.slice(0, 25), null, 2));
process.exit(0);
