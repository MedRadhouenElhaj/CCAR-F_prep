# Team configuration and conditional rules

Original TypeScript lab. Objective links: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6. These mappings describe the exercise emphasis; consult the course coverage matrix for complete objective requirements.

## Run the worked example

From the lab-pack root:

```sh
npm run lab -- configuration
npm run typecheck
node --import tsx --test tests/configuration.test.ts
```

The result should match `expected-output.json`. The Swift fixture loads the testing rule; the API TypeScript test loads both testing and API rules. The isolated skill reports permission-settings as its security boundary.

## Build your starter

Read the fixture files first. Implement `starter/index.ts`, starting with its primary exported function and then `demonstrate()`. Reuse types from the worked module if helpful, but write your own implementation before reviewing the solution.

1. Inspect fixtures/project/CLAUDE.md and keep personal preferences out of shared scope.
2. Match rule globs against root-level and nested test paths.
3. Describe a forked review skill and distinguish preapproval from permission restrictions.
4. Validate shared MCP configuration without embedding credentials.
5. Choose plan mode for architecture changes and direct execution for a scoped test failure; record your reasoning in the exercise notes.

Run your exercise and check the golden result:

```sh
npm run lab -- configuration --starter
npm run verify -- configuration
```

The shipped starter intentionally throws a TODO error. This gives a visible failing starting point rather than pretending an empty stub has solved the task. The package test suite confirms that baseline as an expected condition. `verify` checks the demonstration result; your own edge tests are still necessary.

## Test cases to explain

- Show that Sources/OrderTests.swift matches the testing rule and Sources/OrderView.swift does not.
- Show that a rule with api/*.ts does not match api/nested/file.ts.
- Write input/output examples for a null-input failure before changing implementation.
- Explain why allowed-tools: Read does not prohibit every unlisted tool.

## Compare decisions

Inspect `solution/index.ts` and `tests/configuration.test.ts`. Explain the failure mode each guard prevents. Tests exercise observable behavior rather than requiring identical internal code. The offline model/backend behavior is a controlled fixture, not an actual Claude response.

## Optional live extension

Read the pack README before using live mode. Supply your own `ANTHROPIC_API_KEY` and compatible `ANTHROPIC_MODEL` locally, then run `npm run lab -- configuration --live`. Live examples were typechecked but not executed or billed during validation. Their behavior and requirements are described in the pack README. Do not enter credentials into the study website.

For the optional Agent SDK example, `settingSources: []` prevents automatic user/project settings loading. The prompt explicitly asks to read the fixture CLAUDE.md and testing rule as data and explain scope; it does not demonstrate automatic rule activation. To study actual rule loading, run the documented Claude Code workflow separately in your own training project and inspect `/memory`. Tool preapproval is not the path boundary: a `PreToolUse` hook checks every allowed read/search operation before execution.

## Expected limits

This is a training-sized implementation, not a production service. The glob matcher intentionally covers the patterns taught here; it is not a full implementation of every Claude Code configuration-loading detail. Inspect current CLI documentation and loaded memory for production behavior.
