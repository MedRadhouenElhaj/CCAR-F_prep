import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { LabName } from "./registry.js";
import {
  createFixtureBoundaryHook,
  evaluateFixtureBoundary,
} from "./fixture-boundary.js";
export type LiveSettings = { apiKey: string; model: string };
export function requireLiveSettings(
  args: string[],
  env: NodeJS.ProcessEnv,
): LiveSettings | null {
  if (!args.includes("--live")) return null;
  if (!env.ANTHROPIC_API_KEY?.trim() || !env.ANTHROPIC_MODEL?.trim())
    throw Error(
      "Live mode requires locally supplied ANTHROPIC_API_KEY and ANTHROPIC_MODEL. Offline mode needs neither.",
    );
  return { apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL };
}
export function safeError(error: unknown) {
  let text = error instanceof Error ? error.message : String(error);
  const key = process.env.ANTHROPIC_API_KEY;
  if (key) text = text.replaceAll(key, "[REDACTED]");
  return text.replace(/sk-ant-[A-Za-z0-9_-]+/g, "[REDACTED]");
}
export async function runLive(lab: LabName, settings: LiveSettings) {
  if (lab === "configuration" || lab === "ci-review") {
    const { query } = await import("@anthropic-ai/claude-agent-sdk");
    const cwd = resolve(
      lab,
      "fixtures",
      ...(lab === "configuration" ? ["project"] : []),
    );
    const prompt =
      lab === "configuration"
        ? "Read the training CLAUDE.md and testing rule. Explain which conventions are team-shared and when the test rule applies. Do not edit files."
        : "Read case.json. Independently assess the diff against the supplied requirements. Return only observable defects, with evidence. Do not edit files.";
    const messages: string[] = [];
    for await (const message of query({
      prompt,
      options: {
        model: settings.model,
        cwd,
        tools: ["Read", "Grep", "Glob"],
        allowedTools: ["Read", "Grep", "Glob"],
        permissionMode: "default",
        // Deliberately disable automatic project/user settings. The prompt
        // explicitly reads the training files instead of auto-loading rules.
        settingSources: [],
        hooks: {
          PreToolUse: [
            {
              matcher: "^(Read|Grep|Glob)$",
              timeout: 5,
              onFailure: "block",
              hooks: [createFixtureBoundaryHook(cwd)],
            },
          ],
        },
        maxTurns: 3,
        maxBudgetUsd: 0.25,
        env: {
          PATH: process.env.PATH,
          HOME: process.env.HOME,
          TMPDIR: process.env.TMPDIR,
          ANTHROPIC_API_KEY: settings.apiKey,
        },
        canUseTool: async (name, input) => {
          // A fallback for calls that require host permission. Preapproved calls
          // can bypass this callback; the PreToolUse hook above is the guard.
          const decision = await evaluateFixtureBoundary(cwd, name, input);
          if (!decision.allowed)
            return { behavior: "deny", message: decision.reason };
          return { behavior: "allow", updatedInput: input };
        },
      },
    })) {
      if (message.type === "result")
        messages.push(
          message.subtype === "success"
            ? message.result
            : `Agent ended with ${message.subtype}`,
        );
    }
    return { sdk: "Claude Agent SDK", results: messages };
  }
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({
    apiKey: settings.apiKey,
    maxRetries: 0,
    timeout: 20000,
  });
  if (lab === "extraction") {
    const text = await readFile("extraction/fixtures/invoice-42.txt", "utf8");
    const { validateInvoice } = await import("../extraction/solution/index.js");
    const response = await client.messages.create({
      model: settings.model,
      max_tokens: 512,
      system:
        "Extract only printed invoice facts. Amounts are integer cents. A missing purchase order is null. Preserve source document invoice-42.txt and page 1.",
      messages: [{ role: "user", content: text }],
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              invoiceNumber: { type: "string" },
              currency: { type: "string", enum: ["EUR", "USD", "GBP"] },
              subtotalCents: { type: "integer" },
              taxCents: { type: "integer" },
              totalCents: { type: "integer" },
              purchaseOrder: { type: ["string", "null"] },
              source: {
                type: "object",
                properties: {
                  document: { type: "string" },
                  page: { type: "integer" },
                },
                required: ["document", "page"],
                additionalProperties: false,
              },
            },
            required: [
              "invoiceNumber",
              "currency",
              "subtotalCents",
              "taxCents",
              "totalCents",
              "purchaseOrder",
              "source",
            ],
            additionalProperties: false,
          },
        },
      },
    });
    const raw = response.content
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("");
    return {
      sdk: "Claude API structured output",
      validation: validateInvoice(raw, {
        purchaseOrder: null,
        totalCents: 12000,
      }),
    };
  }
  if (lab === "research") {
    const { gather, synthesize } =
      await import("../research/solution/index.js");
    const fixtures = JSON.parse(
      await readFile("research/fixtures/evidence.json", "utf8"),
    ) as {
      findings: {
        source: string;
        value: string;
        claim: string;
        location: string;
        observedAt: string;
      }[];
    };
    // Two independent contexts; the coordinator preserves authoritative fixture provenance.
    const findings = await gather(
      Object.fromEntries(
        fixtures.findings.map((f) => [
          f.source,
          async () => {
            const response = await client.messages.create({
              model: settings.model,
              max_tokens: 128,
              messages: [
                {
                  role: "user",
                  content: `Summarize this supplied evidence without adding facts: ${JSON.stringify(f)}`,
                },
              ],
            });
            if (response.stop_reason !== "end_turn")
              throw Object.assign(Error("Incomplete worker response"), {
                category: "validation",
              });
            return [f];
          },
        ]),
      ),
    );
    return {
      sdk: "Claude API independent worker contexts",
      synthesis: synthesize(findings),
    };
  }
  if (lab === "mcp") {
    const { connectDocuments, readText } =
      await import("../mcp/solution/index.js");
    const session = await connectDocuments();
    try {
      const response = await client.messages.create({
        model: settings.model,
        max_tokens: 256,
        tools: [
          {
            name: "lookup_document",
            description:
              "Retrieve approved document design-1 by catalog ID. Read-only.",
            input_schema: {
              type: "object",
              properties: { document_id: { type: "string" } },
              required: ["document_id"],
              additionalProperties: false,
            },
          },
        ],
        messages: [
          { role: "user", content: "Look up the approved document design-1." },
        ],
      });
      const calls = response.content.filter((c) => c.type === "tool_use");
      const results = [];
      for (const call of calls) {
        if (call.name !== "lookup_document")
          throw Error("Unexpected tool name");
        const result = await session.client.callTool({
          name: call.name,
          arguments: call.input as Record<string, unknown>,
        });
        results.push({ toolUseId: call.id, result: readText(result) });
      }
      return {
        sdk: "Claude API to local MCP bridge",
        stopReason: response.stop_reason,
        results,
        note: results.length
          ? "Tool results returned locally; add a subsequent model turn as an extension."
          : "Auto tool choice did not request a tool; no fabricated result was supplied.",
      };
    } finally {
      await session.close();
    }
  }
  const { processRefund, typeGuard } = await import("./support-live.js");
  return processRefund(client, settings.model, typeGuard);
}
