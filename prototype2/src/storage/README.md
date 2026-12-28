# src/storage

Storage keeps the trees (ST-1). It is the repository of both trees that the core
declares, and it knows the core only (A-2): it imports `core/` and nothing
else, which the linter enforces. It is created in `src/main.tsx` only, and
given to the core there (A-4).

Each tree is read whole, at start; each kind of change the user makes gets an
operation of its own, added by the feature that first needs it (OQ-4). Each
layer has its own operations (ST-2), and every operation returns a promise
(ST-7).

| File | What it holds |
| --- | --- |
| `in-memory-tree-storage.ts` | The in-memory storage: both trees start empty, are kept in memory only, and every operation answers at once (ST-3, ST-7). |
| `in-memory-tree-storage.test.ts` | Its unit test. |
