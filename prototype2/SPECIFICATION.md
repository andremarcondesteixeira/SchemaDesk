# SchemaDesk prototype 2: specification

**Status: draft for review.** Nothing in `prototype2/` is built yet. This
document says what will be built and how. Code is written only once the owner
has reviewed and refined it. The questions, with the answers given in review
so far, are listed in [section 10](#10-open-questions).

Each requirement has an identifier (`D-3`, `G-12`) so that it can be referred
to in review. An identifier is never reused. When a requirement is dropped, its
number stays unused.

**Starting values.** A value marked *(starting value)* is a first choice, not
a decision, and can change freely. The same holds for the exact wording of
every message quoted here.

## 1. Purpose

Prototype 2 is a new prototype of the SchemaDesk GUI, written from scratch in
React, with a design of its own. It replaces prototype 1, the first prototype,
which was deleted and is not a reference for anything in prototype 2: not its
code, not its look, not its behavior.

Prototype 2 does what sections 4 and 6 say. It has no care for assistive
technology: it is a prototype only. It is built on what the owner decided in
December 2026:

- the core models know nothing about storage or the GUI;
- a storage layer keeps what the user makes;
- a new entry is a draft until it is saved with Ctrl+S;
- the types of the Schema layer and of the Data layer are never mixed;
- the architecture is Functional Core, Imperative Shell, with the principles of
  DDD and of Clean Architecture, and errors are values, as in Rust (section 5);
- one selected tree item per tree, and a preview tab, as in Visual Studio Code.

**Not in scope:** the editors of the entries. An open entry's tab shows a
placeholder (`Composite "Order"`). Prototype 2 also has no renaming, no
deleting and no search.

## 2. Words used

These words are the ubiquitous language of the prototype. The code, the tests,
the messages on screen and this document all use them, and use nothing else
for the same things.

| Word | Meaning |
| --- | --- |
| **application layer** | One of the two halves of SchemaDesk: **Schema** (how the data is shaped) and **Data** (the data itself). Not to be confused with an *architectural* layer (section 5). |
| **tree** | The folders and entries of one application layer. Each application layer has exactly one tree. |
| **tree item** | A folder or an entry. |
| **folder** | A tree item that contains other tree items. A Schema folder and a Data folder are different things. |
| **root folder** | The folder that contains everything in a tree. It is named after its layer ("Schema", "Data"). It has no row, cannot be moved, and is always expanded. |
| **entry** | A tree item that is not a folder. |
| **entry kind** | Schema entries are **composites** or **enumerations**. Data entries are **collections** or **charts**. |
| **draft** | An entry the user created that was never saved. It exists only in the GUI. |
| **saved entry** | An entry that is in storage. |
| **expand / collapse** | What is done to a folder. A folder is never said to be "opened". |
| **open / close** | What is done to an entry. An entry is open while it has a tab in the main panel. |
| **selected tree item** | The one tree item of a tree that the user is working on: the one they clicked or reached with the keys last, or the entry of the selected tab. It is shown as selected. The Tab key stops on it, and new tree items go into its folder. Each tree has at most one. |
| **tab** | The tab of an open entry, in the row at the top of the main panel. |
| **selected tab** | The tab whose entry the main panel shows. |
| **preview tab** | A tab that shows an entry for a look only: its name is in italics, and the next entry opened for a look takes its place. There is at most one. |
| **kept tab** | A tab that stays open until the user closes it. |
| **cut tree item** | The tree item the user cut with Ctrl+X, waiting to be moved with Ctrl+V. |
| **drop target** | The folder that would take the dragged tree item if it were dropped now. |
| **refused drop** | A move a folder does not accept, and the sentence that explains why. |

## 3. Technology

| ID | Requirement |
| --- | --- |
| T-1 | **React** and **TypeScript**, built with **Vite**. |
| T-2 | **Runtime dependencies: `react` and `react-dom` only.** No state library, no router, no UI kit, no CSS-in-JS. Anything else is added only with the owner's approval. |
| T-3 | **Vanilla CSS.** Plain `.css` files with no preprocessor and no CSS modules. The stylesheets are organized in **cascade layers** (`@layer`), whose order is declared once (see S-CSS-1). |
| T-4 | Page layout with **CSS Grid**: the navigation panel, the resize handle and the main panel are three columns of one grid. Rows of things (the "+" buttons, a tree row, the row of tabs) use **Flexbox**. Floats, absolute positioning for layout, and fixed pixel sizes for panels are not used. |
| T-5 | TypeScript with every strict option on, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` included. No `any`. No type assertion (`as`) unless a comment explains why the compiler cannot see what the code knows. |
| T-6 | Tests: **Playwright** (Chromium) for the acceptance tests, which start every feature (Q-1). **Vitest** with **React Testing Library** and `@testing-library/user-event`, on jsdom, for the integration and unit tests. |
| T-8 | The font is **Atkinson Hyperlegible**, served from an npm package and not from another site. |
| T-9 | The page has a **Content-Security-Policy**: scripts, stylesheets and fonts come only from the page's own server, with no inline `<script>` or `<style>`. |

### Cascade layers

| ID | Requirement |
| --- | --- |
| S-CSS-1 | One file declares the order of the layers, and is loaded first: `@layer reset, tokens, base, layout, components, states;` |
| S-CSS-2 | `reset`: the browser defaults that get in the way. `tokens`: the custom properties (colors, spaces, sizes, radii, font). `base`: elements with no class (body, buttons, inputs). `layout`: the page grid and the panels. `components`: one file per component, its classes named after it. `states`: selected, preview, drop target, refused drop, cut, focus ring. |
| S-CSS-3 | No `!important`. A rule that must win goes in a later layer. |
| S-CSS-4 | Every color, space and size comes from a token. A token is added when a style first needs it. |

## 4. The core: application layers, trees and their rules

The core is the business. It does not know that there is a screen, tabs, a
keyboard, or storage. A rule belongs to the core when it would still hold with
a completely different interface.

### Separate types for each application layer

| ID | Requirement |
| --- | --- |
| D-1 | The Schema layer and the Data layer have **separate types** for everything: their folders, their entries, their entry kinds, their ids and their trees. |
| D-2 | **The application layer is never a type parameter**, and no type is indexed or mapped by the layer. |
| D-3 | No union mixes the two layers, such as a union of a Schema entry and a Data entry, even a discriminated one. The **only** exception is the row of tabs (G-40), which holds tabs of entries of both layers, each tab saying its layer. |
| D-4 | Code that is the same for both trees may be written once, generic over the folder and entry types of a tree. It is never generic over a layer. |
| D-5 | Ids are typed by layer and by kind of tree item. A Schema id is not accepted where a Data id is expected, nor a folder id where an entry id is, nor a plain `string` where any id is. |

### Rules of a tree

| ID | Requirement |
| --- | --- |
| D-10 | Every tree item is in exactly one folder: a folder of the same tree, or the root folder. |
| D-11 | **A name is required.** The typed text is trimmed. An empty result is refused with `Enter a name.` A name exists only once it has been checked: only the function that checks it can make one. |
| D-12 | **Two folders directly in the same folder cannot have the same name, and neither can two entries** (of any kind), compared without case and after Unicode normalization (NFC). A folder and an entry can have the same name: a folder "Sales" and an entry "sales" can be in the same folder. The refusal says `A folder "Sales" already exists in this folder.` or `An entry "Order" already exists in this folder.` (Decided in review, OQ-2.) |
| D-13 | **Order inside a folder:** folders first, then entries, each group in natural order (`Item 2` before `Item 10`), case-insensitive. |
| D-14 | **Moving a tree item into a folder is refused** when the tree item is already directly in that folder, when the folder is the tree item itself or is inside it, or when the folder already has a folder of that name (for a folder being moved) or an entry of that name (for an entry being moved), as D-12 says. The core gives the reason. There is no way to move a tree item without these checks. |
| D-15 | A tree item never moves to the other layer's tree. The types make that impossible (D-1). |
| D-16 | Every tree item has an id that is unique in its tree. |

## 5. Architecture

### The architectural layers

The owner's direction: *"Things are recovered from this storage interface, the
core models them not caring about storage or gui and the gui only displays data
and allows the user to interact with the app."* And, later: *"architectural/module
layers should strictly follow the IoC principle"*, and *"The gui talks to the core
only."* Then: *"the architecture is Functional Core, Imperative Shell, using DDD
principles and Clean Architecture principles"*, *"I dont want an anemic
domain/core"*, *"I want you using a Result monad and an Option monad instead,
similar to Rust"*, and, for the errors that nobody expects, *"do not crash the
application. Use a global error handler for unexpected errors and warn the
user."*

```
        ┌──────────────────────────────┐        ┌────────────────────────┐
        │  gui/                        │        │  storage/              │
        │  React components, GUI state │        │  keeps the trees       │
        └──────────────┬───────────────┘        └───────────┬────────────┘
                       │ asks the shell                     │ implements the repositories
                       ▼                                    ▼
                ┌──────────────────────────────────────────────────┐
                │  core/                                           │
                │    the shell of each tree: imperative, no rule;  │
                │    declares the repositories it needs            │
                │        │ asks the tree to decide                 │
                │        ▼                                         │
                │    the functional core: each tree an aggregate,  │
                │    with every rule of it; pure, values in and    │
                │    values out                                    │
                └──────────────────────────────────────────────────┘

        main.tsx knows all three: it gives the storage to the core,
        and the shell of each tree to the GUI.
```

### Words of the architecture

| Word | Meaning |
| --- | --- |
| **functional core** | The part of `core/` that holds the domain: each tree as an aggregate, with its entities, its value objects and every rule of it. It is pure (A-7). |
| **shell** | The imperative part of `core/`, around the functional core, one for each tree. It declares the repositories it needs. For each thing the user can do, it asks the aggregate to decide, has the domain event stored, and keeps the new tree. It decides nothing itself (A-9). |
| **aggregate** | A tree, with everything in it, as one unit that keeps its rules (D-10 to D-16) true. Only its own module can make one or change it (A-8). |
| **entity** | Something known by its id, not by what it holds: a tree item (D-16). |
| **value object** | An immutable value, known by what it holds, made only by the function that checks it: a name (D-11), an id (D-5). |
| **domain event** | A value that says what changed in an aggregate: a folder was created, a tree item was moved. A change of the aggregate gives it, and the shell has the repository store it (ST-2). |
| **repository** | What the shell of a tree needs from whatever keeps that tree: reading it whole, and storing each domain event. The core declares it; storage implements it. |
| **Result**, **Ok**, **Err** | The value of something that can fail, as in Rust: `Ok` with what it gives, or `Err` with an error that explains itself (A-20, A-22). |
| **Option**, **Some**, **None** | A value that may be absent, as in Rust: `Some` with the value, or `None` (A-20, A-21). |
| **error reading the Schema tree**, **error reading the Data tree** | What the `Err` of a reading of a tree holds, when the tree could not be read: the reason storage gives, if it gives one (ST-9, A-22). Each tree has its own. *(Named by the owner.)* |

### Which layer knows which

| ID | Requirement |
| --- | --- |
| A-1 | `src/core/` imports nothing from the other folders, and nothing from React or the browser. It is TypeScript functions and types: for each tree, its functional core and its shell (A-7 to A-9), and `Result` and `Option` (A-20). What it needs from outside itself, a repository of each tree, it declares in its own words, and it offers the rest of the application the shell of each tree. |
| A-2 | `src/storage/` imports `core/` only, and knows no other layer, not even in a name or a comment. It holds the in-memory storage, which implements the repositories that the core declares. |
| A-3 | `src/gui/` talks to the core only: it imports `core/` and nothing from `storage/`, and knows no other layer, not even in a name or a comment. It is given the shell of each tree as a dependency (inversion of control), never anything made by storage, and knows none of the repositories the core needs. |
| A-4 | `src/main.tsx` is the only place that knows every layer: it creates the in-memory storage, gives it to the core as the repository of the trees, gives the GUI the shells the core gives back, and connects the global error handler (A-23). |
| A-5 | These import rules are enforced by the linter, not left to review. |
| A-6 | Every folder has a `README.md` that describes each of its files. |

### Functional Core, Imperative Shell, with a domain that is not anemic

| ID | Requirement |
| --- | --- |
| A-7 | **The functional core is pure.** It holds no promise, no input or output, no clock, no random value, no mutation and no `throw`, and imports nothing from the shell: values in, values out. The linter enforces what it can of this (A-5). |
| A-8 | **The domain is not anemic: each tree is an aggregate that owns its rules.** The type of a tree and every rule that changes it (D-10 to D-16) are in one module, and the type is opaque: no code outside that module can make a tree or change one, so no rule can be gone around (D-11, D-14). Every change the user can make to a tree is a function of its aggregate, which gives a `Result`: `Ok` with the new tree and its domain event, or `Err` with the reason the change is refused. A tree item is an entity, and a name and an id are value objects. |
| A-9 | **The shell has one function for each thing the user can do** (read a tree, create a folder, move a tree item, save a draft), each with its own input and its own `Result`, and no function that takes the thing to do as an argument. Such a function asks the aggregate to decide, gives back the `Err` of a refusal, has the domain event stored by the repository, gives back the `Err` of the storing, and keeps the new tree. It holds no rule: its only branches are on `Ok` and `Err`. **The changes of one tree are made one at a time**: the shell starts a change only once the storing of the change before it has resolved, and a change the user asks for meanwhile waits its turn, and is decided only then, so that each one is decided on the tree as the one before it left it, and nothing on screen claims what is not stored yet (ST-8). (Decided in review.) |

### Clean Architecture

| ID | Requirement |
| --- | --- |
| A-15 | **The dependencies point inwards**: the GUI and storage depend on the shell, and the shell on the functional core, never the other way (A-1 to A-3). |
| A-16 | **The GUI is humble**: it shows and it forwards. Every decision is the core's (A-11), so what the GUI holds of its own is only what is about the screen (A-10). |
| A-17 | **Only the core's types cross a boundary.** Storage turns its own representation into the core's types, inside storage. The GUI is given the core's types, and never a shape of storage's. |
| A-18 | **The names say what the application is about.** Folders and files are named after the domain (the trees, their folders and entries, the layers), never after a framework or a pattern. |

### Results, absent values and errors

| ID | Requirement |
| --- | --- |
| A-20 | `Result<T, E>` (`Ok`, `Err`) and `Option<T>` (`Some`, `None`) are written in `core/`, as Rust has them (T-2: no library). Each is an immutable object, with the methods that chain as Rust's do: `map`, `andThen`, `mapErr`, `unwrapOr`, `okOr`, `match`, and `isOk`, `isErr`, `isSome` and `isNone`, which narrow the type. |
| A-21 | **No code of ours uses `undefined` or `null` to mean "no value"**: a value that may be absent is an `Option`, in the core, in storage and in the GUI. `undefined` and `null` appear only where React or the browser hand them to us or require them, and are turned into an `Option`, or out of one, right there. |
| A-22 | **An expected failure is an `Err`**: a change that a rule of a tree refuses, a reading or a storing that went wrong. Nothing of ours throws for it, and a promise of ours always resolves, to `Ok` or to `Err`, so that the type of every reading and every storing says that it can fail, and the compiler makes the caller handle it. Only the outermost edge catches: where a real storage or a browser API can throw, the throw is turned into an `Err` there. |
| A-23 | **An unexpected error (a bug) does not stop the application.** It is the only thing that throws or rejects. A global error handler takes every one of them, from React's root (`onUncaughtError`, `onCaughtError`) and from the window (`error`, `unhandledrejection`). It writes the error to the console, warns the user (G-90), and the application keeps running. |

### Storage

| ID | Requirement |
| --- | --- |
| ST-1 | Storage keeps **the Schema tree with everything it can hold, and the Data tree with everything it can hold**: every folder, and every saved entry with its kind, name and folder. |
| ST-2 | Its operations are separate for each layer, with that layer's own types. There is no method that takes a layer as an argument. **Storage has one operation for each kind of change** (store a new folder, store a move, store a saved entry), each added when a feature first needs it, and each tree is read whole, once, at start (ST-9). Each kind of change is one kind of domain event, and its operation stores that event (A-8, A-9). (Decided when storage was built, OQ-4.) |
| ST-3 | The in-memory implementation keeps the trees in memory only. The application starts with both trees empty, with no example content, and reloading the page starts from empty trees again (decided in review, OQ-3). |
| ST-4 | **A folder is stored as soon as it is created, even empty.** |
| ST-5 | **Every change the user makes is stored as soon as possible.** Creating a folder, moving a tree item and saving a draft are each stored right away. |
| ST-6 | **Drafts are never stored** (G-60). |
| ST-7 | The repositories of the trees are asynchronous, so that a real storage can replace the in-memory one later without changing the core or the GUI. Each operation returns a promise that always resolves, to `Ok` or to `Err` (A-22), and never rejects. The in-memory implementation resolves at once. |
| ST-8 | When a write fails, the user is told in words what was not stored, and nothing on screen claims that it was. (The in-memory storage does not fail, but its tests use a failing fake.) |
| ST-9 | At start, the GUI reads both trees through the core, which reads them from storage. It shows a loading state until they arrive, and an error that explains itself if they do not: "Loading the schema items…", and "The schema items could not be read." followed by the reason storage gives, if it gives one; the same with "data items" for the Data tree. *(starting values)* |

### GUI state

| ID | Requirement |
| --- | --- |
| A-10 | What is only about the screen lives in the GUI and **never in the core models**: the tabs (which entries have one, their order, which is the preview tab, which is selected), which entries are drafts, which folders are expanded, the selected tree item of each tree, the tree item being named, the cut tree item, the drag, the refused drop, and the width the user gave the navigation panel. |
| A-11 | A change of the GUI state asks the core for every business rule and never states one itself. How React holds the GUI state (state, reducers, context) is decided when it is built. |
| A-12 | Side effects (asking the core to store a change, moving the keyboard focus, timers) are kept out of the code that computes the next GUI state, so that it can be tested as pure functions. |
| A-13 | Each layer has its own GUI state type and its own actions, following D-1 to D-4. |
| A-14 | A value that can be worked out from the state is not stored. For example, the tree items visible from top to bottom are worked out from the tree and its expanded folders. |

## 6. The GUI

### Layout

| ID | Requirement |
| --- | --- |
| G-1 | The page is one grid of three columns: the **navigation panel** on the left, the **resize handle**, and the **main panel** on the right. It fills the window. |
| G-2 | The navigation panel starts at 24rem *(starting value)*. Neither panel can be narrower than 160 px *(starting value)*. When the window is too narrow for the width the user asked for, the navigation panel gets narrower than asked, and gets the asked width back when the window widens. |

### Navigation panel: layer tabs

| ID | Requirement |
| --- | --- |
| G-10 | A row of two tabs, **Schema** and **Data**. Schema is selected at start. |
| G-11 | Arrow keys move between them and wrap around. Home and End go to the first and last. Moving selects (the focus and the selection go together). |
| G-12 | The panel of the selected layer shows its "+" buttons, then its tree. The tree of the other layer keeps its state (expanded folders, selected tree item) while hidden. |

### "+" buttons and naming a new tree item

| ID | Requirement |
| --- | --- |
| G-20 | Schema has **+ Enumeration**, **+ Composite**, **+ Folder**, in that order *(starting value)*. Data has **+ Folder**, **+ Collection**, **+ Chart** *(starting value)*. |
| G-21 | Pressing a "+" button shows a name input in the folder of the selected tree item (inside it, if it is a folder; in the root folder if no tree item is selected), at the place where an item of that kind will go (D-13). That folder is expanded. The input gets the focus. |
| G-22 | **Enter** submits. A refused name (D-11, D-12) stays in the input, with its error message under it. Typing clears the error. |
| G-23 | **Escape** gives up and returns the focus to the "+" button. Clicking or tabbing elsewhere gives up too, and leaves the focus where the user put it. |
| G-24 | Pressing another "+" button while naming starts over with an empty input of the new kind. |
| G-26 | A new **folder** is created and stored at once (ST-4), and becomes the selected tree item. A new **entry** is created as a **draft** (G-60), becomes the selected tree item, and opens in a new **kept** tab, which is selected. |
| G-27 | Keys composing a character in an input method editor (IME) are not taken as Enter or Escape. |

### The tree

| ID | Requirement |
| --- | --- |
| G-30 | The tree is a list nested by folders: what an expanded folder holds is shown under it, indented. |
| G-31 | A row shows: for a folder, a chevron that turns when it is expanded; the icon of the kind; the name; and for a draft, the unsaved dot. The selected tree item's row is shown as selected. |
| G-33 | Only one tree item is a stop for the Tab key: the selected tree item, otherwise the first. |
| G-34 | Keys: Down and Up select the next and previous visible tree item. Home and End select the first and last. Right expands a collapsed folder, or selects the first item inside an expanded one. Left collapses an expanded folder, or selects the parent folder. Selecting with the keys opens nothing. Enter or Space on a folder, or a click on it, selects it and expands or collapses it. On an entry, see G-46 and G-47. |
| G-35 | An expanded folder with nothing in it shows "Empty". A tree with nothing in it shows "No schema items yet." or "No data items yet." *(starting values)* |
| G-36 | Clicking the empty space of the tree leaves it with no selected tree item. |

### Moving tree items

| ID | Requirement |
| --- | --- |
| G-50 | **Dragging.** A row can be dragged onto a folder (into it), onto an entry (into that entry's folder), or onto the tree's empty space (into the root folder). The drop target is outlined, and the whole tree is outlined for the root folder *(starting value)*. A folder that would refuse the move (D-14) does not accept the drop. If the reason is a name conflict, its explanation is shown under the folder. The explanation stays after the drag, until the user does something else. |
| G-51 | A collapsed folder under the dragged tree item expands after it has stayed there 600 ms *(starting value)*. |
| G-52 | **With the keyboard.** Ctrl+X (⌘X on a Mac) cuts the selected tree item. Ctrl+V on a folder moves it into that folder. Ctrl+V on an entry moves it into that entry's folder. Ctrl+Shift+V moves it to the root folder. Escape leaves it where it is. While an item is cut, it is drawn as cut, and a line under the tree recalls the keys. A refused move shows its reason under the destination folder, as a refused drop does (G-50): `"Order" is already in "Sales".`, `"Sales" can't be moved into itself.`, or the name conflict of D-12. |
| G-53 | After a move, the moved tree item is the selected one and has the focus, and the destination folder is expanded. A move is stored at once (ST-5). |

### Main panel: the tabs of open entries

| ID | Requirement |
| --- | --- |
| G-40 | One row of tabs holds the open entries of **both** layers. The tabs are kept in one list, in the order of the row. Each tab is the tab of an entry of one layer, and says which layer (the exception of D-3). An entry never has two tabs. While no tab is open, the main panel says `No entry open.` *(starting value)* |
| G-41 | Selecting a tab shows its entry's placeholder, makes its entry the selected tree item of its tree, and expands the folders around it. It does not change the selected layer, nor the selected tree item of the other tree. |
| G-42 | Arrow keys move between tabs and wrap around, across both layers. Home and End go to the first and last. Delete or Backspace closes the focused tab. |
| G-43 | Each tab has a close button for the mouse, which is not a Tab key stop. The button and the tab form one visual tab. Tabs do not stretch to fill the row. |
| G-45 | The selected tab is scrolled into view when the row overflows. |
| G-46 | **The preview tab.** A click on an entry in a tree selects it and opens it in the **preview tab**, which is selected. The preview tab shows the entry's name in italics. There is at most one preview tab in the row, whatever the layer. Opening another entry for a preview replaces the entry of the preview tab, in the same place in the row. When there is no preview tab, it is added at the end of the row. An entry that already has a tab is not opened again: its tab is selected. |
| G-47 | **Keeping a tab.** A preview tab becomes a kept tab when the user double-clicks its entry in the tree, double-clicks the tab, or changes the entry (once entries have editors). A double click on an entry that has no tab opens it straight in a new kept tab at the end of the row. A kept tab stays open until the user closes it. For the keys that preview and keep from the keyboard, see OQ-11. |

### Drafts and saving

| ID | Requirement |
| --- | --- |
| G-60 | **A new entry is a draft.** It is shown in its tree and in its tab with the unsaved dot, and is not in storage. Its tab is always a kept tab. |
| G-61 | **Ctrl+S** (⌘S on a Mac), pressed anywhere in the application, **saves the entry of the selected tab** when it is a draft. It is then stored (ST-5), and loses its unsaved dot. The browser's "save page" is prevented. |
| G-62 | Ctrl+S with no tab open, or on a saved entry, does nothing. |
| G-63 | **Closing a draft's tab asks for confirmation first** (decided in review, OQ-6), whether it is closed with the close button or with Delete or Backspace. A modal dialog asks `Discard "Order"? It was never saved.`, with two buttons: **Keep** (which has the focus when the dialog opens) and **Discard**. Escape is the same as Keep. Keep closes the dialog and leaves the tab open. Discard closes the tab, and the draft leaves the tree. A saved entry's tab closes without asking. |
| G-64 | A draft can be moved like any tree item. It stays a draft, and nothing is stored. When it is saved, it is stored in the folder where it is then. |
| G-65 | Moving a folder that contains drafts stores the folder and its saved contents, and leaves the drafts as drafts, still inside the folder. |

### Resizing the panels

| ID | Requirement |
| --- | --- |
| G-70 | The resize handle between the panels can be dragged with the pointer. The resize cursor stays over the whole page during the drag. |
| G-71 | With the handle focused, Left and Right change the width by 16 px *(starting value)*. Home and End go to the narrowest and widest allowed. |

### Keyboard, throughout

| ID | Requirement |
| --- | --- |
| G-80 | Everything can be done with the keyboard alone. |
| G-85 | The keyboard focus is never lost to `<body>` after an action. |

### Unexpected errors

| ID | Requirement |
| --- | --- |
| G-90 | When an unexpected error happens (A-23), a banner above the panels says `Something unexpected went wrong, and what you just did may not have worked.` *(starting value)*, with a close button. It stays until the user closes it, and the application keeps running under it. There is at most one banner: another unexpected error while it is shown leaves it as it is. It promises nothing about the user's work, because reloading the page empties the trees (ST-3). |

## 7. Quality

| ID | Requirement |
| --- | --- |
| Q-1 | **Strict ATDD in nested cycles, with no exceptions**, as the skill `ai-agents-development-methodology` describes. Every feature starts with a Playwright acceptance test seen failing, then an integration test and unit tests seen failing, made green from the innermost out. An integration test is left out only when it would check nothing that the other two levels do not, and the task file says why. Every feature has unit tests. |
| Q-2 | **100 % coverage** of statements, branches, functions and lines by the Vitest suite (unit and integration tests), always, with no file left out. The run fails below it. Lines that only the acceptance tests run do not count. |
| Q-3 | Each loop of the cycle is a **task**, kept in a file of the task board, `prototype2/tasks/` (format in its README). The tasks are created from this specification, and each top-level task names the requirements it carries out. |
| Q-4 | The code follows the principles of the Quality Check, and the Quality Check runs when a task is finished (`AGENTS.md`). |
| Q-5 | Names are long and describe what they name. Every file starts with a comment that says what it is for. Every exported function, type, component and property is documented. |
| Q-6 | Rules are enforced by the types first, then by the linter, and only last by documentation. |
| Q-7 | Acceptance tests, integration tests and the unit tests of components go through what the user sees and does: visible text, labels, the native roles of elements (a button, a text box), and the ARIA roles and states of an element that has no native role for what it is (a tab, which is selected or not). They never use CSS classes or test ids. Core functions and the code that computes the GUI state are unit-tested as pure functions. |

## 8. Folders of `prototype2/`

```
prototype2/
  SPECIFICATION.md        this file
  tasks/                  the task board: one file per task (Q-3)
  README.md               commands, the map of the folders, how the code works
  index.html              the page, with its Content-Security-Policy and the icon symbols
  package.json, tsconfig.json, vite.config.ts, playwright.config.ts, the linter's configuration
  src/
    main.tsx              creates the in-memory storage, gives it to the core, connects the global error handler, and renders the application
    core/                 the domain (section 4): the functional core and the shell of each tree, Result and Option (section 5)
      schema-layer/       the Schema tree: its aggregate, with its types and rules, and its shell
      data-layer/         the Data tree: its aggregate, with its types and rules, and its shell
      folder-trees/       what both trees share (D-4), and names
    storage/              the in-memory storage, repository of the trees (section 5)
    gui/                  React: components and the GUI state
  styles/                 the cascade layers (section 3), one file per component
  tests/                  the Playwright acceptance tests
```

## 9. How it will be built

The work goes one task at a time (Q-1, Q-3), each committed. A Quality Check
follows each finished top-level task, with every task nested in it (Q-4). The
tasks are on the board, `tasks/`, and are done in the
order of this table:

| Task | What it carries out |
| --- | --- |
| T01 | The application opens with its two panels, and the project's tools |
| T02 | The layer tabs |
| T03 | The trees come from storage, and start empty |
| T12 | `Result` and `Option` (A-20, A-21) |
| T13 | Expected failures are values: the repositories always resolve (A-22, ST-7) |
| T14 | The shell of each tree, and a functional core that the linter keeps pure (A-1, A-3, A-4, A-7, A-9) |
| T15 | An unexpected error warns the user, and the application keeps running (A-23, G-90) |
| T16 | An error thrown while a panel is drawn leaves the other panel working, and warns the user (A-23, G-90, OQ-12) |
| T04 | Adding folders and entries, and drafts |
| T05 | Selecting tree items and expanding folders |
| T06 | The tabs of open entries: preview and kept |
| T07 | Saving drafts with Ctrl+S, and discarding them |
| T08 | Moving with the keyboard |
| T09 | Moving by dragging |
| T10 | Resizing the panels |
| T11 | The keyboard throughout |

**The architecture of section 5 comes before the first rule of a tree.** T12
to T15 were added after T04 to T11 were written, and are done before them, so
that the first rule (T04.02.01) is built in an aggregate (A-8), behind a shell
(A-9), and gives a `Result`. Each task of T04 to T11 is brought in line with A-7
to A-23 when it starts.

**The core and storage are not built first, on their own.** Under ATDD every
feature starts from an acceptance test in the browser and goes inward. So
each rule of the core and each part of storage is built inside the first
feature that needs it, as a nested task. For example, the rule that a name is
required is T04.02.01, inside "adding a folder".

**Adding tree items comes before navigating the tree.** Storage starts empty
(ST-3), so the acceptance tests create every tree item through the page. That
is why T04 (adding) comes before T05 (selecting and navigating), and why, until
T05.08, a new tree item goes into the root folder.

## 10. Open questions

These need the owner's decision. Each says what this draft assumes until then,
or what the owner decided in review.

| # | Question | Assumed for now |
| --- | --- | --- |
| OQ-1 | Prototype 1's unfinished refactoring was committed as `8eff448` ("Interrupted claude work"), and does not compile at that commit. Is prototype 1 frozen as it is, or should it go back to its last working commit? **Moot:** prototype 1 was deleted (commit 3c57dd4). |
| OQ-2 | Does D-12 (no two items with the same name in a folder) cover folders and entries together, as in prototype 1? The decision log of 2026-12-09 says "no 2 entries". | **Decided:** no two folders with the same name in the same parent folder, and no two entries either. See D-12. |
| OQ-3 | Should the in-memory storage start with example trees, so that there is something to look at, or empty? | **Decided:** empty. See ST-3. |
| OQ-4 | The storage interface: whole trees (read the Schema tree, write the Schema tree), or one operation per change (store a folder, store a move, store a saved entry)? | **Decided:** one operation per change. See ST-2. |
| OQ-5 | Ctrl+S with nothing to save: announce "Nothing to save.", or stay silent? | **Dropped** with the care for assistive technology: it does nothing (G-62). |
| OQ-6 | Should closing a draft's tab ask for confirmation first? | **Decided:** yes, it asks first. See G-63. |
| OQ-7 | The focus ring on a highlighted row is 2.8:1 in prototype 1, where 3:1 is required. Which colors? | **Dropped** with the care for assistive technology. |
| OQ-8 | Should Ctrl+S save only the selected tab's draft, or every draft (Ctrl+Shift+S, for example)? | Only the selected tab's. |
| OQ-9 | Prototype 1's TODO lists improvements not in prototype 1 (a "Move to…" menu, type-ahead in the trees). Are any of them in scope for prototype 2? | No. |
| OQ-10 | Any conventions for React itself: function components only, one component per file, hooks named `use…`, and no `useEffect` for what can be computed while rendering. | Yes to all four. |
| OQ-11 | Which keys preview and keep an entry from the keyboard, in place of the click and the double click (G-46, G-47)? | Space on an entry opens it in the preview tab. Enter on an entry opens it in a kept tab, or keeps its preview tab. |
| OQ-12 | An unexpected error thrown while React draws a part of the page leaves that part with nothing to draw (A-23, G-90). What does the user see in its place? | Each of the two panels has its own error boundary. The panel where it happened shows, in place of its content, `The navigation panel could not be drawn.` or `The main panel could not be drawn.` *(starting values)*, with no advice to reload, since reloading empties the trees (ST-3); the other panel keeps working, and the banner of G-90 is shown. |
| OQ-13 | Where does the keyboard focus go once the banner of an unexpected error is closed (G-85, G-90)? | Back to what had it before the close button got it, so that a user who went up to the banner from a tree goes back there. When nothing had it, nothing has it after: the focus was not lost, since it was nowhere. |
