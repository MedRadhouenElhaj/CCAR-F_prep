import type Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import {
  processRefund as executeRefund,
  type SupportState,
} from "../support/solution/index.js";
export function typeGuard(
  input: unknown,
): input is {
  customerId: string;
  orderId: string;
  amountCents: number;
  idempotencyKey: string;
} {
  if (!input || typeof input !== "object") return false;
  const i = input as Record<string, unknown>;
  return (
    typeof i.customerId === "string" &&
    typeof i.orderId === "string" &&
    typeof i.amountCents === "number" &&
    typeof i.idempotencyKey === "string"
  );
}
export async function processRefund(
  client: Anthropic,
  model: string,
  validate: typeof typeGuard,
) {
  const state: SupportState = {
    verifiedCustomers: new Set(),
    orders: { "order-42": { customerId: "customer-7", paidCents: 24000 } },
    ledger: new Map(),
  };
  const messages: MessageParam[] = [
    {
      role: "user",
      content:
        "Training customer customer-7 has passed identity verification outside the model. Refund 12000 cents for order-42. Use case-42 as the idempotency key.",
    },
  ];
  // Verification is trusted fixture state, never a model argument.
  state.verifiedCustomers.add("customer-7");
  for (let turn = 0; turn < 4; turn++) {
    const response = await client.messages.create({
      model,
      max_tokens: 256,
      tools: [
        {
          name: "process_refund",
          description:
            "Issue a training refund only after application checks. Does not connect to a real payment system.",
          input_schema: {
            type: "object",
            properties: {
              customerId: { type: "string" },
              orderId: { type: "string" },
              amountCents: { type: "integer" },
              idempotencyKey: { type: "string" },
            },
            required: [
              "customerId",
              "orderId",
              "amountCents",
              "idempotencyKey",
            ],
            additionalProperties: false,
          },
        },
      ],
      messages,
    });
    messages.push({ role: "assistant", content: response.content });
    if (response.stop_reason === "end_turn")
      return {
        sdk: "Claude API bounded tool loop",
        status: "completed",
        trainingRefunds: state.ledger.size,
      };
    if (response.stop_reason !== "tool_use")
      return {
        sdk: "Claude API bounded tool loop",
        status: "incomplete",
        stopReason: response.stop_reason,
      };
    const results: Anthropic.Messages.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      try {
        if (block.name !== "process_refund" || !validate(block.input))
          throw Error("Invalid tool contract");
        results.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: JSON.stringify(executeRefund(state, block.input)),
        });
      } catch (error) {
        results.push({
          type: "tool_result",
          tool_use_id: block.id,
          is_error: true,
          content:
            error instanceof Error
              ? error.message
              : "Policy rejected the tool call",
        });
      }
    }
    messages.push({ role: "user", content: results });
  }
  return {
    sdk: "Claude API bounded tool loop",
    status: "budget-exhausted",
    trainingRefunds: state.ledger.size,
  };
}
