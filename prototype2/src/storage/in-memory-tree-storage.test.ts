/**
 * The in-memory storage: it keeps the trees in memory only, starts with both of them empty, and
 * gives each as an `Ok`.
 */
import { expect, test } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import { ok } from '../core/result';
import { THE_EMPTY_SCHEMA_TREE } from '../core/schema-layer/schema-tree';
import { createAnInMemoryTreeStorage } from './in-memory-tree-storage';

/** What a promise gives if it settles at once, before the next turn of the event loop, and otherwise 'not yet'. */
async function whatItGivesAtOnce<Value>(promise: Promise<Value>): Promise<Value | 'not yet'> {
    const theNextTurnOfTheEventLoop = new Promise<'not yet'>((resolve) => setTimeout(() => resolve('not yet'), 0));
    return Promise.race([promise, theNextTurnOfTheEventLoop]);
}

test('a new in-memory storage gives both trees empty, as an Ok, at once', async () => {
    const inMemoryTreeStorage = createAnInMemoryTreeStorage();

    expect(await whatItGivesAtOnce(inMemoryTreeStorage.readTheWholeSchemaTree())).toStrictEqual(ok(THE_EMPTY_SCHEMA_TREE));
    expect(await whatItGivesAtOnce(inMemoryTreeStorage.readTheWholeDataTree())).toStrictEqual(ok(THE_EMPTY_DATA_TREE));
});
