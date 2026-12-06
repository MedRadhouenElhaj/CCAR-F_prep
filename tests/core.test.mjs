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
  assert(!html.includes("cite"));
  assert(!html.includes("less effec"));
  for (const h of data.handbook) {
    assert(h.html.length > 3000);
    assert(h.html.includes("<table>"));
  }
  assert(html.includes("allowed-tools"));
  assert(html.includes("Semantic validation"));
});
