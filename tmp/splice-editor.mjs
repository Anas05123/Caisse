import { readFileSync, writeFileSync } from "node:fs";

const appPath = "apps/web/src/App.tsx";
const newPath = "tmp/product-editor-new.txt";

let content = readFileSync(appPath, "utf8");
const replacement = readFileSync(newPath, "utf8");

const startMarker = '<div className="product-tarif-layout">';
const endMarker = "                </section>\n              ) : null}";

const start = content.indexOf(startMarker);
if (start === -1) {
  console.error("START MARKER NOT FOUND");
  process.exit(1);
}

// The end marker must come after the start marker (product editor's own section close)
const endMatch = /<\/section>\r?\n {14}\) : null\}/.exec(content.slice(start));
if (!endMatch) {
  console.error("END MARKER NOT FOUND");
  process.exit(1);
}
const end = start + endMatch.index;

const before = content.slice(0, start);
const after = content.slice(end);

// replacement already ends with the two closing </div> lines and a trailing newline;
// ensure it ends with exactly the editor-window close so </section> follows directly.
const trimmed = replacement.replace(/\s+$/, "\n");

const next = before + trimmed + after;
writeFileSync(appPath, next);

console.log("Spliced OK.");
console.log("Replaced length:", end - start, "with:", trimmed.length);
