/**
 * The in-memory storage (ST-3): it keeps the trees in memory only, so the application starts with
 * both trees empty, and so does every reload of the page.
 */
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import { THE_EMPTY_SCHEMA_TREE } from '../core/schema-layer/schema-tree';
import type { TreeStorage } from './tree-storage';

/**
 * A new in-memory storage, with both trees empty. Its operations answer at once (ST-7).
 */
export function createAnInMemoryTreeStorage(): TreeStorage {
    return {
        readTheSchemaTree: async () => THE_EMPTY_SCHEMA_TREE,
        readTheDataTree: async () => THE_EMPTY_DATA_TREE,
    };
}
