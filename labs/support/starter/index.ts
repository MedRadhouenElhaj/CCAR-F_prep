import type {
  SupportState,
  RefundRequest,
  Receipt,
} from "../solution/index.js";
export function processRefund(
  _state: SupportState,
  _request: RefundRequest,
): Receipt {
  throw Error(
    "TODO: enforce identity, ownership, amounts and idempotency before writing",
  );
}
export async function demonstrate() {
  throw Error("TODO: produce the fixture refund outcome");
}
