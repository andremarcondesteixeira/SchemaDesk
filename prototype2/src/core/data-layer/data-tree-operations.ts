/**
 * The operations of the Data tree (A-1, A-3): what the core lets the rest of the application do
 * with the Data tree. They are made from the repository of the Data tree, in `src/main.tsx`, and
 * the GUI is given them. The Schema tree has its own (D-1).
 */
import type { DataTree } from './data-tree';
import type { DataTreeRepository } from './data-tree-repository';

/**
 * What the rest of the application can do with the Data tree, through the core. The names differ
 * from those of the repository, so that a repository is never accepted where these operations are
 * expected. The operations are properties that hold functions, so each may be handed on alone.
 */
export type DataTreeOperations = {
    /** Reads the whole Data tree. It fails with what the reading failed with. */
    readonly readTheDataTree: () => Promise<DataTree>;
};

/**
 * The operations of the Data tree, which read the tree from the repository given.
 *
 * @param dataTreeRepository The repository of the Data tree.
 * @returns The operations. Each is a function of the core that calls the repository, never the
 *     repository's own function: whoever is given the operations is never given the repository.
 */
export function createTheDataTreeOperations(dataTreeRepository: DataTreeRepository): DataTreeOperations {
    return { readTheDataTree: () => dataTreeRepository.readTheWholeDataTree() };
}
