# `src/state/updates/` — the functions that compute the next state

`updateApplicationState` (one folder up) has one line per action. Each line calls a function of this
folder, which does the work. There is one file per part of the page.

**A function that carries out an action has the action's name**: the action `closeEntryTab` asks, the
function `closeEntryTab` does it. So the tables below don't say which action each function is for.
When and by whom each action is dispatched is in [../README.md](../README.md#every-action).

**Rules of this folder**

- Every exported function takes the current state first, and returns the next state.
- Every function is pure. It never changes the state it is given, never touches the page, never starts
  a timer. What needs the page is asked for through the state (`requestFocusOnElement`) or is done by a
  state-following service (`src/services/state-following/`).
- A function that has nothing to change returns the very same state object.
- A function is named after what it does to the state, as an order: `closeEntryTab`, `startTreeItemDrag`.
  The action that asks for it has the same name.
- **No business rule is written here.** These functions decide how the page behaves: what is selected,
  highlighted, open, focused. A rule that would still hold with a completely different interface (is this
  name allowed? what is a new tree item like? can this item go there? what happens to what was not saved?)
  is asked of `src/domain/`, which is the only place where it is written.
- **What a sighted user sees happen is also said to assistive technology** (`announce`): a tree item was
  added, was moved, could not be moved, or went away with its tab.

| File | The part of the page it is about |
| --- | --- |
| [`layer-tab-updates.ts`](#layer-tab-updatests) | The "Schema" and "Data" tabs of the navigation panel. |
| [`new-tree-item-naming-updates.ts`](#new-tree-item-naming-updatests) | Adding a tree item to a tree: the "+" buttons and the name input. |
| [`tree-item-updates.ts`](#tree-item-updatests) | The tree items of a tree: focus, activation, the arrow keys. |
| [`tree-item-cut-and-move-updates.ts`](#tree-item-cut-and-move-updatests) | Moving a tree item to another folder with the keyboard. |
| [`tree-item-drag-updates.ts`](#tree-item-drag-updatests) | Moving a tree item to another folder by dragging it. |
| [`entry-tab-updates.ts`](#entry-tab-updatests) | The tabs of the open entries, in the main panel. |
| [`panel-resize-updates.ts`](#panel-resize-updatests) | The width of the two panels, and the resize handle. |
| [`tree-state-changes.ts`](#what-several-of-these-files-share) | Shared: changing the state of one layer's tree. |
| [`focus-requests.ts`](#what-several-of-these-files-share) | Shared: asking for the keyboard focus. |
| [`announcements.ts`](#what-several-of-these-files-share) | Shared: saying something to assistive technology. |
| [`tree-item-moves.ts`](#what-several-of-these-files-share) | Shared by the two ways of moving a tree item: the move itself, and showing where the item went. |

All of them are tested together, action by action, in `../update-application-state.test.ts`.

---

## `layer-tab-updates.ts`

| Function | What it does |
| --- | --- |
| `selectLayer(state, layer)` | The layer's tab becomes the selected one: its "+" buttons and its tree are the ones on screen. |
| `selectLayerReachedByNavigationKey(state, direction)` | Selects the layer that an arrow key, Home or End leads to, and asks for the focus on its tab. The row wraps around at both ends. |

(The row of entry tabs is navigated in the same way, in `entry-tab-updates.ts`. The two are written out
separately on purpose: they are two rows of two different things, and each is free to change.)

---

## `new-tree-item-naming-updates.ts`

The steps of adding a tree item: a "+" button is pressed, a name is typed, then Enter or Escape.

| Function | What it does |
| --- | --- |
| `startNamingNewTreeItem(state, { layer, treeItemKind })` | An input row appears in the tree, and the focus goes into it. Where the tree item will go is decided now, from the tree's current item: into it if it is a folder, next to it if it is an entry, directly into the root folder if there is none. That folder is expanded. The kind is one that the layer has: the types allow no other. |
| `clearNewTreeItemNameError(state, layer)` | The error under the input goes away: it was about a name that is no longer the one typed. |
| `addTreeItemWithSubmittedName(state, layer, typedName)` | Asks the domain to make a name of the text as typed (`parseNameOfNewTreeItem`). If it is refused, the reason is shown and the input stays. Otherwise the tree item that the domain creates is added to the tree, the focus goes back to the "+" button, the addition is announced, and a new entry is opened in a tab. A new folder opens no tab. |
| `cancelNamingNewTreeItem(state, layer, keyboardFocus)` | The input row goes away and nothing is created. After Escape the focus returns to the "+" button; after a click or a Tab elsewhere it stays where the user put it. |

---

## `tree-item-updates.ts`

Two words to keep apart: the **current** tree item is where the keyboard is in the tree, and the arrow keys
move it; the **highlighted** item has the darker background, and only activating an item or selecting
a tab changes it.

| Function | What it does |
| --- | --- |
| `makeTreeItemCurrent(state, layer, treeItemId)` | Records that the keyboard focus is on this tree item. This is how the state learns of a focus change it did not ask for (a click, the Tab key). |
| `activateTreeItem(state, layer, treeItemId)` | The tree item becomes highlighted and current. A folder is expanded or collapsed. An entry is shown in the main panel: its tab is selected, and opened first if it has none. |
| `navigateTreeWithKey(state, layer, fromTreeItemId, direction)` | Moves the current tree item up, down, to the first or the last visible item; expands a folder or goes into it; collapses a folder or goes out to the folder around. It never highlights anything and never opens a tab. |
| `clearCurrentAndHighlightedTreeItems(state, layer)` | The tree has no current and no highlighted tree item any more, so the next new item is created directly in the root folder. |

---

## `tree-item-cut-and-move-updates.ts`

The keyboard's way of doing what a drag does with the mouse: Control+X cuts the tree item the keyboard is
on, and Control+V moves it to where the keyboard is then. Each step is announced, since nothing but the
look of the cut tree item tells a sighted user what is going on either.

| Function | What it does |
| --- | --- |
| `cutTreeItem(state, layer, treeItemId)` | Marks the tree item as the one that the next move will move. A tree has one cut item at most. |
| `moveCutTreeItemIntoFolder(state, layer, destinationFolderId)` | Asks for the cut tree item to be moved into the folder, as a drop does (`moveTreeItemIntoFolderAndShowIt`). It does not check first: when the domain refuses the move, the refusal says why, and the item stays cut, so that another folder can be tried. A folder that has an item of that name explains it under its row, exactly as for a refused drop; the two other reasons are only announced. |
| `cancelCutOfTreeItem(state, layer)` | The tree item is no longer cut, and stays where it is. |

---

## `tree-item-drag-updates.ts`

The life of a drag, in order:

| Function | What it does |
| --- | --- |
| `startTreeItemDrag(state, layer, draggedTreeItemId)` | Remembers which tree item is being dragged. An explanation left by an earlier drag goes away. |
| `recordFolderUnderDraggedTreeItem(state, layer, destinationFolderId)` | Records the folder that a drop would go into now. If that folder already has a tree item with the dragged item's name, the refusal is explained at once. |
| `expandFolderUnderDraggedTreeItem(state, layer, folderId)` | Expands the collapsed folder the tree item has been resting on, if the pointer is still on it. |
| `recordDraggedTreeItemLeftTree(state, layer)` | Records that the pointer left the tree. |
| `dropDraggedTreeItemIntoFolder(state, layer, destinationFolderId)` | Asks for the tree item to be moved (`moveTreeItemIntoFolderAndShowIt`): the destination folder is expanded, the item is made current and gets the focus, and the drag is over. A drop where the item can't go changes nothing. Neither the view nor this function checks first: the domain applies its rules when it is asked to move the item. |
| `endTreeItemDrag(state, layer, placeWhereDragEnded)` | Ends the drag, however it ended. An explanation stays on screen if the tree item was released inside the tree, and goes away if it was released outside. |

### When the explanation of a refused drop goes away

When a folder refuses a tree item because it already has one of that name, the tree says so under the
folder: `"Order" already exists in this folder.` The sentence is still there after the drag is over,
because that is when the user reads it. So the end of the drag does not take it away, and something
else must: otherwise it would stay for good, under a folder the user is no longer concerned with, and
could end up false (the entry that was in the way is removed when its tab is closed, if it was never saved).

**The rule: the explanation stays until the user does something else than dragging.**

| Function | Called | What it does |
| --- | --- | --- |
| `removeExplanationOfRefusedDropWhenUserDoesSomethingElse(state, action)` | by `updateApplicationState`, for every action, before the action is handled | Removes the explanation from both trees if the action is the user doing something else. Otherwise returns the state as it is. |

What each action is to the explanation is said in one table of the file,
`WHAT_EACH_ACTION_IS_TO_A_REFUSED_DROP`, which gives every action one of three answers:

| Answer | The actions that have it | What it means for the explanation |
| --- | --- | --- |
| `'step-of-dragging-a-tree-item'` | The six actions of the table above. | It is left alone here. The user is not doing something else: they are dragging, and the functions of the table above decide what happens to the explanation at each step. |
| `'arrives-without-the-user-doing-anything-new'` | `recordMeasuredPanelWidths`, `cancelNamingNewTreeItem` | It is left alone. These have nothing to do with dragging, but a service can dispatch either right after a drop was refused, and the explanation would be gone before the user has read it. The panels are measured whenever the browser gives them another size. And a name being typed is given up when the drag that took the focus away from its input is over. |
| `'the-user-doing-something-else'` | Every other action. | It is removed. |

**Every action is in that table, and the compiler sees to it.** The table is typed by the types of all the
actions, so an action added to `actions.ts` is a compile error there until someone has decided which of the
three it is. A step of the drag can't be forgotten and counted as "the user doing something else".

It is one function called for every action, and not a line in each update function, so that a new update
function can't forget it.

---

## `entry-tab-updates.ts`

| Function | What it does |
| --- | --- |
The tabs are not stored beside the trees: an open entry carries its tab, in its tree (see
[../README.md](../README.md#where-the-tabs-are)). These functions change the trees, with the functions
of `src/domain/entry-tabs.ts`.

| Function | What it does |
| --- | --- |
| `selectEntryTab(state, entryId)` | Selects the tab of an entry that is open: what a click on the tab asks for. |
| `showEntryInSelectedTab(state, layer, entryId)` | Selects the entry's tab, opening one first if the entry has none: **this is how an entry gets opened**, so the files about the tree items call it too. The tree that has the entry highlights it and expands the folders around it; the other tree highlights nothing. It carries out no action of its own. |
| `selectEntryTabReachedByNavigationKey(state, fromEntryId, direction)` | Selects the tab that an arrow key, Home or End leads to, and asks for the focus on it. The row wraps around at both ends. |
| `closeEntryTab(state, closedEntryId)` | Closes the tab without saving: what was not saved in the entry is thrown away, as the domain's `discardUnsavedChangesOfEntry` says (an entry that was never saved is removed from its tree, and that is announced: the domain reports what became of the entry, so nothing here looks in the tree to find out). If the closed tab was the selected one, its neighbor is selected. The focus goes to the selected tab, or to the "no entry open" message when no tab is left. |

---

## `panel-resize-updates.ts`

Two widths are kept apart: the width the user **requested**, and the widths **measured** on the page.
The stylesheet lays the panels out from the requested width, and may make the navigation panel narrower
when the window is too narrow; the panel width measuring services report the result.

| Export | What it is or does |
| --- | --- |
| `MINIMUM_PANEL_WIDTH` | Neither panel can be narrower than this (160 pixels, a `PixelWidth`). The stylesheet is given the same number by the application view. |
| `NAVIGATION_PANEL_WIDTH_KEY_STEP` | How much one press of an arrow key changes the width (16 pixels, a `PixelWidth`). |
| `getWidestAllowedNavigationPanelWidth(measuredPanelWidths)` | The widest that the navigation panel can be made: the width at which the main panel is at its minimum. The resize handle view uses it too, for what it tells assistive technology. |
| `recordMeasuredPanelWidths(state, measuredPanelWidths)` | Records the widths read from the page. The very same state when they are the widths it already has. |
| `startResizeHandleDrag(state, pointerX)` | Remembers where the pointer is and how wide the navigation panel is. |
| `resizeNavigationPanelToFollowPointer(state, pointerX)` | Requests the width the panel had at the start of the drag, plus the distance dragged. |
| `endResizeHandleDrag(state)` | Ends the drag. The panel keeps its width. |
| `resizeNavigationPanelWithKey(state, widthChange)` | One step narrower or wider than the width the panel really has, or as narrow or as wide as it can be. |

Every requested width is kept within the limits: the navigation panel is never narrower than the
minimum, and never so wide that the main panel would be narrower than the minimum. A request for the
width that is already requested changes nothing: the very same state is returned, and the page is not
drawn again. (A pointer that moves up and down along the handle asks for the same width many times a second.)

Every width here is a `PixelWidth` from start to end: the arithmetic is done by the functions of
`../pixels.ts`, so no width is a plain `number` on the way.

---

## What several of these files share

Four things are done by several files of this folder. Each is in a file of its own, named after the one
thing it does, because each changes for a reason of its own: there is no file of "common" functions,
which would change whenever any of them does. None of these functions carries out an action by itself.

| File | Function | What it returns |
| --- | --- | --- |
| `tree-state-changes.ts` | `changeTreeState(state, layer, changedProperties)` | The state, with some properties of one layer's tree replaced. The rest is untouched. |
| `focus-requests.ts` | `requestFocusOnElement(state, elementId)` | The state, asking for the keyboard focus on the element with this id. The keyboard focus service moves it after the page is drawn. |
| `announcements.ts` | `announce(state, text)` | The state, with a sentence for assistive technology to read out, numbered one more than the last one. The application view puts it in a part of the page that screen readers read whenever it changes. |
| `tree-item-moves.ts` | `moveTreeItemIntoFolderAndShowIt(state, layer, movedTreeItemId, destinationFolderId)` | A `TreeItemMoveIntoFolderResult`. `{ outcome: 'moved', stateAfterMove }` when the domain moved the item: the folder is expanded, the item is the current one and gets the focus, no drag and no cut is left, and the move is announced. `{ outcome: 'refused', reason }` when the domain refused: the reason is the domain's, handed back as it is. |

`tree-item-moves.ts` is what a drop and a move with the keyboard have in common, so that the two can
never come to look different. What they do not share stays in their own files: what each tells the user
when the move is refused.

(What a folder is called in a sentence for the user, the name of its layer for the root folder, is a
fact about the tree: it is the domain's `getFolderName`.)
