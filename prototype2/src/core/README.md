# src/core

The domain, in pure TypeScript (A-1): the trees of the two application layers,
and their rules, the operations it offers on each tree, and the repository of each tree that it needs, declared in its own words. It imports nothing from the other folders, from React or from
the browser, which the linter enforces. The Schema layer and the Data layer have
separate types for everything (D-1 to D-5), each in its own folder.

| Path | What it holds |
| --- | --- |
| [`schema-layer/`](schema-layer/README.md) | The types and rules of the Schema layer. |
| [`data-layer/`](data-layer/README.md) | The types and rules of the Data layer. |
