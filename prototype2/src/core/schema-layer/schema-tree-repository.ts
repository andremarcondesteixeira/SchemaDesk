/**
 * The repository of the Schema tree (A-1, A-2): what the core needs from whatever keeps the Schema
 * tree, declared by the core in its own words. Storage implements it, and `src/main.tsx` gives it
 * to the core. Only the core and what implements it know it: the GUI is given the operations of the
 * core, and never the repository, which the linter enforces (A-3). The Data tree has its own (D-1).
 */
import type { SchemaTree } from './schema-tree';

/**
 * What the core needs from whatever keeps the Schema tree. Every operation returns a promise
 * (ST-7), and an operation that fails rejects with an Error whose message says why, in words the
 * user can read. The operations are properties that hold functions, so an implementation must not
 * depend on `this`.
 */
export type SchemaTreeRepository = {
    /** Reads the whole Schema tree, as it was last kept (ST-9). */
    readonly readTheWholeSchemaTree: () => Promise<SchemaTree>;
};
