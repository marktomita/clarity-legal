// Before every push: each page stands here as it is made today, and each language is made from the English of today. Leaves with 1 where one is not.
//   node scripts/check-languages.mjs
import fs from "node:fs";
import path from "node:path";
import { ROOT, make } from "./pages.mjs";

const { pages, behind } = make();
const old = [...pages].filter(([rel, text]) => {
  const file = path.join(ROOT, rel);
  return !fs.existsSync(file) || fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== text;
}).map(([rel]) => `${rel} is not what build-pages.mjs writes`);
const wrong = [...behind, ...old];
console.log([...wrong, `${pages.size} pages, ${wrong.length} not in order`].join("\n"));
process.exitCode = wrong.length ? 1 : 0;
