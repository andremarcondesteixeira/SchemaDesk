# tests

The acceptance tests, run by Playwright in Chromium (`npm run test:acceptance`).
Each shows that the user can do something, through the page alone: by what
they see, click and type, and by the roles and names of the elements. They
never use CSS classes, test ids or the application's internals. Each file
starts with a comment that says what it tests.

Only what the user perceives is tested here. A technical rule of the code, such
as how the stylesheets are organized or which policy the page has, is held by
the compiler or a linter when one can hold it, and otherwise by the review of
the Quality Check: never by an acceptance test.

The snapshot tests (`toHaveScreenshot`) compare the page with a baseline
image, pixel for pixel, to catch a visual regression. A baseline is changed
only by a task that means to change the look, with
`npx playwright test -g "<test name>" --update-snapshots`, and the new image
is looked at before it is committed.

| File | What it holds |
| --- | --- |
| `box-of.ts` | A helper, not a test: where a part of the page is drawn, with an error that names the part when it is not drawn. |
| `the-application-opens.spec.ts` | The page opens with the navigation panel on the left and the main panel on the right. |
| `the-font.spec.ts` | The text is in Atkinson Hyperlegible, and the face it is drawn in is that font's, not the fallback's. |
| `the-page-grid.spec.ts` | The three columns fill the window side by side; the navigation panel starts 24rem wide; the resize handle shows no resize cursor before it can be dragged; and the snapshot of the page as it opens. |
| `the-page-grid.spec.ts-snapshots/` | The baseline images of that file's snapshot tests, for Chromium on Windows. |
| `the-layer-tabs.spec.ts` | The layer tabs: Schema is selected at start and its panel is shown; a click on a tab selects it and shows its panel in place of the other; the arrow keys, Home and End select the tab they lead to, with the focus; the Tab key stops on the selected tab only; a key pressed with Alt, Ctrl, Meta or Shift changes nothing; and the snapshots of the navigation panel with Data selected by a click and by the keys. |
| `the-layer-tabs.spec.ts-snapshots/` | The baseline images of that file's snapshot tests, for Chromium on Windows. |
| `the-trees-at-start.spec.ts` | The trees at start: each layer's panel says that its tree has nothing yet; and the snapshot of the navigation panel with the empty Schema tree. |
| `the-trees-at-start.spec.ts-snapshots/` | The baseline images of that file's snapshot tests, for Chromium on Windows. |
| `unexpected-errors.spec.ts` | An unexpected error: an error and a rejection that nothing catches each show the banner above the panels, once, and the application keeps working; closing the banner removes it and gives the focus back to what had it; and the snapshot of the page with the banner. |
| `unexpected-errors.spec.ts-snapshots/` | The baseline images of that file's snapshot tests, for Chromium on Windows. |
