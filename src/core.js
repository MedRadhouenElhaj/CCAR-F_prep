export const weights = [27, 18, 20, 20, 15];
export const quotas = [16, 11, 12, 12, 9];
export const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 4,
  }).format(n);
export function batchCost(requests, unitCost, discount = 50) {
  const values = [requests, unitCost, discount].map(Number);
  if (
    values.some((n) => !Number.isFinite(n)) ||
    values[0] < 0 ||
    !Number.isInteger(values[0]) ||
    values[1] < 0 ||
    values[2] < 0 ||
    values[2] > 100
  )
    throw Error(
      "Enter whole, non-negative requests, a non-negative cost, and a discount from 0 to 100.",
    );
  const standard = values[0] * values[1],
    batch = standard * (1 - values[2] / 100);
  if (!Number.isFinite(standard))
    throw Error("The calculated cost is too large.");
  return { standard, batch, savings: standard - batch };
}
export function sameAnswers(a, b) {
  return (
    a.length === b.length &&
    [...a].sort().every((v, i) => v === [...b].sort()[i])
  );
}
export function score(questions, answers) {
  const domains = weights.map((_, i) => ({
    domain: i + 1,
    correct: 0,
    total: 0,
  }));
  let correct = 0;
  for (const q of questions) {
    const hit = sameAnswers(answers[q.id] || [], q.correct);
    domains[q.domain - 1].total++;
    if (hit) {
      correct++;
      domains[q.domain - 1].correct++;
    }
  }
  return {
    correct,
    total: questions.length,
    percent: questions.length
      ? Math.round((correct / questions.length) * 100)
      : 0,
    domains,
  };
}
export function makeExam(bank, form = 1) {
  return quotas.flatMap((n, i) => {
    const pool = bank.filter((q) => q.domain === i + 1);
    if (pool.length < n) throw Error("Insufficient questions for exam");
    return Array.from(
      { length: n },
      (_, k) => pool[(k + (form - 1) * 3) % pool.length],
    );
  });
}
export function freshProgress() {
  return {
    version: 1,
    read: [],
    known: [],
    days: [],
    labs: [],
    history: [],
    active: null,
    theme: "system",
  };
}
export function loadProgress(storage) {
  try {
    const p = JSON.parse(storage.getItem("ccarf-v1"));
    if (!p || p.version !== 1) return freshProgress();
    const f = freshProgress();
    for (const key of ["read", "known", "days", "labs"])
      if (Array.isArray(p[key]))
        f[key] = p[key].filter((x) => typeof x === "string");
    if (Array.isArray(p.history))
      f.history = p.history
        .filter(
          (h) => h && Number.isFinite(h.percent) && Array.isArray(h.domains),
        )
        .slice(-20);
    if (["light", "dark", "system"].includes(p.theme)) f.theme = p.theme;
    if (
      p.active &&
      Array.isArray(p.active.ids) &&
      p.active.answers &&
      typeof p.active.answers === "object" &&
      Number.isFinite(p.active.index) &&
      Number.isFinite(p.active.deadline)
    )
      f.active = p.active;
    return f;
  } catch {
    return freshProgress();
  }
}
