# Claude Certified Architect – Foundations

## Certification study guide (CCAR-F)

I'm targeting **Claude Certified Architect – Foundations**, rather than the Professional certification. It covers significantly more than Claude Code itself, including agentic architecture, MCP, API integration, prompt engineering and production reliability.

Given your experience as a Lead iOS Developer, your familiarity with software architecture, CI/CD and development workflows should give you a good starting point. The main learning curve will be AI-specific architectural decisions and understanding when to rely on an LLM versus deterministic application logic.

This study material is aligned with Anthropic's official exam guide **v1.1, effective November 2026**\. citeturn329762search22turn329762search0

## 1\. Exam overview

Exam duration

# 120 min

Questions

# 60

Registration fee

# \$125

Certification validity

# 12 months

---

**Exam domain distribution**

Based on the published exam blueprint. citeturn329762search8turn329762search6turn329762search12

The exam is primarily about choosing appropriate technical solutions for real-world scenarios. Memorizing terminology alone will not be sufficient. You need to understand why a solution works, why alternatives fail and what trade-offs are involved.

## 2\. Domain 1 — Agentic architecture and orchestration (27%)

This is the most heavily weighted domain. Prioritize it.

### 2.1 Agentic loops

An agent is a system in which the model can decide what actions to perform, use tools, evaluate results and continue working toward a goal.

```svg
<svg viewBox="0 0 340 350" width="100%" xmlns="http://www.w3.org/2000/svg"><rect x="95" y="5" width="150" height="36" rx="8" fill="#64748b" fill-opacity=".14" stroke="#64748b" /><text x="170" y="28" font-size="12" text-anchor="middle" fill="currentColor">User request</text><path d="M170 41 V64" stroke="currentColor" opacity=".6" fill="none" /><path d="M165 58 L170 65 L175 58" stroke="currentColor" fill="none" /><rect x="95" y="66" width="150" height="40" rx="8" fill="#C47D58" fill-opacity=".18" stroke="#C47D58" /><text x="170" y="90" font-size="13" text-anchor="middle" fill="currentColor">Claude API</text><path d="M170 106 V130" stroke="currentColor" opacity=".6" /><path d="M165 124 L170 131 L175 124" stroke="currentColor" fill="none" /><path d="M170 132 L255 174 L170 216 L85 174 Z" fill="#64748b" fill-opacity=".1" stroke="#64748b" /><text x="170" y="178" font-size="12" text-anchor="middle" fill="currentColor">stop_reason?</text><path d="M255 174 H292 V231" stroke="#16a34a" fill="none" /><text x="278" y="163" font-size="10" text-anchor="middle" fill="#16a34a">end_turn</text><rect x="247" y="232" width="90" height="38" rx="7" stroke="#16a34a" fill="#16a34a" fill-opacity=".1" /><text x="292" y="247" font-size="11" text-anchor="middle" fill="currentColor">Return</text><text x="292" y="261" font-size="11" text-anchor="middle" fill="currentColor">answer</text><path d="M170 216 V242" stroke="currentColor" fill="none" opacity=".6" /><text x="179" y="233" font-size="10" fill="currentColor">tool_use</text><rect x="95" y="243" width="150" height="38" rx="7" stroke="#C47D58" fill="#C47D58" fill-opacity=".12" /><text x="170" y="266" text-anchor="middle" font-size="12" fill="currentColor">Execute tools</text><path d="M170 281 V301" stroke="currentColor" opacity=".6" /><rect x="95" y="302" width="150" height="37" rx="7" stroke="#64748b" fill="#64748b" fill-opacity=".12" /><text x="170" y="324" font-size="11" text-anchor="middle" fill="currentColor">Append tool results</text><path d="M95 320 H25 V86 H94" fill="none" stroke="#C47D58" stroke-width="1.5" /><path d="M87 81 L94 86 L87 91" stroke="#C47D58" fill="none" /></svg>
```

Standard model-driven tool execution loop.

The API's `stop_reason` determines how your application handles the response.

| Stop reason | Meaning |
|--------|--------|
| `tool_use` | Execute requested tools and send results back |
| `end_turn` | Model has completed its turn |
| `max_tokens` | Output limit reached; handle incomplete output |
| `stop_sequence` | Configured stopping sequence encountered |

**Remember\:** Do not determine completion by checking whether Claude says “I am finished” or whether the response contains text. Use API response metadata. Iteration and spending limits are useful safeguards, but not the normal completion signal.

### 2.2 Multi-agent orchestration

The coordinator is responsible for decomposition, delegation, aggregation and error management.

Important principles\:

- Subagents have isolated contexts. Pass the information they need explicitly.
- Give each agent only the tools necessary for its responsibilities.
- Run independent tasks in parallel.
- Keep dependent tasks sequential.
- Allow the coordinator to identify gaps and request additional research.

**Exam trap\:** Assuming a subagent automatically knows what the parent agent has discussed.

### 2.3 Workflow patterns

| Pattern | When to use it |
|--------|--------|
| Prompt chaining | Predictable sequential tasks |
| Routing | Different request types require different specialists |
| Parallelization | Independent investigations or operations |
| Orchestrator-workers | Subtasks depend on the input and discoveries |
| Evaluator-optimizer | Output requires iterative quality improvement |
| Autonomous agent | Open-ended tasks with unpredictable execution paths |

For example, reviewing a Swift project against known coding standards is suitable for a predictable workflow. Investigating the root cause of an unfamiliar crash might require an adaptive agent.

### 2.4 Hooks and deterministic enforcement

One of the most important distinctions in the certification is **probabilistic guidance versus deterministic enforcement**\.

| Requirement | Appropriate mechanism |
|--------|--------|
| Prefer readable code | Prompt or CLAUDE.md |
| Recommend smaller functions | Project rules |
| Prevent unauthorized refunds | Programmatic validation |
| Block dangerous shell commands | Permissions or enforcement hook |
| Normalize tool output | Tool handler or post-tool hook |
| Require identity verification | Prerequisite gate |

A prompt asking Claude never to issue a refund above €500 does not guarantee compliance. The application or tool execution layer must enforce that limit.

### 2.5 Session management

- **Resume\:** Continue a previous investigation whose context is still valid.
- **Fork\:** Explore different solutions independently from a shared starting point.
- **New session with summary\:** Use when previous context has become significantly outdated.

If you modify files after Claude has analyzed them, it needs to be informed or instructed to inspect them again.

## 3\. Domain 2 — Tool design and MCP integration (18%)

### 3.1 Understanding the Claude ecosystem

| Component | Purpose |
|--------|--------|
| Claude API | Direct interaction with Claude models |
| Claude Code | Agentic development environment |
| Claude Agent SDK | Building custom agentic applications |
| MCP | Standardized integration with external tools and data |
| Skills | Reusable specialized knowledge and workflows |
| Hooks | Programmatic reactions to lifecycle events |

### 3.2 Model Context Protocol (MCP)

MCP provides a standardized interface between AI applications and external systems.

MCP exposes three main primitives\:

| Primitive | Purpose | Example |
|--------|--------|--------|
| Tools | Perform operations | Create a Jira ticket |
| Resources | Provide contextual information | Database schema |
| Prompts | Reusable prompt templates | Review a pull request |

MCP does not replace the Claude API. It standardizes how applications provide external capabilities and information to models.

### 3.3 Effective tool design

A poorly described tool\:

```json
{
  "name": "process_data",
  "description": "Processes data"
}
```

A better designed tool\:

```json
{
  "name": "lookup_order",
  "description": "Retrieves an existing order by its unique order ID. Read-only. Does not modify orders or issue refunds.",
  "input_schema": {
    "type": "object",
    "properties": {
      "order_id": {
        "type": "string"
      }
    },
    "required": ["order_id"]
  }
}
```

Tool descriptions should communicate purpose, boundaries, expected input, output and side effects.

When Claude repeatedly selects the wrong tool, inspect overlapping tool descriptions before attempting to solve the problem by changing models.

### 3.4 Tool choice

| Configuration | Behavior |
|--------|--------|
| `auto` | Claude decides whether to use a tool |
| `any` | Claude must select a tool |
| `tool` | Claude must select a specified tool |
| `none` | Tool use is disabled |

Forcing tool selection does not, by itself, guarantee the factual correctness of its arguments.

### 3.5 Error handling

An effective tool response distinguishes between failure types.

```json
{
  "isError": true,
  "content": [
    {
      "type": "text",
      "text": "{\"category\":\"transient\",\"code\":\"SERVICE_TIMEOUT\",\"retryable\":true}"
    }
  ]
}
```

| Error | Correct recovery |
|--------|--------|
| Network timeout | Bounded retry |
| Invalid input | Correct the parameters |
| Authentication failure | Resolve credentials |
| Permission denied | Stop or obtain authorization |
| Business rule violation | Follow an alternative permitted workflow |
| No matching records | Treat as a successful empty result |

**Exam trap\:** Returning an empty result when the underlying service actually failed. The agent may incorrectly conclude that the requested information does not exist.

### 3.6 Built-in Claude Code tools

| Tool | Purpose |
|--------|--------|
| `Read` | Read files |
| `Write` | Create or overwrite files |
| `Edit` | Targeted file modifications |
| `Grep` | Search file contents |
| `Glob` | Find files by path patterns |
| `Bash` | Execute shell commands |
| `Task` / `Agent` | Delegate to subagents, depending on version |

Memorize the distinction between **Grep and Glob**\.

Finding all Swift files: Glob. Finding every usage of `NotificationCenter` inside files: Grep.

---

## 4\. Domain 3 — Claude Code configuration and workflows (20%)

This domain should be particularly accessible to you as a software developer.

### 4.1 Configuration hierarchy

**Project**

| Location | Scope |
|--------|--------|
| `~/.claude/CLAUDE.md` | Personal instructions |
| `CLAUDE.md` | Shared project instructions |
| Subdirectory `CLAUDE.md` | Directory-specific guidance |
| `.claude/rules/` | Modular project rules |
| `.claude/skills/` | Project skills |
| `~/.claude/skills/` | Personal skills |
| `.mcp.json` | Project MCP configuration |
| `~/.claude.json` | User MCP configuration, among other settings |

### 4.2 CLAUDE.md

Use this file for persistent project conventions.

Example for an iOS project\:

```markdown
# Engineering standards

## Architecture
- Follow MVVM and dependency injection.
- Keep business logic outside SwiftUI views.
- Prefer async/await for asynchronous operations.

## Testing
- Write unit tests before implementation.
- Run relevant regression tests after changes.

## Accessibility
- Support Dynamic Type and VoiceOver.
- Include accessibility regression tests.

## Build
- Verify compilation before completing a task.
```

These are instructions for Claude, not guaranteed enforcement mechanisms. Use CI checks, permissions and hooks for mandatory technical constraints.

### 4.3 Path-specific rules

Example `.claude/rules/testing.md`\:

```markdown
---
paths:
  - "**/*Tests.swift"
  - "**/*UITests.swift"
---

- Use descriptive test names.
- Test success and failure scenarios.
- Avoid arbitrary sleep statements.
```

Path rules prevent irrelevant instructions from unnecessarily consuming context.

### 4.4 Skills

Skills are reusable capabilities or specialized workflows.

Example `.claude/skills/code-review/SKILL.md`\:

```markdown
---
name: code-review
description: Review Swift changes for bugs and regressions.
context: fork
allowed-tools: Read Grep Glob
argument-hint: "[file or directory]"
---

Review the specified changes.

Report:
1. File and line number
2. Severity
3. Description
4. Suggested correction

Ignore cosmetic formatting issues.
```

Important configuration concepts\:

| Field | Purpose |
|--------|--------|
| `description` | Helps determine when the skill is relevant |
| `context: fork` | Runs in an isolated subagent context |
| `allowed-tools` | Preapproves specified tools during skill execution |
| `argument-hint` | Documents expected invocation arguments |

**Important\:** Tool preapproval is not a complete security boundary. Use permission restrictions for tools that must be prohibited.

The exam also references `.claude/commands/` for custom commands. Modern Claude Code incorporates custom command capabilities into skills, so understand both conventions.

### 4.5 Plan mode versus direct execution

**Plan mode**

- Architecture migration
- Multi-module refactoring
- Complex dependencies
- Uncertain implementation

Investigate before modifying.

**Direct execution**

- Small bug fix
- Known validation change
- Simple unit test
- Clear implementation

Implement a well-defined task.

For a UIKit-to-SwiftUI migration affecting dozens of screens, plan mode is appropriate. For correcting a known incorrect constraint in a single view, direct execution is more efficient.

### 4.6 CLI commands to memorize

| Command | Purpose |
|--------|--------|
| `claude` | Interactive session |
| `claude -p "prompt"` | Non-interactive execution |
| `claude --continue` | Continue recent conversation |
| `claude --resume` | Resume previous session |
| `claude --permission-mode plan` | Start in plan mode |
| `--output-format json` | JSON output |
| `--json-schema` | Structured output schema |
| `/compact` | Reduce conversation context |
| `/clear` | Start with cleared conversation context |
| `/memory` | Inspect memory instructions |
| `/context` | Inspect context usage |

### 4.7 CI/CD integration

Example automated review command\:

```bash
claude -p "Review the current git diff.
Report functional bugs, security issues,
and missing regression tests." \
  --output-format json
```

A production pipeline should separate model analysis from deterministic validation.

Avoid trusting an AI review as the sole authority for merging production code. Combine it with compiler checks, tests, security tooling and appropriate human review.

Official reference: urlClaude Code documentationhttps://code.claude.com/docs/en/overview\. citeturn587271search2turn587271search14

---

## 5\. Domain 4 — Prompt engineering and structured output (20%)

### 5.1 Prompt engineering techniques

| Technique | Purpose |
|--------|--------|
| Zero-shot | Give instructions without examples |
| Few-shot | Demonstrate expected behavior through examples |
| Role prompting | Establish expertise and responsibilities |
| XML separation | Separate instructions, documents and context |
| Prompt chaining | Split a complex task into stages |
| Structured output | Enforce a predictable response format |
| Grounding | Base answers on supplied evidence |

### 5.2 Explicit criteria

A weak prompt\:

> Review this code and report problems you are confident about.

A stronger prompt\:

> Report memory leaks, race conditions, incorrect business logic and security vulnerabilities. Ignore naming preferences and formatting. For every finding, provide its location, severity, explanation and suggested fix.

Specific evaluation criteria are more actionable than vague quality or confidence instructions.

### 5.3 Few-shot examples

Few-shot prompting is useful when written requirements alone produce inconsistent results.

Example\:

```text
Classify code review findings.

Example 1:
Issue: API token committed to repository
Severity: Critical

Example 2:
Issue: Optional force-unwrapped without validation
Severity: High

Example 3:
Issue: Variable could have a shorter name
Result: Do not report

Now classify the following finding:
...
```

Include examples of both correct and incorrect behavior, especially ambiguous edge cases.

### 5.4 Structured outputs

Structured outputs are essential when Claude communicates with other software components.

Example extraction result\:

```json
{
  "invoice_number": "INV-2026-001",
  "currency": "EUR",
  "subtotal": 100,
  "tax": 20,
  "total": 120,
  "purchase_order": null
}
```

Distinguish these three validation levels\:

**Syntactic validation**

Is this valid JSON?

**Schema validation**

Are the required fields and data types correct?

**Semantic validation**

Does the result make sense and match the original document?

A schema can guarantee that `total` is a number. It cannot guarantee that the number is correct.

The modern Claude API supports JSON output through `output_config.format` and strict tool arguments through `strict: true`\. citeturn587271search0turn587271search1

### 5.5 Handling missing information

Suppose an invoice does not contain a purchase order number.

An extraction schema that requires a non-null string may encourage the model to invent a value. A better approach is to permit `null` and instruct Claude not to infer absent information.

**Do not retry indefinitely when the source information does not exist.**

### 5.6 Validation and retry

When an extracted invoice contains a total of €130, but its subtotal and tax sum to €120, return a precise validation error and the original source for correction.

Subtotal€100

Tax€20

---

Extracted total €130

Calculated total €120

---

Semantic validation failed

Request correction using the source document and the specific discrepancy.

### 5.7 Batch processing

| Feature | Synchronous API | Message Batches API |
|--------|--------|--------|
| Interactive requests | Suitable | Generally unsuitable |
| Blocking PR checks | Suitable | Unsuitable |
| Overnight document extraction | Possible | Suitable |
| Latency | Response-oriented | Asynchronous |
| Token pricing | Standard | 50% discount |
| Processing window | Request-dependent | Up to 24 hours |

**Batch processing savings simulator**

Number of independent requests

[Input value unavailable]

Estimated standard cost per request (\$)

[Input value unavailable]

Standard API

# \$

Batch API

# \$

---

Estimated savings

# \$

Assumes identical token consumption and excludes external infrastructure costs.

Remember that cost optimization must not violate latency requirements. A cheaper API is not the correct choice for a request that blocks an interactive workflow.

### 5.8 Independent review

If Claude generates code and then reviews its own implementation in the same context, it may retain the assumptions that caused the original mistake.

A stronger architecture uses an independent review instance with the code and requirements but without the generator's previous reasoning.

---

## 6\. Domain 5 — Context management and reliability (15%)

### 6.1 Context window

The context window contains information available to the model for its current inference.

**Illustrative context consumption**

Illustrative percentages, not actual Claude context allocations.

A larger context window is not automatically a solution to poor context management. Unnecessary information increases cost and can reduce attention to important details.

### 6.2 Context management strategies

| Problem | Solution |
|--------|--------|
| Large codebase | Targeted search and subagent exploration |
| Long conversation | Compaction and structured summaries |
| Critical facts lost during summarization | Persist facts separately |
| Excessive tool output | Filter irrelevant fields |
| Very long documents | Chunking and targeted extraction |
| Stale analysis | Reload affected files |
| Interrupted workflow | Persistent checkpoints |
| Poor source attribution | Preserve source metadata |

### 6.3 Lost in the middle

Models can be less effec

---
Recovery note: the conversation reader returned a 20,000-character bounded preview. This archived text ends partway through Domain 5. The website preserves the recovered material, replaces incomplete UI placeholders, and supplies a newly written Domain 5 plus preparation activities. It does not claim verbatim recovery of the unavailable tail.
