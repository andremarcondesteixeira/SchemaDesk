/**
 * The operations of the Data tree: they read the tree from the repository of the Data tree, and
 * give what it gives, `Ok` with the tree or `Err` with the error reading it (A-22).
 */
import { expect, test, vi } from 'vitest';
import { some } from '../option';
import { err, ok } from '../result';
import { THE_EMPTY_DATA_TREE } from './data-tree';
import { createTheDataTreeOperations } from './data-tree-operations';
import type { DataTreeRepository } from './data-tree-repository';

test('reading the Data tree gives the Ok with the tree that its repository gives', async () => {
    const okOfTheRepository = ok(THE_EMPTY_DATA_TREE);
    const dataTreeRepository = { readTheWholeDataTree: vi.fn<DataTreeRepository['readTheWholeDataTree']>(async () => okOfTheRepository) } satisfies DataTreeRepository;

    const resultOfTheReading = await createTheDataTreeOperations(dataTreeRepository).readTheDataTree();

    expect(resultOfTheReading).toBe(okOfTheRepository);
    expect(dataTreeRepository.readTheWholeDataTree).toHaveBeenCalledOnce();
});

test('when its repository cannot read the Data tree, reading it gives the Err that the repository gives', async () => {
    const errOfTheRepository = err({ whichTree: 'the Data tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) } as const);

    const reading = createTheDataTreeOperations({ readTheWholeDataTree: async () => errOfTheRepository }).readTheDataTree();

    await expect(reading).resolves.toBe(errOfTheRepository);
});

test('the operations of the Data tree are functions of the core, never the function of its repository', () => {
    const dataTreeRepository: DataTreeRepository = { readTheWholeDataTree: async () => ok(THE_EMPTY_DATA_TREE) };

    expect(createTheDataTreeOperations(dataTreeRepository).readTheDataTree).not.toBe(dataTreeRepository.readTheWholeDataTree);
});
