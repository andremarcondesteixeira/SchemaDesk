/**
 * The repository of the Data tree (A-1, A-2): what the core needs from whatever keeps the Data
 * tree, declared by the core in its own words, and given to the core from outside. The core offers
 * the rest of the application the shell of the tree, and never this repository (A-3). The Schema
 * tree has its own (D-1).
 */
import type { Result } from '../result';
import type { DataTree } from './data-tree';
import type { ErrorReadingTheDataTree } from './error-reading-the-data-tree';

/**
 * What the core needs from whatever keeps the Data tree. Every operation returns a promise that
 * always resolves, to `Ok` or to `Err`, and never rejects (ST-7, A-22): whatever keeps the tree,
 * if it can throw, catches the throw itself, and gives an `Err` in its place. The operations are
 * properties that hold functions, so an implementation must not depend on `this`.
 */
export type DataTreeRepository = {
    /**
     * Reads the whole Data tree, as it was last kept (ST-9): `Ok` with the tree, or `Err` with the
     * error reading it.
     */
    readonly readTheWholeDataTree: () => Promise<Result<DataTree, ErrorReadingTheDataTree>>;
};
