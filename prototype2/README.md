# SchemaDesk, prototype 2

A prototype of SchemaDesk in React and TypeScript, with vanilla CSS (cascade
layers, Grid and Flexbox). What it must do is in
[`SPECIFICATION.md`](SPECIFICATION.md). How it is built, test first, is in the
skill
[`ai-agents-development-methodology`](../.agents/skills/ai-agents-development-methodology/SKILL.md),
and the work, one task at a time, is on the board in [`tasks/`](tasks/README.md).

## Running it

Run these in this folder, after `npm install`. If Vitest says it cannot find
its runner, enter the folder from the root of the repository
(`cd <repository> && cd prototype2`) and try again.

| Command | What it does |
| --- | --- |
| `npm start` | Starts the dev server at http://127.0.0.1:4174 and opens the page. The page must be served: opened from disk, it does not run. |
| `npm test` | Everything, in order: the type check, the linters, the unit and integration tests with coverage, then the acceptance tests. This is what must pass before a commit. |
| `npm run check` | The type check and the two linters: oxlint for the TypeScript, stylelint for the stylesheets. |
| `npm run typecheck` | The type check alone (`tsc --noEmit`). |
| `npm run lint` | The linter of the TypeScript alone (oxlint). |
| `npm run lint:styles` | The linter of the stylesheets alone (stylelint). |
| `npm run test:unit` | The unit and integration tests (Vitest), with coverage. It fails below 100 % on any file of `src/`. |
| `npm run test:watch` | The same tests, run again on each change. |
| `npm run test:acceptance` | The acceptance tests (Playwright), in Chromium. It starts the dev server, or uses the one `npm start` runs. |
| `npm run build` | The check, then a build of the page into `dist/`. |

The first time, Playwright needs its browser: `npx playwright install chromium`.

## The codes in comments and file names

| Code | What it is | Where it is defined |
| --- | --- | --- |
| `G-1`, `T-4`, `A-3`, `D-12`, `S-CSS-2`, `Q-7`, `OQ-4` | A requirement or an open question of the specification. The letters are its section: G for the GUI, T for technology, A for architecture, D for the core and its rules, S for styles, Q for quality, OQ for open questions. | [`SPECIFICATION.md`](SPECIFICATION.md) |
| `T01`, `T03.02`, `QC04.01` | A task: a feature or a change, and the cycle of tests that builds it. | [`tasks/`](tasks/README.md), one file per task |

## What is where

| Path | What it holds |
| --- | --- |
| [`src/`](src/README.md) | The application, with its unit and integration tests next to the code they test. |
| [`styles/`](styles/README.md) | The stylesheets, in cascade layers. |
| [`tests/`](tests/README.md) | The acceptance tests, which drive the page in a real browser. |
| [`tasks/`](tasks/README.md) | The task board. |
| `SPECIFICATION.md` | What the prototype must do. |
| `index.html` | The page. It holds the Content-Security-Policy, links the stylesheets and loads `src/main.tsx`. |
| `package.json` | The npm scripts above, and the packages. React, React DOM and the font's package (`@fontsource/atkinson-hyperlegible`) are the only packages the page uses. |
| `tsconfig.json` | The TypeScript options: strict, plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. |
| `vite.config.ts` | The dev server, the build, and Vitest with its 100 % coverage threshold. It also exports the URL of the dev server, for Playwright. |
| `vitest.setup.ts` | What runs around every Vitest test: removing what a test rendered. |
| `playwright.config.ts` | Playwright: the browser, the window size, the dev server it starts, and snapshot comparisons that allow no pixel to differ. |
| `oxlint.config.ts` | The rules of the TypeScript linter, among them the import rules between the architectural layers (A-1 to A-5): one override for `src/core/`, one for `src/storage/` and one for `src/gui/`, built from the patterns they share; and the purity of the functional core, as far as oxlint sees it (A-7): in `src/core/`, but for the shell of each tree, the repositories and the tests, no import of a shell or a repository, no `async`, no `await`, and no `throw` of a literal or of a built-in error. |
| `stylelint.config.ts` | The linter of the stylesheets: no `!important` (S-CSS-3), and no length or color written outside `styles/tokens.css` (S-CSS-4). |
| `.gitignore` | What npm, the build and the test runs write, which is not committed. |
