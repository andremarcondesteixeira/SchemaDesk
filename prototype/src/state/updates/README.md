# `src/state/updates/` — the functions that compute the next state

`updateApplicationState` (one folder up) has one line per action. Each line calls a function of this
folder, which does the work. There is one file per part of the page.

**Rules of this folder**

- Every exported function takes the current state first, and returns the next state.
- Every function is pure. It never changes the state it is given, never touches the page, never starts
  a timer. What needs the page is asked for through the state (`requestFocusOnElement`) or is done by a
  state-following service (`src/services/state-following/`).
- A function that has nothing to change returns the very same state object.
- A function is named after what it does to the state, as an order: `closeEntryTab`, `startTreeItemDrag`.
- **No business rule is written here.** These functions decide how the page behaves: what is selected,
  highlighted, open, focused. A rule that would still hold with a completely different interface (is this
  name allowed? what is a new tree item like? can this item go there? what happens to what was not saved?)
  is asked of `src/domain/tree-items.ts`, which is the only place where it is written.

| File | The part of the page it is about |
| --- | --- |
| [`layer-tab-updates.ts`](#layer-tab-updatests) | The "Schema" and "Data" tabs of the navigation panel. |
| [`new-tree-item-naming-updates.ts`](#new-tree-item-naming-updatests) | Adding a tree item to a tree: the "+" buttons and the name input. |
| [`tree-item-updates.ts`](#tree-item-updatests) | The tree items of a tree: focus, activation, the arrow keys. |
| [`tree-item-drag-updates.ts`](#tree-item-drag-updatests) | Dragging a tree item to another folder. |
| [`entry-tab-updates.ts`](#entry-tab-updatests) | The tabs of the open entries, in the main panel. |
| [`panel-resize-updates.ts`](#panel-resize-updatests) | The width of the two panels, and the resize handle. |
| [`shared-update-helpers.ts`](#shared-update-helpersts) | Small building blocks that several of these files use. |

All of them are tested together, action by action, in `../update-application-state.test.ts`.

---

## `layer-tab-updates.ts`

| Function | For the action | What it does |
| --- | --- | --- |
| `selectLayer(state, layer)` | `layerTabSelected` | The layer's tab becomes the selected one: its "+" buttons and its tree are the ones on screen. |
| `selectLayerReachedByNavigationKey(state, direction)` | `layerTabNavigationKeyPressed` | Selects the layer that an arrow key, Home or End leads to, and asks for the focus on its tab. |

---

## `new-tree-item-naming-updates.ts`

The steps of adding a tree item: a "+" button is pressed, a name is typed, then Enter or Escape.

| Function | For the action | What it does |
| --- | --- | --- |
| `startNamingNewTreeItem(state, layer, treeItemKind)` | `addTreeItemButtonPressed` | An input row appears in the tree, and the focus goes into it. Where the tree item will go is decided now, from the tree's current item: into it if it is a folder, next to it if it is an entry, directly into the root folder if there is none. That folder is opened. |
| `clearNewTreeItemNameError(state, layer)` | `newTreeItemNameEdited` | The error under the input goes away: it was about a name that is no longer the one typed. |
| `addTreeItemWithSubmittedName(state, layer, submittedName)` | `newTreeItemNameSubmitted` | If the domain refuses the name, the reason is shown and the input stays. Otherwise the tree item that the domain creates is added to the tree, the focus goes back to the "+" button, and a new entry is opened in a tab. A new folder opens no tab. |
| `cancelNamingNewTreeItem(state, layer, returnFocusToAddTreeItemButton)` | `newTreeItemNamingCancelled` | The input row goes away and nothing is created. After Escape the focus goes back to the "+" button; after a click or a Tab elsewhere it stays where the user put it. |

---

## `tree-item-updates.ts`

Two words to keep apart: the **current** tree item is where the keyboard is in the tree, and the arrow keys
move it; the **highlighted** item has the darker background, and only activating an item or selecting
a tab changes it.

| Function | For the action | What it does |
| --- | --- | --- |
| `makeTreeItemCurrent(state, layer, treeItemId)` | `treeItemFocused` | Records that the keyboard focus is on this tree item. This is how the state learns of a focus change it did not ask for (a click, the Tab key). |
| `activateTreeItem(state, layer, treeItemId)` | `treeItemActivated` | The tree item becomes highlighted and current. A folder is opened or closed. An entry is shown in the main panel: its tab is selected, and created first if it has none. |
| `navigateTreeWithKey(state, layer, fromTreeItemId, direction)` | `treeNavigationKeyPressed` | Moves the current tree item up, down, to the first or the last visible item; opens a folder or goes into it; closes a folder or goes out to the folder around. It never highlights anything and never opens a tab. |
| `clearCurrentAndHighlightedTreeItems(state, layer)` | `treeEmptySpaceClicked` | The tree has no current and no highlighted tree item any more, so the next new item is created directly in the root folder. |

---

## `tree-item-drag-updates.ts`

The life of a drag, in order:

| Function | For the action | What it does |
| --- | --- | --- |
| `startTreeItemDrag(state, layer, draggedTreeItemId)` | `treeItemDragStarted` | Remembers which tree item is being dragged. An explanation left by an earlier drag goes away. |
| `moveTreeItemDragOverFolder(state, layer, destinationFolderId)` | `treeItemDraggedOverFolder` | Records the folder that a drop would go into now. If that folder already has a tree item with the dragged item's name, the refusal is explained at once. |
| `expandFolderUnderDraggedTreeItem(state, layer, folderId)` | `treeItemDragRestedOnClosedFolder` | Opens the closed folder the tree item has been resting on, if the pointer is still on it. |
| `moveTreeItemDragOutOfTree(state, layer)` | `treeItemDraggedOutOfTree` | Records that the pointer left the tree. |
| `dropDraggedTreeItemIntoFolder(state, layer, destinationFolderId)` | `treeItemDroppedOnFolder` | Moves the tree item, opens the destination folder, makes the item current and asks for the focus on it. The drag is over. A drop where the item can't go changes nothing. |
| `endTreeItemDrag(state, layer, endedInsideTree)` | `treeItemDragEnded` | Ends the drag, however it ended. An explanation stays on screen if the tree item was released inside the tree, and goes away if it was released outside. |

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

"The user does something else" is every action, except those of two lists, which are in the file:

| List | The actions in it | Why they leave the explanation alone |
| --- | --- | --- |
| `TYPES_OF_ACTION_THAT_ARE_STEPS_OF_DRAGGING_A_TREE_ITEM` | The six actions of the table above. | The user is not doing something else: they are dragging. The functions of the table above decide what happens to the explanation at each step. |
| `TYPES_OF_ACTION_THAT_ARRIVE_WITHOUT_THE_USER_DOING_ANYTHING_NEW` | `panelWidthsMeasured`, `newTreeItemNamingCancelled` | They have nothing to do with dragging, but a service can dispatch either right after a drop was refused, and the explanation would be gone before the user has read it. The panels are measured whenever the browser gives them another size. And a name being typed is given up when the drag that took the focus away from its input is over. |

It is one function called for every action, and not a line in each update function, so that a new update
function can't forget it.

---

## `entry-tab-updates.ts`

| Function | For the action | What it does |
| --- | --- | --- |
| `selectEntryTab(state, entryId)` | `entryTabSelected` | Selects the entry's tab, opening one first if the entry has none: **this is how an entry gets opened**, so the two files above call it too. The tree that has the entry highlights it and opens the folders around it; the other tree highlights nothing. `null` selects no tab. |
| `selectEntryTabReachedByNavigationKey(state, fromEntryId, direction)` | `entryTabNavigationKeyPressed` | Selects the tab that an arrow key, Home or End leads to, and asks for the focus on it. |
| `closeEntryTab(state, closedEntryId)` | `entryTabClosed` | Closes the tab without saving: what was not saved in the entry is thrown away, as the domain's `discardUnsavedChangesOfEntry` says (an entry that was never saved is removed from its tree). If the closed tab was the selected one, its neighbor is selected. The focus goes to the selected tab, or to the "no entry open" message when no tab is left. |

---

## `panel-resize-updates.ts`

Two widths are kept apart: the width the user **requested**, and the widths **measured** on the page.
The stylesheet lays the panels out from the requested width, and may make the navigation panel narrower
when the window is too narrow; the panel width measuring services report the result.

| Export | For the action | What it is or does |
| --- | --- | --- |
| `MINIMUM_PANEL_WIDTH_IN_PIXELS` | | Neither panel can be narrower than this (160). The stylesheet is given the same number by the application view. |
| `NAVIGATION_PANEL_WIDTH_KEY_STEP_IN_PIXELS` | | How much one press of an arrow key changes the width (16). |
| `recordMeasuredPanelWidths(state, navigationPanelWidth, bothPanelsWidth)` | `panelWidthsMeasured` | Records the widths read from the page. |
| `startResizeHandleDrag(state, pointerX)` | `resizeHandleDragStarted` | Remembers where the pointer is and how wide the navigation panel is. |
| `resizeNavigationPanelToFollowPointer(state, pointerX)` | `resizeHandleDragged` | Requests the width the panel had at the start of the drag, plus the distance dragged. |
| `endResizeHandleDrag(state)` | `resizeHandleDragEnded` | Ends the drag. The panel keeps its width. |
| `resizeNavigationPanelWithKey(state, widthChange)` | `resizeHandleKeyPressed` | One step narrower or wider than the width the panel really has, or as narrow or as wide as it can be. |

Every requested width is kept within the limits: the navigation panel is never narrower than the
minimum, and never so wide that the main panel would be narrower than the minimum.

---

## `shared-update-helpers.ts`

| Function | What it returns |
| --- | --- |
| `changeTreeState(state, layer, changedProperties)` | The state, with some properties of one layer's tree replaced. The rest is untouched. |
| `requestFocusOnElement(state, elementId)` | The state, asking for the keyboard focus on the element with this id. The keyboard focus service moves it after the page is drawn. |
| `getTabReachedByNavigation(tabsInOrder, currentTab, direction)` | The tab that a navigation key leads to in a row of tabs, which wraps around at both ends. Used for the layer tabs and the entry tabs alike. |
