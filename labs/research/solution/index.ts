import { readFixture } from "../../src/fixtures.js";
export type Evidence = {
  claim: string;
  value: string;
  source: string;
  location: string;
  observedAt: string;
};
export type WorkerResult = {
  worker: string;
  findings: Evidence[];
  error?: {
    category: "transient" | "permission" | "validation";
    retryable: boolean;
    attempts: number;
    message: string;
  };
};
export async function gather(
  workers: Record<string, () => Promise<Evidence[]>>,
  maxAttempts = 2,
): Promise<WorkerResult[]> {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5)
    throw Error("Use a bounded attempt budget from 1 to 5");
  return Promise.all(
    Object.entries(workers).map(async ([worker, run]) => {
      for (let attempts = 1; attempts <= maxAttempts; attempts++) {
        try {
          return { worker, findings: await run() };
        } catch (error) {
          const failure = error as Error & {
            category?: "transient" | "permission" | "validation";
            partial?: Evidence[];
          };
          const category = failure.category || "validation";
          if (category === "transient" && attempts < maxAttempts) continue;
          return {
            worker,
            findings: failure.partial || [],
            error: {
              category,
              retryable: category === "transient",
              attempts,
              message: failure.message,
            },
          };
        }
      }
      throw Error("Unreachable");
    }),
  );
}
export function synthesize(results: WorkerResult[]) {
  const claims = new Map<string, Evidence[]>();
  for (const finding of results.flatMap((r) => r.findings)) {
    if (!finding.source || !finding.location || !finding.observedAt)
      throw Error("Every finding needs source, location and date");
    const prior = claims.get(finding.claim) || [];
    if (
      !prior.some(
        (p) =>
          p.source === finding.source &&
          p.location === finding.location &&
          p.value === finding.value,
      )
    )
      prior.push(finding);
    claims.set(finding.claim, prior);
  }
  return {
    claims: [...claims].map(([claim, evidence]) => ({
      claim,
      status:
        new Set(evidence.map((e) => e.value)).size > 1
          ? "contested"
          : "supported",
      evidence,
    })),
    gaps: results
      .filter((r) => r.error)
      .map((r) => ({ worker: r.worker, ...r.error })),
    complete: results.every((r) => !r.error),
  };
}
export function handoff(goal: string, results: WorkerResult[]) {
  return {
    goal,
    ...synthesize(results),
    nextOwner: results.some((r) => r.error) ? "coordinator" : "report-reader",
    pending: results
      .filter((r) => r.error)
      .map((r) => `Resolve ${r.worker} coverage gap`),
  };
}
export async function demonstrate() {
  const fixture = await readFixture<{
    findings: Evidence[];
    failure: { message: string; category: string };
  }>(new URL("../fixtures/evidence.json", import.meta.url));
  const results = await gather({
    web: async () => [fixture.findings[0]],
    documents: async () => [fixture.findings[1]],
    restricted: async () => {
      throw Object.assign(Error(fixture.failure.message), {
        category: fixture.failure.category,
      });
    },
  });
  const summary = handoff(
    "Compare the retention policy with the contract",
    results,
  );
  return {
    claimStatus: summary.claims[0].status,
    sources: summary.claims[0].evidence.length,
    gapWorkers: summary.gaps.map((g) => g.worker),
    complete: summary.complete,
    nextOwner: summary.nextOwner,
  };
}
