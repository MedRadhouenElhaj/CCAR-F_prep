import { readFixture } from "../../src/fixtures.js";
export type RefundRequest = {
  customerId: string;
  orderId: string;
  amountCents: number;
  idempotencyKey: string;
};
export type Receipt = {
  operationId: string;
  amountCents: number;
  status: "succeeded";
};
export type SupportState = {
  verifiedCustomers: Set<string>;
  orders: Record<string, { customerId: string; paidCents: number }>;
  ledger: Map<string, { request: RefundRequest; receipt: Receipt }>;
};
export class PolicyError extends Error {
  readonly retryable = false;
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export function processRefund(
  state: SupportState,
  request: RefundRequest,
): Receipt {
  if (!request.idempotencyKey.trim())
    throw new PolicyError(
      "INVALID_KEY",
      "Supply an idempotency key before a write.",
    );
  if (!state.verifiedCustomers.has(request.customerId))
    throw new PolicyError(
      "IDENTITY_REQUIRED",
      "Verify the customer in trusted state first.",
    );
  const order = state.orders[request.orderId];
  if (!order || order.customerId !== request.customerId)
    throw new PolicyError(
      "ORDER_MISMATCH",
      "The order must belong to the verified customer.",
    );
  const prior = state.ledger.get(request.idempotencyKey);
  if (prior) {
    if (
      prior.request.customerId !== request.customerId ||
      prior.request.orderId !== request.orderId ||
      prior.request.amountCents !== request.amountCents
    )
      throw new PolicyError(
        "KEY_CONFLICT",
        "A key cannot identify different requests.",
      );
    return prior.receipt;
  }
  if (!Number.isSafeInteger(request.amountCents) || request.amountCents <= 0)
    throw new PolicyError(
      "INVALID_AMOUNT",
      "Use a positive integer amount in cents.",
    );
  if (request.amountCents > 50000)
    throw new PolicyError(
      "HUMAN_REQUIRED",
      "Amounts above the training-policy ceiling require a human.",
    );
  const alreadyRefunded = [...state.ledger.values()]
    .filter((e) => e.request.orderId === request.orderId)
    .reduce((sum, e) => sum + e.receipt.amountCents, 0);
  if (request.amountCents > order.paidCents - alreadyRefunded)
    throw new PolicyError(
      "EXCEEDS_PAYMENT",
      "A refund cannot exceed the source payment.",
    );
  const receipt: Receipt = {
    operationId: `refund-${state.ledger.size + 1}`,
    amountCents: request.amountCents,
    status: "succeeded",
  };
  state.ledger.set(request.idempotencyKey, {
    request: { ...request },
    receipt,
  });
  return receipt;
}
export function recoverWriteTimeout(
  status: "succeeded" | "pending" | "unknown",
) {
  if (status === "succeeded") return "return-existing-receipt";
  if (status === "pending") return "poll-existing-operation";
  return "reconcile-before-retry";
}
export type ModelTurn = {
  stop_reason: "tool_use" | "end_turn" | "max_tokens";
  content: {
    type: "text" | "tool_use";
    id?: string;
    name?: string;
    text?: string;
  }[];
};
export async function runLoop(
  next: (history: unknown[]) => Promise<ModelTurn>,
  execute: (name: string) => Promise<unknown>,
  limit = 5,
) {
  const history: unknown[] = [];
  for (let turn = 0; turn < limit; turn++) {
    const response = await next(history);
    history.push({ role: "assistant", content: response.content });
    if (response.stop_reason === "end_turn")
      return { status: "completed", history };
    if (response.stop_reason === "max_tokens")
      return { status: "incomplete", history };
    const calls = response.content.filter((c) => c.type === "tool_use");
    if (!calls.length)
      throw Error("tool_use response did not contain a tool call");
    const results = [];
    if (new Set(calls.map((c) => c.id)).size !== calls.length)
      throw Error("Tool-use IDs must be unique within a response");
    for (const call of calls) {
      if (!call.id || !call.name)
        throw Error("Tool requests require IDs and names");
      try {
        results.push({
          type: "tool_result",
          tool_use_id: call.id,
          content: JSON.stringify(await execute(call.name)),
        });
      } catch (error) {
        results.push({
          type: "tool_result",
          tool_use_id: call.id,
          is_error: true,
          content: error instanceof Error ? error.message : "Tool failed",
        });
      }
    }
    history.push({ role: "user", content: results });
  }
  return { status: "budget-exhausted", history };
}
export function normalizeTimestamp(value: number | string) {
  const date = new Date(
    typeof value === "number" ? value * (value < 1e12 ? 1000 : 1) : value,
  );
  if (Number.isNaN(date.valueOf())) throw Error("Invalid timestamp");
  return { iso: date.toISOString(), original: value };
}
export async function demonstrate() {
  const fixture = await readFixture<{
    customerId: string;
    verified: boolean;
    orderId: string;
    paidCents: number;
    requestedCents: number;
    idempotencyKey: string;
  }>(new URL("../fixtures/case.json", import.meta.url));
  const state: SupportState = {
    verifiedCustomers: new Set(fixture.verified ? [fixture.customerId] : []),
    orders: {
      [fixture.orderId]: {
        customerId: fixture.customerId,
        paidCents: fixture.paidCents,
      },
    },
    ledger: new Map(),
  };
  const request = {
    customerId: fixture.customerId,
    orderId: fixture.orderId,
    amountCents: fixture.requestedCents,
    idempotencyKey: fixture.idempotencyKey,
  };
  const receipt = processRefund(state, request);
  const repeated = processRefund(state, request);
  return {
    receipt,
    reused: receipt.operationId === repeated.operationId,
    ledgerEntries: state.ledger.size,
    unknownTimeout: recoverWriteTimeout("unknown"),
  };
}
