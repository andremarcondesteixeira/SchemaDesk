# src/core

The domain, in pure TypeScript (A-1): the trees of the two application layers,
and their rules, the shell it offers of each tree, and the repository of each tree that it needs, declared in its own words. It imports nothing from the other folders, from React or from
the browser, which the linter enforces. Its functional core, all of it but the shell of each tree,
the repositories and the tests, is pure (A-7): the linter refuses there an import of a shell or a
repository, `async`, `await`, and a `throw` it can see. The Schema layer and the Data layer have
separate types for everything (D-1 to D-5), each in its own folder.

| Path | What it holds |
| --- | --- |
| [`schema-layer/`](schema-layer/README.md) | The types and rules of the Schema layer. |
| [`data-layer/`](data-layer/README.md) | The types and rules of the Data layer. |
| `result.ts` | `Result`, as Rust has it (A-20): `Ok` with what something gave, or `Err` with the error it failed with, and the methods that chain on it. A failure that can be expected is an `Err`, never a throw (A-22). |
| `result.test.ts` | Its unit tests: each method, on `Ok` and on `Err`. |
| `option.ts` | `Option`, as Rust has it (A-20): `Some` with a value, or `None`, and the methods that chain on it. A value that may be absent is an `Option`, never `undefined` or `null` (A-21). |
| `option.test.ts` | Its unit tests: each method, on `Some` and on `None`. |
| `reason-a-tree-could-not-be-read.ts` | The reason a tree could not be read, in words the user can read (ST-9): what the error reading either tree holds when the repository says why. A type of its own, never a bare text, and the same for both trees, since it holds nothing of a layer. |
| `reason-a-tree-could-not-be-read.test.ts` | Not a test of behavior: `@ts-expect-error` lines that the type check turns into errors if the error reading either tree ever accepts a bare text for the reason. |
