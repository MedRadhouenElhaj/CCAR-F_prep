# Validated extraction and batch recovery

Original TypeScript lab. Objective links: 4.3, 4.4, 4.5, 5.5. These mappings describe the exercise emphasis; consult the course coverage matrix for complete objective requirements.

## Run the worked example

From the lab-pack root:

```sh
npm run lab -- extraction
npm run typecheck
node --import tsx --test tests/extraction.test.ts
```

The result should match `expected-output.json`. The invoice is corrected on attempt two; invoice-42 is succeeded with 12000 cents and invoice-43 is expired.

## Build your starter

Read the fixture files first. Implement `starter/index.ts`, starting with its primary exported function and then `demonstrate()`. Reuse types from the worked module if helpful, but write your own implementation before reviewing the solution.

1. Represent missing purchase order data with null and retain source document/page.
2. Separate JSON parsing, schema validation and semantic checks.
3. Check source agreement and recompute subtotal plus tax deterministically.
4. Feed precise discrepancies into bounded correction; route unresolved documents to review.
5. Correlate out-of-order batch responses by custom_id and preserve expired, errored, canceled and pending states.

Run your exercise and check the golden result:

```sh
npm run lab -- extraction --starter
npm run verify -- extraction
```

The shipped starter intentionally throws a TODO error. This gives a visible failing starting point rather than pretending an empty stub has solved the task. The package test suite confirms that baseline as an expected condition. `verify` checks the demonstration result; your own edge tests are still necessary.

## Test cases to explain

- Test malformed JSON, a numeric string and a source-mismatched total separately.
- Reject an invented purchase order even when the JSON schema accepts a string.
- Return the fixture error once, then a corrected total; assert two attempts.
- Keep a permanently incorrect extraction bounded at two attempts.
- Handle out-of-order results, duplicate IDs, unknown IDs and an absent result.

## Compare decisions

Inspect `solution/index.ts` and `tests/extraction.test.ts`. Explain the failure mode each guard prevents. Tests exercise observable behavior rather than requiring identical internal code. The offline model/backend behavior is a controlled fixture, not an actual Claude response.

## Optional live extension

Read the pack README before using live mode. Supply your own `ANTHROPIC_API_KEY` and compatible `ANTHROPIC_MODEL` locally, then run `npm run lab -- extraction --live`. Live examples were typechecked but not executed or billed during validation. Their behavior and requirements are described in the pack README. Do not enter credentials into the study website.

## Expected limits

This is a training-sized implementation, not a production service. Arithmetic and source checks cover the supplied invoice format. Production document pipelines need field-specific evidence, document-type evaluation and durable job checkpoints.
