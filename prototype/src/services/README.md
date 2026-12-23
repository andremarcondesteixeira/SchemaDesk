# `src/services/` — what acts on the browser besides describing the page

A **service** is something that is started once, when the application starts, and then keeps doing one
job for as long as the page is open.

Services are where the application meets the browser outside of describing elements: putting the
elements in the page, moving the keyboard focus, scrolling, running a timer, measuring the page, watching
the mouse.
None of that can be done by a view (a view only returns elements and remembers nothing) or by an update
function (it is pure, and never touches the page).

## The two kinds of service

What tells them apart is **what wakes the service up**: what makes it do its job again.

| | A state-following service | A browser-listening service |
| --- | --- | --- |
| Woken by | A change of the state. | The browser: an event, or an observer of the page. |
| Which way it carries news | From the state to the browser: it brings the browser up to date. | From the browser to the state: it reports what happened. |
| What it is given when started | The store, and the page that has been drawn. | The function `dispatch`, and not the store; and the page that has been drawn. |
| Can it read the state? | Yes. | No. It has nothing to read it with. |
| Can it dispatch an action? | Yes, to say what came of its job (a timer ran out, the page was measured). | Yes. That is all it can do to the application. |
| Does it matter when it is started? | Yes: the store tells its listeners in the order they subscribed. The page rendering service is first. | No. |
| The type of its start function | `StateFollowingServiceStarter` (`PageRenderingServiceStarter` for the page rendering service) | `BrowserListeningServiceStarter` |
| Where it is | [`state-following/`](state-following/README.md) | [`browser-listening/`](browser-listening/README.md) |

**No service is both.** A job that must be done both when the state changes and when the browser says
something is done by two services, one of each kind. Measuring the panels is such a job: see
[`panel-width-measurement.ts`](#panel-width-measurementts) below.

A timer does not make a service browser-listening. The folder auto-expanding service runs a timer, but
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
  export const startNameInputLeavingService: BrowserListeningServiceStarter = (dispatchAction, drawnPage) => { /* … */ };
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
| everywhere but `page-rendering-service.ts` | an import of `createDrawnPage` | Only the page rendering service says that the page has been drawn (see the next section). |

`npm run check` runs the compiler and then the linter, so both halves are checked together.

### How the compiler keeps the page rendering service first

The services work on elements that the views draw: they measure the panels, focus an element, listen
inside the application's element. None of those is in the page until it has been drawn once.

So "the page has been drawn" is a value, a [`DrawnPage`](#drawn-pagets), and:

- the page rendering service **returns** one when it is started, after its first drawing;
- every other service **is started with** one.

```ts
drawEmptyPanels(applicationElement);
const store = createApplicationStore(measurePanelWidths(findPanelElements(applicationElement)));
const drawnPage = startPageRenderingService(store, applicationElement);
startKeyboardFocusService(store, drawnPage);
startNameInputLeavingService(store.dispatch, drawnPage);
```

These lines can't be put in another order: a service started before the page rendering service would
have nothing to be started with. And a service that needs the panels does not look for them in the page
and throw if they are missing: it reads `drawnPage.panelElements`, which is always there.

Being started first, the page rendering service is also the first that the store tells of each change.
That is what lets the other state-following services work on a page that is already drawn for the new
state.

### Which kind is a new service?

Ask what makes it do its job again.

- "Something in the state changed" → state-following. It goes in `state-following/` and takes the store.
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
| [`entry-tab-scrolling-service.ts`](state-following/README.md#entry-tab-scrolling-servicets) | state-following | Brings the selected entry tab into sight when another tab becomes the selected one. | nothing |
| [`folder-auto-expanding-service.ts`](state-following/README.md#folder-auto-expanding-servicets) | state-following | Expands a collapsed folder that a dragged tree item rests on. | `expandFolderUnderDraggedTreeItem` |
| [`panel-width-measuring-after-width-request-service.ts`](state-following/README.md#panel-width-measuring-after-width-request-servicets) | state-following | Measures the panels right after the user asked for another width. | `recordMeasuredPanelWidths` |
| [`panel-width-measuring-after-size-change-service.ts`](browser-listening/README.md#panel-width-measuring-after-size-change-servicets) | browser-listening | Measures the panels when the browser gives one another size. | `recordMeasuredPanelWidths` |
| [`name-input-leaving-service.ts`](browser-listening/README.md#name-input-leaving-servicets) | browser-listening | Gives up the naming of a new tree item when the user leaves the name input. | `cancelNamingNewTreeItem` |

The services are tested with everything else running, on a simulated page, in
`src/start-application.test.ts`. The two test files of this folder check what that page can't show: the
types of the start functions, and what `findPanelElements` says when a panel is missing.

## The files of this folder itself

None of them is a service.

| File | What it is |
| --- | --- |
| [`kinds-of-service.ts`](#kinds-of-servicets) | The two kinds of service, as the types of their start functions. |
| [`drawn-page.ts`](#drawn-pagets) | `DrawnPage`: the page once it has been drawn, which every service but the page rendering service is started with. |
| `kinds-of-service.test.ts` | Checks that the types stay different, and that a `DrawnPage` can't be written by hand. |
| `drawn-page.test.ts` | Checks that `findPanelElements` finds the panels, and names the missing one when it does not. |
| [`empty-panels-drawing.ts`](#empty-panels-drawingts) | Drawing the two panels empty, before there is a state, so that they can be measured. |
| [`panel-width-measurement.ts`](#panel-width-measurementts) | Measuring the panels: before there is a state, and what the two panel width measuring services have in common. |

---

## `kinds-of-service.ts`

| Export | What it is |
| --- | --- |
| `PageRenderingServiceStarter` | The type of the function that starts the page rendering service: `(store, applicationElement) => DrawnPage`. The only start function that takes the bare element. |
| `StateFollowingServiceStarter` | The type of a function that starts any other state-following service: `(store, drawnPage) => void`. |
| `BrowserListeningServiceStarter` | The type of a function that starts a browser-listening service: `(dispatchAction, drawnPage) => void`. |

A service that has no use for `drawnPage` leaves that parameter out; TypeScript allows a function to
take fewer parameters than its type offers.

`kinds-of-service.test.ts` holds no behavior to run: its assertions are about types, and it is the type
check (`npm run check`) that verifies them. It is there so that making the types alike, by mistake,
fails with a sentence that says which rule was broken.

---

## `drawn-page.ts`

| Export | What it is |
| --- | --- |
| `DrawnPage` | The page, once it has been drawn for the first time: `applicationElement` (the element the application is drawn into) and `panelElements`. Having one is the proof that those elements exist. |
| `PanelElements` | The two panels, as the elements of the page that show them: `navigationPanelElement`, `mainPanelElement`. |
| `createDrawnPage(applicationElement)` | Finds the panels in the page that was just drawn, and returns the `DrawnPage`. **For the page rendering service only.** |
| `findPanelElements(applicationElement)` | Finds the two panels inside the application's element, by the ids that their views give them. It looks inside the element it is given and nowhere else in the page, so what it finds depends on its argument alone. For the two moments at which the panels are known to be there: inside `createDrawnPage`, and right after the panels were drawn empty to be measured (in `startApplication`). Every service gets the panels from its `DrawnPage` instead. |

**Why a `DrawnPage` can't be written by hand.** TypeScript compares objects by their properties, so any
object with those two properties would pass for one. A `DrawnPage` therefore has a third property,
whose key is a symbol that the file does not export. Nothing outside the file can write that key, so
the only way to get a `DrawnPage` is `createDrawnPage`; and the linter refuses the import of
`createDrawnPage` in every file but `state-following/page-rendering-service.ts`.

What this keeps out is the mistake, not the determined: a cast (`as DrawnPage`) still compiles.

**What `findPanelElements` checks.** That the two panels are inside the application's element. Looking
for an element by its id can always find nothing, so one check remains. The services can't be started in the wrong order, so
when it fails it means one thing: the views do not draw the panels with the ids that `drawn-page.ts`
looks for (`NAVIGATION_PANEL_ID` and `MAIN_PANEL_ID`, each defined in the view that draws the panel).
The error names the id that was not found, or both.

**What the elements of a `DrawnPage` rely on.** That they stay in the page. `updateElementInPage` keeps
the elements that are already there from one drawing to the next (see
[src/dom/README.md](../dom/README.md)), so a service may keep them for as long as it runs.

---

## `empty-panels-drawing.ts`

| Export | What it does |
| --- | --- |
| `drawEmptyPanels(applicationElement)` | Draws the two panels, with nothing in them, into the application's element (`applicationWithEmptyPanelsView`). It returns nothing. Called once, by `startApplication`, before the store exists. |

It is the one drawing of the page that is made before the application has a state: see the next
section for why. It is apart from the measuring on purpose: this function changes the page and answers
nothing, `measurePanelWidths` answers and changes nothing. It is not a service.

---

## `panel-width-measurement.ts`

The stylesheet lays the panels out, and only the browser knows the result. The state needs it: resizing
starts from the width the navigation panel really has, and the resize handle reports the navigation
panel's share of the width to assistive technology. So the widths of the two panels are read from the
page.

**The first measurement is made before the application has a state.** `startApplication` has the two
panels drawn with nothing in them (`drawEmptyPanels`), finds them (`findPanelElements`) and measures them
(`measurePanelWidths`), and the first state is made with those widths. What
a panel contains does not change how wide it is, so the empty panels are as wide as the full ones. The
state therefore always holds measured widths: `measuredPanelWidths` has no "not measured yet" value, and
nothing that reads it has to handle one.

After that there are two moments to measure, and they are heard about from two different places. That
makes two services, one of each kind, which both dispatch what they measured as
`recordMeasuredPanelWidths`:

| Service | Measures | Hears about it from |
| --- | --- | --- |
| [`state-following/panel-width-measuring-after-width-request-service.ts`](state-following/README.md#panel-width-measuring-after-width-request-servicets) | Right after the user asks for another width, so that the next key press on the resize handle already starts from the new width. | The state: `requestedNavigationPanelWidth` changed. |
| [`browser-listening/panel-width-measuring-after-size-change-service.ts`](browser-listening/README.md#panel-width-measuring-after-size-change-servicets) | Whenever the browser gives a panel another size, whatever the reason. | The browser: a `ResizeObserver` on the two panels. |

All three measure in the same way, so measuring is written once, in this file. It is not a service: nothing
in it is started, keeps running or remembers anything.

Neither service looks for the panels in the page: each is handed them in the `DrawnPage` it is started
with.

| Export | What it is |
| --- | --- |
| `measurePanelWidths(panelElements)` | The widths that the two panels have on screen right now. It only reads the page. Called by `startApplication` for the first measurement, and by the function below. |
| `measurePanelWidthsAndReportThem(panelElements, dispatchAction)` | Reads the two widths from the page and dispatches `recordMeasuredPanelWidths`. `panelElements` comes from `DrawnPage.panelElements`. When the widths are the ones the state already has, the action changes nothing, and nothing is drawn again. |
