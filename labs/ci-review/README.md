# Independent CI review and evaluation

Original TypeScript lab. Objective links: 3.6, 4.1, 4.2, 4.6, 5.5. These mappings describe the exercise emphasis; consult the course coverage matrix for complete objective requirements.

## Run the worked example

From the lab-pack root:

```sh
npm run lab -- ci-review
npm run typecheck
node --import tsx --test tests/ci-review.test.ts
```

The result should match `expected-output.json`. The fixture reports null-total, gives precision 1 and recall 0.5, and routes the insufficiently calibrated result to human review.

## Build your starter

Read the fixture files first. Implement `starter/index.ts`, starting with its primary exported function and then `demonstrate()`. Reuse types from the worked module if helpful, but write your own implementation before reviewing the solution.

1. Define observable defects and exclusions before asking for review findings.
2. Validate findings against a schema containing file, line, severity, evidence and correction.
3. Keep the independent reviewer input separate from generator reasoning and answer labels.
4. Compute precision and recall on a labeled fixture, including unreported true defects.
5. Calibrate confidence claims against observed outcomes before routing cases toward automation.

Run your exercise and check the golden result:

```sh
npm run lab -- ci-review --starter
npm run verify -- ci-review
```

The shipped starter intentionally throws a TODO error. This gives a visible failing starting point rather than pretending an empty stub has solved the task. The package test suite confirms that baseline as an expected condition. `verify` checks the demonstration result; your own edge tests are still necessary.

## Test cases to explain

- Reject a finding with line zero or vague evidence.
- Exclude style-only complaints without imposing a quota of findings.
- Compute metrics when one true defect is reported and another is missed.
- Show that a 99% confidence claim with no calibration history still routes to a human.
- Supply three boundary examples for your review criteria and explain each label.

## Compare decisions

Inspect `solution/index.ts` and `tests/ci-review.test.ts`. Explain the failure mode each guard prevents. Tests exercise observable behavior rather than requiring identical internal code. The offline model/backend behavior is a controlled fixture, not an actual Claude response.

## Optional live extension

Read the pack README before using live mode. Supply your own `ANTHROPIC_API_KEY` and compatible `ANTHROPIC_MODEL` locally, then run `npm run lab -- ci-review --live`. Live examples were typechecked but not executed or billed during validation. Their behavior and requirements are described in the pack README. Do not enter credentials into the study website.

## Expected limits

This is a training-sized implementation, not a production service. The 20-observation and 95% automation thresholds are training policies, not universal guarantees. An aggregate score does not establish accuracy on rare defect types.
