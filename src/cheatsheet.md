# CCAR-F quick reference — independent study notes

| If the requirement is… | Prefer… |
|---|---|
| Detect model completion | Response metadata such as stop_reason, not natural-language phrases |
| Guarantee a business invariant | A deterministic gate at the execution boundary |
| Delegate a synthesis task | Explicit findings plus source metadata and scoped capabilities |
| Run unrelated investigations | Parallel workers, then dependent synthesis |
| Follow predictable dependencies | A chained workflow with validation gates |
| Investigate uncertain root causes | An adaptive plan driven by evidence |
| Discover filenames | Glob |
| Find symbols or text | Grep |
| Share team conventions | Versioned project CLAUDE.md and scoped rules |
| Reuse an isolated workflow | A skill with context: fork |
| Guarantee authorization | Application permissions, not skill preapproval alone |
| Exchange structured data | Schema-constrained output plus semantic/source checks |
| Represent unavailable source facts | Nullable fields or explicit absence |
| Correct extraction errors | Source evidence and precise validation feedback |
| Process independent overnight jobs | Batches, with result and expiry handling |
| Block an interactive workflow | Synchronous processing with bounded latency |
| Resume after external writes | Trusted checkpoints and idempotency-aware recovery |
| Escalate a task | Verified facts, attempts, unresolved work and a next owner |
| Resolve conflicting sources | Preserve provenance, dates and disagreement |
| Preserve critical facts | Durable structured state alongside summaries |

For each practice question: identify the requirement, diagnose the failure, choose the mechanism that addresses it, and explain the tradeoff. This sheet is not official exam content. Consult the current official guide and documentation.
