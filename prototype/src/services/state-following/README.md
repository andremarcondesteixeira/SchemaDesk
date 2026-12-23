# `src/services/state-following/` — the services that a change of the state wakes up

A **state-following service** asks the store to be told of every change of the state, looks at what
changed, and brings the browser up to date: it draws the page, moves the keyboard focus, starts a timer,
measures.

What a service is, and how this kind differs from the other one, is in
[src/services/README.md](../README.md).

**Rules of this folder**

- Every start function has the type `StateFollowingServiceStarter` (from `../kinds-of-service.ts`): it is
  given **the store**, and the page that has been drawn (a `DrawnPage`, from `../drawn-page.ts`). The
  page rendering service is the exception: its type is `PageRenderingServiceStarter`, because it is
  given the bare element, and returns the `DrawnPage` that the others are started with.
- A service of this folder does its job **when the state changes, and at no other moment**. It does not
  listen to the browser: no `addEventListener`, no observer. A job that needs that is a
  [browser-listening service](../browser-listening/README.md). The linter checks this rule (see
  `.oxlintrc.json`), because the compiler can't.
- A timer is allowed, when a change of the state starts it and a change of the state stops it.
- It may dispatch an action to say what came of its job. The store handles that action once every
  listener has been told about the current one (see [src/state/README.md](../../state/README.md)).
- **The page rendering service is started first, and the compiler sees to it**: no other service can be
  started without the `DrawnPage` that it returns. The store tells its listeners in the order they
  subscribed, so the page is already drawn for the new state when the other services are told: they can
  focus an element of it, or measure it. The others are started in the order of the list
  `STATE_FOLLOWING_SERVICE_STARTERS_AFTER_PAGE_RENDERING`, in `src/start-application.ts`; none of them
  depends on another of them.

| File | Its one job | Dispatches |
| --- | --- | --- |
| [`page-rendering-service.ts`](#page-rendering-servicets) | Keeps the page showing the current state. | nothing itself (it gives `dispatch` to the views) |
| [`keyboard-focus-service.ts`](#keyboard-focus-servicets) | Moves the keyboard focus where the state asks. | nothing |
| [`entry-tab-scrolling-service.ts`](#entry-tab-scrolling-servicets) | Brings the selected entry tab into sight when another tab becomes the selected one. | nothing |
| [`folder-auto-expanding-service.ts`](#folder-auto-expanding-servicets) | Expands a collapsed folder that a dragged tree item rests on. | `expandFolderUnderDraggedTreeItem` |
| [`panel-width-measuring-after-width-request-service.ts`](#panel-width-measuring-after-width-request-servicets) | Measures the panels right after the user asked for another width. | `recordMeasuredPanelWidths` |

---

## `page-rendering-service.ts`

`startPageRenderingService(store, applicationElement)` draws the page once, and again after every
action that changed the state.

Drawing is two steps: `applicationView` (in `src/views/`) builds the elements that describe the whole
page for the new state, and `updateElementInPage` (in `src/dom/`) changes the real page until it matches,
touching only what differs. The costly parts of the page (each tree, the main panel) are only built when
what they are drawn from has changed: see
[src/dom/README.md](../../dom/README.md#elements-built-only-when-their-inputs-change).

The store only tells its listeners of an action that changed the state, so an action that changes
nothing draws nothing.

`applicationElement` must be the element that `applicationView` describes: the `<div id="app">` of
`prototype.html`. When the service starts, that element already holds the two empty panels that were
drawn to be measured; the first drawing fills them.

It returns a `DrawnPage`: the page it has just drawn, with the elements that the other services work
on. Every other service is started with it, which is what makes this service the first one. See
[`drawn-page.ts`](../README.md#drawn-pagets).

---

## `keyboard-focus-service.ts`

`startKeyboardFocusService(store)` moves the keyboard focus to the element named by
`ApplicationState.focusRequest`, each time an action makes a new request.

Some actions need the focus to go somewhere: into the name input when a "+" button is pressed, to the
next tree item when ArrowDown is pressed in a tree, to the neighboring tab when a tab is closed. The update
functions can't move the focus, so they leave a request in the state, and this service carries it out.

A request is a new object every time one is made. That is how the service tells "the last action asked
for the focus" from "the last action asked for nothing, and the old request is still there".

It is told of each change after the page rendering service, which it relies on: the element to focus
often does not exist until the page has been drawn for the new state.

---

## `entry-tab-scrolling-service.ts`

`startEntryTabScrollingService(store)` brings the selected entry tab into sight, each time another
entry's tab becomes the selected one.

The main panel shows the entry tabs in rows, and the rows scroll when there are more of them than there
is room for. A tab that is opened, or selected from a tree, may be in a row that is scrolled out of
sight: the user would see the content change and not see which tab it belongs to.

Scrolling is done to the page, and update functions never touch the page. So the service compares the
entry of the selected tab before and after each change (the selector `getOpenEntryOfSelectedTab`) and,
when it is another one, calls `scrollIntoView` on the tab, with `'nearest'`: it scrolls as little as it
takes, and not at all when the tab is in sight already.

The tabs are stored in the trees, so a change of the state that leaves the trees as they were (the very
same `treeByLayer` object) can't have changed the selected tab: the service returns at once then, without
working anything out. That is the case for most changes, and for every move of the pointer while a panel
is resized.

It is told of each change after the page rendering service, which it relies on: a tab that was just
opened is not in the page until the page has been drawn for the new state.

---

## `folder-auto-expanding-service.ts`

`startFolderAutoExpandingService(store)` expands a collapsed folder when a dragged tree item has rested on it for a
moment, so that a folder inside a collapsed folder can be reached without dropping the item first.

Waiting needs a timer, and update functions can't start one. So the service watches the state for
"a dragged tree item is over a collapsed folder" (the selector `getIdOfCollapsedFolderUnderDraggedTreeItem`), runs the
timer, and dispatches `expandFolderUnderDraggedTreeItem` when the time is up. The update function then checks
that the pointer is still on that folder. The timer starts over when the pointer moves to another folder,
and is dropped when the drag ends or leaves the tree.

The timer does not make it a browser-listening service: the state starts it, and the state stops it.

| Export | What it is |
| --- | --- |
| `DELAY_BEFORE_EXPANDING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS` | How long the tree item must stay on the folder (600). |
| `startFolderAutoExpandingService(store)` | Starts the service. |

---

## `panel-width-measuring-after-width-request-service.ts`

`startPanelWidthMeasuringAfterWidthRequestService(store, drawnPage)` measures the two panels each time the state
says that another width was asked for the navigation panel (`requestedNavigationPanelWidth` changed),
and dispatches the result as `recordMeasuredPanelWidths`.

When the user drags the resize handle or presses a key on it, the state records the width asked for,
the page is drawn again, and the stylesheet makes of that width what the window has room for. The next
key press must start from the width the panel really has. The browser would report the new sizes by
itself, but only a moment later, when it is about to show the page; a second key press could come
before that. So this service measures at once.

It is one of two services that measure the panels. The other one is browser-listening:
[`panel-width-measuring-after-size-change-service.ts`](../browser-listening/README.md#panel-width-measuring-after-size-change-servicets).
Why there are two, and what they share, is in
[src/services/README.md](../README.md#panel-width-measurementts).

It is told of each change after the page rendering service, which it relies on: it measures the page
that was just drawn for the new state. The panels it measures are the ones of `drawnPage.panelElements`.
