import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import {
  freshCourse,
  loadCourse,
  validateExamSession,
  objectiveScores,
  OBJECTIVE_IDS,
} from "../src/course-core.js";
const read = async (p) => JSON.parse(await readFile(p, "utf8"));
const blueprint = await read("src/course/blueprint.json"),
  catalogue = await read("dist/curriculum.json"),
  bank = await read("dist/exam-bank.json"),
  coverage = await read("dist/coverage.json"),
  data = await read("dist/data.json"),
  labs = await read("labs/manifest.json");
const lessons = await Promise.all(
  catalogue.lessons.map((l) => read(`dist/lessons/${l.id}.json`)),
);
test("all 30 official objectives have substantial teaching and complete lesson interfaces", () => {
  assert.equal(catalogue.lessons.length, 30);
  assert.deepEqual(
    catalogue.lessons.map((l) => l.id),
    OBJECTIVE_IDS,
  );
  assert.deepEqual(
    catalogue.domains.map((d) => d.weight),
    [27, 18, 20, 20, 15],
  );
  for (const l of lessons) {
    for (const section of [
      "theory",
      "worked-example",
      "requirements",
      "tradeoffs",
      "pitfalls",
      "exercise",
      "summary",
    ])
      assert(l.html.includes(`id="${section}"`), l.id + " " + section);
    assert(
      l.html.replace(/<[^>]+>/g, "").split(/\s+/).length >= 400,
      l.id + " insufficient teaching",
    );
    assert(l.html.includes("<figure"));
    assert(l.html.includes("<table>"));
    assert(l.sourceIds.includes("exam"));
    assert.equal(l.checkedAt, "2026-12-06");
    assert(labs.labs.some((x) => x.id === l.labId));
  }
});
test("90 unique knowledge checks are separate from mocks and 60 additional cards preserve the original deck", () => {
  const checks = lessons.flatMap((l) => l.checks);
  assert.equal(checks.length, 90);
  assert.equal(new Set(checks.map((c) => c.id)).size, 90);
  assert.equal(new Set(checks.map((c) => c.stem)).size, 90);
  for (const c of checks) {
    assert.equal(c.options.length, 4);
    assert.equal(new Set(c.options).size, 4);
    assert.equal(c.correct.length, 1);
    assert(c.correct[0] >= 0 && c.correct[0] < 4);
    assert(c.explanation.length > 40);
  }
  assert.equal(data.cards.length, 160);
  assert.equal(data.cards.filter((c) => c.id.startsWith("course-")).length, 60);
});
test("five independent forms satisfy exact quotas and single/multiple response mix", () => {
  assert.equal(bank.version, "exam-v1");
  assert.equal(bank.questions.length, 300);
  assert.equal(bank.forms.length, 5);
  const all = [];
  for (const f of bank.forms) {
    assert.equal(f.questionIds.length, 60);
    assert.equal(f.durationMinutes, 120);
    assert.equal(f.scenarios.length, 4);
    for (const s of f.scenarios) {
      assert.equal(s.questionIds.length, 15);
      assert(s.context.length > 100);
      assert(s.questionIds.every((id) => f.questionIds.includes(id)));
    }
    const qs = f.questionIds.map((id) =>
      bank.questions.find((q) => q.id === id),
    );
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((d) => qs.filter((q) => q.domain === d).length),
      [16, 11, 12, 12, 9],
    );
    assert.equal(qs.filter((q) => q.correct.length === 1).length, 48);
    assert.equal(qs.filter((q) => q.correct.length === 2).length, 12);
    all.push(...f.questionIds);
  }
  assert.equal(new Set(all).size, 300);
  assert.equal(new Set(bank.questions.map((q) => q.stem)).size, 300);
  for (const q of bank.questions) {
    assert.equal(q.original, true);
    assert.equal(q.bankId, "exam-v1");
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options.map((o) => o.text)).size, 4);
    assert(q.correct.every((i) => i >= 0 && i < 4));
    assert.equal(new Set(q.correct).size, q.correct.length);
    assert(q.references.length > 0);
    assert(q.references.every((r) => r.startsWith("https://")));
    assert(q.requirementIds.length > 0);
    assert(data.resources.some((r) => r.id === q.source));
    for (const o of q.options) assert(o.explanation.length > 40);
  }
  for (const id of OBJECTIVE_IDS)
    assert(bank.questions.filter((q) => q.objectiveId === id).length >= 6, id);
});
test("all 139 consolidated requirements link actual teaching, labs and targeted questions", () => {
  const requirements = blueprint.objectives.flatMap((o) => o.requirements);
  assert.equal(requirements.length, 139);
  assert.equal(coverage.requirementCount, 139);
  for (const r of requirements) {
    const row = coverage.requirements.find((x) => x.id === r.id);
    assert(row, r.id);
    assert(
      lessons
        .find((l) => l.id === row.objectiveId)
        .html.includes(`id="${row.sectionId}"`),
    );
    assert(labs.labs.some((l) => l.id === row.exercise));
    assert(row.questionIds.length > 0);
    for (const id of row.questionIds)
      assert(
        bank.questions.find((q) => q.id === id).requirementIds.includes(r.id),
      );
  }
});
test("new progress recovery is independent and rejects malformed course records", () => {
  const old = { version: 1, read: ["d1"], theme: "dark" };
  const storage = {
    getItem: (key) => (key === "ccarf-v1" ? JSON.stringify(old) : "{broken"),
  };
  assert.deepEqual(loadCourse(storage), freshCourse());
  assert.deepEqual(old, { version: 1, read: ["d1"], theme: "dark" });
  const recovered = loadCourse({
    getItem: () =>
      JSON.stringify({
        version: 1,
        read: ["1.1", "1.1", "unknown", null],
        checks: { 1.1: { answers: { a: [1] }, checked: false }, 2.1: null },
        history: [{}, null],
      }),
  });
  assert.deepEqual(recovered.read, ["1.1"]);
  assert.equal(Object.keys(recovered.checks).length, 1);
  assert.deepEqual(recovered.history, []);
});
test("independent mock restoration requires original bank/form/answer identities", () => {
  const f = bank.forms[0],
    s = {
      bankId: bank.version,
      formId: f.id,
      name: f.name,
      timed: true,
      ids: f.questionIds,
      answers: { [f.questionIds[0]]: [0] },
      flags: [],
      index: 0,
      deadline: Date.now() + 10000,
    };
  assert(validateExamSession(s, bank));
  assert(!validateExamSession({ ...s, bankId: "unknown" }, bank));
  assert(!validateExamSession({ ...s, ids: [...s.ids].reverse() }, bank));
  assert(!validateExamSession({ ...s, answers: { x: ["bad"] } }, bank));
  assert(!validateExamSession({ ...s, index: 60 }, bank));
  assert(!validateExamSession({ ...s, deadline: NaN }, bank));
});
test("objective scoring counts exact multi-answer results and unanswered items", () => {
  const qs = bank.questions.slice(0, 20);
  const answers = Object.fromEntries(qs.map((q) => [q.id, q.correct]));
  let results = objectiveScores(qs, answers);
  assert.equal(
    results.reduce((n, r) => n + r.correct, 0),
    20,
  );
  const multi = bank.questions.find((q) => q.correct.length === 2);
  results = objectiveScores([multi], { [multi.id]: [multi.correct[0]] });
  assert.equal(results[0].correct, 0);
  assert.equal(results[0].total, 1);
});
test("downloaded lab ZIP contains pinned code, dotfile fixtures and no installed modules or secrets", () => {
  const listing = execFileSync(
    "python3",
    [
      "-c",
      `import zipfile,json; z=zipfile.ZipFile('dist/downloads/ccar-f-typescript-labs.zip'); print(json.dumps(z.namelist()))`,
    ],
    { encoding: "utf8" },
  );
  const names = JSON.parse(listing);
  assert(names.some((x) => x.endsWith("/package-lock.json")));
  assert(names.some((x) => x.endsWith("/.env.example")));
  assert(names.some((x) => x.includes("/.claude/")));
  assert(names.some((x) => x.endsWith("/.mcp.json")));
  assert(
    !names.some(
      (x) =>
        x.includes("/node_modules/") ||
        x.endsWith("/.env") ||
        x.includes("/.local/"),
    ),
  );
  for (const l of labs.labs) {
    assert(names.some((x) => x.endsWith("/" + l.starter)));
    assert(names.some((x) => x.endsWith("/" + l.solution)));
    assert(names.some((x) => x.endsWith("/" + l.expectedOutput)));
  }
});
