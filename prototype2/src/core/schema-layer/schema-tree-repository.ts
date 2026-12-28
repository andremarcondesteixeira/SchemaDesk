/**
 * The repository of the Schema tree (A-1, A-2): what the core needs from whatever keeps the Schema
 * tree, declared by the core in its own words, and given to the core from outside. The core offers
 * the rest of the application its operations, and never this repository (A-3). The Data tree has
 * its own (D-1).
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
