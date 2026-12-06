# Research coordination and provenance

Original TypeScript lab. Objective links: 1.2, 1.3, 1.6, 1.7, 5.1, 5.3, 5.6. These mappings describe the exercise emphasis; consult the course coverage matrix for complete objective requirements.

## Run the worked example

From the lab-pack root:

```sh
npm run lab -- research
npm run typecheck
node --import tsx --test tests/research.test.ts
```

The result should match `expected-output.json`. The result preserves two sources, flags retention_days as contested, exposes the restricted worker gap and returns ownership to the coordinator.

## Build your starter

Read the fixture files first. Implement `starter/index.ts`, starting with its primary exported function and then `demonstrate()`. Reuse types from the worked module if helpful, but write your own implementation before reviewing the solution.

1. Give each worker a non-overlapping source scope and explicit result contract.
2. Start independent readers concurrently and keep synthesis dependent on their evidence.
3. Retry transient failures within a budget; preserve partial findings for permission failures.
4. Retain source, location and date alongside every claim.
5. Mark conflicting values as contested, annotate missing coverage and assign a next owner.

Run your exercise and check the golden result:

```sh
npm run lab -- research --starter
npm run verify -- research
```

The shipped starter intentionally throws a TODO error. This gives a visible failing starting point rather than pretending an empty stub has solved the task. The package test suite confirms that baseline as an expected condition. `verify` checks the demonstration result; your own edge tests are still necessary.

## Test cases to explain

- Use a gate to prove both workers start before either completes.
- Make one worker time out once and then succeed.
- Return useful evidence with a non-retryable permission failure.
- Compare 30-day and 45-day retention claims without inventing a consensus value.
- Sketch a checkpoint manifest containing task goal, completed worker outputs and pending gaps.

## Compare decisions

Inspect `solution/index.ts` and `tests/research.test.ts`. Explain the failure mode each guard prevents. Tests exercise observable behavior rather than requiring identical internal code. The offline model/backend behavior is a controlled fixture, not an actual Claude response.

## Optional live extension

Read the pack README before using live mode. Supply your own `ANTHROPIC_API_KEY` and compatible `ANTHROPIC_MODEL` locally, then run `npm run lab -- research --live`. Live examples were typechecked but not executed or billed during validation. Their behavior and requirements are described in the pack README. Do not enter credentials into the study website.

## Expected limits

This is a training-sized implementation, not a production service. Source authority and freshness need human judgment. A contested label exposes disagreement; it does not resolve it automatically. Checkpoints are discussed as an exercise rather than implemented as a durable distributed store.
