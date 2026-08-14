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

    ws.onopen = () => {
      resolve({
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
    };
    ws.onerror = (e) => reject(new Error("ws error " + JSON.stringify(e)));
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method === "Runtime.consoleAPICalled") {
        consoleEvents.push({
          type: msg.params.type,
          args: msg.params.args.map((a) => (a.value !== undefined ? a.value : a.description ?? "")).join(" "),
        });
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

async function main() {
  const target = process.argv[2] ?? "dashboard";
  const debugWs = process.argv[3]; // optional pre-resolved websocket url
  let wsUrl = debugWs;

  if (!wsUrl) {
    for (let i = 0; i < 30; i++) {
      try {
        const targets = await listTargets();
        const t = targets.find((x) => x.type === "page");
        if (t) { wsUrl = t.webSocketDebuggerUrl; break; }
      } catch { /* retry */ }
      await sleep(1000);
    }
  }
  if (!wsUrl) throw new Error("no page target found");

  const cdp = await connect(wsUrl);
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");

  // Wait for app to be interactive
  let ready = false;
  for (let i = 0; i < 20; i++) {
    ready = await evalIn(cdp, `!!document.querySelector('#root') && document.querySelector('#root').children.length > 0`);
    if (ready) break;
    await sleep(500);
  }
  const url = await evalIn(cdp, "location.href");
  const rootLen = await evalIn(cdp, `document.querySelector('#root') ? document.querySelector('#root').innerHTML.length : -1`);
  const bodyText = await evalIn(cdp, `document.body ? document.body.innerText.slice(0, 200) : ''`);
  console.log(JSON.stringify({ windowUrl: url, rootLen, bodyText, target }, null, 2));

  if (target === "dashboard") {
    // click Comptabilite in sidebar
    const clicked = await evalIn(cdp, `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(x => (x.textContent || '').trim() === 'Comptabilite');
      if (!b) return 'no button';
      b.click();
      return 'clicked';
    })()`);
    console.log("clickComptabilite:", clicked);
  }

  await sleep(6000);

  // Find the accounting window
  const targets2 = await listTargets();
  const pages = targets2.filter((x) => x.type === "page");
  console.log("targets:", JSON.stringify(pages.map((p) => ({ url: p.url, title: p.title }))));

  const acct = pages.find((p) => p.url.includes("section=accounting"));
  if (!acct) {
    console.log("NO accounting window found");
    process.exit(0);
  }

  const cdp2 = await connect(acct.webSocketDebuggerUrl);
  await cdp2.send("Runtime.enable");
  await sleep(3000);
  const acctUrl = await evalIn(cdp2, "location.href");
  const acctRootLen = await evalIn(cdp2, `document.querySelector('#root') ? document.querySelector('#root').innerHTML.length : -1`);
  const acctBodyText = await evalIn(cdp2, `document.body ? document.body.innerText.slice(0, 300) : ''`);
  const bodyBg = await evalIn(cdp2, `getComputedStyle(document.body).backgroundColor`);
  const rootHtml = await evalIn(cdp2, `document.querySelector('#root') ? document.querySelector('#root').innerHTML.slice(0, 200) : 'NO ROOT'`);
  console.log(JSON.stringify({ acctUrl, acctRootLen, acctBodyText, bodyBg, rootHtml, consoleEvents: cdp2.consoleEvents.slice(0, 20) }, null, 2));
  process.exit(0);
}

main().catch((e) => {
  console.error("DRIVER ERROR:", e.message);
  process.exit(1);
});
