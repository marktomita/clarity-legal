// The pages of the Privacy Policy and the Terms of Use, made in full: the English from its own <main>, every other language from its translated one
// (src/<code>/<doc>.main.html), all with one sheet (scripts/page.css), one list of languages, and on the English page the way to the reader's own.
// build-pages.mjs writes them; check-languages.mjs says whether what stands here is them.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DOCS = ["privacy", "terms"];
export const LANGS = JSON.parse(fs.readFileSync(path.join(ROOT, "languages.json"), "utf8"));

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const SHEET = read("scripts/page.css");
const part = (text, open, close, of) => {
  const a = text.indexOf(open), b = text.indexOf(close, a);
  if (a < 0 || b < 0) throw new Error(`${of} has no ${open}`);
  return text.slice(a + open.length, b);
};
const titleOf = (main, of) => part(main, "<h1>", "</h1>", of).replace(/<[^>]+>/g, "").trim();
/** The English a page is made from, by the hash of its <main>. */
const hashOf = (main) => crypto.createHash("sha256").update(main, "utf8").digest("hex");
// A translated fragment names, on its first line, the English it was made from. The page carries that record, never the English of today, so a fragment
// that an English change left behind is told.
const RECORD = /^<!-- cf-source (privacy|terms)\.html ([0-9a-f]{64}) -->\n/;

// The open language is named, not linked. The English page is asked for by ?lang=en, since it sends a reader on to their own language otherwise.
const languages = (doc, here, up) => `<nav class="langs"><ul>${LANGS.map(({ code, nativeName }) => code === here ? `<li aria-current="page" lang="${code}">${nativeName}</li>`
  : `<li><a href="${code === "en" ? `${up}${doc}.html?lang=en` : `${up}${code}/${doc}.html`}" hreflang="${code}" lang="${code}">${nativeName}</a></li>`).join("")}</ul></nav>`;

// On the English page, before anything of it is drawn: the page of the language the address asks for, or of the first of the browser's languages that has one.
// The browser's own names decide what is the same language (fil is Tagalog, ak is Twi, iw is Hebrew); two pages of one language part by script or by country.
const toOwnLanguage = (doc) => `<script>
{
  const codes = ${JSON.stringify(LANGS.map((l) => l.code))};
  const own = (tag) => {
    const { language, script, region } = new Intl.Locale(tag).maximize();
    return language === "zh" ? "zh-" + script : language === "pt" && region !== "BR" ? "pt-PT" : language === "no" ? "nb" : language;
  };
  const asked = new URLSearchParams(location.search).get("lang");
  const page = (asked ? [asked] : navigator.languages).map((tag) => codes.find((code) => own(code) === own(tag))).find(Boolean);
  if (page && page !== "en") location.replace(page + "/${doc}.html");
}
</script>
`;

const page = ({ code, dir, doc, main, up, head }) => `<!doctype html>
<html lang="${code}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head}<title>${titleOf(main, `${code} ${doc}`)}</title>
<link rel="icon" href="${up}logo.png">
<style>
${SHEET}</style>
</head>
<body>
<main>${main}</main>
${languages(doc, code, up)}
</body>
</html>
`;

/** Every page by its path, and what is not in order: a fragment made from another English than today's. */
export const make = () => {
  const pages = new Map(), behind = [];
  for (const doc of DOCS) {
    const english = part(read(`${doc}.html`), "<main>", "</main>", `${doc}.html`), today = hashOf(english);
    for (const { code, dir } of LANGS) {
      if (code === "en") { pages.set(`${doc}.html`, page({ code, dir, doc, main: english, up: "", head: toOwnLanguage(doc) })); continue; }
      const from = `src/${code}/${doc}.main.html`, fragment = read(from), record = RECORD.exec(fragment);
      if (!record || record[1] !== doc) throw new Error(`${from} names no English it was made from`);
      if (record[2] !== today) behind.push(`${from} is made from another English`);
      const main = `\n${fragment.replace(RECORD, "").trim().replaceAll('src="logo.png"', 'src="../logo.png"')}\n`;
      pages.set(`${code}/${doc}.html`, page({ code, dir, doc, main, up: "../", head: `<meta name="cf-source" content="${doc}.html ${record[2]}">\n<link rel="alternate" hreflang="en" href="../${doc}.html?lang=en">\n` }));
    }
  }
  return { pages, behind };
};
