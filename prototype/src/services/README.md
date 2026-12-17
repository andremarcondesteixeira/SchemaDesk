# `src/services/` — what acts on the browser besides describing the page

A **service** is something that is started once, when the application starts, and then keeps doing one
job for as long as the page is open.

Services are where the application meets the browser outside of describing elements: putting the
elements in the page, moving the keyboard focus, running a timer, measuring the page, watching the mouse.
None of that can be done by a view (a view only returns elements and remembers nothing) or by an update
function (it is pure, and never touches the page).

## The two kinds of service

What tells them apart is **what wakes the service up**: what makes it do its job again.

| | A state-following service | A browser-listening service |
| --- | --- | --- |
| Woken by | A change of the state. | The browser: an event, or an observer of the page. |
| Which way it carries news | From the state to the browser: it brings the browser up to date. | From the browser to the state: it reports what happened. |
| What it is given when started | The store. | The function `dispatch`, and not the store. |
| Can it read the state? | Yes. | No. It has nothing to read it with. |
| Can it dispatch an action? | Yes, to say what came of its job (a timer ran out, the page was measured). | Yes. That is all it can do to the application. |
| Does it matter when it is started? | Yes: the store tells its listeners in the order they subscribed. | No, as long as the page has been drawn. |
| The type of its start function | `StateFollowingServiceStarter` | `BrowserListeningServiceStarter` |
| Where it is | [`state-following/`](state-following/README.md) | [`browser-listening/`](browser-listening/README.md) |

**No service is both.** A job that must be done both when the state changes and when the browser says
something is done by two services, one of each kind. Measuring the panels is such a job: see
[`panel-width-measurement.ts`](#panel-width-measurementts) below.

A timer does not make a service browser-listening. The folder auto-opening service runs a timer, but
every timer it has was started and stopped by a change of the state: it hears about nothing else.

In the words of Elm, which has the same two things: a state-following service carries out **commands**
(effects that the state asks for), and a browser-listening service is a **subscription** (a source of
messages from outside).

### How the compiler keeps the two kinds apart

The store is created in `startApplication` and kept nowhere else. Whoever was not handed the store has
no way to reach the state.

- A state-following service is handed **the store**.
- A browser-listening service is handed **only `dispatch`**. There is nothing it could write, that
  compiles, to read the state or to be told of its changes. Reading the state from a browser-listening
  service is not a mistake for a review to catch: it is a program that can't be written.
- Every service declares its kind where it is defined, as the type of its start function:

  ```ts
  export const startKeyboardFocusService: StateFollowingServiceStarter = store => { /* … */ };
  export const startNameInputLeavingService: BrowserListeningServiceStarter = (dispatchAction, applicationElement) => { /* … */ };
  ```

- `src/start-application.ts` keeps the start functions in two lists, one per type. The two types can't
  be used one for the other, so a service can't be put in the list of the other kind.

What the compiler **can't** check is the other direction: that a state-following service does not
listen to the browser. Any code can call `addEventListener`. **The linter checks that half.**
`.oxlintrc.json` has rules for each of the two folders:

| In | The linter refuses | Because |
| --- | --- | --- |
| `state-following/` | `addEventListener` (on anything), `ResizeObserver`, `MutationObserver`, `IntersectionObserver` | A state-following service does not listen to the browser. |
| `state-following/` | an import from `browser-listening/` | The two kinds do not import from each other. |
| `browser-listening/` | an import from `state-following/` | The same. |
| `browser-listening/` | an import of the store, of the state or of the selectors | A browser-listening service never sees the state. The compiler already keeps it from reading the state; this keeps it from naming it at all. |

`npm run check` runs the compiler and then the linter, so both halves are checked together.

### Which kind is a new service?

Ask what makes it do its job again.

- "Something in the state changed" → state-following. It goes in `state-following/`, takes the store,
  and its place in the starting order has to be chosen.
- "Something happened in the browser that no view's listener can report" → browser-listening. It goes
  in `browser-listening/`, takes `dispatch`, and reports with an action.
- "Both" → two services, and a file in this folder for what they share.

## Rules of every service

- A service is started by a function named `start…Service`, called once, from `src/start-application.ts`.
- A service **decides nothing about the application**. If it has something to report (a timer ran out,
  the page was measured, the user left an input), it dispatches an action, and the update functions
  decide what it means.
- **Nothing outside this folder calls a service**, except `src/start-application.ts`, which starts them.
  A view that needs something only a service can do (waiting, remembering, looking at the page) does not
  call one: the job goes to a service, which listens to the page itself.
- What a service remembers is only what its own job needs (a running timer, whether a button is down).
  Nothing the page shows is kept in a service: that is the state's.
- The two folders do not import from each other. What two services share is in a file of this folder.

## All the services

| Service | Kind | Its one job | Dispatches |
| --- | --- | --- | --- |
| [`page-rendering-service.ts`](state-following/README.md#page-rendering-servicets) | state-following | Keeps the page showing the current state. | nothing itself (it gives `dispatch` to the views) |
| [`keyboard-focus-service.ts`](state-following/README.md#keyboard-focus-servicets) | state-following | Moves the keyboard focus where the state asks. | nothing |
| [`folder-auto-opening-service.ts`](state-following/README.md#folder-auto-opening-servicets) | state-following | Opens a closed folder that a dragged item rests on. | `itemDragRestedOnClosedFolder` |
| [`panel-width-measuring-after-width-request-service.ts`](state-following/README.md#panel-width-measuring-after-width-request-servicets) | state-following | Measures the panels right after the user asked for another width. | `panelWidthsMeasured` |
| [`panel-width-measuring-after-size-change-service.ts`](browser-listening/README.md#panel-width-measuring-after-size-change-servicets) | browser-listening | Measures the panels at the start, and when the browser gives one another size. | `panelWidthsMeasured` |
| [`name-input-leaving-service.ts`](browser-listening/README.md#name-input-leaving-servicets) | browser-listening | Gives up the naming of a new item when the user leaves the name input. | `newItemNamingCancelled` |

The services have no test file of their own. They are tested with everything else running, on a
simulated page, in `src/start-application.test.ts`.

## The files of this folder itself

Neither of them is a service.

| File | What it is |
| --- | --- |
| [`kinds-of-service.ts`](#kinds-of-servicets) | The two kinds of service, as two types. |
| `kinds-of-service.test.ts` | Checks that the two types stay different. |
| [`panel-width-measurement.ts`](#panel-width-measurementts) | What the two panel width measuring services have in common. |

---

## `kinds-of-service.ts`

| Export | What it is |
| --- | --- |
| `StateFollowingServiceStarter` | The type of a function that starts a state-following service: `(store, applicationElement) => void`. |
| `BrowserListeningServiceStarter` | The type of a function that starts a browser-listening service: `(dispatchAction, applicationElement) => void`. |

A service that has no use for `applicationElement` leaves that parameter out; TypeScript allows a
function to take fewer parameters than its type offers.

`kinds-of-service.test.ts` holds no behavior to run: its assertions are about types, and it is the type
check (`npm run check`) that verifies them. It is there so that making the two types alike, by mistake,
fails with a sentence that says which rule was broken.

---

## `panel-width-measurement.ts`

The stylesheet lays the panels out, and only the browser knows the result. The state needs it: resizing
starts from the width the navigation panel really has, and the resize handle reports the navigation
panel's share of the width to assistive technology. So the widths of the two panels are read from the
page and dispatched as `panelWidthsMeasured`.

There are two moments to measure, and they are heard about from two different places. That makes two
services, one of each kind:

| Service | Measures | Hears about it from |
| --- | --- | --- |
| [`state-following/panel-width-measuring-after-width-request-service.ts`](state-following/README.md#panel-width-measuring-after-width-request-servicets) | Right after the user asks for another width, so that the next key press on the resize handle already starts from the new width. | The state: `requestedNavigationPanelWidth` changed. |
| [`browser-listening/panel-width-measuring-after-size-change-service.ts`](browser-listening/README.md#panel-width-measuring-after-size-change-servicets) | When the application starts, and whenever the browser gives a panel another size, whatever the reason. | The browser: a `ResizeObserver` on the two panels. |

Both measure in the same way, so measuring is written once, in this file. It is not a service: nothing
in it is started, keeps running or remembers anything.

| Export | What it is |
| --- | --- |
| `PanelElements` | The two panels, as the elements of the page that show them. |
| `findPanelElementsInPage()` | Finds them by id. Throws when the page has not been drawn yet. |
| `measurePanelWidthsAndReportThem(panelElements, dispatchAction)` | Reads the two widths from the page and dispatches `panelWidthsMeasured`. |
