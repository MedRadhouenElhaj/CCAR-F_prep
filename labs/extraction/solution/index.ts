import { readFixture } from "../../src/fixtures.js";
import { z } from "zod";
export const InvoiceSchema = z
  .object({
    invoiceNumber: z.string().min(1),
    currency: z.enum(["EUR", "USD", "GBP"]),
    subtotalCents: z.number().int().nonnegative(),
    taxCents: z.number().int().nonnegative(),
    totalCents: z.number().int().nonnegative(),
    purchaseOrder: z.string().min(1).nullable(),
    source: z
      .object({
        document: z.string().min(1),
        page: z.number().int().positive(),
      })
      .strict(),
  })
  .strict();
export type Invoice = z.infer<typeof InvoiceSchema>;
export function validateInvoice(
  raw: string,
  source?: { purchaseOrder: string | null; totalCents: number },
) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false as const,
      category: "syntax",
      errors: ["Response is not valid JSON"],
    };
  }
  const schema = InvoiceSchema.safeParse(parsed);
  if (!schema.success)
    return {
      ok: false as const,
      category: "schema",
      errors: schema.error.issues.map(
        (i) => `${i.path.join(".")}: ${i.message}`,
      ),
    };
  const invoice = schema.data,
    errors: string[] = [];
  if (invoice.subtotalCents + invoice.taxCents !== invoice.totalCents)
    errors.push("totalCents must equal subtotalCents + taxCents");
  if (source && invoice.purchaseOrder !== source.purchaseOrder)
    errors.push("purchaseOrder must match source absence or value");
  if (source && invoice.totalCents !== source.totalCents)
    errors.push("totalCents must match the source total");
  return errors.length
    ? { ok: false as const, category: "semantic", errors }
    : { ok: true as const, invoice };
}
export async function extractWithCorrection(
  generate: (feedback: string[]) => Promise<string>,
  source: { purchaseOrder: string | null; totalCents: number },
  maxAttempts = 2,
) {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5)
    throw Error("Use 1–5 bounded attempts");
  let feedback: string[] = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const result = validateInvoice(await generate(feedback), source);
    if (result.ok)
      return {
        status: "validated",
        attempts: attempt,
        invoice: result.invoice,
      };
    feedback = result.errors;
  }
  return { status: "human-review", attempts: maxAttempts, errors: feedback };
}
export type BatchResult = {
  custom_id: string;
  result:
    | { type: "succeeded"; message: unknown }
    | { type: "errored" | "expired" | "canceled"; reason?: string };
};
export function correlateBatch(expected: string[], results: BatchResult[]) {
  if (new Set(expected).size !== expected.length)
    throw Error("Submission IDs must be unique");
  const byId = new Map<string, BatchResult>();
  for (const result of results) {
    if (!expected.includes(result.custom_id)) throw Error("Unknown result ID");
    if (byId.has(result.custom_id)) throw Error("Duplicate result ID");
    byId.set(result.custom_id, result);
  }
  return expected.map((custom_id) => {
    const result = byId.get(custom_id);
    return {
      custom_id,
      status: result?.result.type || "pending",
      ...(result?.result.type === "succeeded"
        ? { message: result.result.message }
        : {}),
    };
  });
}
export const sourceInvoice = InvoiceSchema.parse(
  await readFixture<unknown>(
    new URL("../fixtures/source-invoice.json", import.meta.url),
  ),
);
export async function demonstrate() {
  let calls = 0;
  const extraction = await extractWithCorrection(
    async () =>
      JSON.stringify({
        ...sourceInvoice,
        totalCents: calls++ === 0 ? 13000 : 12000,
      }),
    { purchaseOrder: null, totalCents: 12000 },
  );
  return {
    status: extraction.status,
    attempts: extraction.attempts,
    batch: correlateBatch(
      ["invoice-42", "invoice-43"],
      await readFixture<BatchResult[]>(
        new URL("../fixtures/batch-results.json", import.meta.url),
      ),
    ),
  };
}
