# Source review — 6 December 2026

The original conversation guide is the starting material, not an authoritative source. This log records primary pages reached and checks performed for the website. Content is paraphrased study material; official sample questions are linked, not reproduced.

| Primary source | Verification and use |
|---|---|
| [Anthropic CCAR-F Exam Guide v1.1](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf) | Confirmed November 2026 version, five domain weights, 60 items, 120 minutes, single/multiple responses, four selected scenarios, $125 fee, 12-month validity and 720 scaled passing score. Practice quotas are our rounded allocation, not an official question-count guarantee. |
| [Define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools) | Tool schema and description guidance; legacy implement-tool-use URL redirected here. |
| [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) | Confirmed `output_config.format` and `strict: true`; semantic/source validation remains application work. |
| [Message Batches](https://platform.claude.com/docs/en/build-with-claude/batch-processing) | Confirmed 50% token discount, asynchronous processing, up-to-24-hour window and possible expiry. The calculator is an estimate using editable inputs, not a live pricing quote. |
| [Claude Code memory](https://code.claude.com/docs/en/memory) | Confirmed shared/personal instruction scope and YAML `paths` conditions in rules. |
| [Claude Code skills](https://code.claude.com/docs/en/skills) | Confirmed `allowed-tools` preapproval does not categorically block tools outside the list. Actual permission settings still apply. |
| [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture) | Confirmed host/client/server architecture and tools/resources/prompts. |
| [Building effective agents](https://www.anthropic.com/research/building-effective-agents) | Supplemental patterns: predefined workflows versus model-directed agents. The article itself notes that tooling evolved since its 2024 publication. |
| [Pearson VUE Anthropic program](https://www.pearsonvue.com/us/en/anthropic.html) | Confirmed CCAR-F listing and registration route. It states certification is open to Claude Partner Network organizations. Candidates must verify their current eligibility and policies before payment. |

## Adaptation notes

- Archived the available conversation text with its truncation notice. Its incomplete tail is not silently presented as recovered content.
- Replaced internal citation IDs with usable resource links, inaccessible embedded calculator placeholders with a functioning calculator, and invoice UI fragments with a table.
- Converted the recovered agent loop SVG into a displayed diagram. Added orchestration, MCP, CI and reliability flow diagrams with textual labels.
- Added a complete new reliability chapter and original labs, planning advice, question bank and flashcards.
- Current documentation may evolve faster than the exam blueprint. Tool names such as `Task` / `Agent` and configuration behavior can vary by version. The handbook retains this distinction and points learners to current docs.
- The 60-question bank emphasizes concept decisions. It is not a psychometrically validated readiness assessment. Five forms rotate the same items. No guarantee of exam coverage or passing is made.
- The official scaled threshold is not converted into raw percentage correct.
