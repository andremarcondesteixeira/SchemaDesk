/**
 * The operations of the Schema tree (A-1, A-3): what the core lets the rest of the application do
 * with the Schema tree. They are made from the repository of the Schema tree that the core is
 * given. The Data tree has its own (D-1).
 */
import type { Result } from '../result';
import type { ErrorReadingTheSchemaTree } from './error-reading-the-schema-tree';
import type { SchemaTree } from './schema-tree';
import type { SchemaTreeRepository } from './schema-tree-repository';

/**
 * What the rest of the application can do with the Schema tree, through the core. The names differ
 * from those of the repository, so that a repository is never accepted where these operations are
 * expected. The operations are properties that hold functions, so each may be handed on alone.
 */
export type SchemaTreeOperations = {
    /**
     * Reads the whole Schema tree: `Ok` with the tree, or `Err` with the error reading it, as its
     * repository gives them. The promise always resolves (A-22).
     */
    readonly readTheSchemaTree: () => Promise<Result<SchemaTree, ErrorReadingTheSchemaTree>>;
};

/**
 * The operations of the Schema tree, which read the tree from the repository given.
 *
 * @param schemaTreeRepository The repository of the Schema tree.
 * @returns The operations. Each is a function of the core that calls the repository, never the
 *     repository's own function: whoever is given the operations is never given the repository.
 */
export function createTheSchemaTreeOperations(schemaTreeRepository: SchemaTreeRepository): SchemaTreeOperations {
    return { readTheSchemaTree: () => schemaTreeRepository.readTheWholeSchemaTree() };
}
