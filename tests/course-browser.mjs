import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { freshProgress, makeExam } from "../src/core.js";
import { questions, cards } from "../src/content.js";
const root = resolve("dist"),
  bank = JSON.parse(await readFile("dist/exam-bank.json"));
const server = createServer(async (req, res) => {
  try {
    const path = resolve(
      root,
      "." +
        new URL(req.url, "http://localhost").pathname.replace(
          /\/$/,
          "/index.html",
        ),
    );
    if (!path.startsWith(root + "/")) throw Error();
    res.setHeader(
      "content-type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".json": "application/json",
      }[extname(path)] || "application/octet-stream",
    );
    res.end(await readFile(path));
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
await new Promise((r) => server.listen(4177, "127.0.0.1", r));
const checks = [],
  failures = [],
  errors = [];
let browser;
async function check(name, fn) {
  try {
    await fn();
    checks.push(name);
    console.log("PASS " + name);
  } catch (e) {
    failures.push({ name, error: e.stack });
    console.error("FAIL " + name + " " + e.message);
  }
}
const saved = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("ccarf-course-v1")));
const fresh = () => ({
  version: 1,
  read: [],
  checks: {},
  history: [],
  active: null,
});
const active = (form = "f1", deadline = Date.now() + 7200000) => {
  const f = bank.forms.find((x) => x.id === form);
  return {
    bankId: bank.version,
    formId: f.id,
    name: f.name,
    timed: true,
    ids: f.questionIds,
    answers: {},
    checked: [],
    flags: [],
    index: 0,
    deadline,
  };
};
try {
  browser = await chromium.launch(
    process.env.CI ? { headless: true } : { channel: "chrome", headless: true },
  );
  const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    }),
    page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  let visit = 0;
  const goto = async (route) => {
    await page.goto("http://127.0.0.1:4177/?visit=" + visit++ + "#" + route);
    await page.locator("#main h1").first().waitFor();
  };
  const seed = async (p) => {
    await page.evaluate(
      (p) => localStorage.setItem("ccarf-course-v1", JSON.stringify(p)),
      p,
    );
  };
  await check("home and curriculum load content on demand", async () => {
    await goto("overview");
    assert(
      !requests.some((u) => /exam-bank|lessons\/|curriculum.json/.test(u)),
    );
    await goto("curriculum");
    assert.equal(await page.locator(".lesson-card").count(), 30);
    assert(!requests.some((u) => /exam-bank|lessons\//.test(u)));
    await page.locator("#course-search").fill("zzznomatching");
    assert.equal(await page.locator(".lesson-card:visible").count(), 0);
    assert(await page.locator("#course-no-results").isVisible());
    await page.locator("#course-search").fill("hooks");
    assert((await page.locator(".lesson-card:visible").count()) > 0);
  });
  await check(
    "orientation and all 30 lessons have working permanent links",
    async () => {
      await goto("lesson/0");
      assert.equal(await page.locator(".lesson-check").count(), 0);
      const c = JSON.parse(await readFile("dist/curriculum.json"));
      for (const l of c.lessons) {
        await goto("lesson/" + l.id);
        assert.equal(await page.locator(".lesson-check").count(), 3);
        assert.equal(await page.locator(".flow").count(), 1);
        assert((await page.locator(".course-reading table").count()) > 0);
      }
      assert(!requests.some((u) => u.includes("exam-bank")));
    },
  );
  await check(
    "lesson checks, read status, reload and retake remain separate",
    async () => {
      await goto("lesson/1.1");
      const l = JSON.parse(await readFile("dist/lessons/1.1.json"));
      for (let i = 0; i < 3; i++)
        await page
          .locator(
            `input[name="check-${i}"][value="${l.checks[i].correct[0]}"]`,
          )
          .check();
      await page.locator("#grade-lesson").click();
      await page.locator("#retake-lesson").waitFor();
      assert.match(
        await page.locator("#lesson-check-result").innerText(),
        /3 \/ 3/,
      );
      assert.deepEqual((await saved(page)).read, []);
      await page.locator("#read-lesson").click();
      await page.reload();
      await page.locator("#retake-lesson").waitFor();
      assert((await saved(page)).read.includes("1.1"));
      assert.equal(
        await page.locator(".lesson-check input:disabled").count(),
        12,
      );
      await page.locator("#retake-lesson").click();
      await page.locator("#grade-lesson:enabled").waitFor();
      assert((await saved(page)).read.includes("1.1"));
    },
  );
  await check(
    "139 requirement mappings and requirement deep links work",
    async () => {
      await goto("coverage");
      assert.equal(await page.locator(".coverage-list li").count(), 139);
      await page.locator("details").first().locator("summary").click();
      await page.locator('a[href="#lesson/1.1/1.1-r1"]').click();
      await page.locator("#req-1-1-r1").waitFor();
      assert(await page.locator("#req-1-1-r1").isVisible());
    },
  );
  await check(
    "independent timed mock saves flags, answers and original deadline",
    async () => {
      await goto("practice");
      await page.locator("#start-independent").click();
      await page.locator("#timer").waitFor();
      assert.equal(await page.locator("[data-question]").count(), 60);
      assert.equal(await page.locator(".explanation").count(), 0);
      await page.locator("input[name=answer]").first().check();
      await page.locator("#flag-question").click();
      await page.locator('[data-question="0"].flagged').waitFor();
      const before = (await saved(page)).active;
      await page.reload();
      await page.locator("#resume-course").click();
      await page.locator("#timer").waitFor();
      assert.equal((await saved(page)).active.deadline, before.deadline);
      assert.equal(await page.locator("input[name=answer]:checked").count(), 1);
      assert.match(
        await page.locator('[data-question="0"]').getAttribute("aria-label"),
        /flagged/,
      );
      await page.locator("#exit-session").click();
      await page.locator("#resume-course").waitFor();
    },
  );
  await check(
    "new mock exact scoring, objective breakdown and persisted answer review",
    async () => {
      const a = active();
      a.answers = Object.fromEntries(
        a.ids.map((id) => [
          id,
          bank.questions.find((q) => q.id === id).correct,
        ]),
      );
      const p = { ...fresh(), active: a };
      await seed(p);
      await goto("practice");
      await page.locator("#resume-course").click();
      await page.locator("#finish").click();
      await page.locator("dialog button[value=confirm]").click();
      await page.locator("#review-answers").waitFor();
      assert.match(await page.locator("#main").innerText(), /60 \/ 60 correct/);
      assert.equal(
        (await saved(page)).history[0].objectives.reduce(
          (n, x) => n + x.correct,
          0,
        ),
        60,
      );
      await page.locator("#review-answers").click();
      await page.locator(".explanation").first().waitFor();
      assert.equal(await page.locator(".explanation").count(), 4);
      await goto("practice");
      await page
        .locator("details")
        .filter({ has: page.locator("[data-review-course]") })
        .locator("summary")
        .click();
      await page.locator("[data-review-course]").click();
      await page.locator(".explanation").first().waitFor();
    },
  );
  await check(
    "expired independent deadline submits once across reloads",
    async () => {
      await seed({ ...fresh(), active: active("f2", Date.now() - 1) });
      await goto("practice");
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("ccarf-course-v1")).history.length ===
          1,
      );
      assert.equal((await saved(page)).history[0].total, 60);
      await page.reload();
      await page.locator("#start-independent").waitFor();
      assert.equal((await saved(page)).history.length, 1);
      assert.equal((await saved(page)).active, null);
    },
  );
  await check(
    "bank download failure preserves expired answers until successful retry",
    async () => {
      const a = active("f3", Date.now() - 1);
      a.answers[a.ids[0]] = bank.questions.find(
        (q) => q.id === a.ids[0],
      ).correct;
      await seed({ ...fresh(), active: a });
      await page.route("**/exam-bank.json", (r) => r.abort());
      await goto("practice");
      await page.waitForTimeout(1200);
      assert.equal((await saved(page)).active.ids.length, 60);
      assert.equal((await saved(page)).history.length, 0);
      await page.unroute("**/exam-bank.json");
      await page.locator("#resume-course").click();
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("ccarf-course-v1")).history.length ===
          1,
      );
      assert.equal((await saved(page)).history[0].correct, 1);
    },
  );
  await check(
    "legacy attempt and study IDs survive alongside new course progress",
    async () => {
      const old = freshProgress();
      const ids = makeExam(questions, 4).map((q) => q.id);
      old.read = ["d1"];
      old.known = [cards[0].id];
      old.days = ["day1"];
      old.labs = ["lab1"];
      old.active = {
        name: "Legacy saved mock",
        timed: true,
        ids,
        answers: { [ids[0]]: questions.find((q) => q.id === ids[0]).correct },
        index: 3,
        checked: [],
        deadline: Date.now() + 7200000,
      };
      await seed({ ...fresh(), read: ["2.1"] });
      await page.evaluate(
        (p) => localStorage.setItem("ccarf-v1", JSON.stringify(p)),
        old,
      );
      await goto("practice");
      await page.locator("#start-independent").click();
      assert.equal((await saved(page)).active, null);
      assert.match(await page.locator("#toast").innerText(), /unfinished/);
      await page.locator("#resume").click();
      await page.locator("#timer").waitFor();
      assert.equal(
        await page
          .locator('[aria-current="step"]')
          .getAttribute("data-question"),
        "3",
      );
      const retained = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("ccarf-v1")),
      );
      assert.deepEqual(retained.active, old.active);
      assert.deepEqual(retained.known, old.known);
      assert.deepEqual((await saved(page)).read, ["2.1"]);
      await page.locator("#exit-session").click();
      await page.locator("#abandon").click();
      await page.locator("dialog button[value=confirm]").click();
      await page.locator("#resume").waitFor({ state: "detached" });
    },
  );
  await check(
    "objective drill supports two-response feedback without changing timed attempt",
    async () => {
      await seed(fresh());
      await goto("practice");
      await page
        .locator("details")
        .filter({ has: page.locator("#course-objective") })
        .locator("summary")
        .click();
      const objective = bank.questions.find(
        (q) => q.correct.length === 2,
      ).objectiveId;
      await page.locator("#course-objective").selectOption(objective);
      await page.locator("#start-course-drill").click();
      await page.locator("#check-answer").waitFor();
      const qs = bank.questions.filter((q) => q.objectiveId === objective),
        i = qs.findIndex((q) => q.correct.length === 2);
      assert(i >= 0);
      await page.locator(`[data-question="${i}"]`).click();
      for (const answer of qs[i].correct)
        await page.locator(`input[name=answer][value="${answer}"]`).check();
      await page.locator("#check-answer").click();
      await page.locator(".feedback").waitFor();
      assert.match(await page.locator(".feedback").innerText(), /^Correct/);
      assert.equal((await saved(page)).active, null);
    },
  );
  await check(
    "course layouts and automated WCAG AA in both themes at four widths",
    async () => {
      await mkdir("test-results", { recursive: true });
      for (const theme of ["light", "dark"])
        for (const width of [320, 390, 768, 1440]) {
          await page.setViewportSize({ width, height: 1000 });
          await page.evaluate(
            (t) => localStorage.setItem("ccarf-theme", t),
            theme,
          );
          for (const route of [
            "curriculum",
            "lesson/2.1",
            "coverage",
            "labs",
            "resources",
          ]) {
            await goto(route);
            assert(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
              theme + " " + width + " " + route,
            );
            if (route === "lesson/2.1")
              await page.screenshot({
                path: `test-results/course-reading-${theme}-${width}.png`,
              });
            if (width === 390 || width === 1440) {
              const result = await new AxeBuilder({ page })
                .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
                .analyze();
              assert.deepEqual(
                result.violations.map((v) => ({
                  id: v.id,
                  nodes: v.nodes.map((n) => n.target),
                })),
                [],
                theme + " " + width + " " + route,
              );
            }
          }
          await page.screenshot({
            path: `test-results/course-${theme}-${width}.png`,
            fullPage: true,
          });
        }
    },
  );
  await check(
    "combined export and reset preserve explicit theme preference",
    async () => {
      await page.setViewportSize({ width: 1440, height: 1000 });
      await seed({ ...fresh(), read: ["1.1"] });
      await goto("practice");
      const downloadPromise = page.waitForEvent("download");
      await page.locator("#export").click();
      const download = await downloadPromise;
      const exported = JSON.parse(await readFile(await download.path()));
      assert.equal(exported.formatVersion, 2);
      assert(exported.legacy);
      assert.deepEqual(exported.course.read, ["1.1"]);
      const theme = await page.evaluate(() =>
        localStorage.getItem("ccarf-theme"),
      );
      await goto("planner");
      await page.locator("#reset").click();
      await page.locator("dialog button[value=confirm]").click();
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("ccarf-course-v1")).read.length === 0,
      );
      assert.deepEqual((await saved(page)).read, []);
      assert.equal(
        await page.evaluate(() => localStorage.getItem("ccarf-theme")),
        theme,
      );
    },
  );
  await check(
    "missing lesson recovers through curriculum navigation without uncaught errors",
    async () => {
      await goto("lesson/9.9");
      assert.match(await page.locator("#main").innerText(), /could not load/i);
      await goto("curriculum");
      assert.equal(await page.locator(".lesson-card").count(), 30);
      assert.deepEqual(errors, []);
      assert(!requests.some((u) => /api.anthropic.com/.test(u)));
    },
  );
  await context.close();
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
  await mkdir("test-results", { recursive: true });
  await writeFile(
    "test-results/course-browser-report.json",
    JSON.stringify(
      { passed: checks.length, failed: failures.length, checks, failures },
      null,
      2,
    ),
  );
}
if (failures.length) process.exitCode = 1;
