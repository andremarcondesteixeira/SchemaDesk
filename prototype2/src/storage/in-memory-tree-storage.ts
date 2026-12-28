/**
 * The in-memory storage (ST-3): it keeps the trees in memory only, so the application starts with
 * both trees empty, and so does every reload of the page. It is the repository of both trees that the
 * core declares (A-2).
 */
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import type { DataTreeRepository } from '../core/data-layer/data-tree-repository';
import { THE_EMPTY_SCHEMA_TREE } from '../core/schema-layer/schema-tree';
import type { SchemaTreeRepository } from '../core/schema-layer/schema-tree-repository';

/**
 * A new in-memory storage, with both trees empty. Its operations answer at once (ST-7).
 */
export function createAnInMemoryTreeStorage(): SchemaTreeRepository & DataTreeRepository {
    return {
        readTheWholeSchemaTree: async () => THE_EMPTY_SCHEMA_TREE,
        readTheWholeDataTree: async () => THE_EMPTY_DATA_TREE,
    };
}
