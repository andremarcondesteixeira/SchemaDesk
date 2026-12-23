# `src/state/` — the state, the actions, and how the state changes

This folder holds the one object that says everything the page shows, the list of everything that can
happen, and the function that says what each of those things does to the state.

**Rules of this folder**

- It imports from `src/domain/` only. Nothing in it touches the page: no `document`, no `window`, no timer.
- The state is never changed in place. Every property is `readonly`; a change builds a new object.
- A function that changes nothing returns the very same object it was given. The store compares the old
  and the new state with `===` to know whether the page must be drawn again.
- Each fact is stored once. What can be worked out from the state is worked out (`state-selectors.ts`),
  and not stored a second time: two copies of one fact can disagree.
- The types say what the values are: an id is a `TreeItemId` and not a `string`, a width is a `PixelWidth`
  and not a `number`, a choice between two things is a union with two names and not a `boolean`.

| File | In one sentence |
| --- | --- |
| [`application-state.ts`](#application-statets) | The shape of the state, and the state the application starts with. |
| [`pixels.ts`](#pixelsts) | The two kinds of number of pixels that the state holds: a width, and a position. |
| [`actions.ts`](#actionsts) | Everything that can happen: one type of action for each. |
| [`update-application-state.ts`](#update-application-statets) | What each action does to the state. **Start reading the code here.** |
| [`updates/`](updates/README.md) | The functions that compute the next state, one file per part of the page. |
| [`state-selectors.ts`](#state-selectorsts) | Values worked out from the state. |
| [`store.ts`](#storets) | A store: holds a state, takes actions, tells its listeners. Knows nothing about SchemaDesk. |
| [`application-store.ts`](#application-storets) | The store of this application. |
| [`focus-request-element-ids.ts`](#focus-request-element-idsts) | The ids of the elements that the state can ask the keyboard focus for. |
| `*.test.ts` | The tests of the update function and the selectors, and of the store. |

---

## `application-state.ts`

Types only, and the function that makes the starting value. No logic.

### `ApplicationState`

| Property | What it says |
| --- | --- |
| `selectedLayer` | The layer whose tab is selected in the navigation panel. |
| `treeByLayer` | The state of each layer's tree (a `TreeState`, below). Both are kept, though one is on screen. **The tabs of the main panel are in here too**: see "Where the tabs are" below. |
| `requestedNavigationPanelWidth` | The width the user gave the navigation panel (a `PixelWidth`); `null` until they resize it. |
| `measuredPanelWidths` | The widths the panels really have on screen (`navigationPanel`, `bothPanels`). Always known: see "The widths are measured before there is a state" below. |
| `resizeHandleDrag` | The drag of the resize handle in progress (`pointerXAtStart`, `navigationPanelWidthAtStart`), or `null`. |
| `focusRequest` | Where the last action wants the keyboard focus (`{ elementId }`), or `null`. A new object for every request, even for the same element: that is how the keyboard focus service tells a new request from an old one. |
| `announcement` | The last sentence said to assistive technology (`{ number, text }`), or `null`. The number (an `AnnouncementNumber`) counts the announcements, so that the same sentence said twice is two announcements. |
| `nextTreeItemNumber` | The number the next new tree item gets in its id (`folder-1`, `entry-2`, ...), a `TreeItemNumber` of the domain. One count for both layers, never reused. |

### `TreeState` — the state of one layer's tree

| Property | What it says |
| --- | --- |
| `treeItemsById` | Every tree item of the tree (see [src/domain/README.md](../domain/README.md#tree-itemsts)). |
| `highlightedTreeItemId` | The tree item drawn with a highlighted background: the entry of the selected tab, or the item clicked last. |
| `currentTreeItemId` | The tree item the keyboard focus was on last. The Tab key stops on it, and new items go into its folder. |
| `newTreeItemBeingNamed` | The tree item the user is typing a name for (`treeItemKind`, `parentFolderId`, `errorMessage`), or `null`. The text being typed is not here: it stays in the page's input. |
| `cutTreeItemId` | The tree item that the user cut with the keyboard, to move it to another folder, or `null`. |
| `treeItemDrag` | The drag in progress (`draggedTreeItemId`, `destinationFolderIdUnderPointer`), or `null`. |
| `refusedDrop` | The refused move to explain (`refusingFolderId`, `explanation`), or `null`. It outlives the drag, so that the user has time to read it. |

`TreeState<SomeLayer>` is the state of the tree of one given layer, and `TreeStateByLayer` holds one for
each. The layer matters for one property: the new tree item being named in the Schema tree can only be
of a kind that the Schema layer has. Code that works on either tree writes `TreeState`, with no layer.

### Where the tabs are

There is no list of open tabs in the state, and no "selected tab". An entry that is open carries its tab,
in its tree (`Entry.tab`, see [src/domain/README.md](../domain/README.md#entry-tabsts)), and everything
about the row of tabs is worked out from the trees by `getOpenEntries` (`state-selectors.ts`).

So the tabs can't disagree with the trees. Removing an entry from its tree closes its tab, because the
tab was in the entry; and no update function has a second list to keep in step.

### The widths are measured before there is a state

The state holds the widths that the panels have on screen, and has no way to say "not measured yet".
`createInitialApplicationState` asks for them: `startApplication` draws the two panels empty, measures
them, and makes the first state with what was measured (see
[src/services/README.md](../services/README.md#panel-width-measurementts)). No code that reads the widths
has a "not known" case to handle.

### Other exports

| Export | What it is |
| --- | --- |
| `NewTreeItemBeingNamed`, `TreeItemDrag`, `RefusedDrop`, `TreeStateByLayer`, `MeasuredPanelWidths`, `ResizeHandleDrag`, `FocusRequest`, `Announcement` | The types of the properties above. |
| `TabSelection` | Whether a tab is the selected one of its row: `'selected' \| 'not-selected'`. |
| `POINTER_OUTSIDE_TREE` | The value of `TreeItemDrag.destinationFolderIdUnderPointer` while the dragged tree item is not over the tree. It is `undefined`, because `null` already means the root folder. |
| `createInitialApplicationState(measuredPanelWidths)` | The state the application starts with: the Schema layer selected, both trees empty, no tab open, and the panels as wide as they were measured. |

---

## `pixels.ts`

The state holds two kinds of number of pixels, and a plain `number` would let one be passed where the
other is expected: the position of the pointer given as the width of a panel. So each has its own type.

A third type, `Percentage`, is the share that one width is of another: 33 for a third. It is not a
number of pixels, and it is not assignable to one. Only `getPercentageOfPixelWidth` makes one, and the
type is not exported, because no other file needs to name it.

| Export | What it is |
| --- | --- |
| `PixelWidth` | How wide something is on screen. |
| `PixelPosition` | How far something is from the left edge of the window. |
| `toPixelWidth(numberOfPixels)`, `toPixelPosition(numberOfPixels)` | Say that a number is the one or the other. For a number that comes from outside: read from the page, or written in the code. |
| `addPixelWidths(firstWidth, secondWidth)` | The width of two things side by side. |
| `subtractPixelWidths(width, widthToTakeAway)` | The width that is left. Below zero when there is more to take away than there is. |
| `getWidthAfterPointerMoved(widthAtStart, pointerPositionAtStart, pointerPositionNow)` | The width at the start of a drag, made as much wider or narrower as the pointer has moved. |
| `limitPixelWidth(width, narrowestAllowed, widestAllowed)` | The width, brought back within the two limits. The narrowest allowed wins when the two can't both be kept. |
| `getPercentageOfPixelWidth(partWidth, wholeWidth)` | How many percent of the whole the part is, as a whole number: a `Percentage`. It becomes text only where the resize handle's view writes it into an ARIA attribute. |

At run time all three are plain numbers. Arithmetic on them gives back a plain `number`, which says
nothing about what was computed. So the arithmetic that the application needs is done in this file, by
functions that take widths and positions and return a width, or a `Percentage` for the share that one
width is of another: no other file holds a number that the compiler knows nothing about. Tested in
`pixels.test.ts`.

---

## `actions.ts`

An **action** is a small object that asks for something to be done to the state. It has a `type`, which
names what is asked for, and whatever else is needed to do it:
`{ type: 'closeEntryTab', entryId: 'entry-3' }`.

**An action is named as an order, never in the past**: `closeEntryTab`, not `entryTabClosed`. When an
action is dispatched nothing has been done yet: the action is what gets it done. A name in the past
would say that the tab is closed already, when closing it is what comes next.

**The type of an action is the name of the update function that carries it out.** The action
`closeEntryTab` is carried out by the function `closeEntryTab`, in `updates/`. One name, for the
request and for what answers it.

**An action asks; the update function decides.** It may do nothing at all (`dropDraggedTreeItemIntoFolder`
leaves the state as it is when the tree item can't go into that folder), and it does everything that goes
with what was asked (`closeEntryTab` also selects the tab next to the closed one, throws away what was
not saved, and asks for the keyboard focus).

**An action about a tree can't name a kind that its layer has not.** The actions about one layer's tree
are written once, as `LayerAction<SomeLayer>`, and exist for each layer: `SchemaLayerAction` and
`DataLayerAction`. `{ type: 'startNamingNewTreeItem', layer: 'Schema', treeItemKind: 'chart' }` does not
compile, so the update function has no such case to refuse.

| Export | What it is |
| --- | --- |
| `Action` | The union of every type of action: `SchemaLayerAction \| DataLayerAction \| PageAction`. The whole list is below. |
| `LayerAction<SomeLayer>` | The actions about the tree of one layer. Each names its layer. |
| `SchemaLayerAction`, `DataLayerAction` | `LayerAction` for each layer. |
| `PageAction` | The actions that are about no one tree: the layer tabs, the entry tabs, the widths of the panels. |
| `DispatchAction` | The type of the function that views and services are given to dispatch an action: `(action: Action) => void`. |
| `TabNavigationDirection` | Where a key moves in a row of tabs: `'next' \| 'previous' \| 'first' \| 'last'`. |
| `TreeNavigationDirection` | Where a key moves in a tree: the same four, plus `'into-folder'` and `'out-of-folder'`. |
| `NavigationPanelWidthChange` | What a key on the resize handle asks for: `'narrower' \| 'wider' \| 'narrowest' \| 'widest'`. |
| `KeyboardFocusAfterNamingIsGivenUp` | Where the focus goes when naming is given up: `'returns-to-add-tree-item-button'` (after Escape) or `'stays-where-the-user-put-it'` (the user went elsewhere). |
| `PlaceWhereTreeItemDragEnded` | Where the pointer was when a drag ended: `'inside-tree' \| 'outside-tree'`. |

### Every action

Each is carried out by the function of the same name, in [`updates/`](updates/README.md), which says
what the action does to the state.

The actions about one layer's tree (`LayerAction`):

| Action | It is dispatched when... |
| --- | --- |
| `startNamingNewTreeItem` | a "+" button is pressed |
| `clearNewTreeItemNameError` | the text in the name input changes |
| `addTreeItemWithSubmittedName` | Enter is pressed in the name input |
| `cancelNamingNewTreeItem` | Escape is pressed in the name input, or the user leaves the input (reported by the name input leaving service) |
| `makeTreeItemCurrent` | a tree item gets the keyboard focus |
| `activateTreeItem` | a tree item's row is clicked, or Enter or Space is pressed on the item |
| `navigateTreeWithKey` | an arrow key, Home or End is pressed on a tree item |
| `clearCurrentAndHighlightedTreeItems` | the tree is clicked where there is no tree item |
| `cutTreeItem` | Control+X (Command+X on a Mac) is pressed on a tree item |
| `moveCutTreeItemIntoFolder` | Control+V is pressed on a tree item, or Control+Shift+V anywhere in the tree |
| `cancelCutOfTreeItem` | Escape is pressed on a tree item |
| `startTreeItemDrag` | the user starts dragging a tree item's row |
| `recordFolderUnderDraggedTreeItem` | the dragged tree item is over a place of the tree |
| `recordDraggedTreeItemLeftTree` | the dragged tree item leaves the tree |
| `expandFolderUnderDraggedTreeItem` | the dragged tree item has stayed on a collapsed folder for a moment (from a service's timer) |
| `dropDraggedTreeItemIntoFolder` | the dragged tree item is released on a place of the tree |
| `endTreeItemDrag` | the drag is over, however it ended |

The actions about the page as a whole (`PageAction`):

| Action | It is dispatched when... |
| --- | --- |
| `selectLayer` | a layer's tab is clicked |
| `selectLayerReachedByNavigationKey` | an arrow key, Home or End is pressed on a layer tab |
| `selectEntryTab` | an entry's tab is clicked |
| `selectEntryTabReachedByNavigationKey` | an arrow key, Home or End is pressed on an entry tab |
| `closeEntryTab` | a tab's close button is clicked, or Delete or Backspace is pressed on the tab |
| `recordMeasuredPanelWidths` | one of the two panel width measuring services has read the widths from the page |
| `startResizeHandleDrag` | the resize handle is pressed (with the mouse, a finger or a pen) |
| `resizeNavigationPanelToFollowPointer` | the pointer moves while the handle is dragged |
| `endResizeHandleDrag` | the press on the handle ends |
| `resizeNavigationPanelWithKey` | an arrow key, Home or End is pressed on the resize handle |

---

## `update-application-state.ts`

`updateApplicationState(state, action)` returns the state that follows `state` when `action` happens.
It is the only function that decides what the state becomes.

It is a `switch` with one line per action, each calling the function of `updates/` that carries the
action out, which has the action's name: the table of contents of everything the application does.
TypeScript checks that no action is missing.

One thing is done before the `switch`, because it is not about one action but about nearly all of them.
When a folder has refused a dropped tree item, the tree shows a sentence that explains why, and **the
sentence stays until the user does something else**, whatever that is. So for every action,
`updateApplicationState` first calls `removeExplanationOfRefusedDropWhenUserDoesSomethingElse`, which
holds the rule (see [updates/README.md](updates/README.md#when-the-explanation-of-a-refused-drop-goes-away)).

Used by: `application-store.ts`, which gives it to the store; and the tests, which call it directly.

---

## `state-selectors.ts`

The state stores each fact once, in its simplest form. A **selector** answers a question that needs
several facts put together. Keeping the answers out of the state means they can never disagree with it.

| Selector | What it answers |
| --- | --- |
| `getOpenEntries(treeByLayer)` | The entries that have a tab, in the order of the tabs: the open entries of both trees in one row. Each is an `OpenEntry`: its `layer`, the `entry`, and its `tabSelection`. While any tab is open, exactly one is selected. The order and the selected tab are asked of the domain (`compareEntriesByTabOrder`, `getEntryOfSelectedTab`): the selector never reads the numbers of a tab. |
| `getOpenEntryOfSelectedTab(treeByLayer)` | The open entry whose tab is the selected one; `undefined` when no tab is open. |
| `getNextTabSelectionNumber(treeByLayer)` | The selection number to select a tab with next: higher than that of every tab of both trees. The domain makes it (`getSelectionNumberAboveEveryTab`); the selector hands it both trees. |
| `getIdOfCollapsedFolderUnderDraggedTreeItem(treeState)` | The collapsed folder that a dragged tree item is resting on, which the folder auto-expanding service will expand; `null` for none. |
| `getDropTargetFolderId(treeState)` | The folder that would take the dragged tree item if it were dropped now: the one the tree outlines. `NO_DROP_TARGET` when a drop would do nothing. |
| `getRefusedDropToShow(treeState)` | The refused drop that the tree must show now. It is `treeState.refusedDrop`, except while the dragged tree item is outside the tree, where it is `null`. |
| `getIdOfTreeItemReachableWithTabKey(treeState)` | The one tree item that the Tab key stops on: the current item if it can be seen, otherwise the first item. |

`NO_DROP_TARGET` is `undefined`: it can't be `null`, which is `ROOT_FOLDER`, a real place to drop.

Used by: the views (what to draw), the update functions about the tabs, the folder auto-expanding service
(when to start its timer) and the entry tab scrolling service (when another tab is selected).

---

## `store.ts`

A small, general store. It knows nothing about SchemaDesk: it works with any type of state and of action.

`createStore(initialState, computeNextState)` returns a `Store`:

| Method | What it does |
| --- | --- |
| `getCurrentState()` | The state as it is now. |
| `dispatch(action)` | Computes the next state with `computeNextState(state, action)`. If the state changed, tells every listener. |
| `subscribeToStateChanges(listener)` | Asks to be told of every change. The listener is called with the new state and the previous one. |

Two things it guarantees:

- **Listeners are called in the order they subscribed.** `start-application.ts` relies on it: the page
  rendering service always subscribes first (see `DrawnPage` in
  [src/services/README.md](../services/README.md#drawn-pagets)), so the page is already drawn when the other state-following
  services are told.
- **An action dispatched while another is being handled waits its turn.** A listener may dispatch
  (drawing the page can fire an event, and the service that measures the panels after a width request
  dispatches from its listener). The new action is handled once every listener has been told about
  the current one, so listeners always see the states in order.

---

## `application-store.ts`

| Export | What it is |
| --- | --- |
| `ApplicationStore` | The type of this application's store: `Store<ApplicationState, Action>`. The state-following services take one as their argument; the browser-listening services are given only its `dispatch`. |
| `createApplicationStore(measuredPanelWidths)` | A store that starts with `createInitialApplicationState(measuredPanelWidths)` and computes the next state with `updateApplicationState`. |

---

## `focus-request-element-ids.ts`

The ids of the elements that the state can ask the keyboard focus for, and of no other element.

**Why these ids are in the state folder.** An id belongs to the page, so the id of an element is defined
in the view that draws the element (see [src/views/README.md](../views/README.md)). These are the one
exception, and the keyboard focus is the reason. Where the focus goes after an action is decided by an
update function, which can't touch the page: it names the element in the state, by its id
(`FocusRequest.elementId`), and the keyboard focus service moves the focus there. So the update function
and the view that draws the element must agree on the id. Both build it with the same function from this
file, so they can't disagree; and the file is here because the state folder imports nothing from the views.

**The rule:** an id is in this file only if an update function asks for the focus on its element.

| Export | The element | Example | It gets the focus when... |
| --- | --- | --- | --- |
| `NO_ENTRY_OPEN_MESSAGE_ID` | The message shown in the main panel when no entry is open. | `No-Entry-Open` | the last tab is closed |
| `getLayerTabId(layer)` | A layer's tab. | `Schema-Tab` | a key selects it |
| `getAddTreeItemButtonId(layer, treeItemKind)` | A "+" button. | `Schema-Add-composite` | the tree item it added has its name, or the user gives up with Escape |
| `getNewTreeItemNameInputId(layer)` | The input where a new tree item is named. | `Schema-Tree-new-tree-item` | a "+" button is pressed |
| `getEntryTabId(entryId)` | An entry's tab. | `entry-3-Tab` | a key selects it, or the tab next to it is closed |

Each function returns an id of its own type (`LayerTabId`, `AddTreeItemButtonId`, `NewTreeItemNameInputId`,
`EntryTabId`), and `FocusableElementId` is any of them, or the id of a tree item. It is the type of
`FocusRequest.elementId`: an update function can't ask for the focus on an id that it made up.

**The tree items have nothing here, although they get the focus** (when one is clicked, when an arrow key
leads to it, and when it is moved into a folder). The element of a tree item has the item's own id as
its id (`entry-3`), so there is nothing to build: the update function passes the item's id as it is,
and the folder tree view gives the same id to the item's element.

Used by: the update functions (to ask for the focus), the views (to give the element its id), and the
name input leaving service (to recognize a name input).
