/**
 * The operations of the Schema tree: they read the tree from the keeper of the Schema tree.
 */
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_SCHEMA_TREE } from './schema-tree';
import { createTheSchemaTreeOperations, type SchemaTreeKeeper } from './schema-tree-operations';

test('reading the Schema tree gives the tree its keeper gives', async () => {
    const keeperOfTheSchemaTree = { readTheKeptSchemaTree: vi.fn<SchemaTreeKeeper['readTheKeptSchemaTree']>(async () => THE_EMPTY_SCHEMA_TREE) } satisfies SchemaTreeKeeper;

    const schemaTree = await createTheSchemaTreeOperations(keeperOfTheSchemaTree).readTheSchemaTree();

    expect(schemaTree).toBe(THE_EMPTY_SCHEMA_TREE);
    expect(keeperOfTheSchemaTree.readTheKeptSchemaTree).toHaveBeenCalledOnce();
});

test('when its keeper cannot read the Schema tree, reading it fails with what the keeper failed with', async () => {
    const failureOfTheKeeper = new Error('The disk is full.');

    const reading = createTheSchemaTreeOperations({ readTheKeptSchemaTree: () => Promise.reject(failureOfTheKeeper) }).readTheSchemaTree();

    await expect(reading).rejects.toBe(failureOfTheKeeper);
});

test('the operations of the Schema tree are functions of the core, never the function of its keeper', () => {
    const keeperOfTheSchemaTree: SchemaTreeKeeper = { readTheKeptSchemaTree: async () => THE_EMPTY_SCHEMA_TREE };

    expect(createTheSchemaTreeOperations(keeperOfTheSchemaTree).readTheSchemaTree).not.toBe(keeperOfTheSchemaTree.readTheKeptSchemaTree);
});
