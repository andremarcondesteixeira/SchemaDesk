# `tests/` — the end-to-end tests

These tests use the real page in a real browser (Chromium, driven by Playwright), the way a user does:
they click, type, press keys and drag, and then look at what the page shows.

They are the slowest tests of the project (about a minute for all of them), so they only test what
needs a real browser: **layout, real dragging, real keys and keyboard focus, scrolling, and what the page
looks like.**
The rules of the application are tested without a browser, in `src/` (see "Tests" in the
[main README](../README.md#tests)).

```
npm run test:e2e                  # all of them
npx playwright test tests/layout.spec.ts          # one file
npx playwright test -g "a held Tab key"           # the tests whose name contains this
npm run test:update-snapshots     # replace the reference screenshots by what the page looks like now
```

Playwright starts the Vite dev server by itself, or uses the one that `npm start` already started
(`playwright.config.ts`).

**Rules of this folder**

- **Nothing here imports from `src/`.** The tests look at the page from the outside. The few facts
  about the application that they need (which kinds each layer offers, the messages) are written again
  in `application-page.ts`; if the application changes them by mistake, a test fails.
- **Elements are found the way a user or a screen reader finds them**: by role and by accessible name
  (`getByRole('tab', { name: 'Schema' })`). A test then also checks that the page is accessible, and
  does not break when the markup changes. A CSS class is used only where the page offers nothing else.
- Every spec file takes `test` and `expect` from `application-page.ts`, not from Playwright: that `test`
  opens the page before each test, and fails the test if the page reported an error. A refusal by the
  page's Content-Security-Policy is such an error, so every test also checks that the page loads nothing
  the policy forbids.
- **A test never asserts that something exists with `!`.** What may be missing is asked for through a
  function that throws and says what was missing (`getBoundingBoxOf`, `getViewportSizeOf`).
- A test that is about what the page looks like is named `visual: …` and compares a screenshot.

| File | What it tests |
| --- | --- |
| [`application-page.ts`](#application-pagets) | The application's page, as the tests see it: what the spec files share. |
| `layout.spec.ts` | The page as a whole: the two panels side by side, what scrolls, tabs that wrap, the font. |
| `layer-tabs.spec.ts` | The "Schema" and "Data" tabs: selecting with the mouse and the keyboard, what each shows. |
| `folder-tree.spec.ts` | The trees: adding and naming tree items, order, indentation, selection, the keyboard. Most of it runs once per layer. |
| `drag-and-drop.spec.ts` | Dragging tree items between folders with a real mouse: where an item can go, folders that expand under it, refused drops. |
| `moving-with-keyboard.spec.ts` | The same move with the keyboard alone: Control+X, Control+V, Control+Shift+V, Escape, the line that recalls the keys, what is announced. |
| `entry-tabs.spec.ts` | The tabs of the open entries: opening, selecting, closing, and the tree following the selected tab. |
| `resize-handle.spec.ts` | The handle between the panels: dragging, keys, limits, and what it reports to assistive technology. |
| `forced-colors.spec.ts` | The page in a forced-colors mode (Windows high contrast): what is selected can still be told from the rest. |
| `*.spec.ts-snapshots/` | The reference screenshots of each spec file. |

---

## `application-page.ts`

### The `test` function

`test` is Playwright's own, with one addition that applies to every test without the test asking:

- **before the test**, the prototype is opened, and its web font has finished loading (a screenshot
  taken while a fallback font is shown would differ);
- **after the test**, the test fails if the page threw an error that nothing caught, or logged an error
  to the console. A test could otherwise pass on a page that is partly broken.

### Facts about the application

| Export | What it is |
| --- | --- |
| `APPLICATION_URL` | The address of the page under test. |
| `Layer` | `'Schema' \| 'Data'`. |
| `TREE_ITEM_KIND_LABELS_BY_LAYER` | The labels of the kinds that each layer's "+" buttons offer, in the order of the buttons. |
| `AN_ENTRY_KIND_LABEL_BY_LAYER` | For each layer, the label of one kind of entry (not a folder), for the tests that need an entry and don't mind which. |
| `EMPTY_TREE_MESSAGE_BY_LAYER` | The message each layer shows while its tree has no tree item. |

### Finding the parts of the page

Each of these returns a Playwright `Locator`: a way to find an element, which is looked up again every
time it is used.

| Function | What it finds |
| --- | --- |
| `navigationPanel(page)`, `mainPanel(page)` | The two panels. |
| `resizeHandle(page)` | The handle between them. |
| `layerTab(page, layer)` | A layer's tab. |
| `layerTabPanel(page, layer)` | What a layer's tab shows, even while it is hidden. |
| `addTreeItemButton(page, layer, kindLabel)` | A "+" button: `addTreeItemButton(page, 'Schema', 'Composite')`. |
| `layerTree(page, layer)` | A layer's tree (the element with the role `tree`). It only exists while the tree has something to show. |
| `folderTreeElement(page, layer)` | The element around a layer's tree. Always there; it also covers the empty space under the tree items, and the messages. |
| `treeItems(page, layer)` | Every tree item of a layer's tree. |
| `treeItem(page, layer, name, kindLabel)` | The tree item with this name and kind. |
| `rowOfTreeItem(treeItemLocator)` | The row of a tree item: what tests click and drag. (The item's own element also contains what is inside an expanded folder.) |
| `newTreeItemNameInput(page, layer)` | The input where a new tree item is named. |
| `newTreeItemNameError(page, layer)` | The message that says what is wrong with the name. |
| `entryTabs(page)` | The tabs of the open entries. |
| `entryTab(page, name, kindLabel)` | The tab of the open entry with this name and kind. |
| `accessibleTreeItemNamePattern(name, kindLabel)` | A pattern that matches a tree item's accessible name, unsaved or not: `Order, Composite` and `Order, Composite, unsaved`. |

### Doing what a user does

| Function | What it does |
| --- | --- |
| `selectLayer(page, layer)` | Clicks a layer's tab. |
| `addTreeItem(page, layer, kindLabel, name)` | Adds a tree item: the layer's tab, the "+" button, the name, Enter. The item goes where the tree's current item says: directly in the root folder in a test that focused nothing. |
| `getAccessibleNamesOfTreeItems(page, layer)` | The accessible names of a tree's tree items, from top to bottom. |
| `getBoundingBoxOf(locator)` | Where an element is on screen, and how large. Throws, naming the element, when it is not shown. |
| `getWidthOf(locator)` | The width of an element on screen, in pixels. |
| `getViewportSizeOf(page)` | The size of the browser's window, as far as the page is concerned. |
| `dragResizeHandleBy(page, distanceInPixels)` | Drags the resize handle from its center, to the right when positive, and lets go. |

Helpers that only one spec file needs are at the top of that file (for example, the ones that drag
step by step in `drag-and-drop.spec.ts`).

---

## Screenshots

A `visual:` test compares the page, or a part of it, with a reference picture kept in the
`*.spec.ts-snapshots/` folder next to the spec file.

- The comparison is strict: no pixel may be elsewhere, and a color may differ by very little.
  `playwright.config.ts` explains the numbers.
- **A screenshot that differs is a failure to look at, not to wave through.** Playwright writes the
  expected picture, the actual one and their difference to `test-results/`. If the change was meant,
  run `npm run test:update-snapshots` and commit the new pictures; if it was not, something moved
  that should not have.
- The reference pictures exist for Chromium on Windows only (the file names say so). On another
  system they would have to be made again: see [TODO.md](../TODO.md). The font is not a reason for a
  difference: its files are part of the project, and are served with the page.

## Real drags

Playwright's `dragTo` does a whole drag in one go. Tests that need to look at the page in the middle
of a drag (the outline of the drop target, a folder expanding under the tree item) do it step by step, with
the helpers at the top of `drag-and-drop.spec.ts`: press the mouse on a row, move it onto another
element in small steps, look, release. A drag needs real movement: a pointer that jumps straight to
its destination does not start one.

The pointer is moved onto the **middle** of the destination, twice. The browser sends "dragover" to an
element only from the second move over that same element (the first one sends "dragenter"), and a row
is made of several elements: two moves that land on two of them would send no "dragover" at all.
