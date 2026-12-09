// Builds every language page of the Privacy Policy and the Terms of Use from its translated <main> fragment
// (src/<code>/<doc>.main.html), stamped with the English it was made from, and puts the language list and the
// language picker on every page, English included. The English <main> is never rewritten.
//   node scripts/build-pages.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sourceMeta, RECORD, recordOf } from "./check-languages.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = ["privacy", "terms"];
const LANGS = JSON.parse(fs.readFileSync(path.join(ROOT, "languages.json"), "utf8"));
const CODES = LANGS.map((l) => l.code);

const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); return i < 0 || j < 0 ? null : s.slice(i + a.length, j); };
const styleOf = (html) => between(html, "<style>", "</style>");
const titleOf = (main) => (between(main, "<h1>", "</h1>") || "").replace(/<[^>]+>/g, "").trim();

const NAV_CSS = ".langs{max-width:860px;margin:0 auto;padding:0 20px 48px;color:var(--muted);font-size:14px}.langs ul{list-style:none;padding:0;margin:8px 0 0;display:flex;flex-wrap:wrap;gap:6px 16px}.langs li{margin:0}";
// the open language is named as the current one, not as a link to itself
const navOf = (doc, here, up) => `<nav class="langs" aria-label="Languages"><ul>${LANGS.map((l) => {
  if (l.code === here) return `<li aria-current="page" lang="${l.code}">${l.nativeName}</li>`;
  const href = l.code === "en" ? `${up}${doc}.html?lang=en` : `${up}${l.code}/${doc}.html`;
  return `<li><a href="${href}" hreflang="${l.code}" lang="${l.code}">${l.nativeName}</a></li>`;
}).join("")}</ul></nav>`;
const PICK = `<script>(function(){var C=${JSON.stringify(CODES)};var d=location.pathname.split("/").pop()||"privacy.html";
var q=new URLSearchParams(location.search).get("lang");var pick=function(t){if(!t)return null;var low=String(t).toLowerCase();
for(var i=0;i<C.length;i++)if(C[i].toLowerCase()===low)return C[i];try{var m=new Intl.Locale(t).maximize();if(m.language==="zh")return m.script==="Hant"?"zh-Hant":"zh-Hans";
if(m.language==="pt")return m.region==="BR"?"pt-BR":"pt-PT";if(m.language==="no")return "nb";for(var j=0;j<C.length;j++)if(C[j].split("-")[0]===m.language)return C[j];}catch(e){}return null;};
var want=q?pick(q):null;if(!want&&!q){var ls=navigator.languages||[navigator.language];for(var k=0;k<ls.length&&!want;k++)want=pick(ls[k]);}
if(want&&want!=="en")location.replace(want+"/"+d);})();</script>`;

// every page is made and every fragment's record read before anything is written, so a fragment with no record leaves
// every page as it was
const build = () => {
  const out = [];
  for (const doc of DOCS) {
    const enPath = path.join(ROOT, `${doc}.html`);
    const en = fs.readFileSync(enPath, "utf8");
    const style = styleOf(en);
    const enBody = en.slice(0, en.indexOf("</main>") + 7);
    const enHead = en.includes(".langs{") ? enBody : enBody.replace("</style>", `${NAV_CSS}\n</style>`);
    out.push([enPath, `${enHead}\n${navOf(doc, "en", "")}\n${PICK}\n</body>\n</html>\n`]);
    for (const { code, dir } of LANGS) {
      if (code === "en") continue;
      const src = path.join(ROOT, "src", code, `${doc}.main.html`);
      if (!fs.existsSync(src)) continue;
      const raw = fs.readFileSync(src, "utf8");
      const made = recordOf(raw, doc);
      if (!made) throw new Error(`src/${code}/${doc}.main.html names no English it was made from; nothing written`);
      const main = raw.replace(RECORD, "").trim();
      out.push([path.join(ROOT, code, `${doc}.html`), `<!doctype html>\n<html lang="${code}" dir="${dir}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n${sourceMeta(doc, made)}\n<title>${titleOf(main)}</title>\n<link rel="icon" href="data:,">\n<link rel="alternate" hreflang="en" href="../${doc}.html?lang=en">\n<style>${style}${NAV_CSS}\n</style>\n</head>\n<body>\n<main>\n${main.replace(/src="logo\.png"/g, 'src="../logo.png"')}\n</main>\n${navOf(doc, code, "../")}\n</body>\n</html>\n`]);
    }
  }
  for (const [f, page] of out) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, page); }
  console.log(`built ${out.length - DOCS.length} language page(s)`);
};
build();
