# SchemaDesk prototype

A prototype of the SchemaDesk GUI interface, in plain TypeScript: no framework, no runtime dependency.

```
npm install
npm start          # opens the page (Vite dev server)
npm test           # type check and lint, unit tests (Vitest), end-to-end tests (Playwright)
npm run test:unit  # the unit tests alone: a second or two
npm run check      # type check and lint alone
```

## Where the documentation is

Every folder has a `README.md` that describes each of its files: what the file is for, what it offers
to the rest of the code, and the rules it follows.

| Folder | What is in it | Its documentation |
| --- | --- | --- |
| `src/` | The application's entry point, and the five folders below. | this file |
| `src/domain/` | What SchemaDesk is about: layers, kinds of tree item, trees of items, and their rules. | [src/domain/README.md](src/domain/README.md) |
| `src/state/` | The state of the application, the actions, and how each action changes the state. | [src/state/README.md](src/state/README.md) |
| `src/state/updates/` | The functions that compute the next state, one file per part of the page. | [src/state/updates/README.md](src/state/updates/README.md) |
| `src/views/` | Functions that describe the page for a given state. | [src/views/README.md](src/views/README.md) |
| `src/services/` | What acts on the browser besides drawing: rendering, focus, timers, measuring. There are two kinds, each in its folder. | [src/services/README.md](src/services/README.md) |
| `src/services/state-following/` | The services that a change of the state wakes up. They are given the store. | [src/services/state-following/README.md](src/services/state-following/README.md) |
| `src/services/browser-listening/` | The services that the browser wakes up. They are given `dispatch` only, and never see the state. | [src/services/browser-listening/README.md](src/services/browser-listening/README.md) |
| `src/dom/` | Building elements, and updating the page from them. Knows nothing about SchemaDesk. | [src/dom/README.md](src/dom/README.md) |
| `styles/` | The stylesheets. | [styles/README.md](styles/README.md) |
| `tests/` | The end-to-end tests, which use the page in a real browser. | [tests/README.md](tests/README.md) |

The code itself is commented throughout: every file starts by saying what it is for, and every exported
function, type and property says what it means. The READMEs give the map; the comments give the detail.

What is known to be missing or wrong is in [TODO.md](TODO.md).

## How the code works

Everything the page shows is in **one object, the state**. Data goes one way only, around a loop:

```
        ┌──────────────────────────────────────────────────────────────────────────────┐
        ▼                                                                              │
      state ──► the views describe the page ──► the user does something ──► an action ─┘
                                                                            (the state is updated)
```

1. **The state** (`src/state/application-state.ts`) is plain data: the tree items of each tree, which folders
   are open, which tabs are open, what is being dragged. Nothing in it is ever changed in place.
2. **The views** (`src/views/`) are functions that take the state and build a description of the whole
   page. They decide nothing. When the user clicks, types or drags, a view dispatches an **action**:
   a small object that asks for something to be done to the state, like
   `{ type: 'closeEntryTab', entryId: 'tree-item-3' }`.
3. **`updateApplicationState`** (`src/state/update-application-state.ts`) takes the state and an action,
   and returns the next state. It hands each action to the function of `src/state/updates/` that has
   the action's name (`closeEntryTab`), which decides
   how the page behaves, and which asks `src/domain/` whenever a business rule is involved (see
   "Where the rules are" below). These are pure functions: they never touch the page, so they are
   tested without a browser.
4. **The store** (`src/state/store.ts`) holds the current state. `dispatch(action)` is the only way to
   change it. After each change the store tells the **state-following services**
   (`src/services/state-following/`), which bring the browser up to date: the page is drawn again, the
   keyboard focus is moved, a timer is started.

Not everything that happens in the browser arrives through a view. The **browser-listening services**
(`src/services/browser-listening/`) hear the rest (a panel got another size, the user left an input) and
dispatch an action for it, which enters the loop at step 3 like any other.

Drawing "the whole page again" would lose the keyboard focus and the text being typed. So the views only
build a description, and **`updateElementInPage`** (`src/dom/update-element-in-page.ts`) changes only what
differs between the page and that description. Elements that stay are never rebuilt.

This is the idea behind Redux and Elm, without the library: one state, one function that updates it,
and actions as the only way in.

**To start reading the code, open `src/state/update-application-state.ts`.** Its `switch` has one line
per action, which is everything that can be asked of the state, and each line calls the function that
carries the action out.

## Where the rules are

There are two sorts of rule, and each sort has one place.

| | A business rule | A rule about how the page behaves |
| --- | --- | --- |
| What it is about | Tree items, whatever the screen looks like. | What the screen does when the user acts. |
| Examples | Two tree items of a folder can't have the same name. A folder can't be moved into itself. A new entry has never been saved. Closing an entry that was never saved removes it. | A new entry opens in a tab. After a tab is closed, the keyboard focus goes to its neighbor. The explanation of a refused drop stays until the next action. |
| Would it still hold with a completely different interface? | Yes. | No. |
| Where it is written | **`src/domain/`, and nowhere else.** | `src/state/updates/`, and nowhere else. |

So an update function never states a business rule: it asks the domain (`getNameErrorMessage`,
`canTreeItemMoveToFolder`, `createNewTreeItem`, `discardUnsavedChangesOfEntry`) and decides what the page does
with the answer. And the views decide nothing at all: what they need to know about tree items, they ask
the domain too.

## Views and services: what the difference is

Both meet the browser, in two different ways.

| | A view | A service |
| --- | --- | --- |
| What it is | A function: state in, description of a part of the page out. | Something started once, which keeps doing a job while the page is open. |
| Does it remember anything? | No. Called twice with the same state, it returns the same thing. | It may: a running timer, whether a mouse button is down. |
| Does it act on the browser? | No. It builds elements that are not in the page; a service puts them there. | Yes: that is what it is for. |
| How it hears about the state | It is given the state as an argument. | A state-following service subscribes to the store. A browser-listening service does not hear about the state at all (see below). |
| How it changes the state | By dispatching an action from an event listener. | By dispatching an action. |
| Named | `somethingView` | `startSomethingService` |

So the test for "is this a view?" is: **does it return elements that describe a part of the page?**
A piece of code that produces no elements is not a view, whichever folder it used to be in. Reading
which key an event is about produces no elements and remembers nothing: it is a plain helper about the
DOM (`src/dom/keyboard-events.ts`).

And the test for "may this be in a view's event listener?" is: **does the event mean one thing, which
the listener can say at once with an action?** A click on a row does. The name input losing the keyboard
focus does not: whether the user gave up the name is only known once the click that took the focus away
is over, and by looking at the page then. Waiting, remembering whether a mouse button is down, and
looking at the page are what a service does, so that one is a service
(`src/services/browser-listening/name-input-leaving-service.ts`), and the input's view has no listener
for it.

## The two kinds of service

Services differ in **what wakes them up**: what makes them do their job again.

| | A state-following service | A browser-listening service |
| --- | --- | --- |
| Woken by | A change of the state. | The browser: an event, or an observer of the page. |
| Which way it carries news | From the state to the browser. | From the browser to the state. |
| What it is given when started | The store, and the page that has been drawn. | The function `dispatch`, and not the store; and the page that has been drawn. |
| Can it read the state? | Yes. | No. It has nothing to read it with. |
| Does it matter when it is started? | Yes: the store tells its listeners in the order they subscribed. The page rendering service is first. | No. |
| Examples | Drawing the page, moving the keyboard focus, opening the folder a dragged tree item rests on. | Measuring the panels when the window is resized, noticing that the user left a name input. |
| Folder | `src/services/state-following/` | `src/services/browser-listening/` |

No service is both. A job that must be done both when the state changes and when the browser says
something is two services, one of each kind: measuring the panels is done that way.

**The compiler keeps the two apart.** The store exists in one place, `startApplication`, which hands
it to the state-following services and hands only `dispatch` to the browser-listening ones. A
browser-listening service that reads the state can't be written: it has nothing to read it with. Each
service declares its kind as the type of its start function (`StateFollowingServiceStarter` or
`BrowserListeningServiceStarter`), and `startApplication` keeps one list per type, so a service can't
be started as the other kind either.

The opposite mistake, a state-following service that listens to the browser, is one the compiler can't
see. The linter refuses it: `addEventListener` and the observers are not allowed in
`src/services/state-following/`.

**The compiler also keeps the page rendering service first.** The services work on elements that are
only in the page once it has been drawn. So the page rendering service returns a `DrawnPage` when it is
started, and every other service is started with one: there is no way to start a service before the
page is drawn, and a service that needs the panels is handed them and never has to look for them.

The details of all three are in [src/services/README.md](src/services/README.md).

## Which folder may use which

```
   domain        dom              Neither imports anything from the other folders.
     ▲            ▲
     │            │
   state          │               Imports domain only. Pure: no page, no timers.
     ▲            │
     │            │
   views ─────────┤               Import state, domain and dom.
     ▲            │
     │            │
  services ───────┘               Import views, state, domain and dom.
     ▲
     │
  start-application.ts            Starts the store and the services.
```

Inside `services`:

```
   state-following        browser-listening        Neither imports anything from the other.
          │                       │
          └───────────┬───────────┘
                      ▼
        the files of src/services/ itself          The two types of service, and what two services share.
```

- `domain` and `state` never touch the page. Nothing in them uses `document`, `window`, or a timer.
- `dom` knows nothing about SchemaDesk: it could be used for any other page.
- Views do not import services. There is no exception.

## The words the code uses

The names in the code are long on purpose: each one is meant to be understood without reading how it is
used. These are the words they are built from.

| Word | What it means |
| --- | --- |
| **layer** | One of the two halves of SchemaDesk: `Schema` (how the data is shaped) and `Data` (the data itself). Each has a tab in the navigation panel, and its own tree. |
| **tree item** | Anything in a tree: a folder or an entry. |
| **folder** | A tree item that contains other items. It is open (`isExpanded`) or closed. (The root folder is a folder too, but not an item.) |
| **entry** | A tree item that is not a folder: a composite, an enumeration, a collection, a chart. An entry can be opened in a tab; a folder can't. |
| **kind** | What sort of thing a tree item is: `folder`, `composite`, `enumeration`, `collection`, `chart`. |
| **root folder** (`ROOT_FOLDER`) | The folder that contains everything in a layer's tree: every tree item is inside it, directly or through the folders it is in. Its name is the layer's name: "Schema", "Data". It is a folder like the others, except that it is not an item: it has no row (the layer's tab and the tree itself stand for it), it is always open, and it can't be moved, renamed or removed. |
| **parent folder** | The folder a tree item is directly in (`parentFolderId`): a folder of the tree, or `ROOT_FOLDER`. |
| **save state** | Whether an entry is `new`, `modified` or `saved`. The first two show the "unsaved" dot. |
| **highlighted tree item** | The item drawn with a darker background: the entry of the selected tab, or the item clicked last. ARIA calls it "selected". |
| **current tree item** | The item of a tree that the keyboard focus was on last. The Tab key stops on it, and new items go into its folder. Not always the highlighted one. |
| **new tree item being named** | The item the user is typing a name for, after pressing a "+" button. It does not exist yet. |
| **open entry** | An entry that has a tab in the main panel. |
| **selected entry** | The open entry whose tab is selected: the one the main panel shows. |
| **tree item drag** | A tree item being dragged to another folder. |
| **drop target** | The folder that would take the dragged tree item if it were dropped now. |
| **refused drop** | A drop that a folder does not accept because it already has a tree item with that name, and the sentence that explains it. |
| **requested width** / **measured width** | The width the user asked for the navigation panel, and the width it really has on screen. They differ when the window is too narrow. |
| **focus request** | The state's way of asking for the keyboard focus to go to an element. |
| **action** | A small object that asks for something to be done to the state: `{ type: 'selectLayer', layer: 'Data' }`. |
| **update function** | A pure function that returns the next state: `selectLayer(state, layer)`. |
| **selector** | A pure function that works a value out from the state: `getOpenEntries(state)`. |
| **element in page** / **wanted element** | In `src/dom/`: an element that is really in the page, and a freshly built one that describes what it should become. |

### How names are formed

- A function is named after what it does or returns: `getFolderContents`, `isFolder`, `hasUnsavedChanges`,
  `canTreeItemMoveToFolder`, `moveTreeItemToFolder`.
- An **update function** is named after what it does to the state, as an order: `closeEntryTab`,
  `startNamingNewTreeItem`. It always returns a new state.
- An **action** has the name of the update function that carries it out, so it is an order too:
  `closeEntryTab`, never `entryTabClosed`. When an action is dispatched nothing has been done yet,
  and a name in the past would say that it has.
- A **view** ends in `View`; a **service** is started by `start…Service`, and the type of that function
  says which kind of service it is.
- A number says its unit: `MINIMUM_PANEL_WIDTH_IN_PIXELS`,
  `DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS`.
- A value that stands for "nothing" in a particular sense has a name: `ROOT_FOLDER`, `POINTER_OUTSIDE_TREE`,
  `NO_DROP_TARGET`.

## The files of `src/` itself

| File | What it is |
| --- | --- |
| `src/main.ts` | The script that `prototype.html` loads. It finds the element the application is drawn into and calls `startApplication`. Nothing else. |
| `src/start-application.ts` | `startApplication(applicationElement)`: creates the store and starts the six services. The page rendering service is first, and returns the `DrawnPage` that the others are started with, from two lists, one per kind. Returns the store, which the tests use to look at the state. Its header has the diagram of the loop. |
| `src/start-application.test.ts` | Tests of the whole loop on a simulated page (jsdom). See "Tests" below. |

`prototype.html` is the page. It holds one empty element, which the application is drawn into, and the
drawings of the icons (as SVG `<symbol>`s, which the icon views refer to by name).

## To change something

- **A new thing the user can do.**
  1. Write the update function, in the file of `src/state/updates/` for that part of the page, and name
     it after what it does to the state.
  2. Add an action with the same name to the `Action` type, in `src/state/actions.ts`.
  3. TypeScript now reports that `updateApplicationState` does not handle it. Add its `case`, which
     calls the update function.
  4. Dispatch the action from a view, in an event listener.
  5. Test the update function in `src/state/update-application-state.test.ts`.
- **A new thing to show.** Add it to the state (`application-state.ts`), set it in an update function,
  draw it in a view.
- **A value that can be worked out from the state.** Don't store it: write a selector in
  `src/state/state-selectors.ts`.
- **A business rule** (names, order, what a new tree item is like, what can be moved where, what happens to
  what was not saved): `src/domain/*`, never an update function.
- **Something that needs a timer, a measurement, or the browser outside of drawing.** A service. If a
  change of the state makes it do its job, it goes in `src/services/state-following/`; if the browser
  does, in `src/services/browser-listening/`; if both do, it is two services. Add its start function to
  the list of its kind in `start-application.ts`.
- **A new kind of tree item, or a kind offered by another layer.** `src/domain/tree-item-kinds.ts` and
  `src/domain/layers.ts`; its icon is a `<symbol>` in `prototype.html`.

## The rules that keep it simple

- Only the update functions decide what the state becomes. Views keep no data between two drawings.
- A business rule is written once, in `src/domain/`. The update functions ask it; they don't repeat it.
- The update functions and the domain never touch the page, and never change the object they are given.
  When nothing changes they return the very same object: that is how the store knows not to redraw.
- Views do not touch the page either: they build elements, and the page rendering service puts them in.
- What the page already knows stays in the page: the text in the name input is read when Enter is pressed.
- When an update function wants the keyboard focus somewhere, it says so in the state (`focusRequest`),
  and the keyboard focus service moves it.
- Sizes are the stylesheet's to decide. The two panel width measuring services read them into the state;
  nothing else measures the page.
- An element that comes and goes among elements that stay has an `id`: that is how the page updater
  tells them apart (see [src/dom/README.md](src/dom/README.md)).

## Tests

| Where | What they test | How |
| --- | --- | --- |
| `src/domain/tree-items.test.ts` | The business rules: order, names, new tree items, moves, unsaved changes. | Pure functions, no page. |
| `src/state/update-application-state.test.ts` | What every action does to the state, and the selectors. **Most behavior is tested here.** | Pure functions, no page. |
| `src/state/store.test.ts` | The store. | With a number as the state. |
| `src/dom/update-element-in-page.test.ts` | Building elements and updating the page. | On jsdom's simulated page. |
| `src/services/kinds-of-service.test.ts` | That the two kinds of service stay two different types, and that a `DrawnPage` can't be written by hand. | By the type check: nothing runs. |
| `src/start-application.test.ts` | The whole loop: which actions the views dispatch, and that the page and the focus follow the state. | On jsdom's simulated page. |
| `tests/*.spec.ts` | What only a real browser can show: layout, real dragging, screenshots. | Chromium, through Playwright. See [tests/README.md](tests/README.md). |

A rule is tested at the lowest level that can show it: in the update tests if it is about the state,
on the simulated page if it is about which events lead to which actions, in the browser only if it is
about what the browser does.

## Tools

| File | What it configures |
| --- | --- |
| `package.json` | The commands above. There are development dependencies only. |
| `tsconfig.json` | TypeScript, with the strict options on. |
| `.oxlintrc.json` | The linter (oxlint). It also holds the rules about services that the compiler can't check: what each kind may use, and who may create a `DrawnPage`. |
| `vite.config.ts` | The dev server and the build (Vite), and where the unit tests are (Vitest). |
| `playwright.config.ts` | The end-to-end tests: one browser, the dev server they run against, how screenshots are compared. |
