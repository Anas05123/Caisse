import fs from "node:fs";
import { parse } from "@babel/parser";
import generate from "@babel/generator";

const genFn = generate && generate.default ? generate.default : generate;
const gen = (node) => genFn(node, { comments: false, compact: false }).code;

const PATH = "apps/web/src/App.tsx";
const src = fs.readFileSync(PATH, "utf8");
fs.writeFileSync("tmp/App.tsx.before-memo.bak", src, "utf8");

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
    for (const k of Object.keys(node)) { if (SKIP.has(k)) continue; walk(node[k]); }
  };
  walk(root);
  return out;
}

// deep clone a node (strip positional fields)
function clone(node) {
  if (!node || typeof node !== "object") return node;
  if (Array.isArray(node)) return node.map(clone);
  const out = {};
  for (const k of Object.keys(node)) { if (SKIP.has(k)) continue; out[k] = clone(node[k]); }
  return out;
}

// rewrite setProductForm({ ...productForm, x: v }) -> setProductForm(prev => ({ ...prev, x: v }))
function toFunctionalUpdates(node) {
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "setProductForm" &&
        n.arguments.length === 1 && n.arguments[0].type === "ObjectExpression") {
      const props = n.arguments[0].properties;
      if (props.some((p) => p.type === "SpreadElement" && p.argument.type === "Identifier" && p.argument.name === "productForm")) {
        const rest = props.filter((p) => !(p.type === "SpreadElement" && p.argument.type === "Identifier" && p.argument.name === "productForm"));
        n.arguments[0] = {
          type: "ArrowFunctionExpression",
          params: [{ type: "Identifier", name: "prev" }],
          body: {
            type: "ObjectExpression",
            properties: [
              { type: "SpreadElement", argument: { type: "Identifier", name: "prev" } },
              ...rest.map(clone),
            ],
          },
        };
        return;
      }
    }
    for (const k of Object.keys(n)) { if (SKIP.has(k)) continue; walk(n[k]); }
  };
  walk(node);
}

// build a member expression AST like productForm.code from "productForm.code"
function memberExpr(path) {
  const parts = path.split(".");
  let node = { type: "Identifier", name: parts[0] };
  for (let i = 1; i < parts.length; i++) {
    node = { type: "MemberExpression", object: node, property: { type: "Identifier", name: parts[i] }, computed: false };
  }
  return node;
}

const peFn = findFn(ast, "ProductEditor");
const retIdx = peFn.body.body.findIndex((s) => s.type === "ReturnStatement");
if (retIdx === -1) throw new Error("return not found");
const retStmt = peFn.body.body[retIdx];
const root = retStmt.argument;
const returnOffset = retStmt.start;

const SECTIONS = [
  { marker: "product-summary-cards", varName: "summaryCardsJsx", deps: ["productForm.code","productForm.barcode","productForm.wholesalePrice","productForm.taxRate"] },
  { marker: "product-tab-strip", varName: "tabStripJsx", deps: ["productTab"] },
  { marker: "product-tab-content", varName: "tabContentJsx", deps: ["productTab","isProductReadOnlyView","productFormErrors","suppliers","currentEditingProduct","productRemiseAchatMode","productRemiseVenteMode","productForm.description","productForm.purchasePrice","productForm.reorderPoint","productForm.retailPrice","productForm.taxRate","productForm.wholesalePrice"] },
  { marker: "product-col-right", varName: "infoSidebarJsx", deps: ["productForm.barcode","productForm.code","productForm.isActive","productForm.taxRate","currentProductTotalStock","currentProductReserved","currentProductAvailable","currentEditingProductCategoryName"] },
];

// apply transforms in order (each subsequent find runs on the mutated tree)
const edits = []; // { start, end, text }
const consts = [];
for (const s of SECTIONS) {
  const sec = findSection(root, s.marker);
  if (!sec) throw new Error("section not found: " + s.marker);
  const cloned = clone(sec.node);
  toFunctionalUpdates(cloned);

  const jsxNode = { type: "ParenthesizedExpression", expression: cloned };
  const arrow = { type: "ArrowFunctionExpression", params: [], body: jsxNode };
  const call = {
    type: "CallExpression",
    callee: { type: "Identifier", name: "useMemo" },
    arguments: [arrow, { type: "ArrayExpression", elements: s.deps.map(memberExpr) }],
  };
  const decl = {
    type: "VariableDeclaration",
    kind: "const",
    declarations: [{ type: "VariableDeclarator", id: { type: "Identifier", name: s.varName }, init: call }],
  };
  consts.push(gen(decl));

  // replace section text with {varName}
  edits.push({ start: sec.node.start, end: sec.node.end, text: "{" + s.varName + "}" });

  // remove the node from the tree (so later finds see the current structure)
  const parent = sec.parent;
  if (Array.isArray(parent)) parent.splice(sec.idx, 1);
  else if (parent && parent.children) parent.children.splice(sec.idx, 1);
  else throw new Error("unsupported parent");
}

// build the final text
let out = src;
// apply edits from the end to keep offsets valid
edits.sort((a, b) => b.start - a.start);
for (const e of edits) {
  out = out.slice(0, e.start) + e.text + out.slice(e.end);
}
// insert the const statements before the return statement (returnOffset is in the ORIGINAL offsets;
// all edits are after the return? no — sections are inside the return. compute shifted return offset)
let shift = 0;
for (const e of edits) { if (e.start < returnOffset) shift += e.text.length - (e.end - e.start); }
const insertAt = returnOffset + shift;
const constBlock = consts.join("\n\n") + "\n\n";
out = out.slice(0, insertAt) + constBlock + out.slice(insertAt);

// normalize inserted text to CRLF
const inserted = out.slice(insertAt - constBlock.length, insertAt);
const crlfInserted = inserted.replace(/\r?\n/g, "\r\n");
out = out.slice(0, insertAt - constBlock.length) + crlfInserted + out.slice(insertAt);

fs.writeFileSync(PATH, out, "utf8");
console.log("OK. consts:", consts.length, "edits:", edits.length);
console.log("--- const block ---");
console.log(consts.join("\n\n").slice(0, 900));
