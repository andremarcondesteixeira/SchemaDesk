# `src/views/` — functions that describe the page

A **view** is a function that is given the state (or a part of it) and returns the elements that show it.

```
applicationView
├─ navigationPanelView                 the panel on the left
│  ├─ tabListView / tabView            the "Schema" and "Data" tabs
│  └─ tabPanelView                     one per layer:
│     ├─ the "+" buttons
│     └─ folderTreeView                the layer's tree
├─ resizeHandleView                    the bar between the two panels
├─ mainPanelView                       the panel on the right
│  ├─ tabListView / tabView            one tab per open entry, each with a close button
│  └─ tabPanelView                     one per open entry
└─ the announcement region             what is said to assistive technology, not shown
```

**Rules of this folder**

- **A view only describes.** It builds elements and returns them. It does not put them in the page:
  the page rendering service does, by comparing them with what the page already shows.
- **A view remembers nothing.** It has no variable that outlives the call. The same state always gives
  the same elements.
- **A view decides nothing.** When the user does something, the view's event listener dispatches the
  action that asks for it (a click on a tab's close button: `closeEntryTab`), and the update function of
  that name decides what becomes of the state. A view does not work out
  widths, positions in a list, or what can be dropped where: it asks a selector or the domain.
- A view's event listeners are the one place where a view reads the page: the event that arrived, and
  now and then the element it arrived on (the text typed in an input, where the pointer is).
- **A listener says at once what its event means**, with an action. It does not wait for another event
  and it calls no service. When what happened can only be known later, or by remembering something,
  the job is a service's: that is why the name input has no listener for losing the keyboard focus
  (see [name-input-leaving-service.ts](../services/browser-listening/README.md#name-input-leaving-servicets)).
- **A view takes the parts of the state it draws from, and no more.** The resize handle is given the drag
  of the handle and the measured widths, not the whole state. What a view is given is also what tells
  whether it must be built again (see "Parts that are built only when they change" below).
- Everything in this folder returns elements. Code that does not is not a view: helpers about events
  are in `src/dom/`, and whatever is started once and keeps running is in `src/services/`.
- A view function's name ends in `View`. It takes what it draws from, and `dispatchAction` if the user
  can do something in it.
- An element that comes and goes among elements that stay is given an `id`
  (see [src/dom/README.md](../dom/README.md#update-element-in-pagets)).
- **The id of an element is defined in the file of the view that draws it**, next to that view. It is
  exported only when another file refers to the element. The one exception is the ids of the elements
  that an update function asks the keyboard focus for: the state folder needs those, and can't import
  from here, so they are in
  [src/state/focus-request-element-ids.ts](../state/README.md#focus-request-element-idsts).
- **A choice between two things is a named union, not a boolean**: a tab is `'selected'` or
  `'not-selected'` (`TabSelection`), a tab's panel says what the Tab key stops on with
  `TabKeyStopOfTabPanel`. A call then reads without the declaration next to it.

| File | The part of the page it draws |
| --- | --- |
| [`application-view.ts`](#application-viewts) | The whole application. |
| [`navigation-panel-view.ts`](#navigation-panel-viewts) | The left panel: layer tabs, "+" buttons, trees. |
| [`folder-tree-view.ts`](#folder-tree-viewts) | A layer's tree. |
| [`main-panel-view.ts`](#main-panel-viewts) | The right panel: one tab per open entry. |
| [`resize-handle-view.ts`](#resize-handle-viewts) | The handle between the two panels. |
| [`tab-views.ts`](#tab-viewsts) | A tab, a row of tabs, a tab's panel. Shared by the two panels. |
| [`icon-views.ts`](#icon-viewsts) | The icons. |
| `main-panel-view.test.ts` | The one thing of the views that the page as a whole can't show: see below. |

The views are tested through the page they produce: on a simulated page in
`src/start-application.test.ts`, and in a real browser in `tests/`. `main-panel-view.test.ts` is the one
test file of this folder. It checks the wording of a tab's close button for an entry that is saved, which
the prototype can't reach from the page: nothing saves an entry yet.

### Parts that are built only when they change

The views describe the whole page again after every change of the state. Two parts are costly to build
and usually the same as the last time: a layer's panel, with its whole tree, and the main panel. Those
are built with `htmlElementBuiltOnlyWhenInputsChange`
(see [src/dom/README.md](../dom/README.md#elements-built-only-when-their-inputs-change)): the view says
what the part is drawn from, and the part is built only when one of those things is another object than
the last time. The state is never changed in place, so "another object" means "changed".

| The part | It is built again when... |
| --- | --- |
| A layer's panel (`layerTabPanelView`) | the layer's tree state changed, or its tab was selected or left. |
| The main panel (`mainPanelView`) | the tree items of a layer changed: the open entries are in the trees. |

A move of the resize handle builds neither.

---

## `application-view.ts`

`applicationView(state, dispatchAction)` returns the element of the whole application: the navigation
panel, the resize handle and the main panel, side by side, and the announcement region.

It also hands two things to the stylesheet, on the element itself:

- the CSS variable `--panel-minimum-width`, from `MINIMUM_PANEL_WIDTH`. The number is defined
  once, in TypeScript, because the update functions need it; the stylesheet receives it here;
- the class `is-resizing` while the resize handle is dragged, which keeps the resize cursor over the
  whole page.

**The announcement region** is an element that is not shown (`visually-hidden`) and has
`aria-live="polite"`: a screen reader reads out what is put in it. It shows `state.announcement`, the
sentence an update function asked to have said ("Order was cut…", "Order was moved to Sales"). The
element is in the page from the start, empty, because a screen reader only reads out changes in a live
region that was already there. Each announcement is a new element inside it, so that the same sentence
said twice is read out twice.

`applicationWithEmptyPanelsView()` returns the page as it is drawn once, **before the application has a
state**: the two panels with nothing in them, and the handle. The state holds the widths of the panels,
which are only known by measuring them in the page; so the panels are drawn empty, measured, and the
first state is made with what was measured
(see [panel-width-measurement.ts](../services/README.md#panel-width-measurementts)). It is built from
`emptyNavigationPanelView`, `resizeHandleBeforeFirstMeasurementView` and `emptyMainPanelView`, each
defined next to the view of the full part, so that both use the same id and the same classes.

`APPLICATION_ELEMENT_ID` (`app`) is the id of that element. `prototype.html` holds an empty element with
this id, and `src/main.ts` looks for it there when the page loads.

Used by: `startApplication`, for the empty page, and the page rendering service, which calls
`applicationView` after every change of the state.

---

## `navigation-panel-view.ts`

`navigationPanelView(options, dispatchAction)` returns the panel on the left: a row with one tab per
layer, and one panel per layer, holding the layer's "+" buttons and its tree. Only the selected layer's
panel is visible.

`NavigationPanelViewOptions` is what it draws from: `selectedLayer`, `treeByLayer` and
`requestedNavigationPanelWidth`. The state has those three fields under those names, so
`applicationView` passes the state itself.

When the user has resized the panel, the view sets the CSS variable `--navigation-panel-width` on it;
until then the stylesheet's default applies.

`NAVIGATION_PANEL_ID` (`Navigation-Panel`) is the id of the panel's element. The resize handle names it
as the element it resizes, and `src/services/drawn-page.ts` finds the panel by it, for the services
that measure it.

`emptyNavigationPanelView()` is the panel with nothing in it, for the page before the first measurement.

| The user... | Action dispatched |
| --- | --- |
| clicks a layer's tab | `selectLayer` |
| presses an arrow key, Home or End on a layer tab | `selectLayerReachedByNavigationKey` |
| presses a "+" button | `startNamingNewTreeItem` |

A "+" button is drawn from a `LayerAndTreeItemKind` taken from the layer's definition, and passes it on
whole in its action: the compiler then knows that the kind is one the layer can hold.

A "+" button ignores the repeats of a held Enter key: after a name is accepted the focus comes back to
the button, and a key still held would press it again and again.

---

## `folder-tree-view.ts`

`folderTreeView(treeState, layer, dispatchAction)` returns a layer's tree. Both layers are drawn by this
same view.

```
<div class="folder-tree">                    the element around the tree
  <ul role="tree">                           the tree itself
    <li role="treeitem">                     one tree item
      <div class="folder-tree--row">         its row: chevron, icon, name, unsaved dot
      <div class="…refused-drop-explanation">  only while this folder refuses a drop
      <ul role="group">                      for an expanded folder: what it contains, the same way
  <div class="…refused-drop-explanation">    only while the root folder refuses a drop
  <p class="…cut-tree-item-reminder">        only while a tree item is cut
```

While the tree has no tree item, a message is shown in place of the `<ul>`. While a new item is being named,
an input row is shown where the item will be. An expanded folder with nothing in it shows "Empty".

The tree follows the ARIA "tree view" pattern: the roles above, `aria-expanded`, `aria-selected`, and
one tree item only that the Tab key stops on, the others being reached with the arrow keys.

| The user... | Action dispatched |
| --- | --- |
| puts the keyboard focus on a tree item | `makeTreeItemCurrent` |
| clicks a row, or presses Enter or Space on a tree item | `activateTreeItem` |
| presses an arrow key, Home or End on a tree item | `navigateTreeWithKey` |
| clicks the tree where there is no tree item | `clearCurrentAndHighlightedTreeItems` |
| edits the text of the name input | `clearNewTreeItemNameError` |
| presses Enter in the name input | `addTreeItemWithSubmittedName` |
| presses Escape in the name input | `cancelNamingNewTreeItem` |
| leaves the name input by clicking or tabbing elsewhere | `cancelNamingNewTreeItem`, dispatched by the name input leaving service, not by this view |
| starts dragging a row | `startTreeItemDrag` |
| drags over a tree item, or over the tree's empty space | `recordFolderUnderDraggedTreeItem` |
| drags out of the tree | `recordDraggedTreeItemLeftTree` |
| releases the tree item where a drop is allowed | `dropDraggedTreeItemIntoFolder` |
| ends the drag, in any way | `endTreeItemDrag` |
| presses Ctrl+X on a tree item (Cmd+X on a Mac) | `cutTreeItem` |
| presses Ctrl+V on a tree item | `moveCutTreeItemIntoFolder`, into that folder, or into the folder that entry is in |
| presses Ctrl+Shift+V on a tree item | `moveCutTreeItemIntoFolder`, into the root folder |
| presses Escape on a tree item | `cancelCutOfTreeItem` |

**Moving a tree item with the keyboard.** Dragging takes a mouse, so the same move can be made with the
keys that cut and paste in a file explorer. While a tree item is cut, its row is drawn dimmed and in
italics, as in a file explorer, and a line under the tree items names it and recalls the keys. That line is for sighted
users of the keyboard: assistive technology was told the same through the announcement region when the
item was cut, so the line is hidden from it. Every tree item lists the keys in `aria-keyshortcuts`.

Things in this file that are not obvious, each explained where it is written:

- The **row**, not the whole tree item, is what is dragged, and it is also what listens for the end of the
  drag: the browser sends that event to the element that was dragged, even if it has left the page.
- **"dragover" must be answered** with `preventDefault()` where a drop is allowed; that is how the
  browser knows to allow it. It is the one place where the view asks the domain whether a move is
  allowed. The "drop" listener asks nothing: it dispatches, and the update function decides.
- **The root folder's refusal is explained under the tree items**, not above them. Above, the explanation
  would push every row down the moment it appears, the pointer would be over another row, the explanation
  would go away, and the rows would jump back.
- The name input **has no listener for losing the keyboard focus**. Giving up the name when the user
  leaves the input takes waiting for the end of the click, so the name input leaving service does it.
- Keys that confirm a character composed with an **input method editor** (IME) are left alone.
- A listener reads the element its event arrived on through `event.currentTarget`, which is typed
  (see `EventListenersOf` in [src/dom/README.md](../dom/README.md#event-listeners)): there is no cast.

Private views of this file: `folderContentsViews`, `treeItemView`, `treeItemRowView`,
`refusedDropExplanationView`, `cutTreeItemReminderView`, `newTreeItemNameInputView`.

The ids defined in this file:

| Id | The element | Example |
| --- | --- | --- |
| `getFolderTreeId(layer)` (exported: the tests find the tree by it) | The element around a layer's tree. | `Schema-Tree` |
| `getNewTreeItemNameErrorId(layer)` | The message under the name input. | `Schema-Tree-new-tree-item-error` |
| `getNewTreeItemNameInputRowId(layer, treeItemKind)` | The row that holds the name input. The kind is in the id so that pressing another "+" button gives a new row, with an empty input. | `Schema-Tree-new-tree-item-composite-row` |
| `getRefusedDropExplanationId(layer)` | The explanation of a refused drop. | `Schema-Refused-Drop-Explanation` |
| `getCutTreeItemReminderId(layer)` | The line that recalls that a tree item is cut. | `Schema-Cut-Tree-Item-Reminder` |

Each of these functions returns a type that says how the id is written (`` `${Layer}-Tree` ``, for
example), and not `string`: the id of one of these elements can't be given where the id of another is
expected. `getEntryTabWithCloseButtonId` in `main-panel-view.ts` does the same.

The element of a tree item has the tree item's own id (`folder-1`, `entry-3`).

---

## `main-panel-view.ts`

`mainPanelView(treeByLayer, dispatchAction)` returns the panel on the right: a row with one tab per open
entry, and one panel per open entry. While no entry is open it shows a "No entry open." message instead.

It is given the trees and nothing else: the open entries, their order and the selected tab are all
worked out from the trees, by the selector `getOpenEntries`
(see [src/state/README.md](../state/README.md#where-the-tabs-are)).

The panel of an entry will hold the entry's editor. The editors don't exist yet, so each panel shows
a placeholder with the entry's kind and name.

An entry's tab and its close button sit side by side in one `<li>`, which draws the border around both,
so that together they look like one tab. The close button is not inside the tab: a button can't be
inside another one.

**Closing the tab of an entry that was never saved removes the entry** (a rule of the domain:
`isEntryRemovedWhenItsTabCloses`). The close button of such an entry says so before it is pressed: its
tooltip is "Close and remove: it was never saved (Delete)", and its accessible name ends in
"and remove it: it was never saved".

`MAIN_PANEL_ID` (`Main-Panel`) is the id of the panel's element: `src/services/drawn-page.ts` finds the
panel by it, for the services that measure it. The `<li>` of a tab has an id too
(`entry-3-Tab-With-Close-Button`), which nothing outside this file refers to.

`emptyMainPanelView()` is the panel with nothing in it, for the page before the first measurement.

| The user... | Action dispatched |
| --- | --- |
| clicks an entry's tab | `selectEntryTab` |
| presses an arrow key, Home or End on an entry tab | `selectEntryTabReachedByNavigationKey` |
| clicks a tab's close button, or presses Delete or Backspace on the tab | `closeEntryTab` |

---

## `resize-handle-view.ts`

`resizeHandleView(resizeHandleDrag, measuredPanelWidths, dispatchAction)` returns the thin bar with six
dots between the two panels. It is given the two parts of the state it reads, not the state.

It follows the ARIA "window splitter" pattern: a `separator` that can take the focus and has a value.
The value it reports to assistive technology is the share of the width that the navigation panel takes,
in percent, worked out from the measured widths. Those are always known: the panels are measured before
the first state is made.

The view computes no width. It reports where the pointer is, or which key was pressed, and the update
functions work the width out.

`resizeHandleBeforeFirstMeasurementView()` is the bar and its dots with nothing that can be used yet,
for the page before the first measurement.

| The user... | Action dispatched |
| --- | --- |
| presses the handle (mouse, finger or pen) | `startResizeHandleDrag` |
| moves the pointer while pressing | `resizeNavigationPanelToFollowPointer` |
| releases | `endResizeHandleDrag` |
| presses ArrowLeft, ArrowRight, Home or End on the handle | `resizeNavigationPanelWithKey` |

The browser sends a pointer move once per picture it draws at most, so the view dispatches every move
it gets, with no throttling of its own.

---

## `tab-views.ts`

The three views that make up a set of tabs. The navigation panel uses them for the layer tabs and the
main panel for the entry tabs, so both sets look and behave the same. They follow the ARIA "tabs" pattern.

These views know nothing about layers or entries, and dispatch no action themselves: whoever uses them
says what happens, by passing functions.

A tab's panel gets its id from the tab's: `Schema-Tab` shows `Schema-Tab-Content`. The two elements
refer to each other by id (`aria-controls`, `aria-labelledby`), and both are drawn here, so that id
is private to this file.

| Export | What it is |
| --- | --- |
| `TabId` | The id of a tab: a layer tab's (`Schema-Tab`) or an entry tab's (`entry-3-Tab`). |
| `tabView(options, ...children)` | One tab: a `<button role="tab">`. Only the selected tab of a row is a stop for the Tab key; the arrow keys reach the others. A tab that can be closed lists the keys that close it in `aria-keyshortcuts`. |
| `TabViewOptions` | `tabId`, `tabSelection` (`'selected'` or `'not-selected'`), `accessibleName` (optional), and what to do: `onSelected` (a click), `onNavigationKeyPressed` (an arrow key, Home or End), `onCloseKeyPressed` (Delete or Backspace; only for tabs that can be closed). |
| `tabListView(accessibleName, tabListItemViews)` | A row of tabs. The caller builds the `<li>` of each tab, because the two rows put different things in them. |
| `tabPanelView(options, ...children)` | The panel that a tab shows. The panels of all the tabs of a row are in the page; the stylesheet hides those whose tab is not selected. |
| `TabPanelViewOptions` | `tabId` (the same as the tab's), `tabSelection`, and `tabKeyStop`. |
| `TabKeyStopOfTabPanel` | What the Tab key stops on at a panel: `'the-panel-itself'`, for a panel with nothing inside that can take the focus, or `'only-what-the-panel-contains'`. |
| `tabPanelViewBuiltOnlyWhenInputsChange(options, inputsOfChildren, buildChildren)` | The same panel, built only when its options or one of the inputs has changed. For a layer's panel, which holds the whole tree. |

---

## `icon-views.ts`

| Export | What it is |
| --- | --- |
| `IconName` | The names of the icons that exist: one per kind of tree item, plus `chevron`, `unsaved` and `close`. |
| `iconView(iconName, additionalClassName?)` | An icon: a tiny `<svg>` that points at its drawing. Hidden from assistive technology, because what an icon says is always said in words too. |
| `unsavedChangesIndicatorView()` | The dot next to the name of an entry that has unsaved changes. |

The drawings themselves are `<symbol id="icon-<name>">` elements at the top of `prototype.html`,
so each is written once, however many times it is shown. A new icon needs a symbol there and its name
in `IconName`.
