# SchemaDesk prototype 2: specification

**Status: draft for review.** Nothing in `prototype2/` is built yet. This
document says what will be built and how. Code is written only once the owner
has reviewed and refined it. The questions, with the answers given in review so far, are listed in
[section 10](#10-open-questions). Each requirement has an identifier (`D-3`,
`G-12`) so that it can be referred to in review.

## 1. Purpose

Prototype 2 is a new prototype of the SchemaDesk GUI, written from scratch in
React. It replaces `prototype/`, the prototype in plain TypeScript. Prototype 1
stays in the repository, unchanged, as a reference for behavior.

Prototype 2 does everything prototype 1 does (sections 4 and 6), plus what the
owner decided in December 2026:

- the core models know nothing about storage or the GUI;
- a storage layer keeps what the user makes;
- a new entry is a draft until it is saved with Ctrl+S;
- the types of the Schema layer and of the Data layer are never mixed.

**Not in scope:** the editors of the entries. An open entry's tab shows a
placeholder (`Composite "Order"`), as in prototype 1. Prototype 2 also has no
renaming, no deleting and no search. They are not in prototype 1 either.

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
| **tab** | The tab of an open entry, in the row at the top of the main panel. |
| **selected tab** | The tab whose entry the main panel shows. |
| **current tree item** | The tree item that last had the keyboard focus in a tree. The Tab key stops on it, and new tree items go into its folder. |
| **highlighted tree item** | The tree item drawn with a darker background: the entry of the selected tab, or the tree item clicked last. |
| **cut tree item** | The tree item the user cut with Ctrl+X, waiting to be moved with Ctrl+V. |
| **drop target** | The folder that would take the dragged tree item if it were dropped now. |
| **refused drop** | A move a folder does not accept, and the sentence that explains why. |
| **announcement** | A sentence said to assistive technology through a live region. |

## 3. Technology

| ID | Requirement |
| --- | --- |
| T-1 | **React** and **TypeScript**, built with **Vite**. |
| T-2 | **Runtime dependencies: `react` and `react-dom` only.** No state library, no router, no UI kit, no CSS-in-JS. Anything else is added only with the owner's approval. |
| T-3 | **Vanilla CSS.** Plain `.css` files with no preprocessor and no CSS modules. The stylesheets are organized in **cascade layers** (`@layer`), whose order is declared once (see S-CSS-1). |
| T-4 | Page layout with **CSS Grid**: the navigation panel, the resize handle and the main panel are three columns of one grid. Rows of things (the "+" buttons, a tree row, the row of tabs) use **Flexbox**. Floats, absolute positioning for layout, and fixed pixel sizes for panels are not used. |
| T-5 | TypeScript with every strict option on, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` included. No `any`. No type assertion (`as`) unless a comment explains why the compiler cannot see what the code knows. |
| T-6 | Tests: **Vitest** with **React Testing Library** and `@testing-library/user-event`, on jsdom, for everything that does not need a real browser. **Playwright** (Chromium) for what does: layout, real dragging, scrolling, forced colors. |
| T-7 | Linter: **oxlint**, with its React and React hooks rules on. (typescript-eslint does not support TypeScript 7 yet.) |
| T-8 | The font is **Atkinson Hyperlegible**, served from an npm package and not from another site. |
| T-9 | The page has a **Content-Security-Policy**: scripts, stylesheets and fonts come only from the page's own server, with no inline `<script>` or `<style>`. React's `style` prop is set through the CSSOM, which this policy allows; it is used only for the one value that the state decides (the navigation panel's width, as a CSS custom property). |

### Cascade layers

| ID | Requirement |
| --- | --- |
| S-CSS-1 | One file declares the order of the layers, and is loaded first: `@layer reset, tokens, base, layout, components, states, forced-colors;` |
| S-CSS-2 | `reset`: the browser defaults that get in the way. `tokens`: the custom properties (colors, spaces, sizes, radii, font). `base`: elements with no class (body, buttons, inputs). `layout`: the page grid and the panels. `components`: one file per component, its classes named after it. `states`: drop target, refused drop, cut, highlighted, focus ring. `forced-colors`: the `@media (forced-colors: active)` rules. |
| S-CSS-3 | No `!important`. A rule that must win goes in a later layer. |
| S-CSS-4 | Every color, space and size comes from a token. The tokens of prototype 1 (`prototype/styles/tokens.css`) are the starting point. |
| S-CSS-5 | Every pointer target is at least 24 × 24 px (WCAG 2.5.8). |

## 4. The core: application layers, trees and their rules

The core is the business. It does not know that there is a screen, tabs, a
keyboard, or storage. A rule belongs to the core when it would still hold with
a completely different interface.

### Separate types for each application layer

| ID | Requirement |
| --- | --- |
| D-1 | The Schema layer and the Data layer have **separate types** for everything: `SchemaFolder` and `DataFolder`, `SchemaEntry` and `DataEntry`, `SchemaEntryKind` and `DataEntryKind`, `SchemaFolderId` and `DataFolderId`, `SchemaEntryId` and `DataEntryId`, `SchemaTree` and `DataTree`. |
| D-2 | **The application layer is never a type parameter**, and no type is indexed or mapped by the layer. There is no `Entry<Layer>`, and no `Record<Layer, …>` of tree types. |
| D-3 | No union mixes the two layers, such as `SchemaEntry \| DataEntry`, even a discriminated one. The **only** exception is the row of tabs (G-40): `SchemaEntryTab \| DataEntryTab`. |
| D-4 | The rules that are the same for both trees are written once, as a **generic tree over its item types**: `FolderTree<FolderOfTree, EntryOfTree>`. Its type parameters are the folder and entry types of one layer, never a layer. The owner chose this ("option 2") over writing each tree out in full. |
| D-5 | Ids are typed by layer and by kind of tree item: `schema-folder-${number}`, `schema-entry-${number}`, `data-folder-${number}`, `data-entry-${number}`. A Schema id is not accepted where a Data id is expected, nor a folder id where an entry id is. Neither id is accepted where the other is expected, and no plain `string` is accepted as an id. |

### Rules of a tree

| ID | Requirement |
| --- | --- |
| D-10 | Every tree item is in exactly one folder: a folder of the same tree, or the root folder. |
| D-11 | **A name is required.** The typed text is trimmed. An empty result is refused with `Enter a name.` A name exists only as a parsed type (`TreeItemName`), which can only be made by the function that checks it. |
| D-12 | **Two folders directly in the same folder cannot have the same name, and neither can two entries** (of any kind), compared without case and after Unicode normalization (NFC). A folder and an entry can have the same name: a folder "Sales" and an entry "sales" can be in the same folder. The refusal says `A folder "Sales" already exists in this folder.` or `An entry "Order" already exists in this folder.` (Decided in review, OQ-2.) |
| D-13 | **Order inside a folder:** folders first, then entries, each group in natural order (`Item 2` before `Item 10`), case-insensitive. |
| D-14 | **Moving a tree item into a folder is refused** when the tree item is already directly in that folder, when the folder is the tree item itself or is inside it, or when the folder already has a folder of that name (for a folder being moved) or an entry of that name (for an entry being moved), as D-12 says. The core gives the reason. There is no way to move a tree item without these checks. |
| D-15 | A tree item never moves to the other layer's tree. The types make that impossible (D-1). |
| D-16 | A new tree item gets an id that no tree item of its tree has had. |

## 5. Architecture

### The architectural layers

The owner's direction: *"Things are recovered from this storage interface, the
core models them not caring about storage or gui and the gui only displays data
and allows the user to interact with the app."*

```
        ┌─────────────────────────────────────────────┐
        │  gui/          React components, GUI state  │
        └───────┬───────────────────────┬─────────────┘
                │ uses                  │ uses (through an interface)
                ▼                       ▼
        ┌──────────────┐        ┌───────────────────┐
        │  core/       │◄───────│  storage/         │
        │  the domain  │  uses  │  keeps the trees  │
        └──────────────┘        └───────────────────┘
```

| ID | Requirement |
| --- | --- |
| A-1 | `src/core/` imports nothing from the other folders, and nothing from React or the browser. It is pure TypeScript functions and types. |
| A-2 | `src/storage/` imports `core/` only. It declares the storage interface and holds its in-memory implementation. |
| A-3 | `src/gui/` imports `core/`, and from `storage/` the interface only, never an implementation. It receives the storage it uses as a dependency (dependency inversion). |
| A-4 | `src/main.tsx` is the only place that creates the in-memory storage and hands it to the GUI. |
| A-5 | These import rules are enforced by the linter (`no-restricted-imports` per folder), not left to review. |
| A-6 | Every folder has a `README.md` that describes each of its files. |

### Storage

| ID | Requirement |
| --- | --- |
| ST-1 | Storage keeps **the Schema tree with everything it can hold, and the Data tree with everything it can hold**: every folder, and every saved entry with its kind, name and folder. |
| ST-2 | Its operations are separate for each layer, with that layer's own types. There is no method that takes a layer as an argument. Whether the operations store whole trees or one change at a time is decided when storage is built (deferred, OQ-4). |
| ST-3 | The in-memory implementation keeps the trees in memory only. The application starts with both trees empty, with no example content, and reloading the page starts from empty trees again (decided in review, OQ-3). |
| ST-4 | **A folder is stored as soon as it is created, even empty.** |
| ST-5 | **Every change the user makes is stored as soon as possible.** Creating a folder, moving a tree item and saving a draft are each stored right away. |
| ST-6 | **Drafts are never stored** (G-60). |
| ST-7 | The interface is asynchronous (it returns promises), so that a real storage can replace the in-memory one later without changing the GUI. The in-memory implementation resolves at once. |
| ST-8 | When a write fails, the user is told in words what was not stored, and nothing on screen claims that it was. (The in-memory storage does not fail, but its tests use a failing fake.) |
| ST-9 | At start, the GUI reads both trees from storage. It shows a loading state until they arrive, and an error that explains itself if they do not. |

### GUI state

| ID | Requirement |
| --- | --- |
| A-10 | What is only about the screen lives in the GUI and **never in the core models**: which entries have a tab, the order of the tabs, the selected tab, which entries are drafts, which folders are expanded, the current and highlighted tree items, the tree item being named, the cut tree item, the drag, the refused drop, the panel widths, the announcements, and where the keyboard focus must go. |
| A-11 | The GUI state is changed by **pure reducer functions** (`useReducer`), one action per thing the user can do. An action is named as an order, after the reducer case that carries it out (`closeEntryTab`). A reducer case asks the core for every business rule and never states one itself. |
| A-12 | Side effects (writing to storage, moving the keyboard focus, timers, measuring the panels) are in effects and event handlers, not in reducers. |
| A-13 | Each layer has its own GUI state type (`SchemaTreeGuiState`, `DataTreeGuiState`) and its own actions (`SchemaTreeAction`, `DataTreeAction`), following D-1 to D-4. |
| A-14 | A value that can be worked out from the state is not stored: it is computed by a selector. For example, the row of tabs is computed from the tabs of both trees. |

## 6. The GUI

### Layout

| ID | Requirement |
| --- | --- |
| G-1 | The page is one grid of three columns: the **navigation panel** on the left, the **resize handle**, and the **main panel** on the right. It fills the window. |
| G-2 | The navigation panel starts at 24rem. Neither panel can be narrower than 160 px. When the window is too narrow for the width the user asked for, the navigation panel gets narrower than asked, and gets the asked width back when the window widens. |

### Navigation panel: layer tabs

| ID | Requirement |
| --- | --- |
| G-10 | A row of two tabs, **Schema** and **Data** (ARIA tabs). Schema is selected at start. |
| G-11 | Arrow keys move between them and wrap around. Home and End go to the first and last. Moving selects (the focus and the selection go together). |
| G-12 | The panel of the selected layer shows its "+" buttons, then its tree. The tree of the other layer keeps its state (expanded folders, current tree item) while hidden. |

### "+" buttons and naming a new tree item

| ID | Requirement |
| --- | --- |
| G-20 | Schema has **+ Enumeration**, **+ Composite**, **+ Folder**, in that order. Data has **+ Folder**, **+ Collection**, **+ Chart**. |
| G-21 | Pressing a "+" button shows a name input in the folder of the current tree item (inside it, if it is a folder), at the place where an item of that kind will go (D-13). That folder is expanded. The input gets the focus. |
| G-22 | **Enter** submits. A refused name (D-11, D-12) stays in the input with its error message under it, linked by `aria-describedby`, and `aria-invalid` set. Typing clears the error. |
| G-23 | **Escape** gives up and returns the focus to the "+" button. Clicking or tabbing elsewhere gives up too, and leaves the focus where the user put it. |
| G-24 | Pressing another "+" button while naming starts over with an empty input of the new kind. |
| G-25 | A held Enter does not submit twice, nor press the "+" button again after the item was added. |
| G-26 | A new **folder** is created and stored at once (ST-4), and becomes the current tree item. A new **entry** is created as a **draft** (G-60) and opens in a new selected tab. Either way the user hears `"Order" added to "Sales".` |
| G-27 | Keys composing a character in an input method editor (IME) are not taken as Enter or Escape. |

### The tree

| ID | Requirement |
| --- | --- |
| G-30 | The tree follows the ARIA tree view pattern: `role="tree"` named after the layer, `role="treeitem"`, `role="group"`, `aria-expanded` on folders only, and `aria-selected` on the highlighted tree item. |
| G-31 | A row shows: for a folder, a chevron that turns when it is expanded; the icon of the kind; the name; and for a draft, the unsaved dot. |
| G-32 | Each tree item's accessible name is "Order, Composite", or "Order, Composite, unsaved" for a draft. The tab of the entry uses the same name. |
| G-33 | Only one tree item is a stop for the Tab key: the current tree item, otherwise the first. |
| G-34 | Keys: Down and Up go to the next and previous visible tree item. Home and End go to the first and last. Right expands a collapsed folder, or goes into an expanded one. Left collapses an expanded folder, or goes to the parent folder. Enter, Space or a click activates: a folder is expanded or collapsed, and an entry is opened in the selected tab. |
| G-35 | An expanded folder with nothing in it shows "Empty". A tree with nothing in it shows "No schema items yet." or "No data items yet." |
| G-36 | Clicking the empty space of the tree clears the current and highlighted tree items. |

### Moving tree items

| ID | Requirement |
| --- | --- |
| G-50 | **Dragging.** A row can be dragged onto a folder (into it), onto an entry (into that entry's folder), or onto the tree's empty space (into the root folder). The drop target is outlined, and the whole tree is outlined for the root folder. A folder that would refuse the move (D-14) does not accept the drop. If the reason is a name conflict, its explanation is shown under the folder. The explanation stays after the drag, until the user does something else. |
| G-51 | A collapsed folder under the dragged tree item expands after it has stayed there 600 ms. |
| G-52 | **With the keyboard.** Ctrl+X (⌘X on a Mac) cuts the tree item. Ctrl+V on a folder moves it into that folder. Ctrl+V on an entry moves it into that entry's folder. Ctrl+Shift+V moves it to the root folder. Escape leaves it where it is. While an item is cut, it is drawn as cut, and a line under the tree recalls the keys. Each outcome is announced: `"Order" moved to "Sales".`, `"Order" is already in "Sales".`, `"Sales" can't be moved into itself.`, `"Order" stays where it is.` |
| G-53 | After a move, the moved tree item is the current one and has the focus, and the destination folder is expanded. A move is stored at once (ST-5). |

### Main panel: the tabs of open entries

| ID | Requirement |
| --- | --- |
| G-40 | One row of tabs holds the open entries of **both** layers, in the order they were opened. A tab is a `SchemaEntryTab` or a `DataEntryTab`, each knowing its own layer (the exception of D-3). An entry never has two tabs. |
| G-41 | Selecting a tab shows its entry's placeholder, highlights the entry in its tree, and expands the folders around it. The other tree highlights nothing. Selecting a tab does not change the selected layer. |
| G-42 | Arrow keys move between tabs and wrap around, across both layers. Home and End go to the first and last. Delete or Backspace closes the focused tab. |
| G-43 | Each tab has a close button for the mouse, which is not a Tab key stop. The button and the tab form one visual tab. Tabs do not stretch to fill the row. |
| G-44 | When a tab closes, the tab selected before it becomes selected, and the focus goes to it. When the last tab closes, the focus goes to the "No entry open." message. |
| G-45 | The selected tab is scrolled into view when the row overflows. |

### Drafts and saving

| ID | Requirement |
| --- | --- |
| G-60 | **A new entry is a draft.** It is shown in its tree and in its tab with the unsaved dot, and is not in storage. |
| G-61 | **Ctrl+S** (⌘S on a Mac), pressed anywhere in the application, **saves the entry of the selected tab** when it is a draft. It is then stored (ST-5), loses its unsaved dot, and the user hears `"Order" saved.` The browser's "save page" is prevented. |
| G-62 | Ctrl+S with no tab open, or on a saved entry, saves nothing. The user hears why (`Nothing to save.`, see OQ-5). |
| G-63 | **Closing a draft's tab asks for confirmation first** (decided in review, OQ-6), whether it is closed with the close button or with Delete or Backspace. A modal dialog (`<dialog>`, opened with `showModal()`) asks `Discard "Order"? It was never saved.`, with two buttons: **Keep** (which has the focus when the dialog opens) and **Discard**. Escape is the same as Keep. Keep closes the dialog, leaves the tab open, and returns the focus to the tab. Discard closes the tab and the draft leaves the tree. The focus then moves as G-44 says, and the user hears `"Order" was never saved, and is gone.` A saved entry's tab closes without asking. |
| G-64 | A draft can be moved like any tree item. It stays a draft, and nothing is stored. When it is saved, it is stored in the folder where it is then. |
| G-65 | Moving a folder that contains drafts stores the folder and its saved contents, and leaves the drafts as drafts, still inside the folder. |

### Resizing the panels

| ID | Requirement |
| --- | --- |
| G-70 | The resize handle is an ARIA `separator` with its value (the navigation panel's share of the width). It can be dragged with the pointer, and the cursor stays the resize cursor over the whole page during the drag. |
| G-71 | Left and Right arrows change the width by 16 px. Home and End go to the narrowest and widest allowed. |
| G-72 | The width the user asked for and the width the panel really has are kept apart (G-2). The real widths are measured from the page with a `ResizeObserver`. |

### Accessibility, throughout

| ID | Requirement |
| --- | --- |
| G-80 | Everything can be done with the keyboard alone. |
| G-81 | Every outcome the user did not see happen in place is announced in one polite live region, which is in the page from the start. The same sentence said twice is announced twice. |
| G-82 | Icons are hidden from assistive technology. What an icon tells is always said in words too. |
| G-83 | Windows High Contrast (forced colors) keeps the focus ring, the highlight, the drop target, the cut state and the unsaved dot visible. |
| G-84 | Text and its background meet WCAG AA contrast. Focus rings and borders meet 3:1. (Prototype 1 misses this for the focus ring on a highlighted row; see OQ-7.) |
| G-85 | The keyboard focus is never lost to `<body>` after an action: each action that removes the focused element says where the focus goes. |

## 7. Quality

| ID | Requirement |
| --- | --- |
| Q-1 | **Strict TDD, with no exceptions**, as the skill `ai-agents-development-methodology` describes: no line of behavior is written before a test for it has been seen failing for the correct reason. |
| Q-2 | **100 % coverage** of statements, branches, functions and lines in the unit tests. The run fails below it. Only `main.tsx` is left out, and the end-to-end tests run it. |
| Q-3 | A rule is tested at the lowest level that can show it: core rules as pure functions, reducers as pure functions, components with Testing Library through roles and accessible names (never through CSS classes or test ids), and the real browser only for what only a browser shows. |
| Q-4 | The code follows the 28 principles of the Quality Check, and the Quality Check runs after every commit (`AGENTS.md`). |
| Q-5 | Names are long and describe what they name. Every file starts with a comment that says what it is for. Every exported function, type, component and property is documented. |
| Q-6 | Rules are enforced by the types first, then by the linter, and only last by documentation. |

## 8. Folders of `prototype2/`

```
prototype2/
  SPECIFICATION.md        this file
  README.md               commands, the map of the folders, how the code works
  index.html              the page, with its Content-Security-Policy and the icon symbols
  package.json, tsconfig.json, vite.config.ts, playwright.config.ts, .oxlintrc.json
  src/
    main.tsx              creates the in-memory storage and renders the application
    core/                 the domain (section 4): pure TypeScript
      schema-layer/       the Schema layer's types and rules
      data-layer/         the Data layer's types and rules
      folder-trees/       the generic tree over its item types (D-4), and names
    storage/              the storage interface and the in-memory storage (section 5)
    gui/                  React: components, GUI state, reducers, selectors, hooks
  styles/                 the cascade layers (section 3), one file per component
  tests/                  the Playwright end-to-end tests
```

## 9. How it will be built

The work goes in small steps, one behavior at a time (Q-1), each committed,
each followed by a Quality Check. A proposed order:

1. The project's tools: Vite, React, TypeScript, Vitest with coverage,
   Playwright, oxlint with the import rules (A-5). First test: the application
   renders its two panels.
2. The core: names (D-11, D-12), order (D-13), the generic tree, moves (D-14),
   the Schema and Data layers (D-1 to D-5).
3. Storage: the interface and the in-memory storage, with its tests (ST-1 to ST-7).
4. The layout and the layer tabs (G-1, G-10 to G-12).
5. The trees: showing, keyboard navigation, expanding (G-30 to G-36).
6. Naming new tree items, and drafts (G-20 to G-27, G-60).
7. The tabs of the main panel (G-40 to G-45, G-63).
8. Saving with Ctrl+S (G-61, G-62), and storing every change (ST-4, ST-5, ST-8, ST-9).
9. Moving: with the keyboard (G-52), then by dragging (G-50, G-51).
10. Resizing the panels (G-70 to G-72).
11. Forced colors, contrast, and the end-to-end tests of the whole (G-80 to G-85).

## 10. Open questions

These need the owner's decision. Each says what this draft assumes until then, or what the owner decided in review.

| # | Question | Assumed for now |
| --- | --- | --- |
| OQ-1 | Does prototype 2 replace prototype 1, so that prototype 1 is frozen and later removed? And what becomes of prototype 1's unfinished refactoring, which is uncommitted in the working tree? | Prototype 1 is frozen as a reference. The unfinished refactoring is left as it is until you decide. |
| OQ-2 | Does D-12 (no two items with the same name in a folder) cover folders and entries together, as in prototype 1? The decision log of 2026-12-09 says "no 2 entries". | **Decided:** no two folders with the same name in the same parent folder, and no two entries either. See D-12. |
| OQ-3 | Should the in-memory storage start with example trees, so that there is something to look at, or empty? | **Decided:** empty. See ST-3. |
| OQ-4 | The storage interface: whole trees (read the Schema tree, write the Schema tree), or one operation per change (store a folder, store a move, store a saved entry)? | **Deferred** to when storage is built (step 3 of section 9). See ST-2. |
| OQ-5 | Ctrl+S with nothing to save: announce "Nothing to save.", or stay silent? | Announce it. |
| OQ-6 | Closing a draft's tab discards it at once (G-63). Should it ask for confirmation first? Prototype 1's TODO says it should, "once entries hold real work". | **Decided:** yes, it asks first. See G-63. |
| OQ-7 | The focus ring on a highlighted row is 2.8:1 in prototype 1, where 3:1 is required. Which colors? | Darken the ring until it meets 3:1. |
| OQ-8 | Should Ctrl+S save only the selected tab's draft, or every draft (Ctrl+Shift+S, for example)? | Only the selected tab's. |
| OQ-9 | Prototype 1's TODO lists improvements not in prototype 1 (a "Move to…" menu, type-ahead in the trees, a different way to explain a refused drop to screen readers). Are any of them in scope for prototype 2? | No. Parity with prototype 1 first. |
| OQ-10 | Any conventions for React itself: function components only, one component per file, hooks named `use…`, and no `useEffect` for what can be computed while rendering. | Yes to all four. |
