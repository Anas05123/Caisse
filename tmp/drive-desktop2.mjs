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

    ws.onopen = () => resolve({
      ws,
      consoleEvents,
      send(method, params = {}) {
        return new Promise((res, rej) => {
          const msgId = ++id;
          pending.set(msgId, { res, rej });
          ws.send(JSON.stringify({ id: msgId, method, params }));
        });
      },
    });
    ws.onerror = () => reject(new Error("ws error"));
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method === "Runtime.consoleAPICalled") {
        consoleEvents.push({ type: msg.params.type, args: msg.params.args.map((a) => a.value !== undefined ? a.value : (a.description ?? "")).join(" ") });
      } else if (msg.method === "Runtime.exceptionThrown") {
        consoleEvents.push({ type: "exception", args: msg.params.exceptionDetails.text + " " + (msg.params.exceptionDetails.exception?.description ?? "") });
      }
    };
  });
}

async function evalIn(cdp, expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return r.result?.value;
}

async function waitForTarget(predicate, tries = 30) {
  for (let i = 0; i < tries; i++) {
    const targets = await listTargets();
    const t = targets.find((x) => x.type === "page" && predicate(x));
    if (t) return t;
    await sleep(1000);
  }
  return null;
}

async function main() {
  // 1. find login window
  let login = await waitForTarget((x) => x.url.includes("window=login"));
  if (!login) {
    // maybe already logged in
    login = await waitForTarget((x) => x.url.includes("localhost:5173"));
  }
  if (!login) throw new Error("no window found");
  console.log("login window:", login.url);

  const cdp = await connect(login.webSocketDebuggerUrl);
  await cdp.send("Runtime.enable");

  // 2. ensure login page visible and submit
  await sleep(1000);
  const state = await evalIn(cdp, `(() => {
    const body = document.body ? document.body.innerText : '';
    const hasLogin = body.includes('Connexion') || body.includes('Sign In') || body.includes('Se connecter');
    const btns = Array.from(document.querySelectorAll('button'));
    const submit = btns.find(b => /Se connecter|Sign In/.test(b.textContent || ''));
    return { hasLogin, submitFound: !!submit, bodyPreview: body.slice(0, 120) };
  })()`);
  console.log("login state:", JSON.stringify(state));

  if (state.hasLogin) {
    // ensure fields are filled; the app prefills admin@grossiste.local / 55
    await evalIn(cdp, `(() => {
      const inputs = Array.from(document.querySelectorAll('input'));
      const email = inputs.find(i => (i.type === 'email' || i.name === 'email' || (i.autocomplete === 'username')));
      const pw = inputs.find(i => i.type === 'password');
      const set = (el, val) => {
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      set(email || inputs[0], email ? (email.value || 'admin@grossiste.local') : 'admin@grossiste.local');
      set(pw || inputs[1], pw ? (pw.value || '55') : '55');
      return { emailVal: (email||inputs[0]).value, pwVal: (pw||inputs[1]).value };
    })()`);
    const clicked = await evalIn(cdp, `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const submit = btns.find(b => /Se connecter|Sign In/.test(b.textContent || ''));
      if (!submit) return 'no submit btn';
      submit.click();
      return 'clicked';
    })()`);
    console.log("login click:", clicked);
  }

  // 3. wait for dashboard window (valid session -> openDashboard)
  await sleep(6000);
  const dashboard = await waitForTarget((x) => !x.url.includes("window=login") && !x.url.includes("section="));
  if (!dashboard) {
    console.log("NO dashboard window after login; targets:", JSON.stringify((await listTargets()).map(p => ({ url: p.url, title: p.title }))));
    // check login window state
    const st = await evalIn(cdp, `document.body ? document.body.innerText.slice(0, 150) : ''`);
    console.log("login window now:", st);
    process.exit(0);
  }
  console.log("dashboard window:", dashboard.url);

  // 4. click Comptabilite in the dashboard
  const cdpD = await connect(dashboard.webSocketDebuggerUrl);
  await cdpD.send("Runtime.enable");
  await sleep(2500);
  const clickResult = await evalIn(cdpD, `(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find(x => (x.textContent || '').trim() === 'Comptabilite');
    if (!b) return 'no comptabilite button; body=' + document.body.innerText.slice(0, 100);
    b.click();
    return 'clicked comptabilite';
  })()`);
  console.log("click:", clickResult);

  // 5. find accounting window and inspect
  await sleep(6000);
  const acct = await waitForTarget((x) => x.url.includes("section=accounting"));
  if (!acct) {
    console.log("NO accounting window found. All targets:", JSON.stringify((await listTargets()).map(p => ({ url: p.url, title: p.title }))));
    process.exit(0);
  }
  console.log("accounting window:", acct.url);
  const cdpA = await connect(acct.webSocketDebuggerUrl);
  await cdpA.send("Runtime.enable");
  await sleep(4000);
  const result = await evalIn(cdpA, `(() => {
    const root = document.querySelector('#root');
    return {
      rootLen: root ? root.innerHTML.length : -1,
      bodyText: document.body ? document.body.innerText.slice(0, 300) : '',
      bodyBg: getComputedStyle(document.body).backgroundColor,
      hasAccounting: document.body.innerText.includes('Comptabilite') || document.body.innerText.includes('TVA collecte'),
    };
  })()`);
  console.log("ACCOUNTING WINDOW:", JSON.stringify({ ...result, consoleEvents: cdpA.consoleEvents.slice(0, 25) }, null, 2));
  process.exit(0);
}

main().catch((e) => {
  console.error("DRIVER ERROR:", e.message);
  process.exit(1);
});
