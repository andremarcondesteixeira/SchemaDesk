/**
 * The operations of the Data tree: they read the tree from the keeper of the Data tree.
 */
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE } from './data-tree';
import { createTheDataTreeOperations, type DataTreeKeeper } from './data-tree-operations';

test('reading the Data tree gives the tree its keeper gives', async () => {
    const keeperOfTheDataTree = { readTheKeptDataTree: vi.fn<DataTreeKeeper['readTheKeptDataTree']>(async () => THE_EMPTY_DATA_TREE) } satisfies DataTreeKeeper;

    const dataTree = await createTheDataTreeOperations(keeperOfTheDataTree).readTheDataTree();

    expect(dataTree).toBe(THE_EMPTY_DATA_TREE);
    expect(keeperOfTheDataTree.readTheKeptDataTree).toHaveBeenCalledOnce();
});

test('when its keeper cannot read the Data tree, reading it fails with what the keeper failed with', async () => {
    const failureOfTheKeeper = new Error('The disk is full.');

    const reading = createTheDataTreeOperations({ readTheKeptDataTree: () => Promise.reject(failureOfTheKeeper) }).readTheDataTree();

    await expect(reading).rejects.toBe(failureOfTheKeeper);
});

test('the operations of the Data tree are functions of the core, never the function of its keeper', () => {
    const keeperOfTheDataTree: DataTreeKeeper = { readTheKeptDataTree: async () => THE_EMPTY_DATA_TREE };

    expect(createTheDataTreeOperations(keeperOfTheDataTree).readTheDataTree).not.toBe(keeperOfTheDataTree.readTheKeptDataTree);
});
