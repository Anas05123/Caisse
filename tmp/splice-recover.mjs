import fs from "node:fs";

const TARGET = "apps/web/src/App.tsx";
const anchor = '  const currentProductDefaultWarehouse = warehouses.length > 0 ? warehouses[0]?.name : "-";';

let content = fs.readFileSync(TARGET, "utf8");

// safety backup
fs.writeFileSync("tmp/App.tsx.pre-splice.bak", content, "utf8");

// 1. add Fragment to the react import
const oldImport = 'import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";';
const newImport = 'import { useEffect, useMemo, useRef, useState, Fragment, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";';
if (!content.includes(newImport)) {
  if (!content.includes(oldImport)) throw new Error("react import line not found");
  content = content.split(oldImport).join(newImport);
}

// 2. splice the chunks after the anchor line
const anchorIdx = content.indexOf(anchor);
if (anchorIdx === -1) throw new Error("anchor line not found");
const anchorEnd = anchorIdx + anchor.length;
const rest = content.slice(anchorEnd);

const peChunk = fs.readFileSync("tmp/chunk-product-editor.txt", "utf8");
const appChunk = fs.readFileSync("tmp/chunk-app-top.txt", "utf8");
let insert = "\n" + peChunk + "\n\n" + appChunk;
// normalize to CRLF to match the target file
insert = insert.replace(/\r?\n/g, "\r\n");

content = content.slice(0, anchorEnd) + insert + rest;
fs.writeFileSync(TARGET, content, "utf8");

console.log("Spliced. New line count:", content.split(/\r?\n/).length);
console.log("Fragment import:", content.includes("Fragment,"));
console.log("ProductEditor occurrences:", (content.match(/function ProductEditor/g) || []).length);
console.log("function App occurrences:", (content.match(/function App\(\)/g) || []).length);
console.log("openProductEditor occurrences:", (content.match(/function openProductEditor/g) || []).length);
