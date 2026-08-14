import fs from "node:fs";
import { parse } from "@babel/parser";

const src = fs.readFileSync("apps/web/src/App.tsx", "utf8");
const ast = parse(src, { sourceType: "module", plugins: ["typescript", "jsx"] });

const SKIP = new Set(["loc","start","end","leadingComments","trailingComments","innerComments","comments","extra","tokens","errors","range"]);

function findFn(ast, name) {
  let out = null;
  const walk = (node) => {
    if (!node || typeof node !== "object" || out) return;
    if (Array.isArray(node)) { for (const n of node) walk(n); return; }
    if (node.type === "FunctionDeclaration" && node.id && node.id.name === name) { out = node; return; }
    for (const k of Object.keys(node)) { if (SKIP.has(k)) continue; walk(node[k]); }
  };
  walk(ast);
  return out;
}

function findSection(root, className) {
  let out = null;
  const walk = (node, parent, idx) => {
    if (!node || typeof node !== "object" || out) return;
    if (Array.isArray(node)) { node.forEach((n, i) => walk(n, node, i)); return; }
    if (node.type === "JSXElement") {
      const attrs = node.openingElement.attributes;
      const cls = attrs.find((a) => a.type === "JSXAttribute" && a.name && a.name.name === "className" && a.value && a.value.type === "StringLiteral" && a.value.value.includes(className));
      if (cls) { out = { node, parent, idx }; return; }
    }
    for (const k of Object.keys(node)) { if (SKIP.has(k)) continue; walk(node[k], node, null); }
  };
  walk(root);
  return out;
}

// collect all member-expression refs and bare identifiers read inside a subtree
function collectRefs(node) {
  const members = new Set();
  const idents = new Set();
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === "MemberExpression" && !n.computed && n.property.type === "Identifier") {
      // walk the object to the root identifier
      let obj = n.object;
      while (obj.type === "MemberExpression") obj = obj.object;
      if (obj.type === "Identifier") {
        const path = [];
        let cur = n;
        while (cur.type === "MemberExpression") { path.unshift(cur.property.name); cur = cur.object; }
        members.add(obj.name + "." + path.join("."));
      }
    }
    if (n.type === "Identifier") idents.add(n.name);
    for (const k of Object.keys(n)) { if (SKIP.has(k)) continue; walk(n[k]); }
  };
  walk(node);
  return { members: [...members].sort(), idents: [...idents].sort() };
}

const peFn = findFn(ast, "ProductEditor");
const ret = peFn.body.body.find((s) => s.type === "ReturnStatement");
const root = ret.argument;

for (const marker of ["product-summary-cards", "product-tab-strip", "product-tab-content", "product-col-right"]) {
  const sec = findSection(root, marker);
  if (!sec) { console.log("MISSING:", marker); continue; }
  const { members, idents } = collectRefs(sec.node);
  console.log("=== " + marker + " ===");
  console.log("members:", JSON.stringify(members));
  console.log("idents:", JSON.stringify(idents));
}
