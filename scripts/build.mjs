import { readFile, writeFile, mkdir, copyFile, rm } from "node:fs/promises";
import { marked } from "marked";
import hljs from "highlight.js/lib/core";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";
import yaml from "highlight.js/lib/languages/yaml";
import markdown from "highlight.js/lib/languages/markdown";
import javascript from "highlight.js/lib/languages/javascript";
import plaintext from "highlight.js/lib/languages/plaintext";
for (const [name, language] of Object.entries({
  json,
  bash,
  yaml,
  markdown,
  javascript,
  plaintext,
}))
  hljs.registerLanguage(name, language);
marked.use({
  renderer: {
    code({ text, lang }) {
      const language = hljs.getLanguage(lang || "") ? lang : "plaintext";
      return `<pre tabindex="0" aria-label="Code example"><code class="hljs language-${language}">${hljs.highlight(text, { language, ignoreIllegals: true }).value}</code></pre>\n`;
    },
  },
});
import {
  domains,
  questions,
  cards,
  labs,
  planner,
  resources,
} from "../src/content.js";
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
const handbook = await readFile("src/handbook.md", "utf8");
const chapters = [];
for (const token of marked.lexer(handbook)) {
  if (token.type === "heading" && token.depth === 2)
    chapters.push({ title: token.text, tokens: [] });
  if (chapters.length) chapters.at(-1).tokens.push(token);
}
const chunks = chapters.map((c, i) => ({
  id: `d${i + 1}`,
  title: c.title,
  html: marked.parser(c.tokens),
}));
if (chunks.length !== 5) throw Error("Expected exactly five handbook chapters");
await writeFile(
  "dist/data.json",
  JSON.stringify({
    domains,
    questions,
    cards,
    labs,
    planner,
    resources,
    handbook: chunks,
  }),
);
for (const name of ["styles.css", "themes.css", "app.js", "core.js"])
  await copyFile(`src/${name}`, `dist/${name}`);
const themeCSS = await readFile("src/themes.css", "utf8");
const backgrounds = Object.fromEntries(
  ["light", "dark"].map((theme, i) => [
    theme,
    themeCSS.match(/--bg:\s*(#[a-f0-9]+);/gi)[i].match(/#[a-f0-9]+/i)[0],
  ]),
);
const themeInit = (await readFile("src/theme-init.js", "utf8")).replace(
  "__THEME_BACKGROUNDS__",
  JSON.stringify(backgrounds),
);
const index = (await readFile("src/index.html", "utf8"))
  .replace("__THEME_LIGHT_BACKGROUND__", backgrounds.light)
  .replace("<!-- THEME_INIT -->", `<script>${themeInit}</script>`);
await writeFile("dist/index.html", index);
await copyFile("src/handbook.md", "dist/handbook.md");
await copyFile("src/cheatsheet.md", "dist/cheatsheet.md");
await writeFile("dist/.nojekyll", "");
console.log(
  `Built ${chunks.length} chapters, ${questions.length} original questions, ${cards.length} flashcards, ${labs.length} labs.`,
);
