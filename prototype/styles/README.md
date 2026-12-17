# `styles/` — the stylesheets

Plain CSS, one file per part of the page. `prototype.html` loads them in the order of this table.

| File | What it styles | Drawn by |
| --- | --- | --- |
| [`tokens.css`](#tokenscss) | Nothing by itself: the sizes, colors and spacings that the other files share. | |
| [`base.css`](#basecss) | The page, the application's layout, buttons, the "+" buttons, icons. | `src/views/application-view.ts`, `navigation-panel-view.ts`, `icon-views.ts` |
| [`tab-panel.css`](#tab-panelcss) | The two panels, their rows of tabs, and what the tabs show. | `src/views/tab-views.ts`, `navigation-panel-view.ts`, `main-panel-view.ts` |
| [`resize-handle.css`](#resize-handlecss) | The handle between the two panels. | `src/views/resize-handle-view.ts` |
| [`folder-tree.css`](#folder-treecss) | The trees. | `src/views/folder-tree-view.ts` |

**Rules of this folder**

- **What the stylesheet decides, and what the state decides.** The state says what is selected, open,
  dragged, refused. The stylesheet says what that looks like, and how the page is laid out: every size
  on screen is its decision. TypeScript never sets a size, with one exception: the width the user gave
  the navigation panel, which reaches the stylesheet as a CSS variable.
- **State is styled through ARIA attributes where one exists**, not through an extra class:
  `[aria-selected="true"]`, `[aria-expanded="true"]`, `[role="tab"]`. What assistive technology is told
  and what is shown can then never differ.
- **Shared values are variables** of `tokens.css`. A value used in one file only is a variable of that
  file's block (`--chevron-width` in `.folder-tree`), or written where it is used.
- In the three files about one part of the page, every rule is nested under the class of its block
  (`.tab-panel`, `.resize-handle`, `.folder-tree`), so a file's rules can't reach another part of the page.

**How classes are named**

| Form | Meaning | Example |
| --- | --- | --- |
| `block` | A part of the page that stands on its own. | `tab-panel`, `folder-tree`, `resize-handle` |
| `block--part` | A part inside a block. | `folder-tree--row`, `tab-panel--close-button` |
| `block_variant` | A variant of a block or of a part. | `tab-panel_navigation`, `tab-panel--tab-content_selected` |
| `is-something` | A passing state set by a view. | `is-resizing` |

---

## `tokens.css`

Variables on `:root`, grouped: text (`--font-color-default`, `--font-color-muted`, `--font-color-error`,
`--font-family-default`), borders (`--border-width`, `--border-default`, `--border-radius-default`,
`--border-radius-inner`, `--border-color-active`), backgrounds (`--background-color-active` for what is
selected, `--background-color-hover`), icons (`--icon-size`), spacing (`--space-extra-small`,
`--space-small`), and layout (`--navigation-panel-width`: the navigation panel's width until the user
resizes it).

Two variables are **set from TypeScript**, on elements:

| Variable | Set by | From |
| --- | --- | --- |
| `--panel-minimum-width` | `application-view.ts`, on the application's element | `MINIMUM_PANEL_WIDTH_IN_PIXELS`: the update functions need the same number, so it is defined once, in TypeScript. |
| `--navigation-panel-width` | `navigation-panel-view.ts`, on the navigation panel | The width the user asked for, once they have resized the panel. It overrides the default of `tokens.css`. |

---

## `base.css`

- The page fills the window and does not scroll as a whole: each panel scrolls what it holds.
- `.application`: the element the page is drawn into. A row: navigation panel, resize handle, main panel.
- `button`: how every button looks. Tabs are buttons too, and adjust it in `tab-panel.css`.
- `.add-tree-item-buttons`: the row of "+" buttons of a layer.
- `.icon`: the size and the stroke of every icon; the drawings are the `<symbol>`s of `prototype.html`.
- `.unsaved-changes-indicator`: the dot of an entry with unsaved changes.

---

## `tab-panel.css`

`.tab-panel` is a panel with a row of tabs on top and the selected tab's content under it. The page has
two: `.tab-panel_navigation` and `.tab-panel_main`.

- **The widths of the two panels are decided here.** The navigation panel has a set width
  (`--navigation-panel-width`), gives way when the window is too narrow, but never goes below
  `--panel-minimum-width`. The main panel takes the rest, and never less than the minimum.
- In the navigation panel, the tabs share the full width of the row.
- In the main panel, tabs that don't fit in a row go on the next row; the rows take at most 40% of the
  panel's height and scroll beyond that. `.tab-panel--tab-with-close-button` holds an entry's tab and
  its close button, and draws the border around both.
- `.tab-panel--tab-content` is hidden unless it is `_selected`. The selected one fills the rest of the
  panel and scrolls when its content is taller.

---

## `resize-handle.css`

`.resize-handle` is the bar with the dots. It is slim, with an invisible area on both sides that makes
it easier to grab. While it is dragged, the application's element has the class `is-resizing`, which
keeps the resize cursor over the whole page and keeps text from being selected.

---

## `folder-tree.css`

`.folder-tree` fills the panel under the "+" buttons, and scrolls on its own when the tree is long.

- **Indentation.** What a folder contains is a list inside the folder's tree item; the inner list's padding
  (`--nesting-indent-width`) shifts each level. Every row keeps room for a chevron
  (`--chevron-slot-width`) whether it has one or not, so the icons of folders and entries line up. The
  two widths are chosen so that an item's icon starts where the name of the folder it is in starts.
- **States, from ARIA attributes:** the highlighted row (`aria-selected="true"`), the turned chevron of
  an open folder (`aria-expanded="true"`), and the focus ring, drawn on the row of the focused tree item.
- **Dragging:** `.folder-tree--drop-target` outlines where the dragged tree item would go, and
  `.folder-tree--drop-refused` outlines in red what refuses it. Both can be on a folder's item or on
  the tree itself, for the root folder.
- **Messages:** `.folder-tree--empty-tree-message` (no tree item yet), `.folder-tree--empty-folder-message`
  ("Empty") and `.folder-tree--error-message` (a refused name, or a refused drop). The explanation of
  a refused drop also has the class `.folder-tree--refused-drop-explanation`, which has no rule here:
  it is what the tests find it by.
- `.folder-tree--name-input`: the input where a new tree item is named, in a row that looks like an item's.
