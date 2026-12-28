/**
 * The in-memory storage: it keeps the trees in memory only, and starts with both of them empty.
 */
import { expect, test } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import { THE_EMPTY_SCHEMA_TREE } from '../core/schema-layer/schema-tree';
import { createAnInMemoryTreeStorage } from './in-memory-tree-storage';

/** What a promise gives if it settles at once, before the next turn of the event loop, and otherwise 'not yet'. */
async function whatItGivesAtOnce<Value>(promise: Promise<Value>): Promise<Value | 'not yet'> {
    const theNextTurnOfTheEventLoop = new Promise<'not yet'>((resolve) => setTimeout(() => resolve('not yet'), 0));
    return Promise.race([promise, theNextTurnOfTheEventLoop]);
}

test('a new in-memory storage gives both trees empty, at once', async () => {
    const inMemoryTreeStorage = createAnInMemoryTreeStorage();

    expect(await whatItGivesAtOnce(inMemoryTreeStorage.readTheWholeSchemaTree())).toEqual(THE_EMPTY_SCHEMA_TREE);
    expect(await whatItGivesAtOnce(inMemoryTreeStorage.readTheWholeDataTree())).toEqual(THE_EMPTY_DATA_TREE);
});
