# tests

The acceptance tests, run by Playwright in Chromium (`npm run test:acceptance`).
Each shows that the user can do something, through the page alone: by what
they see, click and type, and by the roles and names of the elements. They
never use CSS classes, test ids or the application's internals. Each file
starts with a comment that says what it tests.

| File | What it holds |
| --- | --- |
| `box-of.ts` | A helper, not a test: where a part of the page is drawn, with an error that names the part when it is not drawn. |
| `the-application-opens.spec.ts` | The page opens with the navigation panel on the left and the main panel on the right. |
| `the-page-grid.spec.ts` | The three columns fill the window side by side; the navigation panel starts 24rem wide; the resize handle shows no resize cursor before it can be dragged. |
