# src/gui/trees

The view of each layer's tree, in its layer's panel. Each view is given only
its own layer's storage (D-1), reads its tree when it is first drawn, and says
where the reading is (ST-9): loading, then the tree, or that it could not be
read, and why when storage says why; the whole failure is logged on the console,
for the developer. A reading no longer wanted, because the
storage changed or the view is gone, shows nothing of what it gives. The two
views read their trees alike, each with its own code: a reading shared by both
would be an abstraction with two users (principle 15). A tree holds no tree item yet, so a tree
that was read says that it has nothing yet (G-35). Their look is in
[`../../../styles/trees.css`](../../../styles/trees.css).

| File | What it holds |
| --- | --- |
| `schema-tree-view.tsx` | The view of the Schema tree, with its own reading of it. |
| `schema-tree-view.test.tsx` | Its unit tests: loading, empty, not read with and without a reason, the failure logged, and a reading no longer wanted. |
| `data-tree-view.tsx` | The view of the Data tree, with its own reading of it. |
| `data-tree-view.test.tsx` | Its unit tests: loading, empty, not read with and without a reason, the failure logged, and a reading no longer wanted. |
