# src/storage

Storage keeps the trees (ST-1). It imports `core/` only (A-2), which the linter
enforces. The GUI knows the interface only, never an implementation (A-3), and
only `src/main.tsx` creates the in-memory storage (A-4).

Each tree is read whole, at start; each kind of change the user makes gets an
operation of its own, added by the feature that first needs it (OQ-4). Each
layer has its own operations (ST-2), and every operation returns a promise
(ST-7).

| File | What it holds |
| --- | --- |
| `tree-storage.ts` | The storage interface: the storage of the Schema tree, the storage of the Data tree, and the storage of both, which the GUI is given. |
| `in-memory-tree-storage.ts` | The in-memory storage: both trees start empty, are kept in memory only, and every operation answers at once (ST-3, ST-7). |
| `in-memory-tree-storage.test.ts` | Its unit test. |
