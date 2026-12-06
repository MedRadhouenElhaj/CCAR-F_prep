# Support agent and refund boundary

Original TypeScript lab. Objective links: 1.1, 1.4, 1.5, 5.2. These mappings describe the exercise emphasis; consult the course coverage matrix for complete objective requirements.

## Run the worked example

From the lab-pack root:

```sh
npm run lab -- support
npm run typecheck
node --import tsx --test tests/support.test.ts
```

The result should match `expected-output.json`. The worked fixture refunds 12000 cents once, reuses refund-1 on replay and routes an unknown timeout to reconciliation.

## Build your starter

Read the fixture files first. Implement `starter/index.ts`, starting with its primary exported function and then `demonstrate()`. Reuse types from the worked module if helpful, but write your own implementation before reviewing the solution.

1. Model the trusted verification state and order ownership separately from model arguments.
2. Implement cents-based bounds and cumulative refund checks before creating a receipt.
3. Reuse successful idempotency keys and reject keys whose payload changed.
4. Continue on tool_use, append matching result IDs and handle end_turn, truncation and budget exhaustion.
5. Distinguish unknown write status from a failed write; reconcile before retrying.

Run your exercise and check the golden result:

```sh
npm run lab -- support --starter
npm run verify -- support
```

The shipped starter intentionally throws a TODO error. This gives a visible failing starting point rather than pretending an empty stub has solved the task. The package test suite confirms that baseline as an expected condition. `verify` checks the demonstration result; your own edge tests are still necessary.

## Test cases to explain

- Run an unverified request and prove the ledger is unchanged.
- Exercise exactly 50000 cents and 50001 cents against an adequately funded order.
- Replay the same request with properties in a different order; assert one write.
- Simulate tool text plus a tool call, duplicate IDs and repeated transient failures.

## Compare decisions

Inspect `solution/index.ts` and `tests/support.test.ts`. Explain the failure mode each guard prevents. Tests exercise observable behavior rather than requiring identical internal code. The offline model/backend behavior is a controlled fixture, not an actual Claude response.

## Optional live extension

Read the pack README before using live mode. Supply your own `ANTHROPIC_API_KEY` and compatible `ANTHROPIC_MODEL` locally, then run `npm run lab -- support --live`. Live examples were typechecked but not executed or billed during validation. Their behavior and requirements are described in the pack README. Do not enter credentials into the study website.

## Expected limits

This is a training-sized implementation, not a production service. The ledger is in memory; a production boundary needs durable transactions, authentication, authorization and concurrency-safe idempotency. The €500 ceiling is an exercise policy.
