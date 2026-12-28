# src/core/data-layer

The types and rules of the Data layer (D-1). Nothing here is shared with the
Schema layer.

| File | What it holds |
| --- | --- |
| `data-tree.ts` | The Data tree, and the empty Data tree, as it is before the user adds anything (ST-3). It holds no tree item yet. |
| `data-tree-operations.ts` | The keeper of the Data tree, which the core needs and whatever keeps the tree implements, and the operations of the Data tree, which the core offers: reading the tree from its keeper. |
| `data-tree-operations.test.ts` | Their unit tests: the tree is read from the keeper, a failure of the keeper is handed on, and no operation is the keeper's own function. |
