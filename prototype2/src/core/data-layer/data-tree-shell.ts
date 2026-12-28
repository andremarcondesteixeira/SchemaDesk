/**
 * The shell of the Data tree (A-1, A-3, A-9): the imperative part of the core for the Data
 * tree, which the core offers the rest of the application. It has one function for each thing the
 * user can do with the tree, and decides nothing itself: it asks the repository it is given, and
 * hands on what it gives. The Schema tree has its own (D-1).
 */
import type { Result } from '../result';
import type { DataTree } from './data-tree';
import type { DataTreeRepository } from './data-tree-repository';
import type { ErrorReadingTheDataTree } from './error-reading-the-data-tree';

/**
 * What the rest of the application can do with the Data tree, through the core. The names differ
 * from those of the repository, so that a repository is never accepted where the shell is expected.
 * Its functions are properties that hold functions, so each may be handed on alone.
 */
export type DataTreeShell = {
    /**
     * Reads the whole Data tree: `Ok` with the tree, or `Err` with the error reading it, as its
     * repository gives them. The promise always resolves (A-22).
     */
    readonly readTheDataTree: () => Promise<Result<DataTree, ErrorReadingTheDataTree>>;
};

/**
 * The shell of the Data tree, which reads the tree from the repository given.
 *
 * @param dataTreeRepository The repository of the Data tree.
 * @returns The shell. Each of its functions is one of the core that calls the repository, never
 *     the repository's own function: whoever is given the shell is never given the repository.
 */
export function createTheDataTreeShell(dataTreeRepository: DataTreeRepository): DataTreeShell {
    return { readTheDataTree: () => dataTreeRepository.readTheWholeDataTree() };
}
