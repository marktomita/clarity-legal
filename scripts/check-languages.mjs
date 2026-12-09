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
// the English's text, read with its line ends in one form, since a checkout may write either
export const sourceHash = (englishHtml) => crypto.createHash("sha256").update(mainOf(englishHtml).replace(/\r\n/g, "\n"), "utf8").digest("hex");
export const sourceMeta = (doc, hash) => `<meta name="cf-source" content="${doc}.html ${hash}">`;
// each translated fragment names, on its first line, the English it was made from; the page carries that record, never
// the English current at build time, so a fragment left behind by an English change reads as made from another English
export const RECORD = /^<!-- cf-source (privacy|terms)\.html ([0-9a-f]{64}) -->\r?\n/;
export const recordOf = (fragment, doc) => { const m = RECORD.exec(fragment); return m && m[1] === doc ? m[2] : null; };

export const problemsOf = (read) => {
  const out = [];
  for (const doc of DOCS) {
    const en = read(`${doc}.html`);
    if (en == null) { out.push(`${doc}.html missing`); continue; }
    const hash = sourceHash(en), want = sourceMeta(doc, hash);
    for (const { code, dir } of LANGS) {
      if (code === "en") continue;
      const s = `src/${code}/${doc}.main.html`;
      const frag = read(s);
      if (frag == null) out.push(`${s} missing`);
      else if (recordOf(frag, doc) !== hash) out.push(`${s} made from another English`);
      const f = `${code}/${doc}.html`;
      const page = read(f);
      if (page == null) { out.push(`${f} missing`); continue; }
      if (!page.includes(want)) out.push(`${f} made from another English`);
      else if (frag != null && !page.includes(frag.replace(RECORD, "").trim().replace(/src="logo\.png"/g, 'src="../logo.png"'))) out.push(`${f} not built from its fragment`);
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
