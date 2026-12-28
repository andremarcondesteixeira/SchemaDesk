# src/core/data-layer

The types and rules of the Data layer (D-1). Nothing here is shared with the
Schema layer.

| File | What it holds |
| --- | --- |
| `data-tree.ts` | The Data tree, and the empty Data tree, as it is before the user adds anything (ST-3). It holds no tree item yet. |
| `data-tree-repository.ts` | The repository of the Data tree: what the core needs from whatever keeps the tree, given to the core from outside. The core never offers it to the rest of the application (A-3). |
| `data-tree-operations.ts` | The operations of the Data tree, which the core offers the rest of the application: reading the tree from its repository. |
| `data-tree-operations.test.ts` | Their unit tests: the tree is read from the repository, a failure of the repository is handed on, and no operation is the repository's own function. |
