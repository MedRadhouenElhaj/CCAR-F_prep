import { readFixture } from "../../src/fixtures.js";
import { z } from "zod";
export const FindingSchema = z
  .object({
    id: z.string().min(1),
    file: z.string().min(1),
    line: z.number().int().positive(),
    severity: z.enum(["high", "medium", "low"]),
    category: z.enum(["bug", "security", "style"]),
    evidence: z.string().min(10),
    correction: z.string().min(10),
  })
  .strict();
export const ReviewSchema = z
  .object({ findings: z.array(FindingSchema) })
  .strict();
export type Finding = z.infer<typeof FindingSchema>;
export function validateReview(value: unknown) {
  return ReviewSchema.parse(value);
}
export function actionable(findings: Finding[]) {
  return findings.filter((f) => f.category !== "style");
}
export function evaluate(predicted: string[], truth: string[]) {
  const p = new Set(predicted),
    t = new Set(truth);
  const truePositive = [...p].filter((id) => t.has(id)).length;
  return {
    truePositive,
    falsePositive: p.size - truePositive,
    falseNegative: t.size - truePositive,
    precision: p.size ? truePositive / p.size : 0,
    recall: t.size ? truePositive / t.size : 0,
  };
}
export function calibrate(
  records: { claimedConfidence: number; correct: boolean }[],
  threshold = 0.8,
) {
  if (threshold < 0 || threshold > 1)
    throw Error("Threshold must be between 0 and 1");
  if (
    records.some(
      (r) =>
        !Number.isFinite(r.claimedConfidence) ||
        r.claimedConfidence < 0 ||
        r.claimedConfidence > 1,
    )
  )
    throw Error("Invalid confidence value");
  const selected = records.filter((r) => r.claimedConfidence >= threshold);
  return {
    reviewed: selected.length,
    empiricalPrecision: selected.length
      ? selected.filter((r) => r.correct).length / selected.length
      : null,
  };
}
export function reviewRoute(
  evidenceVerified: boolean,
  calibration: { reviewed: number; empiricalPrecision: number | null },
) {
  return evidenceVerified &&
    calibration.reviewed >= 20 &&
    (calibration.empiricalPrecision ?? 0) >= 0.95
    ? "eligible-for-automation"
    : "human-review";
}
export function independentReviewInput(diff: string, requirements: string[]) {
  return {
    role: "independent-reviewer",
    diff,
    requirements,
    excluded: ["generator reasoning", "unsupported confidence claims"],
    reportable: ["observable bugs", "security regressions"],
  };
}
export async function demonstrate() {
  const fixture = await readFixture<{
    findings: unknown[];
    groundTruth: string[];
  }>(new URL("../fixtures/review.json", import.meta.url));
  const review = validateReview({ findings: fixture.findings });
  const findings = actionable(review.findings);
  return {
    reported: findings.map((f) => f.id),
    metrics: evaluate(
      findings.map((f) => f.id),
      fixture.groundTruth,
    ),
    route: reviewRoute(
      true,
      calibrate([
        { claimedConfidence: 0.99, correct: false },
        { claimedConfidence: 0.95, correct: true },
      ]),
    ),
  };
}
