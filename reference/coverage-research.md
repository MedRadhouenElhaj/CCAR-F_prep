# CCAR-F coverage research — 6 December 2026

The inventory in `src/course/blueprint.json` covers all 30 objectives of the official CCAR-F guide v1.1, effective November 2026. Its 139 consolidated coverage outcomes are short original paraphrases, not a reproduction of official question content. Repeated knowledge and skill bullets are merged by meaning; counts therefore differ from literal PDF bullet counts. PDF page locations are one-based.

## Sources reviewed

- [Official exam guide](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf), detailed objectives on PDF pages 5–24.
- [Claude Code skills](https://code.claude.com/docs/en/skills), including allowed-tools preapproval.
- [Claude Code subagents](https://code.claude.com/docs/en/sub-agents), including Agent naming and fork context inheritance.
- [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), including output_config.format and strict tool arguments.
- [Tool definitions](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools), including model-dependent forced-tool support.

## Audit cautions

The PDF text extraction interleaves headings and continued columns. Outcomes were grouped semantically rather than assigned to whichever heading happened to appear immediately before extracted text. The guide's sample questions were not copied. This is a research obligation inventory, not evidence that lesson coverage is complete: the implementation must map each outcome to a substantive lesson section, exercise and assessment, then review that mapping. No live SDK/API run was performed by this research task. Drift notes are version-sensitive and should accompany, rather than silently rewrite, the exam-baseline teaching.
