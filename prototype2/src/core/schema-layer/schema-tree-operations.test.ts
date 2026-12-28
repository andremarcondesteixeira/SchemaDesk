/**
 * The operations of the Schema tree: they read the tree from the repository of the Schema tree.
 */
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_SCHEMA_TREE } from './schema-tree';
import { createTheSchemaTreeOperations } from './schema-tree-operations';
import type { SchemaTreeRepository } from './schema-tree-repository';

test('reading the Schema tree gives the tree its repository gives', async () => {
    const schemaTreeRepository = { readTheWholeSchemaTree: vi.fn<SchemaTreeRepository['readTheWholeSchemaTree']>(async () => THE_EMPTY_SCHEMA_TREE) } satisfies SchemaTreeRepository;

    const schemaTree = await createTheSchemaTreeOperations(schemaTreeRepository).readTheSchemaTree();

    expect(schemaTree).toBe(THE_EMPTY_SCHEMA_TREE);
    expect(schemaTreeRepository.readTheWholeSchemaTree).toHaveBeenCalledOnce();
});

test('when its repository cannot read the Schema tree, reading it fails with what the repository failed with', async () => {
    const failureOfTheRepository = new Error('The disk is full.');

    const reading = createTheSchemaTreeOperations({ readTheWholeSchemaTree: () => Promise.reject(failureOfTheRepository) }).readTheSchemaTree();

    await expect(reading).rejects.toBe(failureOfTheRepository);
});

test('the operations of the Schema tree are functions of the core, never the function of its repository', () => {
    const schemaTreeRepository: SchemaTreeRepository = { readTheWholeSchemaTree: async () => THE_EMPTY_SCHEMA_TREE };

    expect(createTheSchemaTreeOperations(schemaTreeRepository).readTheSchemaTree).not.toBe(schemaTreeRepository.readTheWholeSchemaTree);
});
