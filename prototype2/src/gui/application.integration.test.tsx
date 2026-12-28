/**
 * The application with the operations of the core: at start it reads both trees through them, and
 * each layer's panel shows its tree, or that it is loading until the tree has been read, or that
 * it could not be read. The core is the real one, given a fake keeper of each tree.
 */
import { act, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import { createTheDataTreeOperations, type DataTreeKeeper } from '../core/data-layer/data-tree-operations';
import { THE_EMPTY_SCHEMA_TREE, type SchemaTree } from '../core/schema-layer/schema-tree';
import { createTheSchemaTreeOperations, type SchemaTreeKeeper } from '../core/schema-layer/schema-tree-operations';
import { Application } from './application';

/** The application, with the operations of the core made from the keepers given. */
function renderTheApplicationWith(keeperOfTheSchemaTree: SchemaTreeKeeper, keeperOfTheDataTree: DataTreeKeeper): void {
    render(<Application schemaTreeOperations={createTheSchemaTreeOperations(keeperOfTheSchemaTree)} dataTreeOperations={createTheDataTreeOperations(keeperOfTheDataTree)} />);
}

test('at start the application reads both trees through the core, and each layer panel says that its tree has nothing yet', async () => {
    const keeperOfTheSchemaTree = { readTheKeptSchemaTree: vi.fn<SchemaTreeKeeper['readTheKeptSchemaTree']>(async () => THE_EMPTY_SCHEMA_TREE) } satisfies SchemaTreeKeeper;
    const keeperOfTheDataTree = { readTheKeptDataTree: vi.fn<DataTreeKeeper['readTheKeptDataTree']>(async () => THE_EMPTY_DATA_TREE) } satisfies DataTreeKeeper;

    renderTheApplicationWith(keeperOfTheSchemaTree, keeperOfTheDataTree);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('No schema items yet.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
    expect(keeperOfTheSchemaTree.readTheKeptSchemaTree).toHaveBeenCalledOnce();
    expect(keeperOfTheDataTree.readTheKeptDataTree).toHaveBeenCalledOnce();
});

test('until the trees have been read, each layer panel says that its tree is loading', async () => {
    let giveTheSchemaTree: (schemaTree: SchemaTree) => void = () => {};
    renderTheApplicationWith(
        { readTheKeptSchemaTree: () => new Promise((resolve) => {
            giveTheSchemaTree = resolve;
        }) },
        { readTheKeptDataTree: () => new Promise(() => {}) },
    );

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(within(schemaPanel!).getByText('Loading the schema items…')).toBeDefined();
    expect(within(dataPanel!).getByText('Loading the data items…')).toBeDefined();

    await act(async () => giveTheSchemaTree(THE_EMPTY_SCHEMA_TREE));
    expect(within(schemaPanel!).queryByText('Loading the schema items…')).toBeNull();
    expect(within(schemaPanel!).getByText('No schema items yet.')).toBeDefined();
});

test('when a tree cannot be read, that layer panel says that its tree could not be read, and why, and the other panel shows its tree', async () => {
    renderTheApplicationWith(
        { readTheKeptSchemaTree: async () => {
            throw new Error('The disk is full.');
        } },
        { readTheKeptDataTree: async () => THE_EMPTY_DATA_TREE },
    );

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('The schema items could not be read. The disk is full.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
});
