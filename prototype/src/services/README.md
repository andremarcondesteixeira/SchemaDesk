# `src/services/` — what acts on the browser besides describing the page

A **service** is something that is started once, when the application starts, and then keeps doing one
job for as long as the page is open.

Services are where the application meets the browser outside of describing elements: putting the
elements in the page, moving the keyboard focus, running a timer, measuring the page, watching the mouse.
None of that can be done by a view (a view only returns elements and remembers nothing) or by an update
function (it is pure, and never touches the page).

**Rules of this folder**

- A service is started by a function named `start…Service`, called once, from `src/start-application.ts`.
- A service **follows the state**: it subscribes to the store, looks at what changed, and does its job.
  It does not decide anything about the application. If it has something to report (a timer ran out,
  the page was measured), it dispatches an action, and the update functions decide what it means.
- What a service remembers is only what its own job needs (a running timer, whether a button is down).
  Nothing the page shows is kept in a service: that is the state's.
- **The order in which services are started matters.** The store tells its listeners in the order they
  subscribed. The page rendering service is started first, so the page is already drawn for the new
  state when the other services are told: they can focus an element of it, or measure it.

| File | Its one job | Follows the state? | Dispatches |
| --- | --- | --- | --- |
| [`page-rendering-service.ts`](#page-rendering-servicets) | Keeps the page showing the current state. | yes | nothing itself (it gives `dispatch` to the views) |
| [`keyboard-focus-service.ts`](#keyboard-focus-servicets) | Moves the keyboard focus where the state asks. | yes | nothing |
| [`folder-auto-opening-service.ts`](#folder-auto-opening-servicets) | Opens a closed folder that a dragged item rests on. | yes | `itemDragRestedOnClosedFolder` |
| [`panel-width-measuring-service.ts`](#panel-width-measuring-servicets) | Tells the state how wide the panels really are. | yes | `panelWidthsMeasured` |
| [`pointer-press-service.ts`](#pointer-press-servicets) | Knows whether a mouse button is held down. | no | nothing |

The services have no test file of their own. They are tested with everything else running, on a
simulated page, in `src/start-application.test.ts`.

---

## `page-rendering-service.ts`

`startPageRenderingService(store, applicationElement)` draws the page once, and again after every
action that changed the state.

Drawing is two steps: `applicationView` (in `src/views/`) builds the elements that describe the whole
page for the new state, and `updateElementInPage` (in `src/dom/`) changes the real page until it matches,
touching only what differs.

`applicationElement` must be the element that `applicationView` describes: the `<div id="app">` of
`prototype.html`.

---

## `keyboard-focus-service.ts`

`startKeyboardFocusService(store)` moves the keyboard focus to the element named by
`ApplicationState.focusRequest`, each time an action makes a new request.

Some actions need the focus to go somewhere: into the name input when a "+" button is pressed, to the
next item when ArrowDown is pressed in a tree, to the neighboring tab when a tab is closed. The update
functions can't move the focus, so they leave a request in the state, and this service carries it out.

A request is a new object every time one is made. That is how the service tells "the last action asked
for the focus" from "the last action asked for nothing, and the old request is still there".

Must be started after the page rendering service: the element to focus often does not exist until the
page has been drawn for the new state.

---

## `folder-auto-opening-service.ts`

`startFolderAutoOpeningService(store)` opens a closed folder when a dragged item has rested on it for a
moment, so that a folder inside a closed folder can be reached without dropping the item first.

Waiting needs a timer, and update functions can't start one. So the service watches the state for
"a dragged item is over a closed folder" (the selector `getIdOfClosedFolderUnderDraggedItem`), runs the
timer, and dispatches `itemDragRestedOnClosedFolder` when the time is up. The update function then checks
that the pointer is still on that folder. The timer starts over when the pointer moves to another folder,
and is dropped when the drag ends or leaves the tree.

| Export | What it is |
| --- | --- |
| `DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_ITEM_IN_MILLISECONDS` | How long the item must stay on the folder (600). |
| `startFolderAutoOpeningService(store)` | Starts the service. |

---

## `panel-width-measuring-service.ts`

`startPanelWidthMeasuringService(store)` reads the widths of the two panels from the page and dispatches
them as `panelWidthsMeasured`.

The stylesheet lays the panels out, and only the browser knows the result. The state needs it: resizing
starts from the width the navigation panel really has, and the resize handle reports the navigation
panel's share of the width to assistive technology.

It measures:

- when the application starts;
- right after the user asks for another width, so that the next key press on the resize handle already
  starts from the new width;
- whenever the browser gives a panel another size, whatever the reason (the window was resized, the
  size of the text changed). A `ResizeObserver` on the two panels reports it.

Must be started after the page rendering service: the panels must be in the page.

---

## `pointer-press-service.ts`

Knows whether a mouse button is being held down right now, and can run something as soon as it is
released. The browser offers no way to ask, so the service listens to every press and release on the
page and keeps track.

| Export | What it does |
| --- | --- |
| `startPointerPressService()` | Starts keeping track. Calling it again does nothing. |
| `runAfterCurrentPointerPressEnds(functionToRun)` | Runs the function once the press in progress is over and its click has been delivered; at once if no button is down. |

**Why it is needed.** A click is two moments: the button goes down, then up. The browser moves the
keyboard focus when it goes down, and sends "click" when it comes up, to whatever is under the pointer
then. The tree's name input gives up its name when it loses the focus; if it did so at once, its row
would disappear between the two moments, the rows below would move up, and the click would land on
another row than the one the user pressed. So the input waits for the end of the press.

**This is the one service that a view calls directly**, and the one service that does not follow the
state. The waiting has to happen between two events of the browser, before any action is dispatched,
so it can't go through the state.

A press ends with "mouseup", but not only: a press that became a drag ends with "dragend" or "drop",
and a right click may end with "contextmenu". The file explains each.
