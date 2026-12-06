import test from "node:test";
import assert from "node:assert/strict";
import {
  validateInvoice,
  extractWithCorrection,
  correlateBatch,
  sourceInvoice,
} from "../extraction/solution/index.js";
test("extraction: syntax, schema and semantic failures stay separate", () => {
  assert.equal(validateInvoice("{").ok, false);
  const syntax = validateInvoice("{");
  assert(!syntax.ok && syntax.category === "syntax");
  const schema = validateInvoice(
    JSON.stringify({ ...sourceInvoice, totalCents: "12000" }),
  );
  assert(!schema.ok && schema.category === "schema");
  const semantic = validateInvoice(
    JSON.stringify({ ...sourceInvoice, totalCents: 13000 }),
  );
  assert(!semantic.ok && semantic.category === "semantic");
  assert(validateInvoice(JSON.stringify(sourceInvoice)).ok);
});
test("extraction: missing purchase order is null, not an invented reference", () => {
  const result = validateInvoice(
    JSON.stringify({ ...sourceInvoice, purchaseOrder: "GUESS-1" }),
    { purchaseOrder: null, totalCents: 12000 },
  );
  assert(!result.ok && result.errors.some((e) => e.includes("purchaseOrder")));
});
test("extraction: feedback identifies discrepancies and bounded retries escalate", async () => {
  const feedback: string[][] = [];
  const result = await extractWithCorrection(
    async (errors) => {
      feedback.push(errors);
      return JSON.stringify({ ...sourceInvoice, totalCents: 13000 });
    },
    { purchaseOrder: null, totalCents: 12000 },
    2,
  );
  assert.equal(result.status, "human-review");
  assert.equal(result.attempts, 2);
  assert(feedback[1].some((e) => e.includes("subtotalCents")));
  await assert.rejects(
    extractWithCorrection(
      async () => "{}",
      { purchaseOrder: null, totalCents: 0 },
      0,
    ),
  );
});
test("extraction: custom IDs correlate out-of-order results, expiry and pending work", () => {
  assert.deepEqual(
    correlateBatch(
      ["a", "b", "c"],
      [
        { custom_id: "b", result: { type: "expired" } },
        {
          custom_id: "a",
          result: { type: "succeeded", message: { total: 1 } },
        },
      ],
    ),
    [
      { custom_id: "a", status: "succeeded", message: { total: 1 } },
      { custom_id: "b", status: "expired" },
      { custom_id: "c", status: "pending" },
    ],
  );
  assert.throws(() =>
    correlateBatch(["a"], [{ custom_id: "x", result: { type: "expired" } }]),
  );
  assert.throws(() => correlateBatch(["a", "a"], []));
  assert.throws(() =>
    correlateBatch(
      ["a"],
      [
        { custom_id: "a", result: { type: "expired" } },
        { custom_id: "a", result: { type: "expired" } },
      ],
    ),
  );
});
