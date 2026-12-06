import test from "node:test";
import assert from "node:assert/strict";
import {
  processRefund,
  runLoop,
  recoverWriteTimeout,
  normalizeTimestamp,
  type SupportState,
  type ModelTurn,
} from "../support/solution/index.js";
const state = (): SupportState => ({
  verifiedCustomers: new Set(["customer-7"]),
  orders: { "order-42": { customerId: "customer-7", paidCents: 60000 } },
  ledger: new Map(),
});
const request = () => ({
  customerId: "customer-7",
  orderId: "order-42",
  amountCents: 12000,
  idempotencyKey: "case-42",
});
test("support: identity and order ownership gate every training refund", () => {
  const s = state();
  s.verifiedCustomers.clear();
  assert.throws(() => processRefund(s, request()), /Verify/);
  assert.equal(s.ledger.size, 0);
  s.verifiedCustomers.add("customer-7");
  s.orders["order-42"].customerId = "someone-else";
  assert.throws(() => processRefund(s, request()), /belong/);
});
test("support: positive integer cents and the policy boundary are enforced", () => {
  for (const amountCents of [0, -1, 1.5, NaN, 50001])
    assert.throws(() => processRefund(state(), { ...request(), amountCents }));
  assert.equal(
    processRefund(state(), { ...request(), amountCents: 50000 }).amountCents,
    50000,
  );
});
test("support: idempotency replays once and rejects changed payloads", () => {
  const s = state(),
    r = request(),
    first = processRefund(s, r);
  assert.deepEqual(
    processRefund(s, {
      idempotencyKey: r.idempotencyKey,
      amountCents: r.amountCents,
      orderId: r.orderId,
      customerId: r.customerId,
    }),
    first,
  );
  assert.equal(s.ledger.size, 1);
  assert.throws(
    () => processRefund(s, { ...r, amountCents: 13000 }),
    /different requests/,
  );
  s.verifiedCustomers.clear();
  assert.throws(() => processRefund(s, r), /Verify/);
});
test("support: cumulative refunds cannot exceed the source payment", () => {
  const s = state();
  processRefund(s, { ...request(), amountCents: 40000 });
  assert.throws(
    () =>
      processRefund(s, {
        ...request(),
        idempotencyKey: "case-43",
        amountCents: 30000,
      }),
    /exceed/,
  );
  assert.equal(s.ledger.size, 1);
});
test("support: text accompanying tool calls does not terminate the loop", async () => {
  let index = 0;
  const turns: ModelTurn[] = [
    {
      stop_reason: "tool_use",
      content: [
        { type: "text", text: "I found it." },
        { type: "tool_use", id: "lookup-1", name: "lookup_order" },
      ],
    },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Done." }] },
  ];
  const result = await runLoop(
    async () => turns[index++],
    async () => ({ order: "order-42" }),
  );
  assert.equal(result.status, "completed");
  const history = result.history as {
    role: string;
    content: { tool_use_id?: string }[];
  }[];
  assert.equal(history[1].role, "user");
  assert.equal(history[1].content[0].tool_use_id, "lookup-1");
});
test("support: caps, output truncation and duplicate tool IDs stay explicit", async () => {
  const response: ModelTurn = {
    stop_reason: "tool_use",
    content: [{ type: "tool_use", id: "one", name: "lookup" }],
  };
  assert.equal(
    (
      await runLoop(
        async () => response,
        async () => [],
        2,
      )
    ).status,
    "budget-exhausted",
  );
  assert.equal(
    (
      await runLoop(
        async () => ({ stop_reason: "max_tokens", content: [] }),
        async () => [],
      )
    ).status,
    "incomplete",
  );
  await assert.rejects(
    runLoop(
      async () => ({
        ...response,
        content: [...response.content, ...response.content],
      }),
      async () => [],
    ),
    /unique/,
  );
});
test("support: ambiguous write outcomes reconcile before any retry", () => {
  assert.equal(recoverWriteTimeout("unknown"), "reconcile-before-retry");
  assert.equal(recoverWriteTimeout("pending"), "poll-existing-operation");
  assert.equal(recoverWriteTimeout("succeeded"), "return-existing-receipt");
});
test("support: mixed timestamps normalize without losing original values", () => {
  assert.equal(normalizeTimestamp(0).iso, "1970-01-01T00:00:00.000Z");
  assert.equal(normalizeTimestamp(1735689600).iso, "2025-01-01T00:00:00.000Z");
  assert.equal(
    normalizeTimestamp(1735689600000).iso,
    "2025-01-01T00:00:00.000Z",
  );
  assert.throws(() => normalizeTimestamp("yesterday-ish"), /Invalid/);
});
