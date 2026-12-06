import {
  COURSE_KEY,
  loadCourse,
  freshCourse,
  validateExamSession,
} from "./course-core.js";
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const title = (a, b, c) =>
  `<div class="page-title"><span class="eyebrow">${a}</span><h1>${b}</h1><p class="lede">${c}</p></div>`;
const external = (url, label) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
export function createCourse({
  storage,
  data,
  legacy,
  notify,
  render,
  navigate,
  confirm,
  start,
}) {
  let state = loadCourse(storage),
    catalogue,
    bank;
  const lessonCache = new Map();
  let loadingBank, loadingCatalogue;
  const save = () => {
    try {
      storage.setItem(COURSE_KEY, JSON.stringify(state));
    } catch {
      notify(
        "Course progress cannot be saved in this browser. Export a backup before leaving.",
      );
    }
  };
  const fetchJSON = async (path) => {
    const r = await fetch(path);
    if (!r.ok) throw Error("Could not load " + path);
    return r.json();
  };
  const catalog = () =>
    catalogue
      ? Promise.resolve(catalogue)
      : (loadingCatalogue ||= fetchJSON("./curriculum.json")
          .then((x) => (catalogue = x))
          .catch((e) => {
            loadingCatalogue = null;
            throw e;
          }));
  const exam = () =>
    bank
      ? Promise.resolve(bank)
      : (loadingBank ||= fetchJSON("./exam-bank.json")
          .then((x) => (bank = x))
          .catch((e) => {
            loadingBank = null;
            throw e;
          }));
  const lesson = async (id) => {
    if (!lessonCache.has(id))
      lessonCache.set(
        id,
        await fetchJSON(`./lessons/${encodeURIComponent(id)}.json`),
      );
    return lessonCache.get(id);
  };
  const refs = (ids) =>
    ids
      .map((id) => data().resources.find((r) => r.id === id))
      .filter(Boolean)
      .map((r) => external(r.url, esc(r.title)))
      .join(" · ");
  const lessonsDone = () =>
    state.read.filter((id) => /^[1-5]\.[1-7]$/.test(id)).length;
  const coursePanel = () =>
    `<section class="card course-callout"><span class="badge">COMPLETE PREPARATION COURSE</span><h2>Go from concepts to architectural decisions.</h2><p>30 objective lessons · 139 mapped requirements · six runnable TypeScript labs · 300 independent exam questions.</p><p class="small muted">${lessonsDone()} / 30 lessons read. Reading completion is separate from knowledge-check performance.</p><div class="actions"><button class="primary" data-go="curriculum">Open full curriculum</button><button data-go="coverage">View coverage matrix</button></div></section>`;
  const practicePanel = () =>
    `<section class="card course-callout"><span class="badge">300 NEW ORIGINAL EXAM QUESTIONS</span><h2>Five independent mock exams</h2><p>Each form has 60 distinct questions in four scenario blocks, 120 minutes, and blueprint quotas 16 / 11 / 12 / 12 / 9. Forms do not share questions.</p><p class="small muted">Each form uses our practice mix of 48 single-response and 12 two-response items. This is not an official published item-type ratio.</p>${state.active ? '<div class="note">A new-bank mock is unfinished. Its original deadline continues.<div class="actions"><button id="resume-course" class="primary">Resume independent mock</button><button id="discard-course">Discard independent mock</button></div></div>' : ""}<div class="toolbar"><div><label for="independent-form">Independent mock form</label><select id="independent-form">${[1, 2, 3, 4, 5].map((n) => `<option value="f${n}">Form ${n} · 60 unique questions</option>`).join("")}</select></div><button id="start-independent" class="primary">Start independent mock</button></div><details><summary>Practice the new bank without a timer</summary><div class="toolbar"><div><label for="course-objective">Objective</label><select id="course-objective"><option value="all">All 30 objectives</option>${[7, 5, 6, 6, 6].flatMap((n, d) => Array.from({ length: n }, (_, i) => `<option value="${d + 1}.${i + 1}">Objective ${d + 1}.${i + 1}</option>`)).join("")}</select></div><button id="start-course-drill">Practice selected objective</button></div></details><p class="small muted">The 60 original foundation drills remain below. Scores here are raw practice percentages, never an official scaled score.</p>${
      state.history.length
        ? `<details><summary>Independent-bank results (${state.history.length})</summary>${state.history
            .slice()
            .reverse()
            .map(
              (h, i) =>
                `<div class="history-row"><span>${esc(h.name)} · ${h.correct}/${h.total} · ${h.percent}%</span><button data-review-course="${state.history.length - 1 - i}">Review answers</button></div>`,
            )
            .join("")}</details>`
        : ""
    }</section>`;
  async function index() {
    const c = await catalog();
    return (
      title(
        "SELF-PACED · CCAR-F",
        "The complete learning path",
        "An independent teaching course mapped to exam guide v1.1. Start with prerequisites, study each objective, then build and rehearse.",
      ) +
      `<div class="note">30 lessons · 90 embedded checks · six offline-first labs · 300 exam questions + 60 preserved foundation drills. Read status and check results measure different activities.</div><div class="actions"><button class="primary" data-go="lesson/0">Start prerequisites</button><button data-go="coverage">Inspect the coverage audit</button><a href="./downloads/complete-course.md" download>Download the complete teaching text</a></div><div class="toolbar"><div><label for="course-search">Search lessons and requirements</label><input id="course-search" type="search" placeholder="Try calibration, hooks, nullable…"></div></div><div id="course-lessons">${c.domains
        .map(
          (d) =>
            `<section class="course-domain"><div class="section-head"><h2>${d.id}. ${esc(d.title)}</h2><span class="badge">${d.weight}%</span></div><div class="grid two">${c.lessons
              .filter((l) => l.domain === d.id)
              .map(
                (l) =>
                  `<article class="card lesson-card" data-search="${esc(l.searchText.toLowerCase())}"><span class="eyebrow">OBJECTIVE ${l.id} · ${l.requirementCount} REQUIREMENTS</span><h3><a href="#lesson/${l.id}">${esc(l.title)}</a></h3><p class="small muted">${esc(l.summary)}</p><div class="card-bottom"><span>${state.read.includes(l.id) ? "✓ Read" : "Not marked read"}${state.checks[l.id]?.checked ? " · Checks " + state.checks[l.id].correct + "/3" : ""}</span><a href="#lesson/${l.id}">Open lesson</a></div></article>`,
              )
              .join("")}</div></section>`,
        )
        .join(
          "",
        )}</div><p id="course-no-results" class="empty" hidden>No matching lessons. Try a different topic.</p>`
    );
  }
  async function lessonPage(id) {
    const c = await catalog(),
      l = await lesson(id);
    const index = c.lessons.findIndex((x) => x.id === id),
      check = state.checks[id] || { answers: {} };
    return (
      title(
        "OBJECTIVE " + (id === "0" ? "ORIENTATION" : id),
        esc(l.title),
        "Read, apply, check your understanding and compare the tradeoffs.",
      ) +
      `<div class="actions"><button data-go="curriculum">All lessons</button>${index > 0 ? `<button data-go="lesson/${c.lessons[index - 1].id}">Previous lesson</button>` : ""}${index < c.lessons.length - 1 ? `<button data-go="lesson/${c.lessons[Math.max(0, index + 1)].id}">Next lesson</button>` : ""}<button id="print-lesson">Print lesson</button></div><article class="card prose course-reading">${l.html}${c.driftNotes
        .filter((d) => (l.driftIds || []).includes(d.id))
        .map(
          (d) =>
            `<aside class="note warning"><h3>Exam blueprint and current product behavior</h3><p><strong>Guide:</strong> ${esc(d.guide)}</p><p><strong>Current documentation:</strong> ${esc(d.current)}</p>${external(d.source, "Primary documentation")} · checked ${esc(d.checked)}</aside>`,
        )
        .join(
          "",
        )}<h3>Sources and verification</h3><p class="small">${refs(l.sourceIds)} · checked ${esc(l.checkedAt)}</p>${l.pdfPages?.length ? `<p class="small">Official objective reference: PDF pages ${l.pdfPages.join("–")}.</p>` : ""}${l.labId ? `<div class="note"><a href="#labs/${l.labId}">Open the runnable ${esc(l.labId)} lab</a>. Use fixture mode first; live calls require your own locally supplied credentials.</div>` : ""}<div class="reading-progress"><button id="read-lesson" class="primary" data-lesson="${l.id}">${state.read.includes(l.id) ? "✓ Marked read · Undo" : "Mark lesson as read"}</button><span class="small muted">This tracks reading, not certification readiness.</span></div></article>${l.checks.length ? `<section class="card lesson-checks" id="lesson-checks"><h2>Check your understanding</h2><p class="small muted">Three original teaching checks. These are separate from the mock-exam bank.</p>${l.checks.map((q, i) => `<fieldset class="lesson-check"><legend>${i + 1}. ${esc(q.stem)}</legend>${q.options.map((o, k) => `<label class="option"><input type="radio" name="check-${i}" value="${k}" data-check="${i}" ${(check.answers[q.id] || []).includes(k) ? "checked" : ""} ${check.checked ? "disabled" : ""}><span>${esc(o)}</span></label>`).join("")}${check.checked ? `<p class="note"><strong>${(check.answers[q.id] || []).includes(q.correct[0]) ? "Correct." : "Review this concept."}</strong> Correct choice: ${esc(q.options[q.correct[0]])}. ${esc(q.explanation)}</p>` : ""}</fieldset>`).join("")}<div class="actions"><button id="grade-lesson" class="primary" ${check.checked ? "disabled" : ""}>Check all three answers</button>${check.checked ? '<button id="retake-lesson">Try the checks again</button>' : ""}</div><p id="lesson-check-result" role="status">${check.checked ? `${check.correct} / 3 correct. Results are saved separately from reading progress.` : ""}</p></section>` : ""}`
    );
  }
  async function coveragePage() {
    const matrix = await fetchJSON("./coverage.json"),
      c = await catalog();
    return (
      title(
        "TRACEABLE COVERAGE",
        "What the course teaches",
        "Each consolidated guide requirement links to its teaching note, guided exercise and original exam questions.",
      ) +
      `<div class="note">${matrix.requirementCount} consolidated requirements across all 30 objectives. These are editorial groupings of repeated knowledge/skill bullets, not an official bullet count. Structural mappings support an editorial audit; they are not a guarantee of exam performance.</div><div class="actions"><a href="./downloads/coverage-matrix.csv" download>Download coverage CSV</a><a href="${c.guide.url}" target="_blank" rel="noopener noreferrer">Open the official guide</a></div>${c.domains
        .map(
          (d) =>
            `<section class="course-domain"><h2>${d.id}. ${esc(d.title)}</h2>${c.lessons
              .filter((l) => l.domain === d.id)
              .map(
                (l) =>
                  `<details><summary>${l.id} · ${esc(l.title)}</summary><ul class="coverage-list">${matrix.requirements
                    .filter((r) => r.objectiveId === l.id)
                    .map(
                      (r) =>
                        `<li><strong>${esc(r.id)}</strong> ${esc(r.requirement)}<br><a href="#lesson/${l.id}/${r.id}">Read the requirement walkthrough</a> · <a href="#labs/${r.exercise}">Guided lab</a><br><span class="small muted">PDF pp. ${r.pdfPages.join("–")} · Questions: ${r.questionIds.map(esc).join(", ")}</span></li>`,
                    )
                    .join("")}</ul></details>`,
              )
              .join("")}</section>`,
        )
        .join("")}`
    );
  }
  async function labsPanel() {
    const c = await catalog();
    return `<section class="card course-callout"><span class="badge">RUNNABLE TYPESCRIPT · NODE 22+</span><h2>Build the architecture locally</h2><p>Six projects include starter code, solutions, fixtures, tests and expected output. Fixture mode runs offline and free. The local MCP lab uses the actual SDK client/server transport.</p><a href="./downloads/ccar-f-typescript-labs.zip" download>Download all six TypeScript labs</a><pre tabindex="0" aria-label="Lab setup commands"><code>npm ci
npm run typecheck
npm test
npm run lab -- support
npm run verify -- support</code></pre><p class="small muted">Run these commands inside the extracted lab-pack directory. Complete starter implementations and use verify to check your work. Optional live runs need an explicit --live flag and local Anthropic credentials/model configuration; no keys are entered into this website. Live provider calls are not part of offline test validation.</p></section>${c.labs
      .map(
        (
          l,
        ) => `<article class="card lab" id="lab-${l.id}"><span class="eyebrow">${l.objectiveIds.map(esc).join(" · ")}</span><h2>${esc(l.title)}</h2><ol>${l.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><details><summary>Exercise milestones and expected outcome</summary><ul>${l.exercises.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p>${esc(l.expectedOutcome)}</p><p class="small">Starter: ${esc(l.starter)}<br>Solution: ${esc(l.solution)}<br>Expected output: ${esc(l.expectedOutput)}</p></details><pre tabindex="0" aria-label="Lab execution commands"><code>${esc(l.command)}
${esc(l.verifyCommand)}</code></pre></article>`,
      )
      .join("")}`;
  }
  const resourcePanel = () =>
    `<section class="card course-callout"><h2>Official samples and independent mock providers</h2><p class="small muted">Published access checked 6 December 2026. These links open external providers; no question banks are copied or imported. Provider question quality and scoring are not independently certified.</p><div class="table-wrap" tabindex="0" role="region" aria-label="External mock providers"><table><thead><tr><th>Resource</th><th>Access and status</th></tr></thead><tbody><tr><td>${external("https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf#page=28", "Official guide samples")}</td><td>Official sample questions. <a href="https://anthropic-partners.skilljar.com/page/faq-certifications" target="_blank" rel="noopener noreferrer">Anthropic’s published FAQ</a> says its previous practice exam was retired.</td></tr><tr><td>${external("https://claudearchitects.org/mockexams/CCAR-F", "Claude Architects")}</td><td>Independent provider advertises free practice and timed full mocks without sign-up. Availability can vary.</td></tr><tr><td>${external("https://claudearena.dev/app", "ClaudeArena")}</td><td>Independent free full mocks, with free callname registration; unauthenticated practice is limited.</td></tr><tr><td>${external("https://www.ai7x7.net/practice-exams/claude-architect-foundations", "AI7x7")}</td><td>Free 20-question test requiring email. Its full pack is advertised but not yet released when checked.</td></tr></tbody></table></div><p class="note warning">Some providers display scaled-looking scores or a 72% practice target. Those are not official score conversions and do not predict your exam result. This site reports raw practice percentages.</p></section>`;
  const planPanel = () =>
    `<section class="card course-callout"><h2>A full-course sequence, at your pace</h2><ol><li>Complete prerequisites and inspect the coverage matrix.</li><li>Study Domain 1 and build the support/research exercises.</li><li>Study Domain 2 and run the local MCP integration.</li><li>Study Domain 3 and test team configuration and CI conventions.</li><li>Study Domain 4 and validate review/extraction behavior.</li><li>Study Domain 5, calibrate review and practice recovery/provenance.</li><li>Take independent mocks, review errors by objective and revisit weak lessons.</li></ol><p>${lessonsDone()} / 30 lessons read · ${Object.values(state.checks).filter((x) => x.checked).length} / 30 knowledge-check sets attempted.</p><a href="#curriculum">Continue the course</a><p class="small muted">The original seven-day plan below is a revision sprint, not the expected time to complete a full course.</p></section>`;
  async function bind(route, id) {
    const on = (sel, event, fn) =>
      document.querySelector(sel)?.addEventListener(event, fn);
    on("#course-search", "input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      let visible = 0;
      document.querySelectorAll(".lesson-card").forEach((el) => {
        el.hidden = !el.dataset.search.includes(query);
        if (!el.hidden) visible++;
      });
      document.querySelectorAll(".course-domain").forEach((el) => {
        el.hidden = ![...el.querySelectorAll(".lesson-card")].some(
          (c) => !c.hidden,
        );
      });
      document.querySelector("#course-no-results").hidden = visible > 0;
    });
    if (route === "lesson" && document.querySelector("#read-lesson")) {
      const l = await lesson(id);
      on("#read-lesson", "click", () => {
        state.read = state.read.includes(id)
          ? state.read.filter((x) => x !== id)
          : [...state.read, id];
        save();
        render(false);
      });
      on("#print-lesson", "click", () => window.print());
      document.querySelectorAll("[data-check]").forEach((el) =>
        el.addEventListener("change", () => {
          const q = l.checks[Number(el.dataset.check)],
            current = state.checks[id] || { answers: {} };
          current.answers[q.id] = [Number(el.value)];
          state.checks[id] = current;
          save();
        }),
      );
      on("#grade-lesson", "click", () => {
        const current = state.checks[id] || { answers: {} };
        if (l.checks.some((q) => !current.answers[q.id]?.length)) {
          notify("Answer all three checks first.");
          return;
        }
        state.checks[id] = {
          ...current,
          checked: true,
          correct: l.checks.filter(
            (q) => current.answers[q.id][0] === q.correct[0],
          ).length,
          at: new Date().toISOString(),
        };
        save();
        render(false);
      });
      on("#retake-lesson", "click", () => {
        delete state.checks[id];
        save();
        render(false);
      });
      const req = location.hash.split("/")[2];
      if (req)
        document
          .getElementById("req-" + req.replaceAll(".", "-"))
          ?.scrollIntoView();
    }
    on("#start-independent", "click", async () => {
      if (legacy().active || state.active) {
        notify(
          "Resume or discard the unfinished mock before starting another.",
        );
        return;
      }
      try {
        const b = await exam(),
          form = b.forms.find(
            (f) => f.id === document.querySelector("#independent-form").value,
          );
        state.active = {
          bankId: b.version,
          formId: form.id,
          name: form.name,
          timed: true,
          ids: [...form.questionIds],
          answers: {},
          checked: [],
          flags: [],
          index: 0,
          deadline: Date.now() + 7200000,
        };
        save();
        start(state.active, true);
      } catch {
        notify(
          "The mock bank could not load. Check your connection and try again.",
        );
      }
    });
    on("#resume-course", "click", async () => {
      try {
        await exam();
        start(state.active, true);
      } catch {
        notify("The saved mock could not load. Your answers remain saved.");
      }
    });
    on("#discard-course", "click", async () => {
      if (
        await confirm("Discard this independent mock and its saved answers?")
      ) {
        state.active = null;
        save();
        render(false);
      }
    });
    on("#start-course-drill", "click", async () => {
      try {
        const b = await exam(),
          objective = document.querySelector("#course-objective").value,
          qs = b.questions.filter(
            (q) => objective === "all" || q.objectiveId === objective,
          );
        start(
          {
            bankId: b.version,
            name:
              objective === "all"
                ? "Independent-bank practice"
                : "Objective " + objective + " practice",
            timed: false,
            ids: qs.map((q) => q.id),
            answers: {},
            checked: [],
            flags: [],
            index: 0,
          },
          false,
        );
      } catch {
        notify("The practice bank could not load. Please try again.");
      }
    });
    document.querySelectorAll("[data-review-course]").forEach(
      (el) =>
        (el.onclick = async () => {
          try {
            await exam();
            const h = state.history[Number(el.dataset.reviewCourse)];
            start({ ...h, index: 0 }, false, true);
          } catch {
            notify("Saved answer review could not load.");
          }
        }),
    );
  }
  return {
    get state() {
      return state;
    },
    save,
    reset() {
      state = freshCourse();
      save();
    },
    catalog,
    exam,
    get bank() {
      return bank;
    },
    async hydrate() {
      if (state.active) {
        const b = await exam();
        if (!validateExamSession(state.active, b)) {
          state.active = null;
          save();
        }
      }
    },
    coursePanel,
    practicePanel,
    labsPanel,
    resourcePanel,
    planPanel,
    bind,
    async page(route, id) {
      if (route === "curriculum") return index();
      if (route === "coverage") return coveragePage();
      return lessonPage(id || "0");
    },
  };
}
