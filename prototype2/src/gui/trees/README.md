# src/gui/trees

The view of each layer's tree, in its layer's panel. Each view is given only
its own layer's operations of the core (D-1), reads its tree through them when
it is first drawn, and says where the reading is (ST-9): loading, then the
tree, or that it could not be read, and why when a reason is given; the whole
failure is logged on the console, for the developer. A reading no longer
wanted, because the operations changed or the view is gone, shows nothing of
what it gives. The two views read their trees in the same way, so the reading
has one place: a responsibility is never written twice (principle 15). A tree
holds no tree item yet, so a tree that was read says that it has nothing yet
(G-35). Their look is in [`../../../styles/trees.css`](../../../styles/trees.css).

| File | What it holds |
| --- | --- |
| `the-reading-of-a-tree.ts` | The reading of a tree through the core, the same for both trees, never written for a layer (D-4): being read, read, or not read with the reason given, the failure logged whole, and a reading no longer wanted dropped. |
| `schema-tree-view.tsx` | The view of the Schema tree, with its own words. |
| `schema-tree-view.test.tsx` | Its unit tests: loading, empty, not read with and without a reason, the failure logged, and a reading no longer wanted. |
| `data-tree-view.tsx` | The view of the Data tree, with its own words. |
| `data-tree-view.test.tsx` | Its unit tests: loading, empty, not read with and without a reason, the failure logged, and a reading no longer wanted. |
