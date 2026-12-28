/**
 * The storage interface (ST-1, ST-2, ST-7): what the GUI can ask of the storage that keeps the trees.
 * Each tree is read whole, once, at start (ST-9); each kind of change the user makes gets an
 * operation of its own, added when a feature first needs it (OQ-4). Each layer has its own
 * operations, with its own types, and no operation takes a layer as an argument (D-1, D-2). Every
 * operation returns a promise, so that a real storage can replace the in-memory one later without
 * changing the GUI. An operation that fails rejects with an Error whose message says why, in words
 * the user can read.
 *
 * The operations are properties that hold functions, not methods: the GUI may hand one of them on
 * alone, so an implementation must not depend on `this`.
 */
import type { DataTree } from '../core/data-layer/data-tree';
import type { SchemaTree } from '../core/schema-layer/schema-tree';

/** What storage does for the Schema tree. */
export type SchemaTreeStorage = {
    /** Reads the whole Schema tree, as it was last stored. */
    readonly readTheSchemaTree: () => Promise<SchemaTree>;
};

/** What storage does for the Data tree. */
export type DataTreeStorage = {
    /** Reads the whole Data tree, as it was last stored. */
    readonly readTheDataTree: () => Promise<DataTree>;
};

/** The storage of both trees, which the GUI is given (A-3). */
export type TreeStorage = SchemaTreeStorage & DataTreeStorage;
