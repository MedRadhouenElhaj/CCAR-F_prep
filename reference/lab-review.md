# TypeScript lab asset review — 6 December 2026

## Deliverables

`labs/` is a standalone Node.js 22+ TypeScript package with six exercises (`support`, `configuration`, `research`, `mcp`, `ci-review`, `extraction`). Each has starter code, a worked solution, fixture files, a reviewed deterministic expected-output JSON file and a guided README. `labs/manifest.json` supplies the website integration metadata. The pack includes a common runner, starter-output verifier, TypeScript configuration and a pinned lockfile.

All default demonstrations read local fixtures. The MCP demonstration uses the actual SDK client/server over `InMemoryTransport`; it does not merely imitate tool-result JSON. It registers a constrained tool and resource catalog and validates schema, valid-empty and permission-denied results. No listener or remote service is needed.

## Validation performed

- `npm run typecheck --prefix labs`: passes strict TypeScript checking.
- `npm test --prefix labs`: **40/40 tests pass**.
- Six worked demonstrations match their expected outputs with `globalThis.fetch` disabled.
- All six shipped starter demonstrations reject with an explicit TODO condition, which is an expected baseline rather than a failing CI result.
- Live credential/model guards and secret-shaped error redaction are tested with non-secret fake values.
- SDK calls compile against the pinned installed declarations.
- Dependency installation audit reported zero known vulnerabilities at install time.

Local validation used Node 26.3.1 with the Node 22.20.7 type definitions and ES2022 target. The parent website workflow should run the same checks under its configured Node 22 runtime. The runner uses `node --import tsx` instead of the `tsx` CLI, avoiding an unnecessary IPC-listener requirement in restricted environments.

## Main failure cases covered

Refund identity/ownership, policy ceiling, positive integer cents, cumulative balance, idempotency replays/conflicts and revoked verification; metadata-based loop completion, duplicate tool IDs, incomplete output and loop budgets; rule matching and team/personal scopes; MCP catalog/tool discovery, schema rejection, missing records and non-retryable authorization errors; concurrent readers, bounded retries, partial failures and disputed provenance; schema-valid review findings, style exclusions, precision/recall, evidence-aware calibration and independent inputs; missing invoice fields, syntax/schema/semantic errors, precise bounded correction, out-of-order batches, expiry, pending, duplicate and unknown result IDs.

## Live examples and limits

No live API request or paid model call was executed. Optional `--live` examples require locally supplied `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`; credential presence alone does not turn on live mode. Anthropic API, Agent SDK and MCP-bridge examples are illustrative, current-typechecked adapters. They are not represented as runtime-verified provider integrations.

The API uses zero automatic SDK retries and bounded output; the Agent SDK example has read-only tools, a deterministic canonical-path `PreToolUse` hook, three turns and a $0.25 SDK budget. Agent evaluation input excludes labels and generator reasoning. Live MCP bridging deliberately shows one model request and a local tool dispatch; a subsequent model turn is explicitly documented as an extension. No real payment backend or real batch submission is connected.

These are training-sized systems: the refund ledger is in memory; the glob matcher covers the taught patterns rather than all CLI configuration semantics; research crash recovery is a guided checkpoint design exercise; authorization uses fixture visibility rather than a production identity provider; confidence thresholds and the refund ceiling are explicit exercise policies. `verify` compares starter demonstration output; learners should also write edge tests rather than treating a matching snapshot as complete correctness.

## Follow-up permission-boundary audit

The optional Agent SDK path was reviewed specifically for preapproval behavior. `allowedTools` can bypass `canUseTool`; therefore the latter is no longer presented as the enforcing boundary. A typed `PreToolUse` hook matches all three permitted tools, denies outside canonical paths, rejects traversal in search patterns and refuses recursive scopes containing symbolic links. Its matcher uses `onFailure: "block"`; unknown/unverifiable paths fail closed. Normal permission checks still run for allowed paths, and `canUseTool` provides defense in depth where invoked. Four provider-independent tests cover valid reads/searches, traversal/missing/sibling paths, symlink/search-pattern escapes and direct hook-denial output. Total checks are now 40.

`settingSources: []` remains intentional. The live configuration prompt reads the training files explicitly and describes them; it does not claim automatic project-memory or rule loading. README text states this distinction. The hook is a filesystem preflight check for a stable fixture tree, not an OS sandbox or a claim about concurrent local filesystem mutation. No live call was made for this follow-up.

## Pinned toolchain and sources

- `@anthropic-ai/sdk` 1.17.0 — https://platform.claude.com/docs/en/cli-sdks-libraries/overview
- `@anthropic-ai/claude-agent-sdk` 0.3.337 — https://code.claude.com/docs/en/agent-sdk/typescript
- `@modelcontextprotocol/sdk` 1.32.2 — https://github.com/modelcontextprotocol/typescript-sdk
- `zod` 4.6.7; TypeScript 7.0.2; tsx 4.23.15; `@types/node` 22.20.7.

Registry versions were resolved before installation; primary SDK docs and installed declarations informed the adapters. Skill `allowed-tools` is described as preapproval, not a universal tool prohibition. Version-sensitive descriptions explicitly point back to current documentation.

## Packaging notes

Include the entire `labs/` directory, including `.env.example`, fixture `.mcp.json` and fixture `.claude/` rules/skill files. Exclude `node_modules/`, `.env` and `.local/`. Do not exclude all dotfiles: they are part of the configuration exercise. Users should run `npm ci` in the extracted lab-pack root, then `npm test`, `npm run typecheck` or `npm run lab -- <name>`.
