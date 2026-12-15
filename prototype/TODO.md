# TODO

## Accessibility

- **Keyboard alternative to drag and drop.** Entries can only be moved between folders by dragging,
  so keyboard and screen reader users can't move them. Add a non-drag way, e.g. a "Move to…"
  command on the focused entry that lets the user pick the destination folder.

## Saving

- **Save entries.** Nothing can be saved yet, so every entry stays new, keeps its unsaved dot,
  and is removed from the tree when its tab closes.
- **Moving a saved entry marks it modified.** Once saving exists, dragging a saved entry to another
  folder must count as an unsaved change (save state `modified`), like any other edit.
