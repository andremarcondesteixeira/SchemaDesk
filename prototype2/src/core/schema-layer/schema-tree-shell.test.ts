/**
 * The shell of the Schema tree: it reads the tree from the repository of the Schema tree, and
 * give what it gives, `Ok` with the tree or `Err` with the error reading it (A-22).
 */
import { expect, test, vi } from 'vitest';
import { some } from '../option';
import { err, ok } from '../result';
import { THE_EMPTY_SCHEMA_TREE } from './schema-tree';
import type { SchemaTreeRepository } from './schema-tree-repository';
import { createTheSchemaTreeShell } from './schema-tree-shell';

test('reading the Schema tree gives the Ok with the tree that its repository gives', async () => {
    const okOfTheRepository = ok(THE_EMPTY_SCHEMA_TREE);
    const schemaTreeRepository = { readTheWholeSchemaTree: vi.fn<SchemaTreeRepository['readTheWholeSchemaTree']>(async () => okOfTheRepository) } satisfies SchemaTreeRepository;

    const resultOfTheReading = await createTheSchemaTreeShell(schemaTreeRepository).readTheSchemaTree();

    expect(resultOfTheReading).toBe(okOfTheRepository);
    expect(schemaTreeRepository.readTheWholeSchemaTree).toHaveBeenCalledOnce();
});

test('when its repository cannot read the Schema tree, reading it gives the Err that the repository gives', async () => {
    const errOfTheRepository = err({ whichTree: 'the Schema tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) } as const);

    const reading = createTheSchemaTreeShell({ readTheWholeSchemaTree: async () => errOfTheRepository }).readTheSchemaTree();

    await expect(reading).resolves.toBe(errOfTheRepository);
});

test('the functions of the shell of the Schema tree are its own, never the function of its repository', () => {
    const schemaTreeRepository: SchemaTreeRepository = { readTheWholeSchemaTree: async () => ok(THE_EMPTY_SCHEMA_TREE) };

    expect(createTheSchemaTreeShell(schemaTreeRepository).readTheSchemaTree).not.toBe(schemaTreeRepository.readTheWholeSchemaTree);
});
