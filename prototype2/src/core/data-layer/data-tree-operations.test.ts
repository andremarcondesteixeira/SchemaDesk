/**
 * The operations of the Data tree: they read the tree from the repository of the Data tree.
 */
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE } from './data-tree';
import { createTheDataTreeOperations } from './data-tree-operations';
import type { DataTreeRepository } from './data-tree-repository';

test('reading the Data tree gives the tree its repository gives', async () => {
    const dataTreeRepository = { readTheWholeDataTree: vi.fn<DataTreeRepository['readTheWholeDataTree']>(async () => THE_EMPTY_DATA_TREE) } satisfies DataTreeRepository;

    const dataTree = await createTheDataTreeOperations(dataTreeRepository).readTheDataTree();

    expect(dataTree).toBe(THE_EMPTY_DATA_TREE);
    expect(dataTreeRepository.readTheWholeDataTree).toHaveBeenCalledOnce();
});

test('when its repository cannot read the Data tree, reading it fails with what the repository failed with', async () => {
    const failureOfTheRepository = new Error('The disk is full.');

    const reading = createTheDataTreeOperations({ readTheWholeDataTree: () => Promise.reject(failureOfTheRepository) }).readTheDataTree();

    await expect(reading).rejects.toBe(failureOfTheRepository);
});

test('the operations of the Data tree are functions of the core, never the function of its repository', () => {
    const dataTreeRepository: DataTreeRepository = { readTheWholeDataTree: async () => THE_EMPTY_DATA_TREE };

    expect(createTheDataTreeOperations(dataTreeRepository).readTheDataTree).not.toBe(dataTreeRepository.readTheWholeDataTree);
});
