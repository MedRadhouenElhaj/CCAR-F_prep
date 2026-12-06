import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { questions } from "../src/content.js";
const root = resolve("dist");
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".md": "text/markdown",
};
const server = createServer(async (req, res) => {
  try {
    const path = resolve(
      root,
      "." +
        decodeURIComponent(
          new URL(req.url, "http://localhost").pathname,
        ).replace(/\/$/, "/index.html"),
    );
    if (!path.startsWith(root + "/")) throw Error();
    res.setHeader("content-type", mime[extname(path)] || "text/plain");
    res.end(await readFile(path));
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
await new Promise((r) => server.listen(4176, "127.0.0.1", r));
let browser;
const failures = [],
  checks = [];
async function check(name, fn) {
  try {
    await fn();
    checks.push(name);
    console.log("PASS " + name);
  } catch (e) {
    failures.push({ name, error: e.message });
    console.error("FAIL " + name + " " + e.message);
  }
}
try {
  browser = await chromium.launch(
    process.env.CI ? { headless: true } : { channel: "chrome", headless: true },
  );
  const context = await browser.newContext({
      viewport: { width: 1440, height: 1100 },
      reducedMotion: "reduce",
    }),
    page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  let visit = 0;
  const goto = async (route) => {
    await page.goto("http://127.0.0.1:4176/?visit=" + visit++ + "#" + route);
    await page.locator("#nav a").first().waitFor({ state: "attached" });
  };
  await check(
    "desktop overview, all eight routes and no horizontal overflow",
    async () => {
      await goto("overview");
      assert.equal(await page.locator(".domain-card").count(), 6);
      for (const route of [
        "overview",
        "handbook/d1",
        "practice",
        "flashcards",
        "labs",
        "planner",
        "calculator",
        "resources",
      ]) {
        await goto(route);
        assert(await page.locator("h1").innerText());
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    },
  );
  await check(
    "all five handbook chapters, diagrams, tables and search",
    async () => {
      let diagrams = 0;
      for (let i = 1; i <= 5; i++) {
        await goto("handbook/d" + i);
        assert(await page.locator("#chapter h2").innerText());
        assert((await page.locator("#chapter table").count()) > 0);
        diagrams += await page.locator("#chapter svg,#chapter figure").count();
      }
      assert.equal(diagrams, 5);
      await page.locator("#search").fill("idempotency");
      assert((await page.locator("#search-results a").count()) > 0);
    },
  );
  await check("chapter completion, persistence and dark theme", async () => {
    await goto("handbook/d1");
    await page.locator("#mark-read").click();
    await page.reload();
    await page.getByText("✓ Marked as read · Undo").waitFor();
    await page.locator("#theme").click();
    assert.equal(await page.locator("body").getAttribute("data-theme"), "dark");
    await page.reload();
    assert.equal(await page.locator("body").getAttribute("data-theme"), "dark");
    await page.locator("#theme").click();
  });
  await check(
    "calculator computes and rejects negative, fractional and blank input",
    async () => {
      await goto("calculator");
      assert(
        (await page.locator("#calc-results").innerText()).includes("$200.00"),
      );
      await page.locator("#requests").fill("-1");
      assert(await page.locator("#calc-error").innerText());
      await page.locator("#requests").fill("1.5");
      assert(await page.locator("#calc-error").innerText());
      await page.locator("#requests").fill("");
      assert(
        (await page.locator("#calc-error").innerText()).includes("Complete"),
      );
      await page.locator("#requests").fill("0");
      assert(
        (await page.locator("#calc-results").innerText()).includes("$0.00"),
      );
    },
  );
  await check(
    "single-answer practice, all choice explanations, score and missed filter",
    async () => {
      await goto("practice");
      await page.locator("#practice-domain").selectOption("5");
      await page.locator("#start-practice").click();
      const q = questions.find((q) => q.domain === 5);
      await page.locator(`input[value="${q.correct[0]}"]`).check();
      await page.locator("#check-answer").click();
      assert.equal(await page.locator(".explanation").count(), 4);
      assert(
        (await page.locator(".feedback").innerText()).includes("Correct."),
      );
      await page.locator("#finish").click();
      assert(
        (await page.locator("main").innerText()).includes("1 / 9 correct"),
      );
      await page.locator("#review-answers").click();
      assert.equal(await page.locator(".explanation").count(), 4);
      await page.locator("#exit-session").click();
      await page.locator("#practice-domain").selectOption("5");
      await page.locator("#practice-mode").selectOption("missed");
      await page.locator("#start-practice").click();
      assert(
        (await page.locator(".question").innerText()).includes(
          "Question 1 of 8",
        ),
      );
    },
  );
  await check(
    "multiple-response item requires exact selection and explains both correct choices",
    async () => {
      await goto("practice");
      await page.locator("#practice-domain").selectOption("4");
      await page.locator("#start-practice").click();
      await page.locator('[data-question="11"]').click();
      const q = questions.find((q) => q.correct.length === 2);
      await page.locator(`input[value="${q.correct[0]}"]`).check();
      await page.locator("#check-answer").click();
      assert((await page.locator("#toast").innerText()).includes("exactly 2"));
      await page.locator(`input[value="${q.correct[1]}"]`).check();
      await page.locator("#check-answer").click();
      assert.equal(await page.locator(".option.correct").count(), 2);
      assert(
        (await page.locator(".feedback").innerText()).includes("Correct."),
      );
    },
  );
  await check(
    "timed mock navigation, no answer leakage, resume and manual submission",
    async () => {
      await goto("practice");
      await page.locator("#mock-form").selectOption("3");
      await page.locator("#start-exam").click();
      assert.equal(await page.locator("[data-question]").count(), 60);
      assert.equal(await page.locator(".explanation").count(), 0);
      await page.locator("input[name=answer]").first().check();
      await page.locator("#next").click();
      const stored = await page.evaluate(
        () => JSON.parse(localStorage.getItem("ccarf-v1")).active,
      );
      assert(stored.deadline > Date.now());
      await page.reload();
      await page.locator("#resume").click();
      assert(
        (await page.locator(".question").innerText()).includes(
          "Question 2 of 60",
        ),
      );
      await page.locator("#previous").click();
      assert.equal(await page.locator("input:checked").count(), 1);
      await page.locator("#finish").click();
      await page.locator('dialog button[value="confirm"]').click();
      await page.locator("#review-answers").waitFor();
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("ccarf-v1")).active,
        ),
        null,
      );
    },
  );
  await check("expired mock auto-submits once after restart", async () => {
    await goto("practice");
    await page.locator("#start-exam").click();
    await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem("ccarf-v1"));
      p.active.deadline = Date.now() - 1;
      localStorage.setItem("ccarf-v1", JSON.stringify(p));
    });
    await page.reload();
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("ccarf-v1")).active === null,
    );
    const history = await page.evaluate(
      () => JSON.parse(localStorage.getItem("ccarf-v1")).history,
    );
    assert.equal(history.filter((h) => h.name === "Mock form 1").length, 1);
  });
  await check(
    "flashcard flip, known state, domain filter and still-learning mode",
    async () => {
      await goto("flashcards");
      await page.locator("#card-domain").selectOption("5");
      const front = await page.locator("#flip").innerText();
      await page.locator("#flip").focus();
      await page.keyboard.press("Enter");
      assert.notEqual(await page.locator("#flip").innerText(), front);
      await page.locator("#known").click();
      assert((await page.locator("#known").innerText()).includes("Known"));
      await page.locator("#card-mode").selectOption("unknown");
      assert.notEqual(await page.locator("#flip").innerText(), front);
      await page.reload();
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("ccarf-v1")).known.length,
        ),
        1,
      );
    },
  );
  await check(
    "six lab solutions, lab and planner persistence, JSON export",
    async () => {
      await goto("labs");
      assert.equal(await page.locator("details").count(), 6);
      await page.locator("summary").first().click();
      assert(await page.locator("details[open] p").innerText());
      await page.locator('[data-lab="0"]').click();
      await goto("planner");
      await page.locator("#day0").check();
      await page.reload();
      assert(await page.locator("#day0").isChecked());
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("ccarf-v1")).labs.length,
        ),
        1,
      );
      const download = page.waitForEvent("download");
      await page.locator("#export").click();
      assert.equal(
        (await download).suggestedFilename(),
        "ccar-f-progress.json",
      );
    },
  );
  await check(
    "narration controls queue and cancel browser speech",
    async () => {
      await goto("handbook/d2");
      await page.evaluate(() => {
        window.__spoke = 0;
        window.__cancelled = 0;
        Object.defineProperty(window, "speechSynthesis", {
          value: {
            cancel: () => window.__cancelled++,
            speak: () => window.__spoke++,
          },
          configurable: true,
        });
      });
      await page.locator("#listen").click();
      assert.equal(await page.evaluate(() => window.__spoke), 1);
      await page.locator("#stop-audio").click();
      assert((await page.evaluate(() => window.__cancelled)) >= 2);
    },
  );
  await check(
    "WCAG 2 A/AA automated checks on overview and interaction pages",
    async () => {
      for (const r of [
        "overview",
        "practice",
        "flashcards",
        "calculator",
        "handbook/d1",
      ]) {
        await goto(r);
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        assert.equal(
          results.violations.length,
          0,
          JSON.stringify(
            results.violations.map((v) => ({
              id: v.id,
              nodes: v.nodes.map((n) => n.target),
            })),
          ),
        );
      }
    },
  );
  await check("dark mode accessibility", async () => {
    await goto("overview");
    await page.locator("#theme").click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    assert.equal(
      results.violations.length,
      0,
      JSON.stringify(
        results.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ),
    );
    await page.locator("#theme").click();
  });
  await mkdir("test-results", { recursive: true });
  await goto("overview");
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await check(
    "mobile navigation and all routes at 390px without horizontal overflow",
    async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const route of [
        "overview",
        "handbook/d1",
        "handbook/d4",
        "practice",
        "flashcards",
        "labs",
        "planner",
        "calculator",
        "resources",
      ]) {
        await goto(route);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          route + " overflows",
        );
      }
      await goto("overview");
      await page.locator("#menu").click();
      assert.equal(
        await page.locator("#menu").getAttribute("aria-expanded"),
        "true",
      );
      await page.locator('#nav a[href="#flashcards"]').click();
      await page.locator("#flip").waitFor();
      assert.equal(
        await page.locator("#menu").getAttribute("aria-expanded"),
        "false",
      );
      await goto("overview");
      await page.screenshot({
        path: "test-results/mobile.png",
        fullPage: true,
      });
    },
  );
  await check(
    "warm tokens, editorial headings and no pure-white light surfaces",
    async () => {
      await page.setViewportSize({ width: 1440, height: 1100 });
      const expected = {
        "--bg": "#f3f0e8",
        "--panel": "#f7f5ef",
        "--rail": "#ebe7dd",
        "--soft": "#e4dfd4",
        "--hover": "#e9e5db",
        "--line": "#d6d0c4",
        "--text": "#292824",
        "--muted": "#6b6860",
        "--accent": "#d97757",
        "--primary": "#b65032",
        "--primary-hover": "#a4462b",
      };
      for (const route of [
        "overview",
        "handbook/d1",
        "handbook/d2",
        "handbook/d3",
        "handbook/d4",
        "handbook/d5",
        "practice",
        "flashcards",
        "labs",
        "planner",
        "calculator",
        "resources",
      ]) {
        await goto(route);
        assert.equal(
          await page.locator("body").getAttribute("data-theme"),
          "light",
        );
        const actual = await page.evaluate(
          (keys) =>
            Object.fromEntries(
              keys.map((k) => [
                k,
                getComputedStyle(document.body).getPropertyValue(k).trim(),
              ]),
            ),
          Object.keys(expected),
        );
        assert.deepEqual(actual, expected);
        assert(
          (
            await page
              .locator("h1")
              .evaluate((el) => getComputedStyle(el).fontFamily)
          ).includes("Georgia"),
        );
        const white = await page.evaluate(() =>
          [...document.querySelectorAll("body *")]
            .filter(
              (el) =>
                el.getClientRects().length &&
                getComputedStyle(el).backgroundColor === "rgb(255, 255, 255)",
            )
            .map((el) => el.tagName + "." + el.className),
        );
        assert.deepEqual(white, [], route);
      }
      await goto("overview");
      await page.locator(".hero .primary").hover();
      assert.equal(
        await page
          .locator(".hero .primary")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        "rgb(164, 70, 43)",
      );
      assert.equal(
        await page.locator('meta[name="theme-color"]').getAttribute("content"),
        "#f3f0e8",
      );
    },
  );
  await check(
    "themed confirmation cancels with Escape and remains accessible",
    async () => {
      await goto("planner");
      const before = await page.evaluate(() =>
        localStorage.getItem("ccarf-v1"),
      );
      await page.locator("#reset").click();
      assert.equal(
        await page
          .locator("dialog")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        "rgb(247, 245, 239)",
      );
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      assert.equal(
        results.violations.length,
        0,
        JSON.stringify(results.violations.map((v) => v.id)),
      );
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({ state: "detached" });
      assert.equal(await page.locator("dialog").count(), 0);
      assert.equal(
        await page.evaluate(() => localStorage.getItem("ccarf-v1")),
        before,
      );
    },
  );
  await check(
    "active quiz and feedback meet automated WCAG AA checks",
    async () => {
      await goto("practice");
      await page.locator("#start-practice").click();
      await page.locator("input[name=answer]").first().check();
      const checkAxe = async () => {
        const r = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        assert.equal(
          r.violations.length,
          0,
          JSON.stringify(
            r.violations.map((v) => ({
              id: v.id,
              nodes: v.nodes.map((n) => n.target),
            })),
          ),
        );
      };
      await checkAxe();
      await page.locator("#check-answer").click();
      await checkAxe();
      await goto("flashcards");
      await page.locator("#flip").click();
      await checkAxe();
    },
  );
  await check(
    "dark-mode pixels and component styles are identical with the light stylesheet disabled",
    async () => {
      await goto("overview");
      await page.locator("#theme").click();
      assert.equal(
        await page.locator('meta[name="theme-color"]').getAttribute("content"),
        "#102b35",
      );
      const fingerprint = () =>
        page.evaluate(() =>
          [...document.querySelectorAll("body *")]
            .filter((el) => el.getClientRects().length)
            .map((el) => {
              const s = getComputedStyle(el);
              return [
                el.tagName,
                el.className,
                ...[
                  "color",
                  "backgroundColor",
                  "fontFamily",
                  "fontSize",
                  "fontWeight",
                  "lineHeight",
                  "letterSpacing",
                  "borderColor",
                  "borderWidth",
                  "boxShadow",
                  "fill",
                  "stroke",
                  "padding",
                  "margin",
                  "borderRadius",
                ].map((k) => s[k]),
              ];
            }),
        );
      for (const route of [
        "overview",
        "handbook/d1",
        "handbook/d2",
        "handbook/d3",
        "handbook/d4",
        "handbook/d5",
        "practice",
        "flashcards",
        "labs",
        "planner",
        "calculator",
        "resources",
      ]) {
        await goto(route);
        await page.mouse.move(0, 0);
        await page.evaluate(() => document.activeElement?.blur());
        const withTheme = await fingerprint();
        const pixels = await page.screenshot({ animations: "disabled" });
        await page
          .locator('link[href="./light-theme.css"]')
          .evaluate((el) => (el.disabled = true));
        assert.deepEqual(
          await fingerprint(),
          withTheme,
          route + " styles changed",
        );
        assert(
          (await page.screenshot({ animations: "disabled" })).equals(pixels),
          route + " pixels changed",
        );
      }
      await page.locator("#theme").click();
    },
  );
  await check(
    "warm desktop, tablet and narrow-phone layouts remain consistent",
    async () => {
      await mkdir("test-results", { recursive: true });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: width < 768 ? 844 : 1100 });
        for (const route of [
          "overview",
          "handbook/d1",
          "handbook/d4",
          "practice",
          "flashcards",
          "calculator",
          "planner",
        ]) {
          await goto(route);
          assert(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            width + "px " + route + " overflows",
          );
        }
        await goto("overview");
        await page.evaluate(() => document.activeElement?.blur());
        await page.screenshot({
          path: `test-results/warm-${width}.png`,
          fullPage: true,
        });
        if (width === 1440) {
          await goto("handbook/d1");
          await page.evaluate(() => document.activeElement?.blur());
          await page.screenshot({
            path: "test-results/warm-reading.png",
            fullPage: true,
          });
          await goto("practice");
          await page.locator("#start-practice").click();
          await page.screenshot({
            path: "test-results/warm-quiz.png",
            fullPage: true,
          });
          await goto("planner");
          await page.locator("#reset").click();
          await page.screenshot({ path: "test-results/warm-dialog.png" });
          await page.keyboard.press("Escape");
        }
      }
    },
  );
  await check(
    "mock discard cancellation and expiry while confirmation is open",
    async () => {
      await goto("practice");
      await page.locator("#start-exam").click();
      await page.locator("#exit-session").click();
      await page.locator("#abandon").click();
      await page.locator('dialog button[value="cancel"]').click();
      assert(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("ccarf-v1")).active,
        ),
      );
      await page.locator("#abandon").click();
      await page.locator('dialog button[value="confirm"]').click();
      await page.waitForFunction(
        () => JSON.parse(localStorage.getItem("ccarf-v1")).active === null,
      );
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("ccarf-v1")).active,
        ),
        null,
      );
      await page.clock.install();
      await page.locator("#start-exam").click();
      const before = await page.evaluate(
        () => JSON.parse(localStorage.getItem("ccarf-v1")).history.length,
      );
      await page.locator("#finish").click();
      await page.locator("dialog").waitFor();
      await page.clock.fastForward(120 * 60 * 1000 + 1000);
      await page.locator("dialog").waitFor({ state: "detached" });
      await page.locator("#review-answers").waitFor();
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("ccarf-v1")).active,
        ),
        null,
      );
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("ccarf-v1")).history.length,
        ),
        before + 1,
      );
      await page.clock.setSystemTime(new Date());
    },
  );
  await check(
    "dark-mode confirmations retain the original native presentation",
    async () => {
      await goto("planner");
      await page.locator("#theme").click();
      const dialog = page.waitForEvent("dialog");
      await page.locator("#reset").click();
      assert.equal((await dialog).type(), "confirm");
      await page
        .locator("#toast")
        .filter({ hasText: "Progress reset." })
        .waitFor();
      assert.equal(
        await page.locator("body").getAttribute("data-theme"),
        "dark",
      );
      assert.equal(await page.locator(".confirm-dialog").count(), 0);
      await page.locator("#theme").click();
    },
  );
  await check("invalid stored mock is discarded safely", async () => {
    await page.evaluate(() =>
      localStorage.setItem(
        "ccarf-v1",
        JSON.stringify({
          version: 1,
          active: {
            ids: Array(60).fill("missing"),
            answers: {},
            index: 0,
            deadline: Date.now() + 10000,
            timed: true,
            name: "bad",
          },
        }),
      ),
    );
    await goto("practice");
    assert.equal(await page.locator("#resume").count(), 0);
  });
  await check("reset clears saved state", async () => {
    await goto("planner");
    await page.locator("#reset").click();
    await page.locator('dialog button[value="confirm"]').click();
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("ccarf-v1")).read.length,
      ),
      0,
    );
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("ccarf-v1")).history.length,
      ),
      0,
    );
  });
  await check("no uncaught browser errors", async () =>
    assert.deepEqual(errors, []),
  );
  await context.close();
  const blocked = await browser.newContext();
  await blocked.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Storage disabled");
      },
    }),
  );
  const bp = await blocked.newPage();
  await check(
    "storage-disabled browser still studies and shows saving limitation",
    async () => {
      await bp.goto("http://127.0.0.1:4176/#handbook/d1");
      await bp.locator("#mark-read").click();
      assert(
        (await bp.locator("#toast").innerText()).includes("cannot be saved"),
      );
    },
  );
  await blocked.close();
  await import("node:fs/promises").then((fs) =>
    fs.writeFile(
      "test-results/browser-report.json",
      JSON.stringify(
        { passed: checks.length, failed: failures.length, checks, failures },
        null,
        2,
      ),
    ),
  );
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
if (failures.length) process.exitCode = 1;
