/**
 * The operations of the Schema tree: they read the tree from the repository of the Schema tree, and
 * give what it gives, `Ok` with the tree or `Err` with the error reading it (A-22).
 */
import { expect, test, vi } from 'vitest';
import { some } from '../option';
import { err, ok } from '../result';
import { THE_EMPTY_SCHEMA_TREE } from './schema-tree';
import { createTheSchemaTreeOperations } from './schema-tree-operations';
import type { SchemaTreeRepository } from './schema-tree-repository';

test('reading the Schema tree gives the Ok with the tree that its repository gives', async () => {
    const okOfTheRepository = ok(THE_EMPTY_SCHEMA_TREE);
    const schemaTreeRepository = { readTheWholeSchemaTree: vi.fn<SchemaTreeRepository['readTheWholeSchemaTree']>(async () => okOfTheRepository) } satisfies SchemaTreeRepository;

    const resultOfTheReading = await createTheSchemaTreeOperations(schemaTreeRepository).readTheSchemaTree();

    expect(resultOfTheReading).toBe(okOfTheRepository);
    expect(schemaTreeRepository.readTheWholeSchemaTree).toHaveBeenCalledOnce();
});

test('when its repository cannot read the Schema tree, reading it gives the Err that the repository gives', async () => {
    const errOfTheRepository = err({ whichTree: 'the Schema tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) } as const);

    const reading = createTheSchemaTreeOperations({ readTheWholeSchemaTree: async () => errOfTheRepository }).readTheSchemaTree();

    await expect(reading).resolves.toBe(errOfTheRepository);
});

test('the operations of the Schema tree are functions of the core, never the function of its repository', () => {
    const schemaTreeRepository: SchemaTreeRepository = { readTheWholeSchemaTree: async () => ok(THE_EMPTY_SCHEMA_TREE) };

    expect(createTheSchemaTreeOperations(schemaTreeRepository).readTheSchemaTree).not.toBe(schemaTreeRepository.readTheWholeSchemaTree);
});
