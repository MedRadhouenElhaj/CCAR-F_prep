import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { marked } from "marked";
import { resources } from "../src/content.js";
const read = async (p) => JSON.parse(await readFile(p, "utf8"));
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export async function buildCourse() {
  const blueprint = await read("src/course/blueprint.json");
  const lessons = [
    ...(await read("src/course/lessons-d123.json")),
    ...(await read("src/course/lessons-d45.json")),
  ];
  const exam = await read("src/course/exam-bank.json");
  const labPack = await read("labs/manifest.json");
  await mkdir("dist/lessons", { recursive: true });
  await mkdir("dist/downloads", { recursive: true });
  const orientation = {
    id: "0",
    title: "Prerequisites and local setup",
    domain: 0,
    html: marked.parse(
      '# Prerequisites: the tools and the working model\n\nThis course assumes basic programming experience and teaches Claude-specific architecture from first principles. You do not need an Anthropic account to read lessons, answer checks or run fixture exercises after installing their dependencies. Live provider calls are optional and can incur usage charges.\n\n## Set up the lab environment\n\nInstall Node.js 22 or later. Download and extract the TypeScript lab pack, open a terminal in its root directory, then run:\n\n```bash\nnpm ci\nnpm run typecheck\nnpm test\nnpm run lab -- support\n```\n\nThe first installation downloads pinned packages and requires internet access. Fixture execution then runs locally without a paid model call. Each lab includes starter code, a worked solution, fixtures, tests and expected output. Run the demonstration, inspect the starter, implement its missing behavior and use the lab\'s verify command. The solution is a comparison, not a substitute for understanding why the boundary is needed.\n\n## TypeScript essentials\n\nA type describes the expected shape of values in your program. It does not automatically validate untrusted JSON at runtime. Use a parser or explicit guards for input from files, HTTP responses and model output. Keep missing values distinct from valid zero/false values and preserve units such as currency cents or milliseconds.\n\n```typescript\ntype Lookup = { ok: true; orderId: string } | { ok: false; retryable: boolean };\nfunction route(result: Lookup) {\n  return result.ok ? result.orderId : result.retryable ? "retry-with-budget" : "review";\n}\n```\n\nPromises represent asynchronous work. `await` preserves a dependency; starting independent operations before awaiting their joint result can overlap their execution. `Promise.all` fails on a rejected dependency, while `Promise.allSettled` lets a coordinator inspect both successful and failed outcomes. Choose deliberately: parallel execution does not authorize parallel writes or remove prerequisites.\n\n## HTTP and JSON\n\nHTTP separates transport status from the business outcome. A timeout does not prove a write failed; it may have reached the server before the response was lost. Query status or reuse a supported idempotency key before repeating a side effect. A valid empty search result is different from denied access or a service outage.\n\nJSON parsing establishes syntax. Schema validation checks required fields and types. Semantic validation compares meaning against evidence and business rules. An invoice total can be a valid number and still contradict its line items. Missing source data should remain explicitly absent rather than be invented to satisfy a required field.\n\n## Know the ecosystem\n\n| Component | Responsibility |\n|---|---|\n| Claude API | Model inference and supported output/tool controls |\n| Claude Code | Agentic development workflow and local project configuration |\n| Agent SDK | Building custom agent workflows and integrations |\n| MCP | Standardized clients, servers, operations and contextual resources |\n| Host application | Permissions, execution, trusted state and business validation |\n\nA model proposes actions; application code decides which can execute. A prompt is useful guidance, while an execution gate enforces an invariant. This distinction recurs throughout the course.\n\n## Optional live practice\n\nRead the lab pack README before using its explicit `--live` path. Supply your own Anthropic key and model configuration only in your local environment. The website has no credential form or API backend. Its examples and offline tests do not establish that your selected model supports every feature; verify the current provider documentation and account access first.\n\n## How to study\n\nFollow the 30-objective sequence, write down the requirement a scenario is testing, and explain why each alternative fails. Marking a lesson read records reading activity. Knowledge-check results and mock scores remain separate signals; none is an official scaled result. Use the coverage matrix to inspect the relationship between requirements, teaching, exercises and questions.\n',
    ),
    checks: [],
    sourceIds: ["exam", "tools", "mcp"],
    checkedAt: "2026-12-06",
    driftIds: [],
  };
  await writeFile("dist/lessons/0.json", JSON.stringify(orientation));
  const coverage = [];
  const catalogue = {
    version: "course-v1",
    checkedAt: "2026-12-06",
    guide: blueprint.guide,
    domains: blueprint.domains,
    lessons: [],
    labs: labPack.labs,
    driftNotes: blueprint.driftNotes,
    totals: {
      lessons: 30,
      mockQuestions: 300,
      foundationQuestions: 60,
      checks: 90,
      flashcards: 160,
    },
  };
  const cards = [];
  let full =
    "# Complete CCAR-F preparation course\n\nIndependent teaching material. Official scope: exam guide v1.1. Source review: 6 December 2026.\n\n";
  full += orientation.html + "\n\n";
  for (const objective of blueprint.objectives) {
    const l = lessons.find((x) => x.id === objective.id);
    if (!l) throw Error("Missing lesson " + objective.id);
    l.domain = objective.domain;
    l.labId = l.labId === "ci" ? "ci-review" : l.labId;
    if (l.checks.length !== 3) throw Error("Expected three checks: " + l.id);
    const relevant = exam.questions.filter((q) => q.objectiveId === l.id);
    if (relevant.length < 6)
      throw Error("Objective has fewer than six questions " + l.id);
    const notes = objective.requirements
      .map((r) => {
        const note = l.requirementNotes[r.id];
        if (!note || note.length < 80)
          throw Error("Untaught requirement " + r.id);
        const qs = relevant.filter((q) => q.requirementIds?.includes(r.id));
        if (!qs.length) throw Error("Requirement has no question " + r.id);
        const anchor = "req-" + r.id.replaceAll(".", "-");
        coverage.push({
          id: r.id,
          objectiveId: l.id,
          requirement: r.text,
          pdfPages: r.pdfPages,
          lessonId: l.id,
          sectionId: anchor,
          exercise: l.labId,
          questionIds: qs.map((q) => q.id),
          status: "mapped",
        });
        return `<section id="${anchor}"><h3>${esc(r.text)}</h3>${marked.parse(note)}</section>`;
      })
      .join("");
    const tradeTable =
      "| Choice | Benefit | Cost / limitation |\n|---|---|---|\n" +
      l.tradeoffs
        .map((t) => `| ${t.choice} | ${t.benefit} | ${t.cost} |`)
        .join("\n");
    const sourceIds = [...new Set(l.sourceIds || ["exam"])];
    const content = `<h2>${esc(l.id + " · " + l.title)}</h2><section id="theory"><h3>Theory and mental model</h3>${marked.parse(l.theory)}</section><figure class="flow" aria-label="${esc(l.title)}">${l.flow.map((x, i) => `${i ? '<span aria-hidden="true">↓</span>' : ""}<div>${esc(x)}</div>`).join("")}<figcaption>${esc(l.summary)}</figcaption></figure><section id="worked-example"><h3>Worked example</h3>${marked.parse(l.example)}</section><section id="requirements"><h2>Apply each exam requirement</h2>${notes}</section><section id="tradeoffs"><h3>Tradeoffs</h3>${marked.parse(tradeTable)}</section><section id="pitfalls"><h3>Common mistakes</h3><ul>${l.pitfalls.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section><section id="exercise"><h3>Guided exercise</h3><ol>${l.exercise.map((x) => `<li>${esc(x)}</li>`).join("")}</ol><details><summary>Compare with the worked resolution</summary>${marked.parse(l.solution)}</details></section><section id="summary"><h3>Keep this principle</h3><p>${esc(l.summary)}</p></section>`;
    const driftIds = blueprint.driftNotes
      .filter((d) => (d.objectiveIds || d.objectives || []).includes(l.id))
      .map((d) => d.id);
    const lesson = {
      id: l.id,
      title: l.title,
      domain: l.domain,
      labId: l.labId,
      html: content,
      checks: l.checks.map((c, i) => ({
        ...c,
        id: l.id + "-check-" + (i + 1),
      })),
      sourceIds,
      checkedAt: "2026-12-06",
      pdfPages: objective.pdfPages,
      driftIds,
    };
    await writeFile(`dist/lessons/${l.id}.json`, JSON.stringify(lesson));
    catalogue.lessons.push({
      id: l.id,
      title: l.title,
      domain: l.domain,
      labId: l.labId,
      summary: l.summary,
      requirementCount: objective.requirements.length,
      searchText: [
        l.title,
        l.theory,
        ...objective.requirements.map((r) => r.text),
      ].join(" "),
    });
    cards.push(
      {
        id: "course-" + l.id + "-principle",
        domain: l.domain,
        front:
          "Objective " +
          l.id +
          ": what principle guides " +
          l.title.toLowerCase() +
          "?",
        back: l.principle,
      },
      {
        id: "course-" + l.id + "-pitfall",
        domain: l.domain,
        front: "Objective " + l.id + ": which mistake should you watch for?",
        back: l.pitfall,
      },
    );
    full +=
      `## ${l.id} ${l.title}\n\n${l.theory}\n\n### Worked example\n\n${l.example}\n\n### Requirement walkthrough\n\n` +
      objective.requirements
        .map((r) => `#### ${r.text}\n\n${l.requirementNotes[r.id]}`)
        .join("\n\n") +
      `\n\n${tradeTable}\n\n### Guided exercise\n\n${l.exercise.map((x, i) => i + 1 + ". " + x).join("\n")}\n\n${l.solution}\n\n`;
    full += `### Architecture flow

${l.flow.join(" → ")}

### Common mistakes

${l.pitfalls.map((x) => "- " + x).join("\n")}

### Summary

${l.summary}

### Knowledge checks

${l.checks.map((q, i) => `${i + 1}. ${q.stem}\n\n${q.options.map((x, k) => `   ${String.fromCharCode(65 + k)}. ${x}`).join("\n")}\n\nAnswer: ${q.correct.map((k) => String.fromCharCode(65 + k)).join(", ")}. ${q.explanation}`).join("\n\n")}

### Sources (checked 6 December 2026)

${sourceIds
  .map((id) => resources.find((r) => r.id === id))
  .filter(Boolean)
  .map((r) => `- [${r.title}](${r.url})`)
  .join("\n")}

`;
  }
  full +=
    "## Blueprint and current documentation\n\n" +
    blueprint.driftNotes
      .map(
        (d) =>
          `### ${d.id}\n\nGuide: ${d.guide}\n\nCurrent: ${d.current}\n\n[Primary reference](${d.source}), checked ${d.checked}.`,
      )
      .join("\n\n");
  await writeFile("dist/curriculum.json", JSON.stringify(catalogue));
  await writeFile(
    "dist/coverage.json",
    JSON.stringify({
      guide: blueprint.guide,
      status: "mapped-and-validated",
      requirementCount: coverage.length,
      requirements: coverage,
    }),
  );
  await writeFile("dist/exam-bank.json", JSON.stringify(exam));
  await writeFile("dist/downloads/complete-course.md", full);
  await writeFile(
    "dist/downloads/coverage-matrix.csv",
    "Requirement,Objective,PDF pages,Lesson section,Exercise,Questions\n" +
      coverage
        .map((r) =>
          [
            r.requirement,
            r.objectiveId,
            r.pdfPages.join("-"),
            r.sectionId,
            r.exercise,
            r.questionIds.join(" "),
          ]
            .map((x) => '"' + String(x).replaceAll('"', '""') + '"')
            .join(","),
        )
        .join("\n"),
  );
  execFileSync("python3", ["scripts/package-labs.py"]);
  return { cards, catalogue, coverage };
}
