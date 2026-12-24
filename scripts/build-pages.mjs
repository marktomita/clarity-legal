// Writes every page of the Privacy Policy and the Terms of Use, the English included; its <main> stays as it is. All are made before the first is written.
//   node scripts/build-pages.mjs
import fs from "node:fs";
import path from "node:path";
import { ROOT, make } from "./pages.mjs";

const { pages, behind } = make();
for (const [rel, text] of pages) {
  fs.mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel), text);
}
console.log([`${pages.size} pages written`, ...behind].join("\n"));
