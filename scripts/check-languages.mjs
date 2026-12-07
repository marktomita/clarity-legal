// Every language page of the Privacy Policy and the Terms of Use was made from the current English:
// each <code>/<doc>.html exists, names the English it was made from by the hash of English <main>,
// and carries its own lang and dir. Run before every push.
//   node scripts/check-languages.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = ["privacy", "terms"];
const LANGS = JSON.parse(fs.readFileSync(path.join(ROOT, "languages.json"), "utf8"));

export const mainOf = (html) => {
  const a = html.indexOf("<main>"), b = html.indexOf("</main>");
  if (a < 0 || b < a) throw new Error("no <main>");
  return html.slice(a + 6, b);
};
export const sourceHash = (englishHtml) => crypto.createHash("sha256").update(mainOf(englishHtml), "utf8").digest("hex");
export const sourceMeta = (doc, hash) => `<meta name="cf-source" content="${doc}.html ${hash}">`;

export const problemsOf = (read) => {
  const out = [];
  for (const doc of DOCS) {
    const en = read(`${doc}.html`);
    if (en == null) { out.push(`${doc}.html missing`); continue; }
    const want = sourceMeta(doc, sourceHash(en));
    for (const { code, dir } of LANGS) {
      if (code === "en") continue;
      const f = `${code}/${doc}.html`;
      const page = read(f);
      if (page == null) { out.push(`${f} missing`); continue; }
      if (!page.includes(want)) out.push(`${f} made from another English`);
      if (!page.includes(`<html lang="${code}" dir="${dir}">`)) out.push(`${f} lang or dir wrong`);
      if (!page.includes("<main>")) out.push(`${f} has no <main>`);
    }
  }
  return out;
};

const readFile = (rel) => { const p = path.join(ROOT, rel); return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null; };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const control = problemsOf((rel) => {
    const real = readFile(rel);
    if (rel === "privacy.html" && real != null) return real.replace("</main>", "<p>planted</p></main>");
    return real;
  });
  const fired = control.filter((p) => p.includes("made from another English")).length;
  const problems = problemsOf(readFile);
  for (const p of problems.slice(0, 40)) console.log(`  ${p}`);
  const pages = LANGS.filter((l) => l.code !== "en").length * DOCS.length;
  console.log(`languages ${LANGS.length} pages ${pages} problems ${problems.length} control ${fired > 0 ? "FIRED" : "NOT FIRED"}`);
  console.log(`RESULT ${problems.length === 0 && fired > 0 ? "PASS" : "FAIL"}`);
  process.exit(problems.length === 0 && fired > 0 ? 0 : 1);
}
