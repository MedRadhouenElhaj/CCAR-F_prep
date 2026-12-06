# CCAR-F TypeScript lab pack

Six original practical exercises for the CCAR-F preparation course. **Offline is the default**: the model responses and backend data are fixtures; no Anthropic account, API key or paid request is needed. The MCP exercise uses the real MCP client/server SDK over an in-memory transport, without a network listener.

## Setup

Install Node.js **22 or newer**, unpack this directory, and run inside it:

```sh
npm ci
npm run typecheck
npm test
npm run lab -- support
```

From the website repository root, equivalent checks are `npm ci --prefix labs`, `npm run typecheck --prefix labs` and `npm test --prefix labs`. Dependency installation needs internet access; the exercises run offline once installed. All versions are pinned in `package.json` and `package-lock.json`. The pack was checked against Node 22-compatible APIs; the local development run used Node 26 and CI should run Node 22.

## Choose an exercise

| Command                        | What you will build                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `npm run lab -- support`       | A refund boundary with identity, ownership, balance and idempotency checks; a metadata-driven tool loop |
| `npm run lab -- configuration` | Team instruction scope, conditional path rules, skill isolation and MCP credential hygiene              |
| `npm run lab -- research`      | Concurrent independent workers, bounded recovery and provenance-preserving synthesis                    |
| `npm run lab -- mcp`           | An actual MCP resource/tool server and client with structured failure responses                         |
| `npm run lab -- ci-review`     | A structured independent-review contract and precision, recall and calibration evaluation               |
| `npm run lab -- extraction`    | Nullable invoice extraction, semantic correction and asynchronous batch-result correlation              |

Every lab contains `starter/index.ts`, `solution/index.ts`, `fixtures/`, `expected-output.json` and a README. The worked solution is run by default. To start from an exercise:

1. Read that lab's README and its fixtures.
2. Implement the TODO behavior in `starter/index.ts` without reading the worked solution first.
3. Run `npm run lab -- support --starter` (replace `support` as needed).
4. Run `npm run verify -- support` to compare your demonstration result with the reviewed expected output.
5. Add your own negative tests, then compare your decisions with `solution/index.ts` and the detailed tests under `tests/`.

The published `npm test` command audits the worked solutions and confirms the shipped starters expose missing behavior. Those starter-baseline checks intentionally expect TODO errors. After implementing a starter, use `npm run verify -- <lab>` and your own tests rather than interpreting a changed starter-baseline check as a solution defect. No completed starter is overwritten automatically.

## Optional live examples

Live calls are a separate, explicit learning step. They have **not** been executed as part of this package's validation. They require your own Anthropic account, available model and API credits, and may incur charges.

Set `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` locally using your normal environment/secret-management method. `.env.example` documents the names; the runner does **not** automatically load an `.env` file. Never put a real key in an instruction, fixture, screenshot or commit, and never enter it into the public study website.

```sh
npm run lab -- extraction --live
```

The `--live` flag is required even if credentials already exist in your shell. Missing key/model values fail before importing a caller or sending a request. Default fixture runs never become live implicitly.

- **Support:** a bounded Messages API loop invokes a training-only refund handler with deterministic policy gates. No payment system is connected.
- **Configuration / CI:** the Claude Agent SDK reads only the selected fixture directory, with `Read`, `Grep`, `Glob`, a deterministic `PreToolUse` path hook, three turns and a $0.25 SDK budget. Listed tools are preapproved; `canUseTool` is only a fallback and is not relied on for preapproved calls. The hook rejects canonical paths outside the fixture, parent-traversing search filters and recursive search scopes containing symlinks, with `onFailure: "block"`. CI input excludes the answer labels used for offline evaluation. `settingSources: []` deliberately disables automatic user/project configuration loading. The configuration prompt explicitly reads the training CLAUDE/rule files to discuss them; this live example does not claim that their rules were automatically applied.
- **Research:** two independent Messages API contexts inspect separate evidence records. The coordinator retains the authoritative fixture metadata rather than trusting unsupported new claims.
- **MCP:** one Messages API request may select the local MCP lookup tool. The example returns local tool results and explicitly stops before the follow-up model turn; extending that loop is an exercise.
- **Extraction:** the Messages API requests schema-constrained output, then the same semantic validator checks the source total and missing purchase order. Not all model/account combinations support every feature; select a currently available compatible model.

The fixture hook is a conservative filesystem preflight check, not an operating-system sandbox. Use the supplied stable fixture tree; it does not claim protection against a different local process modifying files between the check and the tool read.

Live examples are illustrative, typechecked against the pinned SDKs, and bounded; they are not a production deployment or a guarantee about model output. Fixtures never simulate a successful paid call. Offline batch-result exercises do not submit real batches.

## Verification and sources

`npm test` contains 40 checks covering policy boundaries, replay/conflict handling, loop signals and budgets, path scopes, MCP discovery/schema errors, concurrency and partial failures, review quality metrics, extraction failure classes, batch IDs, starter TODOs and credential guards. Solution demonstrations are also run while `fetch` is blocked. Tests use Node's built-in runner.

Primary references checked 6 December 2026:

- [Official CCAR-F exam guide](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf)
- [Claude API SDKs](https://platform.claude.com/docs/en/cli-sdks-libraries/overview)
- [TypeScript Agent SDK](https://code.claude.com/docs/en/agent-sdk/typescript)
- [Claude Code memory and rules](https://code.claude.com/docs/en/memory)
- [Skills and tool preapproval](https://code.claude.com/docs/en/skills)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Message Batches](https://platform.claude.com/docs/en/build-with-claude/batch-processing)

These are independent educational exercises, not official Anthropic questions or endorsed courseware. The business thresholds and calibration minimums are explicit training policies, not universal Anthropic requirements.
