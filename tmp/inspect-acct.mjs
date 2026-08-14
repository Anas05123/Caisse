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
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return r.result?.value;
}

const targets = await listTargets();
const acct = targets.find((x) => x.url.includes("section=accounting"));
if (!acct) {
  console.log("NO accounting window. Targets:", JSON.stringify(targets.map((t) => t.url)));
  process.exit(1);
}
console.log("found accounting window:", acct.url);
const cdp = await connect(acct.webSocketDebuggerUrl);
await cdp.send("Runtime.enable");
await sleep(2000);
const result = await evalIn(cdp, `(() => {
  const root = document.querySelector('#root');
  const bodyText = document.body ? document.body.innerText : '';
  return {
    rootLen: root ? root.innerHTML.length : -1,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    bodyTextPreview: bodyText.slice(0, 400),
    hasTva: bodyText.includes('TVA collecte'),
    hasConnexion: bodyText.includes('Connexion'),
    hasChargement: bodyText.includes('Chargement'),
    windowInner: window.innerWidth + 'x' + window.innerHeight,
  };
})()`);
console.log("INSPECT:", JSON.stringify(result, null, 2));
console.log("CONSOLE EVENTS:", JSON.stringify(cdp.consoleEvents.slice(0, 30), null, 2));
process.exit(0);
