# Verification record

Local verification completed 6 December 2026 using Node.js 26.3.1 and installed Google Chrome on macOS.

## Repository inspection

Cloned the requested public repository before implementation. It contained no commits or files, so there was no existing website to replace. Archived the bounded conversation guide under `reference/`.

## Build and content checks

`npm run build` produced five complete chapters, 60 original questions, 100 cards and six labs. `npm test` passed **7/7** tests covering content integrity, all five mock-form quotas, exact-match scoring, calculator edge cases, storage recovery, card/lab completeness and the compiled handbook's five diagrams and tables.

## Functional browser checks

`npm run test:browser` passed **18/18** checks:

1. Desktop overview, eight routes, no horizontal overflow.
2. All chapters, five diagrams, tables and handbook search.
3. Chapter completion, persistence and dark theme.
4. Calculator outputs and invalid/blank input handling.
5. Single-answer feedback, every-choice explanations, score and missed filter.
6. Multiple-response exact selection and both correct explanations.
7. Timed mock navigation, hidden answers, reload/resume and manual submission.
8. Expired mock submits once after restart.
9. Keyboard flashcard flipping, known state and domain/learning filters.
10. Six lab solutions, lab/day persistence and JSON export.
11. Narration queue/cancel controls with a speech stub.
12. Automated WCAG 2 A/AA and 2.1 AA checks on overview, practice setup, flashcards, calculator and handbook.
13. Automated accessibility check on the dark overview.
14. 390px mobile route layouts and navigation.
15. Invalid saved mock recovery.
16. Reset of saved state.
17. No uncaught browser errors.
18. Storage-disabled study and saving warning.

Desktop (1440px) and mobile (390px) screenshots were visually inspected. A minor sidebar-label wrapping adjustment was made after these checks; the published workflow repeats validation on the final source.

## Sources

Nine primary resource URLs were opened for verification. Facts and qualifications are recorded in `SOURCE_NOTES.md`. No official exam question text was copied into the practice bank.

## Limits of verification

- Browser checks used Chrome, not a full Safari/Firefox/device matrix.
- Accessibility automation does not replace manual screen-reader testing.
- Narration controls were tested, not actual voice quality or downloadable audio.
- External resource access can change; there is no continuous link monitor.
- The raw guide preview was truncated during Domain 5; new notes complete it transparently.
- The bank has 60 unique questions; five mock forms reuse it. The proposed 300-item bank is unfinished.
- GitHub CI/Pages status is separate from local tests and should be confirmed from the workflow run.

## Warm light-theme update — 6 December 2026

The update passes **7/7 content/scoring tests and 25/25 browser checks** locally. The original 18 browser checks remain, plus seven theme-specific checks:

- Exact supplied color tokens, serif headings, no visible pure-white backgrounds across all routes, and the primary hover color.
- Themed confirmation accessibility and cancellation with Escape.
- Automated WCAG AA checks for active quizzes, choice explanations and flipped flashcards.
- Identical dark-mode computed styles and screenshot pixels with the light stylesheet enabled versus disabled across 12 routes, including all five chapters.
- Consistent layouts without horizontal overflow at 320, 390, 768 and 1440 pixels.
- Mock discard cancellation/acceptance and exactly-once expiry while a confirmation is open.
- The original browser-native confirmation presentation in dark mode.

Warm overview, reading, quiz and confirmation screenshots were visually inspected on desktop; the phone overview was inspected as well. The original `src/styles.css`, handbook, question bank and scoring module are unchanged. The new stylesheet is entirely light-scoped. The one interaction adaptation is a themed native `<dialog>` in light mode, since browser-native `confirm()` cannot use site colors; keyboard cancellation, submit/discard/reset flows and deadline behavior are covered by regression checks.

Small accent text uses the supplied `#A4462B` instead of decorative `#D97757` to meet 4.5:1 on all warm surfaces. Button text uses `#F7F5EF` on `#B65032` (4.61:1). Control outlines use `#6B6860` for non-text contrast; decorative borders use `#D6D0C4`. Automated accessibility checks and Chrome coverage retain the limits described above.

## Shared charcoal/ivory themes and System preference — 6 December 2026

This revision supersedes the earlier requirement to leave the old blue dark mode unchanged. The charcoal dark palette and ivory light palette now share semantic colors, serif headings, spacing and interaction styles. The light-only stylesheet is replaced by `themes.css`; component styles and diagram attributes no longer contain hardcoded color values. Both themes use flat surfaces and no gradients. Highlight.js generates syntax spans at build time; a test verifies that every original code example is unchanged after removing markup.

Local validation passes **11/11 logic/content tests and 29/29 browser checks**. In addition to existing study-flow regressions, this covers:

- Exact provided dark and light tokens, absence of pure-black/white component backgrounds, and no gradients/hardcoded colors in component CSS.
- AA foreground/background contrast for text, semantic code colors, buttons, input boundaries and progress fills; automated WCAG AA scans of every dark route and representative light routes, active quiz feedback, flipped cards and dialogs.
- System as the new-user default, automatic OS appearance changes, explicit overrides, reload persistence and unchanged answers during theme changes.
- Legacy Light/Dark preference migration with retained chapter/card/day/lab progress, results, active mock answers, question position and deadline.
- Correct initial appearance with the main app module blocked, for both OS appearances and stored overrides; the bootstrap precedes all styles and sets canvas color before paint.
- Both themes at 320, 390, 768 and 1440px across all routes, with active quizzes, flipped flashcards and modal controls.
- Visible keyboard focus, reliable Tab wrapping and Escape cancellation, reduced-motion behavior, and exactly-once mock expiry while a confirmation is open.

Desktop and phone dark-mode overview, quiz feedback, architecture diagrams and highlighted-code screenshots were visually inspected. The question bank, flashcard content, labs, plan and scoring rules remain unchanged. Handbook changes are limited to tokenized diagram presentation; text and code examples are preserved.

Limits: automated scans plus Chrome visual/functional coverage are not a full Safari/Firefox or manual screen-reader audit. Disabled/cleared localStorage cannot persist a preference; System still initializes correctly and the existing saving warning remains available. Prior saved Light/Dark values are treated as deliberate legacy preferences because the old format cannot distinguish a default from an explicit choice.

## Full preparation course — 6 December 2026

This expansion preserves the preceding handbook, foundation bank, original 100 cards, progress IDs and theme system. It adds 30 objective lessons, an orientation module, 139 consolidated requirement walkthroughs/mappings, 90 embedded checks, 300 independent exam items, 60 cards and six downloadable runnable labs. Coverage mappings are editorial consolidations, not an official bullet count. Every objective has at least seven new mock questions; all requirements have concrete teaching notes and targeted question mappings.

### Content and offline lab validation

- Root build and **19/19 unit/content tests**: lesson structure and substantive length, 90 unique checks, retained cards, question allocation, disjoint forms/scenario groups, four options/keys/references, all 139 mappings, separate storage recovery, exact objective scoring and ZIP contents.
- Pinned TypeScript lab package: typecheck and **40/40 offline tests**, including all six worked demonstrations and intentional starter TODO failures. The tests block fetch for demonstration runs and exercise real local MCP client/server transport, semantic validation, gates, retries, provenance, independent review and live credential guards.
- Extracted the published ZIP into a separate temporary directory, performed `npm ci`, then repeated its typecheck and all 40 tests successfully. Includes `.env.example`, fixture `.claude` instructions/rules and MCP configuration; excludes dependencies, local environment files and operating-system metadata.
- Editorial and similarity review details: `reference/question-review.md`. All 44,850 pairs were compared for overlapping stem wording. This does not establish psychometric validity or eliminate every possible ambiguity.

### Browser regression checks

The existing **29/29** browser regressions remain in the suite. A separate course suite adds **13 checks** covering lazy downloads, every lesson link, search, separate read/check state, retakes, 139 deep-linked mappings, flags/answer/deadline persistence, perfect-score exact matching, objective results, historical review, exactly-once expiry, bank-load failure/retry, coexisting legacy progress/unfinished attempt, objective multiple-response practice, combined export/reset and missing-lesson recovery.

Both themes are exercised at **320, 390, 768 and 1440px**. The course suite checks overflow on curriculum, reading, coverage, labs and resource pages at all four widths; automated WCAG 2 A/AA and 2.1 AA scans run on those pages at phone and desktop sizes. Existing regressions cover active quizzes, correct/incorrect explanations, flashcards, calculator, System theme, initial flashing prevention, focus trapping and reduced motion. Screenshots are saved to the CI browser-checks artifact. Local Chrome runs report no uncaught application errors or requests to the Anthropic API.

### Publication and limitations

CI repeats fixture tests on **Node.js 22**; local verification uses Node.js 26 and installed Chrome. Live API/Agent SDK examples are typechecked but intentionally not executed; no paid provider calls were made. External mock access claims were rechecked without registering, submitting email, paying or copying banks; the direct Claude Architects track page was unreadable through the extractor, while its index remained accessible. See `SOURCE_NOTES.md`.

Automated accessibility and Chrome layout checks are not a full Safari/Firefox or assistive-technology audit. Neither course completeness nor raw mock scores guarantee certification. Official samples remain linked and clearly distinct from all original mock/check content. No account/backend/cloud synchronization or service-worker offline installation is added.
