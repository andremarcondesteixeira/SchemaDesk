/**
 * The shell of the Schema tree (A-1, A-3, A-9): the imperative part of the core for the Schema
 * tree, which the core offers the rest of the application. It has one function for each thing the
 * user can do with the tree, and decides nothing itself: it asks the repository it is given, and
 * hands on what it gives. The Data tree has its own (D-1).
 */
import type { Result } from '../result';
import type { ErrorReadingTheSchemaTree } from './error-reading-the-schema-tree';
import type { SchemaTree } from './schema-tree';
import type { SchemaTreeRepository } from './schema-tree-repository';

/**
 * What the rest of the application can do with the Schema tree, through the core. The names differ
 * from those of the repository, so that a repository is never accepted where the shell is expected.
 * Its functions are properties that hold functions, so each may be handed on alone.
 */
export type SchemaTreeShell = {
    /**
     * Reads the whole Schema tree: `Ok` with the tree, or `Err` with the error reading it, as its
     * repository gives them. The promise always resolves (A-22).
     */
    readonly readTheSchemaTree: () => Promise<Result<SchemaTree, ErrorReadingTheSchemaTree>>;
};

/**
 * The shell of the Schema tree, which reads the tree from the repository given.
 *
 * @param schemaTreeRepository The repository of the Schema tree.
 * @returns The shell. Each of its functions is one of the core that calls the repository, never
 *     the repository's own function: whoever is given the shell is never given the repository.
 */
export function createTheSchemaTreeShell(schemaTreeRepository: SchemaTreeRepository): SchemaTreeShell {
    return { readTheSchemaTree: () => schemaTreeRepository.readTheWholeSchemaTree() };
}
