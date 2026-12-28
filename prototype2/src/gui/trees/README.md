# src/gui/trees

The view of each layer's tree, in its layer's panel. Each view is given only
its own layer's storage (D-1), reads its tree when it is first drawn, and says
where the reading is (ST-9): loading, then the tree, or that it could not be
read, and why when storage says why. A tree holds no tree item yet, so a tree
that was read says that it has nothing yet (G-35). Their look is in
[`../../../styles/trees.css`](../../../styles/trees.css).

| File | What it holds |
| --- | --- |
| `the-reading-of-a-tree.ts` | The reading of a tree from storage, the same for both trees, so written once, generic over the type of the tree and never over a layer (D-4). A reading no longer wanted, because the operation changed or the view is gone, does not replace the tree. |
| `the-reading-of-a-tree.test.ts` | Its unit test, with trees that are plain words. |
| `schema-tree-view.tsx` | The view of the Schema tree. |
| `schema-tree-view.test.tsx` | Its unit tests: loading, empty, and not read, with and without a reason. |
| `data-tree-view.tsx` | The view of the Data tree. |
| `data-tree-view.test.tsx` | Its unit tests: loading, empty, and not read, with and without a reason. |
