import test from "node:test";
import assert from "node:assert/strict";
import {
  validateReview,
  actionable,
  evaluate,
  calibrate,
  reviewRoute,
  independentReviewInput,
} from "../ci-review/solution/index.js";
const finding = {
  id: "bug",
  file: "invoice.ts",
  line: 1,
  severity: "high",
  category: "bug",
  evidence: "The source value is null and silently becomes zero.",
  correction: "Return a validation error before downstream arithmetic.",
};
test("CI: structured findings require evidence and positive source lines", () => {
  assert.equal(validateReview({ findings: [finding] }).findings.length, 1);
  assert.throws(() => validateReview({ findings: [{ ...finding, line: 0 }] }));
  assert.throws(() =>
    validateReview({ findings: [{ ...finding, evidence: "vague" }] }),
  );
  assert.throws(() => validateReview({ findings: [], success: true }));
});
test("CI: explicit criteria exclude style and evaluate both precision and recall", () => {
  const findings = validateReview({
    findings: [finding, { ...finding, id: "style", category: "style" }],
  }).findings;
  assert.equal(actionable(findings).length, 1);
  assert.deepEqual(evaluate(["a", "a", "b"], ["a", "c"]), {
    truePositive: 1,
    falsePositive: 1,
    falseNegative: 1,
    precision: 0.5,
    recall: 0.5,
  });
  assert.equal(evaluate([], []).precision, 0);
});
test("CI: self-confidence needs empirical calibration and enough evidence", () => {
  assert.equal(
    reviewRoute(true, calibrate([{ claimedConfidence: 0.99, correct: false }])),
    "human-review",
  );
  assert.equal(
    reviewRoute(true, { reviewed: 20, empiricalPrecision: 0.95 }),
    "eligible-for-automation",
  );
  assert.equal(
    reviewRoute(false, { reviewed: 100, empiricalPrecision: 1 }),
    "human-review",
  );
  assert.equal(
    calibrate([{ claimedConfidence: 0.2, correct: true }]).empiricalPrecision,
    null,
  );
  assert.throws(() => calibrate([{ claimedConfidence: 2, correct: true }]));
});
test("CI: independent reviewer receives diff and requirements, not generator reasoning", () => {
  const input = independentReviewInput("diff", ["requirement"]);
  assert.deepEqual(input.requirements, ["requirement"]);
  assert(input.excluded.includes("generator reasoning"));
});
