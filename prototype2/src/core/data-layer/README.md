# src/core/data-layer

The types and rules of the Data layer (D-1). Nothing here is shared with the
Schema layer.

| File | What it holds |
| --- | --- |
| `data-tree.ts` | The Data tree, and the empty Data tree, as it is before the user adds anything (ST-3). It holds no tree item yet. |
| `error-reading-the-data-tree.ts` | The error reading the Data tree: what the `Err` of a reading holds when the tree could not be read, with the reason it could not be read, if the repository gives one (ST-9, A-22). |
| `data-tree-repository.ts` | The repository of the Data tree: what the core needs from whatever keeps the tree, given to the core from outside. Its reading always resolves, to `Ok` with the tree or `Err` with the error reading it (ST-7, A-22). The core never offers it to the rest of the application (A-3). |
| `data-tree-operations.ts` | The operations of the Data tree, which the core offers the rest of the application: reading the tree from its repository, which gives `Ok` or `Err`. |
| `data-tree-operations.test.ts` | Their unit tests: the `Ok` and the `Err` of the repository are handed on, and no operation is the repository's own function. |
