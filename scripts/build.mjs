import { readFile, writeFile, mkdir, copyFile, rm } from "node:fs/promises";
import { marked } from "marked";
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
for (const name of [
  "index.html",
  "styles.css",
  "light-theme.css",
  "app.js",
  "core.js",
])
  await copyFile(`src/${name}`, `dist/${name}`);
await copyFile("src/handbook.md", "dist/handbook.md");
await copyFile("src/cheatsheet.md", "dist/cheatsheet.md");
await writeFile("dist/.nojekyll", "");
console.log(
  `Built ${chunks.length} chapters, ${questions.length} original questions, ${cards.length} flashcards, ${labs.length} labs.`,
);
