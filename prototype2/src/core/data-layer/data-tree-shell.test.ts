/**
 * The shell of the Data tree: it reads the tree from the repository of the Data tree, and
 * give what it gives, `Ok` with the tree or `Err` with the error reading it (A-22).
 */
import { expect, test, vi } from 'vitest';
import { some } from '../option';
import { err, ok } from '../result';
import { THE_EMPTY_DATA_TREE } from './data-tree';
import type { DataTreeRepository } from './data-tree-repository';
import { createTheDataTreeShell } from './data-tree-shell';

test('reading the Data tree gives the Ok with the tree that its repository gives', async () => {
    const okOfTheRepository = ok(THE_EMPTY_DATA_TREE);
    const dataTreeRepository = { readTheWholeDataTree: vi.fn<DataTreeRepository['readTheWholeDataTree']>(async () => okOfTheRepository) } satisfies DataTreeRepository;

    const resultOfTheReading = await createTheDataTreeShell(dataTreeRepository).readTheDataTree();

    expect(resultOfTheReading).toBe(okOfTheRepository);
    expect(dataTreeRepository.readTheWholeDataTree).toHaveBeenCalledOnce();
});

test('when its repository cannot read the Data tree, reading it gives the Err that the repository gives', async () => {
    const errOfTheRepository = err({ whichTree: 'the Data tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) } as const);

    const reading = createTheDataTreeShell({ readTheWholeDataTree: async () => errOfTheRepository }).readTheDataTree();

    await expect(reading).resolves.toBe(errOfTheRepository);
});

test('the functions of the shell of the Data tree are its own, never the function of its repository', () => {
    const dataTreeRepository: DataTreeRepository = { readTheWholeDataTree: async () => ok(THE_EMPTY_DATA_TREE) };

    expect(createTheDataTreeShell(dataTreeRepository).readTheDataTree).not.toBe(dataTreeRepository.readTheWholeDataTree);
});
