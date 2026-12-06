import test from "node:test";
import assert from "node:assert/strict";
import {
  gather,
  synthesize,
  handoff,
  type Evidence,
} from "../research/solution/index.js";
const evidence = (value: string, source = "source-a"): Evidence => ({
  claim: "retention_days",
  value,
  source,
  location: "page 2",
  observedAt: "2026-12-01",
});
test("research: independent readers start before either completes", async () => {
  let started = 0;
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const work = async () => {
    started++;
    await gate;
    return [evidence("30")];
  };
  const pending = gather({ a: work, b: work });
  await Promise.resolve();
  assert.equal(started, 2);
  release();
  assert.equal((await pending).length, 2);
});
test("research: retry transient failures locally and retain partial permission results", async () => {
  let calls = 0;
  const result = await gather({
    transient: async () => {
      if (++calls === 1)
        throw Object.assign(Error("Timeout"), { category: "transient" });
      return [evidence("30")];
    },
    denied: async () => {
      throw Object.assign(Error("Denied"), {
        category: "permission",
        partial: [evidence("45", "source-b")],
      });
    },
  });
  assert.equal(calls, 2);
  assert.equal(result[1].findings.length, 1);
  assert.equal(result[1].error?.attempts, 1);
  assert.equal(result[1].error?.retryable, false);
});
test("research: contradictions and duplicate evidence are handled without fabricated consensus", () => {
  const result = synthesize([
    { worker: "a", findings: [evidence("30"), evidence("30")] },
    { worker: "b", findings: [evidence("45", "source-b")] },
  ]);
  assert.equal(result.claims[0].status, "contested");
  assert.equal(result.claims[0].evidence.length, 2);
  assert.throws(
    () =>
      synthesize([
        { worker: "bad", findings: [{ ...evidence("30"), source: "" }] },
      ]),
    /source/,
  );
});
test("research: handoff preserves failed coverage and assigns the coordinator", () => {
  const result = handoff("Report", [
    {
      worker: "denied",
      findings: [],
      error: {
        category: "permission",
        retryable: false,
        attempts: 1,
        message: "Denied",
      },
    },
  ]);
  assert.equal(result.complete, false);
  assert.equal(result.nextOwner, "coordinator");
  assert.deepEqual(result.pending, ["Resolve denied coverage gap"]);
});
