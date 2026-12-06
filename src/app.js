import { createCourse } from "./course-ui.js";
import { objectiveScores } from "./course-core.js";
import {
  batchCost,
  money,
  score,
  sameAnswers,
  makeExam,
  loadProgress,
  freshProgress,
} from "./core.js";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let storage;
try {
  storage = localStorage;
} catch {
  storage = {
    getItem: () => null,
    setItem: () => {
      throw Error("Storage unavailable");
    },
  };
}
let progress = loadProgress(storage),
  data,
  practice = null,
  deckIndex = 0,
  flipped = false,
  deckFilter = "all",
  knownOnly = false,
  timer,
  review = null;
const course = createCourse({
  storage,
  data: () => data,
  legacy: () => progress,
  notify: toast,
  render,
  navigate,
  confirm: requestConfirmation,
  start(session, timed, asReview = false) {
    courseReady = true;
    if (asReview) {
      review = session;
      practice = null;
      showActive = false;
    } else if (timed) {
      practice = null;
      review = null;
      showActive = true;
    } else {
      practice = session;
      review = null;
      showActive = false;
    }
    render(false);
  },
});
let storageWarned = false;
let courseReady = false;
const routes = [
  ["overview", "◫", "Overview"],
  ["curriculum", "▣", "Full curriculum"],
  ["handbook", "▤", "Quick handbook"],
  ["practice", "◎", "Practice & exams"],
  ["flashcards", "▱", "Flashcards"],
  ["labs", "◇", "Architecture labs"],
  ["planner", "▦", "Study planner"],
  ["calculator", "＋", "Cost calculator"],
  ["resources", "↗", "Resources"],
];
function toast(msg) {
  $("#toast").textContent = msg;
  $("#toast").classList.add("show");
  clearTimeout(toast.id);
  toast.id = setTimeout(() => $("#toast").classList.remove("show"), 4500);
}
function save() {
  try {
    storage.setItem("ccarf-v1", JSON.stringify(progress));
  } catch {
    if (!storageWarned) {
      storageWarned = true;
      toast(
        "Progress cannot be saved in this browser. Export a backup before leaving.",
      );
      $(".saved").textContent = "Saving unavailable — export a backup";
    }
  }
}
function applyTheme() {
  progress.theme = window.CCARTheme.preference;
  document.body.dataset.theme = window.CCARTheme.resolved;
  $("#theme").value = progress.theme;
}
window.addEventListener("ccarf-theme-change", applyTheme);
function requestConfirmation(message) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("aria-labelledby", "confirm-title");
    dialog.setAttribute("aria-describedby", "confirm-description");
    dialog.innerHTML = `<form method="dialog"><h2 id="confirm-title">Confirm action</h2><p id="confirm-description"></p><div class="actions"><button value="cancel" autofocus>Cancel</button><button value="confirm" class="primary">Confirm</button></div></form>`;
    dialog.querySelector("p").textContent = message;
    dialog.addEventListener(
      "close",
      () => {
        const accepted = dialog.returnValue === "confirm";
        dialog.remove();
        resolve(accepted);
      },
      { once: true },
    );
    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const buttons = [...dialog.querySelectorAll("button:not([disabled])")];
      const first = buttons[0],
        last = buttons.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector("[autofocus]").focus();
  });
}
function title(kicker, heading, desc = "") {
  return `<div class="page-title"><span class="eyebrow">${kicker}</span><h1>${heading}</h1>${desc ? `<p class="lede">${desc}</p>` : ""}</div>`;
}
function source(id) {
  const r = data.resources.find((r) => r.id === id);
  return r
    ? `<a class="source-link" href="${r.url}" target="_blank" rel="noopener noreferrer">Reference: ${escape(r.title)}</a>`
    : "";
}
function domainSelect(id, all = "All domains") {
  return `<label for="${id}">Domain</label><select id="${id}"><option value="all">${all}</option>${data.domains.map((d) => `<option value="${d.id}">${d.short}</option>`).join("")}</select>`;
}
function on(id, event, fn) {
  const el = $(id);
  if (el) el.addEventListener(event, fn);
}
function toggle(list, id) {
  const i = progress[list].indexOf(id);
  if (i < 0) progress[list].push(id);
  else progress[list].splice(i, 1);
  save();
}
function navigate(path) {
  if (location.hash === `#${path}`) render();
  else location.hash = path;
}
function readPercent() {
  return Math.round(
    (progress.read.filter((id) => data.handbook.some((h) => h.id === id))
      .length /
      data.handbook.length) *
      100,
  );
}
function overview() {
  const read = readPercent(),
    last = progress.history.at(-1),
    next =
      data.handbook.find((h) => !progress.read.includes(h.id)) ||
      data.handbook[0];
  return (
    course.coursePanel() +
    `<section class="hero"><div><span class="eyebrow">YOUR PATH TO CLAUDE ARCHITECTURE</span><h1>Understand the system.<br>Make better decisions.</h1><p>A focused workspace for Claude Certified Architect – Foundations. Learn the patterns, test your judgment, and see what to study next.</p><div class="actions"><button class="primary" data-go="handbook/${next.id}">${progress.read.length ? "Continue studying" : "Start studying"}</button><button class="quiet" data-go="practice">Practice a scenario</button></div></div><div class="ring" role="img" aria-label="${read}% handbook completed"><svg class="ring-chart" viewBox="0 0 148 148" aria-hidden="true"><circle class="ring-track" cx="74" cy="74" r="69"/><circle class="ring-value" cx="74" cy="74" r="69" pathLength="100" stroke-dasharray="${read} 100"/></svg><div class="ring-inner" aria-hidden="true"><strong>${read}%</strong><small>handbook completed</small></div></div></section>
<section class="stats" aria-label="Study statistics"><div class="stat"><strong>${data.domains.length}</strong><span>exam domains</span></div><div class="stat"><strong>${data.questions.length}</strong><span>foundation drill questions</span></div><div class="stat"><strong>${data.cards.length}</strong><span>revision flashcards</span></div><div class="stat"><strong>${last ? last.percent + "%" : "—"}</strong><span>latest practice score</span></div></section>
<div class="section-head"><h2>Your learning path</h2><a href="#planner">Open study plan</a></div><div class="grid">${data.domains.map((d, i) => `<article class="card domain-card"><div class="domain-top"><span class="domain-icon">${["◈", "⌘", "⌨", "≋", "⛨"][i]}</span><span class="weight">${d.weight}% of blueprint</span></div><h3>${d.short}</h3><p>${d.description}</p><div class="card-bottom"><span class="muted">${d.objectives.length} focus areas ${progress.read.includes("d" + d.id) ? "· ✓ Read" : ""}</span><a href="#handbook/d${d.id}">Study domain</a></div></article>`).join("")}<article class="card domain-card"><div class="domain-top"><span class="domain-icon">◎</span><span class="weight">120-minute rehearsal</span></div><h3>Put it into practice</h3><p>Connect the concepts with realistic scenarios, then take a timed mock with a domain breakdown.</p><div class="card-bottom"><span class="muted">6 architecture labs</span><a href="#practice">Explore practice</a></div></article></div>
<div class="section-head"><h2>Know the exam</h2><a href="#resources">Verify official details</a></div><div class="grid two"><div class="card"><h3>60 items. 120 minutes.</h3><p class="small muted">The official guide specifies single- and multiple-response questions across four selected scenarios. Fee: $125 USD. Credential validity: 12 months. Passing score: 720 on a 100–1,000 scale.</p>${source("exam")}</div><div class="card"><span class="badge">UNOFFICIAL PREPARATION</span><h3 style="margin-top:15px">Practice for understanding</h3><p class="small muted">All questions here are original practice material. The new bank has 300 questions across five independent forms; the original 60 foundation drills remain available. Practice percentages do not predict your official scaled score or guarantee a pass.</p><a href="#resources">Read content and source notes</a></div></div>`
  );
}
function handbook(id = "d1") {
  const chapter = data.handbook.find((h) => h.id === id) || data.handbook[0],
    d = data.domains.find((d) => "d" + d.id === chapter.id);
  return (
    title(
      "THE STUDY HANDBOOK",
      "Learn the architecture",
      "Theory, reference tables and practical decision rules across all five domains.",
    ) +
    `<div class="toolbar"><div><label for="search">Search the handbook</label><input id="search" type="search" placeholder="Try hooks, schema, context…"></div><button id="print">Print chapter</button><a href="./handbook.md" download>Download full handbook</a></div><div id="search-results"></div><div class="handbook-layout"><nav class="chapter-nav" aria-label="Handbook chapters">${data.domains.map((d) => `<a class="${chapter.id === "d" + d.id ? "active" : ""}" href="#handbook/d${d.id}">${d.short} <small>· ${d.weight}%</small></a>`).join("")}</nav><article class="card prose" id="chapter"><div class="audio-tools"><button id="listen">Listen to chapter</button><button id="stop-audio">Stop audio</button><span class="small muted">Browser voice · availability varies</span></div>${chapter.html}<h3>Focus-area checklist</h3><ul>${d.objectives.map((o) => `<li>${o}</li>`).join("")}</ul>${source(d.source)}<div class="reading-progress"><button id="mark-read" class="primary">${progress.read.includes(chapter.id) ? "✓ Marked as read · Undo" : "Mark chapter as read"}</button><button data-go="practice">Practice these concepts</button></div></article></div>`
  );
}
function practiceHome() {
  return (
    title(
      "RETRIEVAL PRACTICE",
      "Turn knowledge into judgment",
      "Work through original scenario questions or rehearse under a time limit.",
    ) +
    course.practicePanel() +
    `<div class="note">Foundation drills and legacy timed practice. Original mock content, not official exam questions. Exact-match scoring is used for multiple-response items. The legacy timed-drill forms below share the 60 foundation questions. The independent mocks above use a separate 300-question bank.</div>${progress.active ? `<div class="card"><h3>You have an unfinished mock</h3><p>Its original 120-minute deadline continues while this page is closed.</p><div class="actions"><button id="resume" class="primary">Resume mock</button><button id="abandon">Discard unfinished mock</button></div></div>` : ""}<div class="grid two"><section class="card"><span class="badge">LEARN AT YOUR PACE</span><h2 style="margin-top:18px">Practice questions</h2><p class="muted">Get feedback after every answer, with an explanation for every choice.</p><div class="toolbar"><div>${domainSelect("practice-domain")}</div><div><label for="practice-mode">Question set</label><select id="practice-mode"><option value="all">All questions</option><option value="missed">Previously missed</option></select></div></div><button class="primary" id="start-practice">Start practice</button></section><section class="card"><span class="badge">LEGACY TIMED DRILL</span><h2 style="margin-top:18px">Foundation timed drill</h2><p class="muted">60 questions · 120 minutes · feedback after submission. Domain quotas: 16 / 11 / 12 / 12 / 9.</p><label for="mock-form">Mock form</label><select id="mock-form">${[1, 2, 3, 4, 5].map((i) => `<option value="${i}">Form ${i} · shared bank</option>`).join("")}</select><div class="actions"><button class="primary" id="start-exam">Start timed mock</button></div></section></div><div class="section-head"><h2>Recent results</h2><button id="export" class="quiet">Export progress</button></div><section class="card">${
      progress.history.length
        ? progress.history
            .slice()
            .reverse()
            .map(
              (h) =>
                `<div class="history-row"><span>${escape(h.name)}<small class="muted"> · ${new Date(h.at).toLocaleDateString()}</small></span><strong>${h.correct}/${h.total} · ${h.percent}%</strong></div>`,
            )
            .join("")
        : '<p class="muted">Your completed sessions will appear here. Scores are saved on this browser only.</p>'
    }</section>`
  );
}
function currentSession() {
  return (
    review ||
    (showActive ? progress.active || course.state.active : null) ||
    practice
  );
}
function sessionQuestions(s) {
  return s.ids
    .map((id) =>
      (s.bankId === "exam-v1"
        ? course.bank?.questions || []
        : data.questions
      ).find((q) => q.id === id),
    )
    .filter(Boolean);
}
function questionView() {
  const s = currentSession();
  if (!s) return practiceHome();
  const qs = sessionQuestions(s);
  if (!qs.length) {
    if (s.bankId === "exam-v1") {
      course.state.active = null;
      course.save();
    } else progress.active = null;
    practice = null;
    review = null;
    return practiceHome();
  }
  s.index = Math.max(0, Math.min(qs.length - 1, s.index));
  const q = qs[s.index],
    answered = s.answers[q.id] || [],
    reveal = !!review || !!s.checked?.includes(q.id);
  const scenario =
    s.bankId === "exam-v1"
      ? course.bank?.forms
          .find((f) => f.id === q.formId)
          ?.scenarios.find((x) => x.id === q.scenarioId)
      : null;
  return `<section class="question"><div class="exam-top"><span class="badge">${review ? "ANSWER REVIEW" : s.timed ? "TIMED MOCK" : "ORIGINAL PRACTICE"} · ${q.domain} / ${escape(q.topic)}</span>${s.timed && !review ? '<span class="timer" id="timer" role="timer"></span>' : ""}<button id="exit-session" class="quiet">${review ? "Close review" : s.timed ? "Save & exit" : "Exit practice"}</button></div><div class="progress"><span style="width:${((s.index + 1) / qs.length) * 100}%"></span></div><p class="small muted">Question ${s.index + 1} of ${qs.length} · Select ${q.correct.length === 1 ? "ONE answer" : "TWO answers"}</p>${scenario ? `<aside class="note"><strong>${escape(scenario.title)}</strong><p>${escape(scenario.context)}</p><span class="small">Objective ${escape(q.objectiveId)} · original scenario</span></aside>` : ""}<article class="card"><h2 id="question-stem">${escape(q.stem)}</h2><fieldset aria-labelledby="question-stem">${q.options.map((o, i) => `<label class="option ${reveal ? (q.correct.includes(i) ? "correct" : answered.includes(i) ? "incorrect" : "") : ""}"><input type="${q.correct.length === 1 ? "radio" : "checkbox"}" name="answer" value="${i}" ${answered.includes(i) ? "checked" : ""} ${reveal ? "disabled" : ""}><span>${escape(o.text)}${reveal ? `<span class="explanation" style="display:block"><strong>${q.correct.includes(i) ? "Correct choice." : "Not correct."}</strong> ${escape(o.explanation)}</span>` : ""}</span></label>`).join("")}</fieldset>${reveal ? `<div class="feedback" role="status"><strong class="${sameAnswers(answered, q.correct) ? "correct-text" : "error"}">${sameAnswers(answered, q.correct) ? "Correct." : answered.length ? "Review this decision." : "Unanswered."}</strong> ${source(q.source)}${q.references?.length ? `<p class="small">Supporting references: ${q.references.map((url, i) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">Primary source ${i + 1}</a>`).join(" · ")}</p>` : ""}</div>` : ""}<div class="actions">${s.bankId === "exam-v1" && !review ? `<button id="flag-question">${s.flags?.includes(q.id) ? "Flagged for review · Unflag" : "Flag for review"}</button>` : ""}${!s.timed && !review ? `<button id="check-answer" class="primary" ${reveal ? "disabled" : ""}>Check answer</button>` : ""}<button id="previous" ${s.index === 0 ? "disabled" : ""}>Previous</button><button id="next" ${s.index === qs.length - 1 ? "disabled" : ""}>Next question</button>${!review ? `<button id="finish" ${s.timed ? 'class="primary"' : ""}>${s.timed ? "Submit mock" : "Finish practice"}</button>` : ""}</div></article><div class="question-grid" aria-label="Jump to question">${qs.map((q, i) => `<button data-question="${i}" class="${(s.answers[q.id] || []).length ? "answered" : ""} ${i === s.index ? "current" : ""} ${s.flags?.includes(q.id) ? "flagged" : ""}" aria-label="Question ${i + 1}${(s.answers[q.id] || []).length ? ", answered" : ""}${s.flags?.includes(q.id) ? ", flagged for review" : ""}" ${i === s.index ? 'aria-current="step"' : ""}>${i + 1}${s.flags?.includes(q.id) ? " ★" : ""}</button>`).join("")}</div>${s.timed && !review ? '<p class="small muted">Answers save as you select them. Unanswered questions score zero. Closing the page does not pause the deadline.</p>' : ""}</section>`;
}
function resultView(result, s) {
  return (
    title(
      "SESSION COMPLETE",
      "A clearer picture of your progress",
      "Review the decisions behind your score, then focus your next study session.",
    ) +
    `<div class="card"><div class="exam-top"><div><span class="eyebrow">${escape(s.name)}</span><h1>${result.percent}% <small class="muted" style="font-size:18px">${result.correct} / ${result.total} correct</small></h1></div><button id="review-answers" class="primary">Review all answers</button></div><p class="small muted">Practice percentage only. This is not an official scaled score or pass prediction. Unanswered and partially selected multiple-response questions score zero.</p><div class="table-wrap"><table><thead><tr><th>Domain</th><th>Correct</th><th>Review next</th></tr></thead><tbody>${result.domains
      .filter((d) => d.total)
      .map(
        (d) =>
          `<tr><td>${data.domains[d.domain - 1].short}</td><td>${d.correct}/${d.total}</td><td><a href="#handbook/d${d.domain}">Open chapter</a></td></tr>`,
      )
      .join(
        "",
      )}</tbody></table></div>${result.objectives?.length ? `<h2>Review by objective</h2><div class="table-wrap" tabindex="0" role="region" aria-label="Objective results"><table><thead><tr><th>Objective</th><th>Correct</th><th>Study next</th></tr></thead><tbody>${result.objectives.map((o) => `<tr><td>${escape(o.id)}</td><td>${o.correct}/${o.total}</td><td><a href="#lesson/${o.id}">Open lesson</a></td></tr>`).join("")}</tbody></table></div>` : ""}<div class="actions"><button data-go="practice">Back to practice</button><button data-go="flashcards">Review flashcards</button></div></div>`
  );
}
function deck() {
  return data.cards.filter(
    (c) =>
      (deckFilter === "all" || c.domain === Number(deckFilter)) &&
      (!knownOnly || !progress.known.includes(c.id)),
  );
}
function flashcards() {
  const list = deck();
  deckIndex = Math.max(0, Math.min(deckIndex, list.length - 1));
  const c = list[deckIndex];
  return (
    title(
      "SPACED RECALL",
      "A little recall. A lot of clarity.",
      "160 cards include the preserved foundation deck and 60 objective principle/pitfall cards. Mark confident answers as known, then focus on the rest.",
    ) +
    `<div class="toolbar"><div>${domainSelect("card-domain")}</div><div><label for="card-mode">Show</label><select id="card-mode"><option value="all">All cards</option><option value="unknown">Still learning</option></select></div><span class="small muted">${progress.known.filter((id) => data.cards.some((c) => c.id === id)).length} / ${data.cards.length} known</span></div>${c ? `<div class="exam-top"><span class="badge">${data.domains[c.domain - 1].short}</span><span class="small muted">${deckIndex + 1} / ${list.length}</span></div><button class="flashcard ${flipped ? "flipped" : ""}" id="flip" aria-describedby="card-hint" aria-pressed="${flipped}">${escape(flipped ? c.back : c.front)}</button><p id="card-hint" class="center small muted" style="margin-top:13px">Select the card or press Enter while focused to flip.</p><div class="actions" style="justify-content:center"><button id="card-prev" ${deckIndex === 0 ? "disabled" : ""}>Previous card</button><button id="known" class="primary">${progress.known.includes(c.id) ? "✓ Known · mark learning" : "Mark as known"}</button><button id="card-next" ${deckIndex === list.length - 1 ? "disabled" : ""}>Next card</button></div>` : '<div class="card empty">All cards in this selection are known. Choose “All cards” to revisit them.</div>'}`
  );
}
function labs() {
  return (
    title(
      "LEARN BY BUILDING",
      "Architecture is a practical skill.",
      "Six original design exercises inspired by common production use cases. Sketch, implement where useful, then compare your decisions.",
    ) +
    data.labs
      .map(
        (l, i) =>
          `<article class="card lab"><span class="badge">${data.domains[l.domain - 1].short}</span><h2 style="margin-top:15px">${l.title}</h2><p>${l.brief}</p><h3>Your deliverables</h3><ol>${l.deliverables.map((x) => `<li>${x}</li>`).join("")}</ol><details><summary>Compare with the worked approach</summary><p>${l.solution}</p></details><button data-lab="${i}" class="${progress.labs.includes(String(i)) ? "" : "primary"}">${progress.labs.includes(String(i)) ? "✓ Completed · Undo" : "Mark lab complete"}</button></article>`,
      )
      .join("")
  );
}
function planner() {
  return (
    title(
      "A SEVEN-DAY PLAN",
      "Make steady progress.",
      "A suggested sequence, not a guarantee of readiness. Adjust the pace to your hands-on experience and the gaps revealed by practice.",
    ) +
    `<div class="note">${progress.days.length} / 7 study days completed · ${progress.read.length} / 5 chapters read · ${progress.labs.length} / 6 labs completed. All progress is local to this browser.</div>` +
    data.planner
      .map(
        (d, i) =>
          `<article class="card day"><input type="checkbox" id="day${i}" data-day="${i}" ${progress.days.includes(String(i)) ? "checked" : ""}><div><span class="eyebrow">DAY ${i + 1} · ABOUT ${d.minutes} MIN</span><label for="day${i}">${d.title}</label><p class="muted">${d.work}</p></div></article>`,
      )
      .join("") +
    `<div class="section-head"><h2>Your progress data</h2></div><div class="card"><p class="small muted">Saved locally: chapter completion, known cards, lab/day checklists, the latest 20 results and any active mock. Export creates a JSON backup for your records. There is no account or cross-device sync.</p><div class="actions"><button id="export">Export progress</button><button id="reset">Reset all progress</button></div></div>`
  );
}
function calculator() {
  return (
    title(
      "COST & LATENCY",
      "Calculate the tradeoff.",
      "Compare synchronous and batch costs for an identical workload. The inputs are estimates, not live API prices.",
    ) +
    `<section class="card calculator"><h2>Batch savings calculator</h2><div class="toolbar"><div><label for="requests">Independent requests</label><input id="requests" type="number" min="0" step="1" value="10000"></div><div><label for="unit-cost">Standard cost per request (USD)</label><input id="unit-cost" type="number" min="0" step="any" value="0.02"></div><div><label for="discount">Batch discount (%)</label><input id="discount" type="number" min="0" max="100" step="any" value="50"></div></div><p id="calc-error" class="error" role="alert"></p><div id="calc-results" aria-live="polite"></div><div class="note">Assumes equal token consumption and an eligible model. Excludes tools, external services, retries, caching interactions, taxes and infrastructure. The discount is editable; the documented batch token discount was 50% when checked.</div><p>Message Batches are asynchronous and can take up to 24 hours; requests may expire. They fit independent, non-urgent work. Choose a synchronous approach when an interactive or blocking workflow needs a prompt response.</p>${source("batch")}</section>`
  );
}
function resources() {
  return (
    title(
      "PRIMARY SOURCES",
      "Keep the source of truth close.",
      "Checked 6 December 2026. Documentation evolves; consult the official pages before booking or implementing version-sensitive configuration.",
    ) +
    `<div class="note"><strong>Content provenance.</strong> The handbook adapts the recovered conversation guide. The reader exposed a bounded 20,000-character preview ending during Domain 5, so that chapter was completed with new notes. Internal citation placeholders and incomplete calculator UI were replaced. All practice questions, flashcards, labs and planning advice are independent educational material, not Anthropic exam items. Nothing here is an exam dump or official endorsement.</div><section class="card"><h2>Quick reference</h2><p>Keep the key architectural decision rules close as you review.</p><a href="./cheatsheet.md" download>Download the decision-rule cheat sheet</a></section><section class="resources">${data.resources.map((r) => `<article class="card"><span class="eyebrow">${r.type}</span><h2 style="margin:12px 0"><a href="${r.url}" target="_blank" rel="noopener noreferrer">${r.title}</a></h2><p class="small muted">${r.note}</p></article>`).join("")}</section><section class="card"><h2>What this kit includes</h2><ul class="checklist"><li>Five-domain theory handbook, reference tables and five architecture diagrams.</li><li>160 flashcards: the original 100 plus 60 objective principle and pitfall cards.</li><li>60 original questions, including a multiple-response question, with choice-by-choice explanations.</li><li>Five new independent 60-question exams, with four scenario blocks each; legacy shared-bank timed drills are retained for compatibility.</li><li>Six worked architecture labs, a seven-day plan and browser-based chapter narration.</li><li>Local progress, result history and JSON export; no sign-in or cloud synchronization.</li></ul><p class="small muted">The full curriculum adds 30 lessons, 90 checks, 300 independent exam questions and six runnable lab projects. The handbook remains a quick reference. Browser narration depends on installed voices; no downloadable audio recordings are bundled. These notes are not a replacement for hands-on practice or the official guide.</p></section>`
  );
}
function bindCommon() {
  $$("[data-go]").forEach((el) => (el.onclick = () => navigate(el.dataset.go)));
  on("#export", "click", () => {
    const blob = new Blob(
        [
          JSON.stringify(
            {
              formatVersion: 2,
              legacy: progress,
              course: course.state,
              themePreference: window.CCARTheme.preference,
            },
            null,
            2,
          ),
        ],
        {
          type: "application/json",
        },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "ccar-f-progress.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Progress exported.");
  });
}
function bindHandbook() {
  on("#mark-read", "click", () => {
    const id = location.hash.split("/")[1] || "d1";
    toggle("read", data.handbook.some((h) => h.id === id) ? id : "d1");
    render(false);
  });
  on("#print", "click", () => window.print());
  on("#search", "input", (e) => {
    const query = e.target.value.trim().toLowerCase();
    $("#search-results").innerHTML = query
      ? data.handbook
          .filter((h) =>
            new DOMParser()
              .parseFromString(h.html, "text/html")
              .body.textContent.toLowerCase()
              .includes(query),
          )
          .map(
            (h) =>
              `<a class="search-result" href="#handbook/${h.id}">${escape(h.title)}</a>`,
          )
          .join("") || '<p class="empty">No chapters match that search.</p>'
      : "";
  });
  on("#listen", "click", () => {
    if (!("speechSynthesis" in window)) {
      toast(
        "Audio narration is unavailable in this browser. The full text is available below.",
      );
      return;
    }
    speechSynthesis.cancel();
    const text = $("#chapter").cloneNode(true);
    text.querySelector(".audio-tools")?.remove();
    text.querySelector(".reading-progress")?.remove();
    const chunks =
      (text.textContent || "").match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
    let index = 0;
    function speakNext() {
      if (index >= chunks.length) return;
      const u = new SpeechSynthesisUtterance(chunks[index++]);
      u.lang = "en-US";
      u.onend = speakNext;
      u.onerror = () =>
        toast("Narration stopped. Check your browser voice support.");
      speechSynthesis.speak(u);
    }
    speakNext();
    toast("Reading this chapter. Use Stop audio to end narration.");
  });
  on("#stop-audio", "click", () => {
    window.speechSynthesis?.cancel();
    toast("Narration stopped.");
  });
}
function bindPracticeHome() {
  on("#start-practice", "click", () => {
    const d = $("#practice-domain").value,
      missed = new Set(progress.history.flatMap((h) => h.missed || []));
    const qs = data.questions.filter(
      (q) =>
        (d === "all" || q.domain === Number(d)) &&
        ($("#practice-mode").value !== "missed" || missed.has(q.id)),
    );
    if (!qs.length) {
      toast("No missed questions match this selection yet.");
      return;
    }
    practice = {
      ids: qs.map((q) => q.id),
      answers: {},
      index: 0,
      checked: [],
      name:
        d === "all"
          ? "All-domain practice"
          : data.domains[Number(d) - 1].short + " practice",
      timed: false,
    };
    review = null;
    render(false);
  });
  on("#start-exam", "click", () => {
    if (progress.active || course.state.active) {
      toast("Resume or discard your unfinished mock first.");
      return;
    }
    const form = Number($("#mock-form").value);
    progress.active = {
      ids: makeExam(data.questions, form).map((q) => q.id),
      answers: {},
      index: 0,
      checked: [],
      name: `Mock form ${form}`,
      timed: true,
      deadline: Date.now() + 120 * 60 * 1000,
    };
    practice = null;
    review = null;
    showActive = true;
    save();
    render(false);
  });
  on("#resume", "click", () => {
    practice = null;
    review = null;
    render(false, true);
  });
  on("#abandon", "click", async () => {
    if (
      await requestConfirmation("Discard this unfinished mock and its answers?")
    ) {
      progress.active = null;
      save();
      render(false);
    }
  });
}
let showActive = false,
  completed = null;
async function finishSession(automatic = false) {
  if (automatic) $(".confirm-dialog")?.close("cancel");
  const s = automatic
    ? progress.active || course.state.active
    : currentSession();
  if (!s || (!automatic && review)) return;
  const qs = sessionQuestions(s),
    unanswered = qs.filter((q) => !(s.answers[q.id] || []).length).length;
  if (
    s.timed &&
    !automatic &&
    !(await requestConfirmation(
      `Submit this mock? ${unanswered} unanswered question${unanswered === 1 ? "" : "s"} will score zero.`,
    ))
  )
    return;
  const owner = s.bankId === "exam-v1" ? course.state : progress;
  if (s.timed && owner.active !== s) return;
  const result = {
    ...score(qs, s.answers),
    objectives: objectiveScores(qs, s.answers),
  };
  const record = {
    ...result,
    name: s.name,
    at: new Date().toISOString(),
    missed: qs
      .filter((q) => !sameAnswers(s.answers[q.id] || [], q.correct))
      .map((q) => q.id),
  };
  if (s.bankId === "exam-v1")
    Object.assign(record, {
      bankId: s.bankId,
      formId: s.formId,
      ids: [...s.ids],
      answers: structuredClone(s.answers),
      flags: [...(s.flags || [])],
      timed: s.timed,
    });
  owner.history.push(record);
  owner.history = owner.history.slice(-20);
  completed = { s: structuredClone(s), result };
  if (s.timed) owner.active = null;
  practice = null;
  showActive = false;
  if (s.bankId === "exam-v1") course.save();
  else save();
  clearInterval(timer);
  if (automatic && location.hash.split("/")[0] !== "#practice") {
    toast(
      "Time is up. Your mock was submitted; see Recent results in Practice.",
    );
    return;
  }
  $("#main").innerHTML = resultView(result, s);
  bindCommon();
  on("#review-answers", "click", () => {
    review = { ...completed.s, index: 0 };
    render(false);
  });
  if (automatic) toast("Time is up. Your mock was submitted automatically.");
}
function bindQuestion() {
  const s = currentSession(),
    qs = sessionQuestions(s),
    q = qs[s.index];
  $$("input[name=answer]").forEach(
    (el) =>
      (el.onchange = () => {
        s.answers[q.id] = $$("input[name=answer]:checked").map((el) =>
          Number(el.value),
        );
        if (s.timed) {
          if (s.bankId === "exam-v1") course.save();
          else save();
        }
        const jump = $(`[data-question="${s.index}"]`);
        jump?.classList.toggle("answered", s.answers[q.id].length > 0);
      }),
  );
  on("#check-answer", "click", () => {
    if (!(s.answers[q.id] || []).length) {
      toast("Choose an answer before checking.");
      return;
    }
    if (q.correct.length > 1 && s.answers[q.id].length !== q.correct.length) {
      toast(`Select exactly ${q.correct.length} answers.`);
      return;
    }
    s.checked.push(q.id);
    render(false);
  });
  on("#previous", "click", () => {
    s.index--;
    if (s.timed) {
      if (s.bankId === "exam-v1") course.save();
      else save();
    }
    render(false);
  });
  on("#next", "click", () => {
    s.index++;
    if (s.timed) {
      if (s.bankId === "exam-v1") course.save();
      else save();
    }
    render(false);
  });
  $$("[data-question]").forEach(
    (el) =>
      (el.onclick = () => {
        s.index = Number(el.dataset.question);
        if (s.timed) {
          if (s.bankId === "exam-v1") course.save();
          else save();
        }
        render(false);
      }),
  );
  on("#flag-question", "click", () => {
    s.flags ??= [];
    s.flags = s.flags.includes(q.id)
      ? s.flags.filter((id) => id !== q.id)
      : [...s.flags, q.id];
    if (s.timed) course.save();
    render(false);
  });
  on("#finish", "click", () => finishSession());
  on("#exit-session", "click", () => {
    if (s.timed) {
      if (s.bankId === "exam-v1") course.save();
      else save();
    }
    practice = null;
    review = null;
    showActive = false;
    render(false);
  });
  if (s.timed && !review) {
    const tick = () => {
      const remain = Math.max(0, s.deadline - Date.now());
      if ($("#timer"))
        $("#timer").textContent =
          `${Math.floor(remain / 60000)}:${String(Math.floor((remain % 60000) / 1000)).padStart(2, "0")} remaining`;
      if (remain === 0) finishSession(true);
    };
    tick();
    if (progress.active || course.state.active) timer = setInterval(tick, 1000);
  }
}
function bindFlashcards() {
  const list = deck(),
    c = list[deckIndex];
  $("#card-domain").value = deckFilter;
  $("#card-mode").value = knownOnly ? "unknown" : "all";
  on("#card-domain", "change", (e) => {
    deckFilter = e.target.value;
    deckIndex = 0;
    flipped = false;
    render(false);
  });
  on("#card-mode", "change", (e) => {
    knownOnly = e.target.value === "unknown";
    deckIndex = 0;
    flipped = false;
    render(false);
  });
  on("#flip", "click", () => {
    flipped = !flipped;
    render(false);
    $("#flip")?.focus();
  });
  on("#known", "click", () => {
    if (c) toggle("known", c.id);
    flipped = false;
    render(false);
  });
  on("#card-prev", "click", () => {
    deckIndex--;
    flipped = false;
    render(false);
  });
  on("#card-next", "click", () => {
    deckIndex++;
    flipped = false;
    render(false);
  });
}
function bindCalculator() {
  function update() {
    try {
      const fields = [$("#requests"), $("#unit-cost"), $("#discount")];
      if (fields.some((f) => !f.value.trim()))
        throw Error("Complete all three fields.");
      const r = batchCost(...fields.map((f) => f.value));
      $("#calc-error").textContent = "";
      $("#calc-results").innerHTML =
        `<div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="stat"><strong>${money(r.standard)}</strong><span>standard API</span></div><div class="stat"><strong>${money(r.batch)}</strong><span>batch estimate</span></div><div class="stat"><strong>${money(r.savings)}</strong><span>estimated savings</span></div></div>`;
    } catch (e) {
      $("#calc-error").textContent = e.message;
      $("#calc-results").innerHTML = "";
    }
  }
  ["#requests", "#unit-cost", "#discount"].forEach((id) =>
    on(id, "input", update),
  );
  update();
}
let renderEpoch = 0;
async function render(scroll = true, resume = false) {
  const epoch = ++renderEpoch;
  clearInterval(timer);
  if (resume) showActive = true;
  const [raw, id] = (location.hash.slice(1) || "overview").split("/"),
    route =
      routes.some((r) => r[0] === raw) || ["lesson", "coverage"].includes(raw)
        ? raw
        : "overview";
  const navRoute = ["lesson", "coverage"].includes(route)
    ? "curriculum"
    : route;
  $("#nav").innerHTML = routes
    .map(
      ([path, icon, label]) =>
        `<a href="#${path}" class="${navRoute === path ? "active" : ""}" ${navRoute === path ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon}</span>${label}</a>`,
    )
    .join("");
  $("#breadcrumb").textContent =
    route === "lesson"
      ? "Objective " + id
      : route === "coverage"
        ? "Coverage audit"
        : routes.find((r) => r[0] === route)[2];
  document.title = `${route === "lesson" ? "Objective " + id : route === "coverage" ? "Coverage audit" : routes.find((r) => r[0] === route)[2]} · CCAR-F Study Studio`;
  document.body.classList.remove("menu-open");
  $("#menu").setAttribute("aria-expanded", "false");
  let html;
  if (["curriculum", "lesson", "coverage"].includes(route)) {
    $("#main").innerHTML =
      '<p class="loading" role="status">Loading course material…</p>';
    try {
      html = await course.page(route, id);
    } catch {
      html =
        '<section class="card"><h1>Course material could not load</h1><p>Your progress remains saved. Check the connection and try the lesson again.</p><button data-go="curriculum">Open curriculum</button></section>';
    }
  } else if (route === "overview") html = overview();
  else if (route === "handbook") html = handbook(id);
  else if (route === "practice")
    html =
      practice ||
      review ||
      (showActive && (progress.active || course.state.active))
        ? questionView()
        : practiceHome();
  else if (route === "flashcards") html = flashcards();
  else if (route === "labs") {
    try {
      html = await course.labsPanel();
    } catch {
      html =
        '<div class="note">Runnable lab details could not load. Reconnect and reopen Labs. Your progress remains saved.</div>';
    }
    html += "<h2>Original design prompts for revision</h2>" + labs();
  } else if (route === "planner") html = course.planPanel() + planner();
  else if (route === "calculator") html = calculator();
  else html = course.resourcePanel() + resources();
  if (epoch !== renderEpoch) return;
  $("#main").innerHTML = html;
  $$(".prose table").forEach((t) => {
    const wrapper = document.createElement("div");
    wrapper.className = "table-wrap";
    wrapper.tabIndex = 0;
    wrapper.setAttribute("role", "region");
    wrapper.setAttribute("aria-label", "Reference table");
    t.before(wrapper);
    wrapper.append(t);
  });
  bindCommon();
  await course.bind(route, id);
  if (epoch !== renderEpoch) return;
  if (route === "labs" && id)
    document.getElementById("lab-" + id)?.scrollIntoView();
  if (route === "handbook") bindHandbook();
  if (route === "practice") {
    if (
      practice ||
      review ||
      (showActive && (progress.active || course.state.active))
    )
      bindQuestion();
    else bindPracticeHome();
  }
  if (route === "flashcards") bindFlashcards();
  if (route === "calculator") bindCalculator();
  $$("[data-lab]").forEach(
    (el) =>
      (el.onclick = () => {
        toggle("labs", el.dataset.lab);
        render(false);
      }),
  );
  $$("[data-day]").forEach(
    (el) =>
      (el.onchange = () => {
        toggle("days", el.dataset.day);
      }),
  );
  on("#reset", "click", async () => {
    if (
      await requestConfirmation(
        "Reset all chapters, cards, labs, results and any active mock? Export first if you need a backup.",
      )
    ) {
      const theme = progress.theme;
      progress = freshProgress();
      progress.theme = theme;
      course.reset();
      save();
      render(false);
      toast("Progress reset.");
    }
  });
  if (scroll) {
    window.scrollTo(0, 0);
    $("#main").focus({ preventScroll: true });
  }
}
$("#theme").onchange = (event) => {
  window.CCARTheme.setPreference(event.target.value);
  save();
};
$("#menu").onclick = () => {
  document.body.classList.toggle("menu-open");
  $("#menu").setAttribute(
    "aria-expanded",
    document.body.classList.contains("menu-open"),
  );
};
applyTheme();
window.addEventListener("hashchange", () => {
  window.speechSynthesis?.cancel();
  showActive = false;
  practice = null;
  review = null;
  completed = null;
  render();
});
// A deadline is wall-clock based and survives background tabs and browser restarts.
setInterval(() => {
  if (
    data &&
    courseReady &&
    (progress.active || course.state.active) &&
    (progress.active || course.state.active).deadline <= Date.now() &&
    !showActive
  ) {
    const old = review;
    review = null;
    const oldPractice = practice;
    practice = null;
    finishSession(true);
    review = old;
    practice = oldPractice;
  }
}, 1000);
try {
  const response = await fetch("./data.json");
  if (!response.ok) throw Error("Study data unavailable");
  data = await response.json();
  if (progress.active) {
    const a = progress.active;
    const valid =
      a.timed === true &&
      typeof a.name === "string" &&
      a.ids.length === 60 &&
      new Set(a.ids).size === 60 &&
      Number.isInteger(a.index) &&
      a.index >= 0 &&
      a.index < 60 &&
      Object.values(a.answers).every(
        (v) =>
          Array.isArray(v) &&
          v.every((i) => Number.isInteger(i) && i >= 0 && i < 4),
      ) &&
      a.ids.every((id) => data.questions.some((q) => q.id === id));
    if (!valid) {
      progress.active = null;
      save();
    }
  }
  try {
    await course.hydrate();
    courseReady = true;
  } catch {
    toast(
      "Saved independent mock could not load. Your answers remain saved; reconnect and resume it.",
    );
  }
  render();
} catch (e) {
  $("#main").innerHTML =
    '<div class="card"><h1>The study studio could not load.</h1><p>Serve the built site over HTTP, then reload. The site does not load correctly by opening index.html directly from disk.</p><a href="./handbook.md">Open the study handbook</a></div>';
  console.error(e);
}
