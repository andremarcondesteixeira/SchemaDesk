# tests

The acceptance tests, run by Playwright in Chromium (`npm run test:acceptance`).
Each shows that the user can do something, through the page alone: by what
they see, click and type, and by the roles and names of the elements. They
never use CSS classes, test ids or the application's internals. Each file
starts with a comment that says what it tests.

The snapshot tests (`toHaveScreenshot`) compare the page with a baseline
image, pixel for pixel, to catch a visual regression. A baseline is changed
only by a task that means to change the look, with
`npx playwright test -g "<test name>" --update-snapshots`, and the new image
is looked at before it is committed.

| File | What it holds |
| --- | --- |
| `box-of.ts` | A helper, not a test: where a part of the page is drawn, with an error that names the part when it is not drawn. |
| `the-application-opens.spec.ts` | The page opens with the navigation panel on the left and the main panel on the right. |
| `the-cascade-layers.spec.ts` | The styles as the browser parsed them: the six layers declared first, every rule in a layer with no `!important`, and every color and length outside `tokens` taken from a token. |
| `the-content-security-policy.spec.ts` | The page breaks no rule of its own policy as it opens, and the policy refuses a style or a script written in the page, and a stylesheet, a script or a font from another site. |
| `the-font.spec.ts` | The text is in Atkinson Hyperlegible, its font is loaded from the page's own server, and the page loads nothing from another site. |
| `the-page-grid.spec.ts` | The three columns fill the window side by side; the navigation panel starts 24rem wide; the resize handle shows no resize cursor before it can be dragged; and the snapshot of the page as it opens. |
| `the-page-grid.spec.ts-snapshots/` | The baseline images of that file's snapshot tests, for Chromium on Windows. |
