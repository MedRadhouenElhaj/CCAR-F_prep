export const COURSE_KEY = "ccarf-course-v1";
export function freshCourse() {
  return { version: 1, read: [], checks: {}, history: [], active: null };
}
export const OBJECTIVE_IDS = [7, 5, 6, 6, 6].flatMap((n, d) =>
  Array.from({ length: n }, (_, i) => `${d + 1}.${i + 1}`),
);
export function loadCourse(storage) {
  try {
    const p = JSON.parse(storage.getItem(COURSE_KEY));
    if (p?.version !== 1) return freshCourse();
    const read = [
      ...new Set(
        Array.isArray(p.read)
          ? p.read.filter((x) => x === "0" || OBJECTIVE_IDS.includes(x))
          : [],
      ),
    ];
    const checks = {};
    if (p.checks && typeof p.checks === "object" && !Array.isArray(p.checks))
      for (const [id, c] of Object.entries(p.checks)) {
        if (
          !OBJECTIVE_IDS.includes(id) ||
          !c ||
          typeof c !== "object" ||
          !c.answers ||
          typeof c.answers !== "object" ||
          Array.isArray(c.answers)
        )
          continue;
        const answers = {};
        for (const [qid, selected] of Object.entries(c.answers))
          if (
            Array.isArray(selected) &&
            selected.length === 1 &&
            Number.isInteger(selected[0]) &&
            selected[0] >= 0 &&
            selected[0] < 4
          )
            answers[qid] = selected;
        checks[id] = {
          ...c,
          answers,
          checked:
            c.checked === true &&
            Number.isInteger(c.correct) &&
            c.correct >= 0 &&
            c.correct <= 3,
        };
      }
    const history = Array.isArray(p.history)
      ? p.history
          .filter(
            (h) =>
              h &&
              Number.isFinite(h.percent) &&
              Array.isArray(h.domains) &&
              h.bankId === "exam-v1" &&
              Array.isArray(h.ids) &&
              h.answers &&
              typeof h.answers === "object" &&
              !Array.isArray(h.answers),
          )
          .slice(-20)
      : [];
    let active = null;
    if (
      p.active &&
      Array.isArray(p.active.ids) &&
      p.active.answers &&
      typeof p.active.answers === "object" &&
      !Array.isArray(p.active.answers) &&
      Number.isInteger(p.active.index) &&
      Number.isFinite(p.active.deadline)
    )
      active = {
        ...p.active,
        flags: Array.isArray(p.active.flags)
          ? p.active.flags.filter((id) => p.active.ids.includes(id))
          : [],
        checked: [],
      };
    return { version: 1, read, checks, history, active };
  } catch {
    return freshCourse();
  }
}
export function objectiveScores(questions, answers) {
  const map = new Map();
  for (const q of questions) {
    if (!q.objectiveId) continue;
    const r = map.get(q.objectiveId) || {
      id: q.objectiveId,
      correct: 0,
      total: 0,
    };
    r.total++;
    const selected = answers[q.id] || [];
    if (
      Array.isArray(selected) &&
      selected.length === q.correct.length &&
      q.correct.every((i) => selected.includes(i))
    )
      r.correct++;
    map.set(r.id, r);
  }
  return [...map.values()].sort((a, b) =>
    a.id.localeCompare(b.id, undefined, { numeric: true }),
  );
}
export function validateExamSession(session, bank) {
  if (
    !session ||
    session.bankId !== bank.version ||
    !session.timed ||
    !Number.isInteger(session.index) ||
    session.index < 0 ||
    session.index >= 60 ||
    !Number.isFinite(session.deadline) ||
    typeof session.name !== "string"
  )
    return false;
  const form = bank.forms.find((f) => f.id === session.formId);
  return (
    !!form &&
    session.ids.length === 60 &&
    session.ids.every((id, i) => id === form.questionIds[i]) &&
    Object.values(session.answers).every(
      (a) =>
        Array.isArray(a) &&
        a.every((i) => Number.isInteger(i) && i >= 0 && i < 4),
    )
  );
}
