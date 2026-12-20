# TODO

## Accessibility

- **Keyboard alternative to drag and drop.** Entries can only be moved between folders by dragging,
  so keyboard and screen reader users can't move them. Add a non-drag way, e.g. a "Move to…"
  command on the focused entry that lets the user pick the destination folder.
- **Focus ring on a highlighted row.** The ring is `#888` on the highlight's `#e6e6e6`: a contrast of 2.8:1,
  where 3:1 is asked for. The selected tab's border has the same pair. Needs a design decision.
- **Small targets.** Tree rows are 20px tall and a tab's close button is 16px; WCAG 2.5.8 asks for 24px.
  Needs a design decision: taller rows change the look of the tree.
- **Forced colors (Windows high contrast).** That mode drops background colors, so the highlighted row
  and the selected tab look like the others. They need the system's highlight colors there.
- **Announcements.** Screen reader users aren't told that a tree item was added or moved, or that an unsaved entry
  went away with its tab. The message of a refused drop is put in the page with its text already in it,
  which some screen readers don't announce. One live region for all of these would do.
- **Type-ahead in the trees.** Typing a letter should move to the next tree item that starts with it.
- **Activating a tree item from assistive technology.** Some screen readers click the item's `<li>`;
  only its row handles a click.

The `svelte-prototype` branch has an implementation of most of these, for reference.

## Drag and drop

- **A refused drop on the root folder moves the rows.** Its message is put above the tree, which pushes
  every row down, so the pointer may now be over another folder: the message goes away, the rows move back,
  and so on. The message must not move what is under the pointer.
- **Escape during a drag over a folder that refuses the tree item** leaves the message as if a drop had been refused.

## Entry tabs

- **A newly selected tab may be out of sight.** With more rows of tabs than fit, the rows scroll, and nothing
  scrolls them to the tab that was just opened or selected from the tree.

## Saving

- **Save entries.** Nothing can be saved yet, so every entry stays new, keeps its unsaved dot,
  and is removed from the tree when its tab closes.
- **Moving a saved entry marks it modified.** Once saving exists, dragging a saved entry to another
  folder must count as an unsaved change (save state `modified`), like any other edit.

## Tests and tools

- **The tests need the network.** The page loads its font from Google Fonts, and the screenshots assume it.
  Keep the font in the repository instead.
- **Screenshots exist for Chromium on Windows only.** They would all be missing on Linux or macOS, so on most CI.
- **Most end-to-end tests of the trees run twice,** once per layer, though both layers are drawn by the same code
  and the rules are unit-tested. One layer plus a few checks of the other would be faster.
- **ESLint.** oxlint is used because typescript-eslint doesn't support TypeScript 7 yet.

# Item identified during manual code review

- Why are the constants defined inside the state folder? E.g.: The constant `APPLICATION_ELEMENT_ID` is defined in the state folder, but the only folder that cares about is the view folder.
- In start-application.test.ts, there is this: `ResizeObserverControlledByTheTest.callbacksOfAllObservers.length = 0;`. This feels a hacky way of overrind a static property. If you need to empty the array, why making it static? This is a design smell.
- The name ACTION_TYPES_THAT_KEEP_REFUSED_DROP_EXPLANATION is kinda bad. I read it and thought: "What? Keeping refused where? Explanation of what?". It makes no sense without previous context. And why is `panelWidthsMeasured` necessary in there if it does not seem to be related to drag'n'drop? Why do weed `clearRefusedDropExplanations`? Why do we need to clear drag'n'drop error messages? Are there scenarios where the error message would be absolutely useless? `updateApplicationState` is a bad name because it just wraps checking for drag'n'drop error messages and ONLY THEN it proceeds to call handleAction, which is the function that ACTUALLY updates the application state.
- In update-application-state.ts, action types seem to be in the past, yet the thing the actions represent are still going to happen, so it is wrong using the past form in the action type. Example: newTreeItemNamingCancelled implies that naming a new tree item was already canceled, then it proceeds to cancel the new tree item naming. One might think the thing is happening twice when it is not.