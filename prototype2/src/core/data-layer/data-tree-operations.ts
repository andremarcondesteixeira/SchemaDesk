/**
 * What the core does with the Data tree (A-1, A-3): the operations it offers the rest of the
 * application, and the keeper of the Data tree, which the core needs and declares in its own
 * words. The core knows no keeper but this one: whatever keeps the tree implements it, and is
 * given to the core where the application is put together (A-4). The Schema tree has its own (D-1).
 */
import type { DataTree } from './data-tree';

/**
 * What the core needs from whatever keeps the Data tree. Every operation returns a promise
 * (ST-7), and an operation that fails rejects with an Error whose message says why, in words the
 * user can read. The operations are properties that hold functions, so an implementation must not
 * depend on `this`.
 */
export type DataTreeKeeper = {
    /** Reads the whole Data tree, as it was last kept. */
    readonly readTheKeptDataTree: () => Promise<DataTree>;
};

/**
 * What the rest of the application can do with the Data tree, through the core. The names differ
 * from those of the keeper, so that a keeper is never accepted where these operations are expected.
 * The operations are properties that hold functions, so each may be handed on alone.
 */
export type DataTreeOperations = {
    /** Reads the whole Data tree. It fails as the keeper fails, with what the keeper failed with. */
    readonly readTheDataTree: () => Promise<DataTree>;
};

/**
 * The operations of the Data tree, which read the tree from the keeper given.
 *
 * @param keeperOfTheDataTree What keeps the Data tree.
 * @returns The operations. Each is a function of the core that calls the keeper, never the
 *     keeper's own function: whoever is given the operations is never given the keeper.
 */
export function createTheDataTreeOperations(keeperOfTheDataTree: DataTreeKeeper): DataTreeOperations {
    return { readTheDataTree: () => keeperOfTheDataTree.readTheKeptDataTree() };
}
