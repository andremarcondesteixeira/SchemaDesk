# TODO

## Accessibility

- **Focus ring on a highlighted row.** The ring is `#888` on the highlight's `#e6e6e6`: a contrast of 2.8:1,
  where 3:1 is asked for. The selected tab's border has the same pair. Needs a design decision.
- **The explanation of a refused drop, for screen readers.** While dragging, it is put in the page with
  its text already in it, which some screen readers don't announce. It could go through the announcement
  region, as the refusals of a move made with the keyboard do.
- **A menu for moving a tree item.** A tree item is moved with Ctrl+X and Ctrl+V, which the user has to
  know; the line under the tree only recalls them once an item is cut. A "Move to…" command would be
  found without knowing.
- **Type-ahead in the trees.** Typing a letter should move to the next tree item that starts with it.
- **Activating a tree item from assistive technology.** Some screen readers click the item's `<li>`;
  only its row handles a click.

The `svelte-prototype` branch has an implementation of most of these, for reference.

## Drag and drop

- **Escape during a drag over a folder that refuses the tree item** leaves the message as if a drop had been refused.

## Saving

- **Save entries.** Nothing can be saved yet, so every entry stays new, keeps its unsaved dot,
  and is removed from the tree when its tab closes. The close button says so; once entries hold real
  work, closing one that was never saved should ask first.
- **Moving a saved entry marks it modified.** Once saving exists, dragging a saved entry to another
  folder must count as an unsaved change (save state `modified`), like any other edit.

## Tests and tools

- **Screenshots exist for Chromium on Windows only.** They would all be missing on Linux or macOS, so on most CI.
- **Most end-to-end tests of the trees run twice,** once per layer, though both layers are drawn by the same code
  and the rules are unit-tested. One layer plus a few checks of the other would be faster.
- **ESLint.** oxlint is used because typescript-eslint doesn't support TypeScript 7 yet.
- **The dev server's error overlay.** The page's Content-Security-Policy refuses styles written in the
  markup, which Vite's overlay for build errors uses: the overlay may show unstyled during development.
  The built page is not concerned.
