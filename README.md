# CCAR-F Study Studio

An independent, responsive study website for **Claude Certified Architect – Foundations**. Built for GitHub Pages with vanilla JavaScript, local progress and no runtime dependencies or API keys.

## Included

- Five-domain handbook adapted from the preceding study guide, with completed reliability notes, tables, code examples and five architecture diagrams.
- 60 original scenario questions with an explanation for every choice; includes single- and multiple-response scoring.
- Five 60-question, 120-minute mock forms with blueprint quotas **16 / 11 / 12 / 12 / 9**. Forms rotate the same bank: **60 unique questions, not 300**. The official exam's four-scenario grouping is not reproduced.
- 100 flashcards (scenario and principle recall), domain filters and known/learning tracking.
- Six worked architecture exercises, a seven-day study plan, cost calculator and quick reference.
- Browser speech narration of each chapter, print styles and a downloadable handbook.
- Local chapter/card/lab/day tracking, recent results, missed-question practice, JSON export and reset.
- Resumable timed mocks: the deadline continues when the tab is closed, with automatic submission after expiry.
- Light/Dark/System preferences, keyboard controls, responsive mobile navigation and accessible form labels.

## Theme preferences and design system

Choose **System**, **Light** or **Dark** in the header. New visitors default to the operating system appearance; System responds immediately when the OS changes. Explicit choices survive reloads. Existing saved Light/Dark choices are recognized without clearing study progress.

`src/themes.css` centralizes the dimmed ivory and warm charcoal palettes in semantic CSS tokens. `src/styles.css` shares typography, spacing, hierarchy and interactions across both appearances. Both use editorial serif headings, system sans-serif body text, flat surfaces and subtle dividers, with no pure black/white paint or gradients. Correct/incorrect quiz states have muted semantic backgrounds and explicit text labels; color is never the only signal. Architecture diagrams, SVG progress rings, code syntax, tables, flashcards, inputs and accessible confirmation dialogs all consume the same tokens.

The theme bootstrap in `src/theme-init.js` is inlined before styles by the build. Its canvas and browser theme colors are generated from `themes.css`, so there is no separate hardcoded JS palette. It resolves the saved preference or OS appearance before first paint, independent of app/data loading. Preference is saved under `ccarf-theme`, with legacy `ccarf-v1.theme` as a migration fallback. Progress remains version 1 and includes the selected preference in JSON exports. Theme preferences update across tabs; study data itself is not synchronized.

Small accent text uses contrast-safe roles: `#A4462B` in light mode and the supplied `#E08A6D` in dark mode. Primary buttons retain `#B65032` / ivory foreground in light mode and `#D97757` / `#141413` foreground in dark mode. Decorative borders use the specified border tokens; control boundaries use the muted text token for non-text contrast. Success, error, warning and information roles include subtle mixed backgrounds. Code highlighting is generated at build time with Highlight.js and adds no runtime download. Code examples use 14px text on desktop and 13px on small screens, without an additional inherited font-size reduction.

The browser suite checks exact palette values, WCAG AA automation, keyboard focus/trapping, reduced motion, theme changes during active practice, migration of results and timed mocks, and initial appearance with the app script blocked. Both themes are exercised at 320/390/768/1440px with screenshots for reading, quizzes, flashcards and dialogs.

## Run locally

Requires Node.js 22+ and Python 3 for the preview command.

```sh
npm ci
npm run build
npm run dev
```

Open http://localhost:4173. The built `dist/` directory can be served by any static host. Open it through HTTP; double-clicking `index.html` does not support fetching the study data. All asset paths are relative, including under the `/CCAR-F_prep/` GitHub Pages path. A network connection is needed to follow external resources, not for core interactions after the page and data have loaded. No service worker or offline installation is included.

## Verify

```sh
npm run build
npm test
# Local macOS: uses installed Google Chrome.
npm run test:browser
# Other systems / CI: install Playwright Chromium, then select CI mode.
npx playwright install --with-deps chromium
CI=1 npm run test:browser
```

The browser suite starts and stops its own static server on port 4176 and writes screenshots and a JSON report to ignored `test-results/`. It checks study flows, scoring, multiple responses, mock resume/expiry, progress persistence, calculator validation, narration controls, mobile layouts, storage failure and automated WCAG checks. Automated accessibility checks do not replace a full assistive-technology audit.

## Publish to GitHub Pages

The included workflow builds, runs unit/browser checks, uploads the site and deploys `dist/` after a successful push to `main`. Pages must be configured with **GitHub Actions** as its build source in repository Settings → Pages. The workflow also runs validation on pull requests. A pushed commit is not by itself proof of a successful Pages deployment; inspect the workflow result and Pages URL.

## Content and source policy

This is unofficial preparation material, not endorsed by Anthropic. Questions and labs are original educational content, not copied official questions or exam dumps. The mock percentage is **not** an official scaled score or a passing-score conversion. The official guide is authoritative for exam content and logistics; the live registration pages govern eligibility and booking.

`reference/original-study-guide.md` preserves the recovered conversation preview. The reader exposed a maximum of 20,000 characters, ending partway through Domain 5. The missing tail was not recoverable through that preview; the website supplies new reliability notes and clearly documents that limitation. Internal citation markers and unavailable embedded widgets were replaced with links and working interactions. Numbered subsections retain the original guide's numbering.

Sources were reviewed on **6 December 2026**. See [SOURCE_NOTES.md](SOURCE_NOTES.md), the site's Resources screen and chapter links. Important clarification retained from current documentation: a skill's `allowed-tools` grants preapproval; it is not a universal prohibition of unlisted tools.

## Data and limitations

Progress lives in this browser's local storage under `ccarf-v1`. There is no account, analytics, backend, cloud synchronization or import/restore UI. JSON export provides a readable backup for your records. Clearing browser data removes progress. Storage-disabled browsers can still study but cannot persist changes. Study progress in simultaneous tabs is not synchronized and can overwrite changes; use one tab for a timed mock.

Narration depends on browser speech support and installed English voices; no downloadable audio files are included. The narration test verifies the control flow, not acoustic quality. Mock timing uses the device clock, so changing that clock affects the deadline. The 300-question expansion, independently authored full mock banks and professionally recorded audio remain future work.

## Structure

- `src/handbook.md`: editable theory source.
- `src/content.js`: question bank, flashcards, labs, plan and resources.
- `src/core.js`: calculator, scoring, mock construction and progress recovery.
- `src/app.js`, `styles.css`, `themes.css`, `theme-init.js`, `index.html`: shared interface, semantic palettes and early preference initialization.
- `scripts/build.mjs`: Markdown compilation and static packaging.
- `tests/`: content, logic and browser verification.
- `.github/workflows/pages.yml`: validation and deployment.
