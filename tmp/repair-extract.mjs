import fs from "node:fs";

const path = "apps/web/src/App.tsx";
const lines = fs.readFileSync(path, "utf8").split(/\r?\n/);

function findLine(pred, from = 0) {
  for (let i = from; i < lines.length; i++) {
    if (pred(lines[i])) return i;
  }
  return -1;
}

// ---- A. Component (top of file): strip the stray "{showProductEditor ? (" wrapper ----
const compStart = findLine((l) => l.trim() === "function ProductEditor(props: {");
const compReturn = findLine((l) => l.trim() === "return (", compStart);
if (compStart === -1 || compReturn === -1) throw new Error("component not found");

// The line right after "return (" should be the stray wrapper
if (lines[compReturn + 1].trim() === "{showProductEditor ? (") {
  lines.splice(compReturn + 1, 1);
}
// Find the closing ") : null}" that closes that wrapper: it is the FIRST ") : null}" after compReturn
for (let i = compReturn + 1; i < compStart + 900; i++) {
  if (lines[i].trim() === ") : null}") {
    lines.splice(i, 1);
    break;
  }
}

// ---- B. Delete the misplaced call (the one followed by <ProductEditor) ----
const misplaced = findLine((l) => l.trim() === "{showProductEditor ? (");
if (misplaced === -1) throw new Error("misplaced call not found");
if (lines[misplaced + 1].trim().startsWith("<ProductEditor")) {
  let end = misplaced;
  while (lines[end].trim() !== ") : null}") end++;
  lines.splice(misplaced, end - misplaced + 1);
}

// ---- C. Restore the stock movement context menu tail after "Print movement" ----
const printIdx = findLine((l) => l.includes("<span>Print movement</span>"));
if (printIdx === -1) throw new Error("Print movement not found");
const tail = [
  "                  </button>",
  "                  <button",
  '                    type="button"',
  '                    className="context-menu-item"',
  "                    onClick={() => {",
  "                      openProductDetails(products.find((item) => item.id === selectedStockMovementForContext.productId));",
  "                      setStockMovementContextMenu(null);",
  "                    }}",
  "                  >",
  '                    <Icon name="open" />',
  "                    <span>View product card</span>",
  "                  </button>",
  "                </div>",
  "              ) : null}",
  "",
];
lines.splice(printIdx + 1, 0, ...tail);

// ---- D. Restore the supplier editor opening before its modal-header ----
const supHeader = findLine((l) => l.includes('beginFloatingWindowDrag("supplier-editor"'));
const opening = [
  "              {showSupplierEditor ? (",
  '                <section className="route-page-shell">',
  '                  <div className={`route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel supplier-editor-window ${isSupplierReadOnlyView ? "read-only-editor-window" : ""}`} style={getFloatingWindowStyle("supplier-editor")} onMouseDown={() => focusFloatingWindow("supplier-editor")}>',
];
lines.splice(supHeader, 0, ...opening);

// ---- E. Replace the REAL product editor block with the component call ----
const realStart = findLine((l) => l.trim() === "{showProductEditor ? (");
if (realStart === -1) throw new Error("real editor block not found");
if (!lines[realStart + 1].trim().startsWith("<section className=\"route-page-shell\"")) throw new Error("unexpected block at realStart");
const stockIdx = findLine((l) => l.trim().startsWith('{active === "stock" ? ('));
let realEnd = -1;
for (let i = stockIdx - 1; i >= realStart; i--) {
  if (lines[i].trim() === ") : null}") { realEnd = i; break; }
}
if (realEnd === -1) throw new Error("real block end not found");

const call = [
  '              {showProductEditor ? (',
  "                <ProductEditor",
  '                  key={editingProductId ?? "new"}',
  "                  product={editingProductId ? products.find((item) => item.id === editingProductId) ?? null : null}",
  "                  isProductReadOnlyView={isProductReadOnlyView}",
  "                  categories={categories}",
  "                  suppliers={suppliers}",
  "                  warehouses={warehouses}",
  "                  stockLevels={stockLevels}",
  "                  api={api}",
  "                  mutate={mutate}",
  "                  openProductEditor={openProductEditor}",
  "                  closeProductEditor={closeProductEditor}",
  '                  floatingStyle={getFloatingWindowStyle("product-editor")}',
  '                  onPanelMouseDown={() => focusFloatingWindow("product-editor")}',
  '                  onHeaderMouseDown={(event) => beginFloatingWindowDrag("product-editor", event)}',
  "                  onError={(nextMessage) => setError(nextMessage)}",
  "                />",
  "              ) : null}",
];
lines.splice(realStart, realEnd - realStart + 1, ...call);

fs.writeFileSync(path, lines.join("\r\n"), "utf8");
console.log("OK: repair complete.");
console.log("ProductEditor call occurrences: " + lines.filter((l) => l.includes("<ProductEditor")).length);
