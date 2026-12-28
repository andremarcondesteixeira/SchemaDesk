# src/core/schema-layer

The types and rules of the Schema layer (D-1). Nothing here is shared with the
Data layer.

| File | What it holds |
| --- | --- |
| `schema-tree.ts` | The Schema tree, and the empty Schema tree, as it is before the user adds anything (ST-3). It holds no tree item yet. |
| `schema-tree-operations.ts` | The keeper of the Schema tree, which the core needs and whatever keeps the tree implements, and the operations of the Schema tree, which the core offers: reading the tree from its keeper. |
| `schema-tree-operations.test.ts` | Their unit tests: the tree is read from the keeper, a failure of the keeper is handed on, and no operation is the keeper's own function. |
