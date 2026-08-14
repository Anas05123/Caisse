import fs from "node:fs";
import { parse } from "@babel/parser";
import generate from "@babel/generator";

const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const genFn = generate && generate.default ? generate.default : generate;
const gen = (node) => genFn(node, { comments: false, compact: false, jsescOption: { minimal: true } }).code;

const PE_SRC = read("tmp/recovery/ProductEditor.recovered.js");
const APP_SRC = read("tmp/recovery/App.recovered.js");

const peAst = parse(PE_SRC, { sourceType: "module", plugins: ["jsx"] });
const appAst = parse(APP_SRC, { sourceType: "module", plugins: ["jsx"] });

const SKIP = new Set(["loc", "start", "end", "leadingComments", "trailingComments", "innerComments", "comments", "extra", "tokens", "errors", "range"]);

function findFunction(ast, name) {
  let out = null;
  const walk = (node) => {
    if (!node || typeof node !== "object" || out) return;
    if (Array.isArray(node)) { for (const n of node) walk(n); return; }
    if (node.type === "FunctionDeclaration" && node.id && node.id.type === "Identifier" && node.id.name === name) { out = node; return; }
    for (const k of Object.keys(node)) { if (SKIP.has(k)) continue; walk(node[k]); }
  };
  walk(ast);
  return out;
}

function stripSelfAssignments(ast) {
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (node.type === "ArrowFunctionExpression" && node.body.type === "BlockStatement") {
      const s = node.body.body;
      if (s.length && s[0].type === "VariableDeclaration") {
        const d = s[0].declarations[0];
        if (d && d.id && d.id.type === "Identifier" && d.init && d.init.type === "Identifier" && d.id.name === d.init.name) {
          s.shift();
        }
      }
    }
    for (const k of Object.keys(node)) { if (SKIP.has(k)) continue; walk(node[k]); }
  };
  walk(ast);
}

function isJsxCall(node) {
  return node && node.type === "CallExpression" && node.callee.type === "Identifier" &&
    (node.callee.name === "jsxDEV" || node.callee.name === "jsxsDEV");
}

function nameFromType(typeNode) {
  if (typeNode.type === "StringLiteral") return { type: "JSXIdentifier", name: typeNode.value };
  if (typeNode.type === "Identifier") return { type: "JSXIdentifier", name: typeNode.name };
  if (typeNode.type === "MemberExpression" && !typeNode.computed) {
    return { type: "JSXMemberExpression", object: typeNode.object, property: { type: "JSXIdentifier", name: typeNode.property.name } };
  }
  return { type: "JSXIdentifier", name: gen(typeNode) };
}

function safePlainText(v) {
  return /^[^{}<>\r\n]+$/.test(v) && !/^\s|\s$/.test(v) && v.length > 0;
}

function childrenToJsxChildren(node) {
  if (node == null) return [];
  if (node.type === "ArrayExpression") {
    return node.elements.filter(Boolean).flatMap((el) => childrenToJsxChildren(el));
  }
  if (node.type === "JSXElement" || node.type === "JSXFragment") return [node];
  if (node.type === "StringLiteral") {
    return safePlainText(node.value)
      ? [{ type: "JSXText", value: node.value }]
      : [{ type: "JSXExpressionContainer", expression: node }];
  }
  return [{ type: "JSXExpressionContainer", expression: node }];
}

function buildJsxElement(call) {
  const [typeNode, propsNode, keyNode] = call.arguments;
  const name = nameFromType(typeNode);
  const attrs = [];
  let children = null;
  for (const p of propsNode.properties) {
    if (p.type === "SpreadElement") {
      attrs.push({ type: "JSXSpreadAttribute", argument: convert(p.argument) });
      continue;
    }
    const k = p.key.type === "Identifier" ? p.key.name : p.key.type === "StringLiteral" ? p.key.value : null;
    if (k == null) continue;
    if (k === "children") { children = convert(p.value); continue; }
    const valNode = convert(p.value);
    const value = valNode.type === "StringLiteral"
      ? valNode
      : { type: "JSXExpressionContainer", expression: valNode };
    attrs.push({ type: "JSXAttribute", name: { type: "JSXIdentifier", name: k }, value });
  }
  if (keyNode && !(keyNode.type === "UnaryExpression" && keyNode.operator === "void") && keyNode.type !== "NullLiteral") {
    attrs.push({ type: "JSXAttribute", name: { type: "JSXIdentifier", name: "key" }, value: { type: "JSXExpressionContainer", expression: convert(keyNode) } });
  }
  const childNodes = children ? childrenToJsxChildren(children) : [];
  const selfClosing = childNodes.length === 0;
  const openingElement = { type: "JSXOpeningElement", name, attributes: attrs, selfClosing };
  return {
    type: "JSXElement",
    openingElement,
    closingElement: selfClosing ? null : { type: "JSXClosingElement", name: { ...name } },
    children: childNodes,
  };
}

function convert(node) {
  if (Array.isArray(node)) return node.map((n) => convert(n));
  if (isJsxCall(node)) return buildJsxElement(node);
  if (!node || typeof node !== "object") return node;
  for (const k of Object.keys(node)) {
    if (SKIP.has(k)) continue;
    const v = node[k];
    if (v && typeof v === "object") node[k] = convert(v);
  }
  return node;
}

const RENAMES = {
  productForm2: "productForm",
  setProductFormErrors2: "setProductFormErrors",
  product2: "product",
  nextRuntime2: "nextRuntime",
  document2: "document",
};
const applyRenames = (text) =>
  text.replace(/\b(productForm2|setProductFormErrors2|product2|nextRuntime2|document2)\b/g, (m) => RENAMES[m]);

const indent = (text, spaces) => {
  const pad = " ".repeat(spaces);
  return text.split("\n").map((l) => (l ? pad + l : l)).join("\n");
};

// ================= ProductEditor chunk =================
stripSelfAssignments(peAst);
convert(peAst);
const peFn = findFunction(peAst, "ProductEditor");
if (!peFn) throw new Error("ProductEditor not found");
const peStatements = peFn.body.body;
const peValidate = peStatements.find((s) => s.type === "FunctionDeclaration" && s.id && s.id.name === "validateProductForm");
const peSave = peStatements.find((s) => s.type === "FunctionDeclaration" && s.id && s.id.name === "saveProductForm");
const peReturn = peStatements.find((s) => s.type === "ReturnStatement");
if (!peValidate || !peSave || !peReturn) throw new Error("ProductEditor statements missing");

const peJsx = gen(peReturn.argument);
const peChunk = [
  "",
  indent(gen(peValidate), 2),
  "",
  indent(gen(peSave), 2),
  "",
  "  return (",
  indent(peJsx, 4),
  "  );",
  "}",
].join("\n");

// ================= App top chunk =================
convert(appAst);
const appFn = findFunction(appAst, "App");
if (!appFn) throw new Error("App not found");
const appBody = appFn.body.body;
if (appBody.length && appBody[0].type === "ExpressionStatement" && appBody[0].expression.type === "CallExpression" &&
    appBody[0].expression.callee.type === "Identifier" && appBody[0].expression.callee.name.startsWith("_s")) {
  appBody.shift();
}
for (let i = appBody.length - 1; i >= 0; i--) {
  const s = appBody[i];
  if (s.type === "FunctionDeclaration" && s.id && (s.id.name === "validateProductForm" || s.id.name === "persistProductForm")) {
    appBody.splice(i, 1);
  }
}
const endIdx = appBody.findIndex((s) => s.type === "FunctionDeclaration" && s.id && s.id.name === "openProductEditor");
if (endIdx === -1) throw new Error("openProductEditor not found");
const appTopStatements = appBody.slice(0, endIdx);
const appChunk = "function App() {\n" + indent(appTopStatements.map((s) => gen(s)).join("\n\n"), 2) + "\n";

// ================= write =================
const peFinal = applyRenames(peChunk);
const appFinal = applyRenames(appChunk);
fs.writeFileSync("tmp/chunk-product-editor.txt", peFinal, "utf8");
fs.writeFileSync("tmp/chunk-app-top.txt", appFinal, "utf8");

// ================= diagnostics =================
console.log("ProductEditor chunk lines:", peFinal.split("\n").length);
console.log("App top chunk lines:", appChunk.split("\n").length);
const bad = (t) => /jsxDEV|jsxsDEV|_s\(|_s2\(|productForm2|setProductFormErrors2|product2|\bpersistProductForm\b|columnNumber/.test(t);
console.log("ProductEditor bad lines:", peFinal.split("\n").filter((l) => bad(l)).length);
console.log("App top bad lines:", appChunk.split("\n").filter((l) => bad(l)).length);
console.log("----- ProductEditor head -----");
console.log(peFinal.split("\n").slice(0, 8).join("\n"));
console.log("----- ProductEditor tail -----");
console.log(peFinal.split("\n").slice(-8).join("\n"));
console.log("----- App head -----");
console.log(appChunk.split("\n").slice(0, 8).join("\n"));
console.log("----- App tail -----");
console.log(appChunk.split("\n").slice(-6).join("\n"));
