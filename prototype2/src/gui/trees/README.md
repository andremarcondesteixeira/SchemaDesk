# src/gui/trees

The view of each layer's tree, in its layer's panel. Each view is given only
its own layer's operations of the core (D-1), reads its tree through them when
it is first drawn, and says where the reading is (ST-9): loading, then the
tree, or that it could not be read, and why when the reading gives a reason. The
reading always resolves, to `Ok` or `Err` (A-22), so the view matches on the
two and catches nothing; the whole error is logged on the console, for the
developer. A reading no longer
wanted, because the operations changed or the view is gone, shows nothing of
what it gives. The two views read and show their trees in the same way, so that
has one place, the view of a tree, which each layer's view gives its own words,
all in one record, and its own operation: a responsibility is never written
twice (principle 15). A tree
holds no tree item yet, so a tree that was read says that it has nothing yet
(G-35). Their look is in [`../../../styles/trees.css`](../../../styles/trees.css).

| File | What it holds |
| --- | --- |
| `tree-view.tsx` | The view of a tree, the same for both trees, never written for a layer (D-4): it reads the tree through the operation it is given, and says, in the words of the tree it is given, that it is being read, that it was read, or that it was not read and why; the error is logged whole, and a reading no longer wanted is dropped. Its behavior is tested through each layer's view. |
| `schema-tree-view.tsx` | The view of the Schema tree: the view of a tree, with the words of the Schema tree. |
| `schema-tree-view.test.tsx` | Its unit tests: loading, empty, an error with and without a reason, the error logged, and a reading no longer wanted. |
| `data-tree-view.tsx` | The view of the Data tree: the view of a tree, with the words of the Data tree. |
| `data-tree-view.test.tsx` | Its unit tests: loading, empty, an error with and without a reason, the error logged, and a reading no longer wanted. |
