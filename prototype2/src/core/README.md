# src/core

The domain, in pure TypeScript (A-1): the trees of the two application layers,
and their rules, the operations it offers on each tree, and the keeper of each tree that it needs, declared in its own words. It imports nothing from the other folders, from React or from
the browser, which the linter enforces. The Schema layer and the Data layer have
separate types for everything (D-1 to D-5), each in its own folder.

| Path | What it holds |
| --- | --- |
| [`schema-layer/`](schema-layer/README.md) | The types and rules of the Schema layer. |
| [`data-layer/`](data-layer/README.md) | The types and rules of the Data layer. |
| `a-keeper-is-never-taken-for-the-operations-of-its-tree.test.ts` | Not a test of a behavior: two `@ts-expect-error` lines that the type check turns into errors if the keeper of a tree ever becomes interchangeable with the operations of that tree, so that a keeper could be handed on in place of the core (A-3). |
| `a-tree-is-never-taken-for-the-other-layers-tree.test.ts` | Not a test of a behavior: two `@ts-expect-error` lines that the type check turns into errors if a Schema tree and a Data tree ever become interchangeable (D-1, D-15). |
