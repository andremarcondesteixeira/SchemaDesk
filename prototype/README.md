# SchemaDesk prototype

A wireframe of the SchemaDesk interface, in plain TypeScript: no framework, no runtime dependency.

```
npm install
npm start          # opens the page (Vite dev server)
npm test           # type check and lint, unit tests (Vitest), end-to-end tests (Playwright)
npm run test:unit  # the unit tests alone: a second or two
npm run check      # type check and lint alone
```

## How the code works

Everything the page shows is in **one object, the state**. Data goes one way, in a loop:

```
        ┌──────────────────────────────────────────────────────────────┐
        ▼                                                              │
     state ──► views draw it ──► the user does something ──► action ──► update(state, action)
```

1. **The state** (`src/state.ts`) is plain data: the items of each tree, which folders are open,
   which tabs are open, what is being dragged. Nothing in it is ever changed in place.
2. **The views** (`src/views/`) are functions that take the state and build the whole page from it.
   They decide nothing. When the user clicks, types or drags, a view sends an **action**:
   a small object that says what happened, like `{ type: 'tabClosed', id: 'item-3' }`.
3. **`update`** (`src/update.ts`) takes the state and an action, and returns the next state.
   Every rule of the application is here or in `src/tree.ts`. It is a pure function:
   it never touches the page, so it is tested without a browser.
4. **The store** (`src/store.ts`) holds the current state. `dispatch(action)` is the only way to change it:
   the store calls `update`, keeps the result, and the page is drawn again.

Drawing "the whole page again" would lose the keyboard focus and the text being typed. So the views build
a description, and **`patch`** (`src/dom/patch.ts`) changes only what differs between the page and
that description. Elements that stay are never rebuilt.

This is the idea behind Redux and Elm, without the library: one state, one `update` function, actions as
the only way in.

## Where things are

| File | What is in it |
| --- | --- |
| `src/main.ts` | The page's entry point: calls `start`. |
| `src/start.ts` | Starts the loop. Also what isn't drawing: moving the keyboard focus, the timer that opens a folder under a dragged item, and measuring the panels. |
| `src/state.ts` | The shape of the state, and its starting value. |
| `src/update.ts` | The list of every action, and what each does to the state. **Start reading here.** |
| `src/tree.ts` | The items of a tree and their rules: sorting, names, what can be moved where. |
| `src/kinds.ts` | The kinds of item (folder, composite, ...) and which layer has which. |
| `src/store.ts` | Holds the state; `dispatch` and `subscribe`. |
| `src/element-ids.ts` | The ids of the elements that `update` sends the focus to. |
| `src/views/` | One file per part of the page: `app`, `navigation-panel`, `folder-tree`, `main-panel`, `resize-handle`, plus `tabs`, `icons`, `keys` and `press` that they share. |
| `src/dom/build.ts` | `h()` builds an element, `on()` gives it listeners. |
| `src/dom/patch.ts` | Makes the page look like what the views built. |
| `styles/` | One stylesheet per part of the page; `tokens.css` has the shared sizes and colors. |
| `tests/` | End-to-end tests: they use the page as a user would, in a real browser. |
| `src/**/*.test.ts` | Unit tests, next to the code they test. |

## To change something

- **A new thing the user can do:** add an action to the `Action` type in `update.ts`, handle it in `update`,
  and dispatch it from a view. TypeScript points at every place that is missing.
- **A new thing to show:** add it to the state, set it in `update`, draw it in a view.
- **A rule about items** (names, order, moves): `tree.ts`.

## The rules that keep it simple

- Only `update` decides what the state becomes. Views never keep data between two draws.
- `update` and `tree.ts` never touch the page, and never change the object they are given.
- Views don't touch the page either: they build elements, and `patch` puts them in.
- What the page already knows stays in the page: the text in the name input is read when Enter is pressed.
- When `update` wants the keyboard focus somewhere, it says so in the state (`focus`), and `start.ts` moves it.
- Sizes are the stylesheet's to decide. `start.ts` measures them into the state; nothing else reads the page.

## Tests

- `src/tree.test.ts` and `src/update.test.ts` test the rules, with no page at all. Most behavior is tested here.
- `src/start.test.ts` runs the whole loop on a simulated page (jsdom): which actions the views send, and focus.
- `tests/*.spec.ts` use the real page in Chromium: layout, real dragging, screenshots.
  `npm run test:update-snapshots` redoes the screenshots after a change of looks that is meant.

What is left to do is in [TODO.md](TODO.md).
