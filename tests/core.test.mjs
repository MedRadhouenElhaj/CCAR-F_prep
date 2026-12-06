import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { questions, cards, domains, labs } from "../src/content.js";
import {
  batchCost,
  score,
  sameAnswers,
  makeExam,
  quotas,
  loadProgress,
  freshProgress,
} from "../src/core.js";
test("bank has 60 unique original, fully explained questions and blueprint quotas", () => {
  assert.equal(questions.length, 60);
  assert.equal(new Set(questions.map((q) => q.id)).size, 60);
  for (const q of questions) {
    assert.equal(q.original, true);
    assert.equal(q.options.length, 4);
    assert(q.stem.length > 20);
    assert(q.correct.length >= 1 && q.correct.length <= 2);
    for (const i of q.correct) assert(i >= 0 && i < 4);
    for (const o of q.options) {
      assert(o.text.length >= 3);
      assert(o.explanation.length > 15);
    }
  }
  assert.deepEqual(
    domains.map((d) => questions.filter((q) => q.domain === d.id).length),
    quotas,
  );
  assert.equal(
    domains.reduce((sum, d) => sum + d.weight, 0),
    100,
  );
  assert(questions.some((q) => q.correct.length === 2));
});
test("five forms have 60 unique IDs each, correct quotas, and documented overlap", () => {
  let first;
  for (let i = 1; i <= 5; i++) {
    const exam = makeExam(questions, i);
    assert.equal(exam.length, 60);
    assert.equal(new Set(exam.map((q) => q.id)).size, 60);
    assert.deepEqual(
      domains.map((d) => exam.filter((q) => q.domain === d.id).length),
      quotas,
    );
    if (first)
      assert.notDeepEqual(
        exam.map((q) => q.id),
        first,
      );
    else first = exam.map((q) => q.id);
  }
});
test("single and multiple response scoring is exact, with no unanswered or partial credit", () => {
  const multi = questions.find((q) => q.correct.length === 2);
  assert.equal(score([multi], { [multi.id]: multi.correct }).correct, 1);
  assert.equal(score([multi], { [multi.id]: [multi.correct[0]] }).correct, 0);
  assert.equal(
    score([multi], {
      [multi.id]: [
        ...multi.correct,
        [0, 1, 2, 3].find((i) => !multi.correct.includes(i)),
      ],
    }).correct,
    0,
  );
  assert.equal(score(questions, {}).percent, 0);
  assert.equal(
    score(
      questions,
      Object.fromEntries(questions.map((q) => [q.id, q.correct])),
    ).percent,
    100,
  );
  assert(sameAnswers([1, 0], [0, 1]));
  assert.equal(score([], {}).percent, 0);
});
test("calculator handles normal, zero and invalid workloads", () => {
  assert.deepEqual(batchCost(10000, 0.02, 50), {
    standard: 200,
    batch: 100,
    savings: 100,
  });
  assert.deepEqual(batchCost(0, 1), { standard: 0, batch: 0, savings: 0 });
  assert.equal(batchCost(5, 2, 100).batch, 0);
  assert.equal(batchCost(5, 2, 0).batch, 10);
  for (const args of [
    [-1, 2, 50],
    [1.5, 2, 50],
    [1, -1, 50],
    [1, 1, 101],
    [1, 1, -1],
    [Infinity, 1, 50],
    [1, "x", 50],
    [1e308, 1e308, 50],
  ])
    assert.throws(() => batchCost(...args));
});
test("progress recovers from malformed and unavailable browser storage", () => {
  assert.deepEqual(loadProgress({ getItem: () => "{broken" }), freshProgress());
  assert.deepEqual(
    loadProgress({
      getItem: () => {
        throw Error("disabled");
      },
    }),
    freshProgress(),
  );
  assert.deepEqual(
    loadProgress({ getItem: () => JSON.stringify({ version: 2 }) }),
    freshProgress(),
  );
  const p = loadProgress({
    getItem: () =>
      JSON.stringify({
        version: 1,
        read: ["d1", null],
        known: 2,
        history: [{}, null],
      }),
  });
  assert.deepEqual(p.read, ["d1"]);
  assert.deepEqual(p.known, []);
  assert.deepEqual(p.history, []);
});
test("100 unique recall cards cover all domains and six labs include solutions", () => {
  assert.equal(cards.length, 100);
  assert.equal(new Set(cards.map((c) => c.id)).size, 100);
  for (const d of domains)
    assert(cards.filter((c) => c.domain === d.id).length >= 18);
  assert.equal(labs.length, 6);
  for (const l of labs) assert(l.solution.length > 100);
});
test("built handbook contains exactly five complete chapters, tables and five diagrams", async () => {
  const data = JSON.parse(await readFile("dist/data.json", "utf8"));
  assert.equal(data.handbook.length, 5);
  const html = data.handbook.map((h) => h.html).join("");
  assert.equal(
    (html.match(/<figure/g) || []).length + (html.match(/<svg/g) || []).length,
    5,
  );
  assert(!html.includes("Input value unavailable"));
  assert(!html.includes(""));
  assert(!html.includes("less effec"));
  for (const h of data.handbook) {
    assert(h.html.length > 3000);
    assert(h.html.includes("<table>"));
  }
  assert(html.includes("allowed-tools"));
  assert(html.includes("Semantic validation"));
});

test("theme migration preserves legacy choices and all saved study progress", () => {
  assert.equal(freshProgress().theme, "system");
  for (const theme of ["light", "dark", "system"]) {
    const saved = {
      ...freshProgress(),
      theme,
      read: ["d1"],
      known: ["q001-a"],
      days: ["1"],
      labs: ["0"],
      history: [{ percent: 75, domains: [], name: "Saved result" }],
      active: {
        ids: ["q001"],
        answers: { q001: [0] },
        index: 0,
        deadline: 9999999999999,
      },
    };
    assert.deepEqual(
      loadProgress({ getItem: () => JSON.stringify(saved) }),
      saved,
    );
  }
  assert.equal(
    loadProgress({
      getItem: () => JSON.stringify({ version: 1, theme: "invalid" }),
    }).theme,
    "system",
  );
});
test("theme tokens meet AA text and control contrast for their actual surfaces", async () => {
  const css = await readFile("src/themes.css", "utf8");
  const [light, dark] = css.split(':root[data-theme="dark"]');
  const tokens = (text) =>
    Object.fromEntries(
      [...text.matchAll(/--([\w-]+):\s*(#[a-f\d]{6});/g)].map((m) => [
        m[1],
        m[2],
      ]),
    );
  const luminance = (hex) => {
    const c = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  };
  const contrast = (a, b) => {
    const x = luminance(a),
      y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  for (const palette of [tokens(light), tokens(dark)]) {
    for (const [fg, bg] of [
      ["text", "panel"],
      ["secondary", "panel"],
      ["muted", "rail"],
      ["accent-ink", "soft"],
      ["accent-ink", "hover"],
      ["primary-foreground", "primary"],
      ["primary-foreground", "primary-hover"],
      ["syntax-comment", "soft"],
      ["success", "soft"],
      ["danger", "soft"],
      ["warning", "soft"],
      ["info", "soft"],
    ])
      assert(
        contrast(palette[fg], palette[bg]) >= 4.5,
        `${fg}/${bg} is below AA`,
      );
    assert(contrast(palette["control-border"], palette["panel"]) >= 3);
    assert(contrast(palette["primary"], palette["line"]) >= 3);
  }
});
test("component styles have no hardcoded colors or gradients, and bootstrap precedes CSS", async () => {
  const css = await readFile("src/styles.css", "utf8");
  assert(!/#(?:[\da-f]{6}|[\da-f]{3})\b/i.test(css));
  assert(!/gradient\(/.test(css));
  assert(!/:\s*(white|black)\s*[;}]/.test(css));
  const index = await readFile("dist/index.html", "utf8");
  assert(index.indexOf("window.CCARTheme") < index.indexOf('rel="stylesheet"'));
  assert(!index.includes("__THEME_BACKGROUNDS__"));
});
test("syntax highlighting preserves every original code example", async () => {
  const { marked } = await import("marked");
  const source = await readFile("src/handbook.md", "utf8");
  const original = marked
    .lexer(source)
    .filter((t) => t.type === "code")
    .map((t) => t.text);
  const data = JSON.parse(await readFile("dist/data.json", "utf8"));
  const highlighted = [
    ...data.handbook
      .map((h) => h.html)
      .join("")
      .matchAll(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/g),
  ].map((m) =>
    m[1]
      .replace(/<\/?span[^>]*>/g, "")
      .replace(/&quot;/g, '"')
      .replace(/&#x27;|&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&"),
  );
  assert(original.length > 5);
  assert.deepEqual(highlighted, original);
});
