# Original CCAR-F mock bank — editorial review

Reviewed 6 December 2026 against the November 2026 CCAR-F v1.1 objective inventory in `src/course/blueprint.json` and the linked primary product documentation. The bank is independent educational content. It does not reproduce Anthropic sample items or third-party provider questions, and it has not been psychometrically validated against a real exam cohort.

## Inventory and allocation

- 300 new, uniquely identified questions in bank `exam-v1`; the existing 60 foundation questions in `src/content.js` are unchanged.
- Five fixed forms, 60 distinct questions per form, with no question ID shared across forms.
- Each form contains four original scenario blocks of 15 questions: support resolution, research, code generation, developer productivity, CI and extraction appear in different combinations.
- Every form has domain counts **16 / 11 / 12 / 12 / 9**, and exactly **48 single-response plus 12 two-response** items. These are our practice allocations, not an assertion about an official item-type ratio.
- Domain totals across the five forms are **80 / 55 / 60 / 60 / 45**. All 30 objectives have at least seven questions (7–12 depending on domain allocation).
- Questions map to all **139 editorial requirement IDs** in the blueprint inventory. The inventory consolidates repeated knowledge/skill bullets; it is not an official count of exam bullets.

## Authorship and answer review

Each stem describes a distinct operational problem or architectural decision. A small action-policy vocabulary is reused within an objective where the same valid engineering response recurs; the incident, decision boundary and correct rationale are individually authored. Incorrect options identify the different condition under which that action would fit and explain why it does not directly resolve the stated requirement. Each item supplies four options and a rationale for every option, including both correct choices in two-response items.

The review inspected the two-response answer pairs specifically and revised incidental alternatives into explicit case requirements where necessary. Examples include distinguishing customer identifiers before irreversible action, preserving project guidance alongside executable enforcement, correcting keyword-based routing, reading configured test scripts, and stating the exclusions in a cost comparison. This avoids treating an unrelated generally useful action as a necessary second response.

Coverage review identified missing guide details and added targeted cases for adaptive loops, coordinator outcome-based instructions, constrained document loading, planning-to-execution transitions, incremental CI findings, test-generation coverage gaps, structured finding examples, normalization contracts, detected-pattern metadata, stated/calculated conflicts, pilot evaluation before batching, transactional facts, record disambiguation, confidence strata, coordinator conflict routing and evidence-appropriate presentation.

## Automated checks performed

The authoring validation checked:

1. Exactly 300 questions, unique IDs and unique complete stems.
2. Five disjoint 60-item form manifests and four 15-item scenario groups per form.
3. Per-form domain quotas and 48/12 answer-type counts.
4. Four unique options per item; answer indices are in range and contain the required number of choices.
5. Every objective has at least six questions; all 139 declared requirement IDs are covered and no unknown requirement IDs are present.
6. Every authored case was consumed once; no runtime noun-substitution question generator is used by the website.
7. Exhaustive comparison of **44,850 stem pairs** using lowercased word-set Jaccard overlap after removing the common instruction suffix and generic stop words. No pair reached the 0.50 review threshold, so there were no high-overlap candidates remaining for the threshold-based duplicate review.

This text-similarity check catches overlapping wording, not all semantic repetition. Recurring decisions such as explicit context, bounded recovery and evidence preservation appear across different objectives because those interactions are part of architectural judgment. A future independent expert/learner review may still identify ambiguous distractors or uneven difficulty.

## Primary references and version-sensitive behavior

- [Official exam guide v1.1](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf): scope and objective-page references are carried by every item.
- [Tool definitions](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools): contracts, input schemas and capability selection.
- [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs): structure-versus-meaning boundaries and current support requirements.
- [Claude Code memory](https://code.claude.com/docs/en/memory) and [skills](https://code.claude.com/docs/en/skills): scope, modular rules, conditional paths, skill invocation and permission semantics.
- [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture): contextual primitives and integration boundaries.
- [Batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing): independent delayed requests, item identity and completion/failure handling.
- [Building effective agents](https://www.anthropic.com/research/building-effective-agents): workflow selection and coordination concepts. Product-specific runtime details must be checked against current SDK docs.

Forced-tool questions explicitly qualify their setting as supported by the selected model; they do not assert universal support on every current model. Skill preapproval is not described as a universal deny list. Questions describe delegation/session concepts separately from version-dependent tool/API names. No practice score is converted into the official scaled score or presented as a passing prediction.
