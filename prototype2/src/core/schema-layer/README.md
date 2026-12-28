# src/core/schema-layer

The types and rules of the Schema layer (D-1). Nothing here is shared with the
Data layer.

| File | What it holds |
| --- | --- |
| `schema-tree.ts` | The Schema tree, and the empty Schema tree, as it is before the user adds anything (ST-3). It holds no tree item yet. |
| `schema-tree-repository.ts` | The repository of the Schema tree: what the core needs from whatever keeps the tree, which storage implements. The GUI never knows it (A-3). |
| `schema-tree-operations.ts` | The operations of the Schema tree, which the core offers and the GUI is given: reading the tree from its repository. |
| `schema-tree-operations.test.ts` | Their unit tests: the tree is read from the repository, a failure of the repository is handed on, and no operation is the repository's own function. |
