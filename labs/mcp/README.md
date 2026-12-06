# Constrained MCP document integration

Original TypeScript lab. Objective links: 2.1, 2.2, 2.3, 2.4, 2.5, 5.4. These mappings describe the exercise emphasis; consult the course coverage matrix for complete objective requirements.

## Run the worked example

From the lab-pack root:

```sh
npm run lab -- mcp
npm run typecheck
node --import tsx --test tests/mcp.test.ts
```

The result should match `expected-output.json`. The client discovers one constrained tool and one resource, returns the approved document with provenance and receives a non-retryable ACCESS_DENIED result for the restricted document.

## Build your starter

Read the fixture files first. Implement `starter/index.ts`, starting with its primary exported function and then `demonstrate()`. Reuse types from the worked module if helpful, but write your own implementation before reviewing the solution.

1. Create the SDK server, register a docs://catalog resource and a read-only lookup_document tool.
2. Connect a real SDK client over InMemoryTransport rather than mocking the protocol.
3. Constrain document IDs with a schema instead of accepting arbitrary URLs.
4. Differentiate a found document, a successful empty result and an explicit permission failure.
5. Use catalog metadata to reduce exploratory tool calls; choose Glob for paths and Grep for content when exploring local files.

Run your exercise and check the golden result:

```sh
npm run lab -- mcp --starter
npm run verify -- mcp
```

The shipped starter intentionally throws a TODO error. This gives a visible failing starting point rather than pretending an empty stub has solved the task. The package test suite confirms that baseline as an expected condition. `verify` checks the demonstration result; your own edge tests are still necessary.

## Test cases to explain

- List tools/resources through the client, not by inspecting the server implementation.
- Read the public catalog and prove it does not expose the restricted document body.
- Query design-1, missing-9 and private-1 and compare recovery decisions.
- Submit a URL and an absent ID and verify schema rejection occurs before lookup.

## Compare decisions

Inspect `solution/index.ts` and `tests/mcp.test.ts`. Explain the failure mode each guard prevents. Tests exercise observable behavior rather than requiring identical internal code. This project runs the real MCP SDK over in-memory JSON-RPC transport; it does not open a port or contact a service.

## Optional live extension

Read the pack README before using live mode. Supply your own `ANTHROPIC_API_KEY` and compatible `ANTHROPIC_MODEL` locally, then run `npm run lab -- mcp --live`. Live examples were typechecked but not executed or billed during validation. Their behavior and requirements are described in the pack README. Do not enter credentials into the study website.

## Expected limits

This is a training-sized implementation, not a production service. The public/private flag is a training authorization policy. Production servers require an actual authenticated principal, transport security and per-resource access checks.
