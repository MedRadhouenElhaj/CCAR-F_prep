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
