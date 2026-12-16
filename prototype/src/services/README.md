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
  the page was measured, the user left an input), it dispatches an action, and the update functions
  decide what it means. One service does not follow the state but watches the page: the name input
  leaving service, which has nothing to learn from the state and only reports.
- **Nothing outside this folder calls a service**, except `src/start-application.ts`, which starts them.
  A view that needs something only a service can do (waiting, remembering, looking at the page) does not
  call one: the job goes to a service, which listens to the page itself.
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
| [`name-input-leaving-service.ts`](#name-input-leaving-servicets) | Gives up the naming of a new item when the user leaves the name input. | no: it watches the page | `newItemNamingCancelled` |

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

## `name-input-leaving-service.ts`

`startNameInputLeavingService(store, applicationElement)` gives up the naming of a new item when the
user leaves the name input of a tree by clicking or tabbing somewhere else: it dispatches
`newItemNamingCancelled`. (Enter and Escape are key presses in the input, and the input's view handles
them.)

It listens for "focusout" on `applicationElement`, the element the application is drawn into. The name
inputs come and go inside it; "focusout" is the "blur" that also reaches the elements around the one
that lost the focus, so one listener on the element that stays hears about all of them. A name input
is recognized by its id.

**Why it waits for the end of the click.** A click is two moments: the button goes down, then up. The
browser moves the keyboard focus when it goes down, and sends "click" when it comes up, to whatever is
under the pointer then. If the naming were given up as soon as the input loses the focus, its row
would disappear between the two moments, the rows below would move up, and the click would land on
another row than the one the user pressed. So the service waits until the press is over and its click
has been delivered. The browser offers no way to ask whether a button is down, so the service listens
to every press and release on the page and keeps track.

**What it checks before giving up.**

- The page still has the focus. Going to another window makes the input lose the focus too, and that
  is not giving up.
- The user is not back in the name input. A click on a "+" button puts the focus back into the input
  (or into the new input that replaced it), and then the naming goes on.

**Why this is a service, and not a listener of the input's view.** A view's listener says at once what
an event means. This takes waiting between events, remembering whether a button is down, and looking
at the page afterwards: none of which a view does, and a view never calls a service to have it done.

This is the one service that does not follow the state, so the order in which it is started makes no
difference.
