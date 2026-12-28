/**
 * The application with the storage it is given: at start it reads both trees from that storage,
 * and each layer's panel shows its tree, or that it is loading until storage has given it, or that
 * it could not be read.
 */
import { act, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import { THE_EMPTY_SCHEMA_TREE, type SchemaTree } from '../core/schema-layer/schema-tree';
import type { TreeStorage } from '../storage/tree-storage';
import { Application } from './application';

test('at start the application reads both trees from its storage, and each layer panel says that its tree has nothing yet', async () => {
    const treeStorage = {
        readTheSchemaTree: vi.fn<TreeStorage['readTheSchemaTree']>(async () => THE_EMPTY_SCHEMA_TREE),
        readTheDataTree: vi.fn<TreeStorage['readTheDataTree']>(async () => THE_EMPTY_DATA_TREE),
    } satisfies TreeStorage;

    render(<Application treeStorage={treeStorage} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('No schema items yet.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
    expect(treeStorage.readTheSchemaTree).toHaveBeenCalledOnce();
    expect(treeStorage.readTheDataTree).toHaveBeenCalledOnce();
});

test('until its storage has given the trees, each layer panel says that its tree is loading', async () => {
    let giveTheSchemaTree: (schemaTree: SchemaTree) => void = () => {};
    const treeStorage: TreeStorage = {
        readTheSchemaTree: () => new Promise((resolve) => {
            giveTheSchemaTree = resolve;
        }),
        readTheDataTree: () => new Promise(() => {}),
    };

    render(<Application treeStorage={treeStorage} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(within(schemaPanel!).getByText('Loading the schema items…')).toBeDefined();
    expect(within(dataPanel!).getByText('Loading the data items…')).toBeDefined();

    await act(async () => giveTheSchemaTree(THE_EMPTY_SCHEMA_TREE));
    expect(within(schemaPanel!).queryByText('Loading the schema items…')).toBeNull();
    expect(within(schemaPanel!).getByText('No schema items yet.')).toBeDefined();
});

test('when its storage cannot give a tree, that layer panel says that its tree could not be read, and why, and the other panel shows its tree', async () => {
    const treeStorage: TreeStorage = {
        readTheSchemaTree: async () => {
            throw new Error('The disk is full.');
        },
        readTheDataTree: async () => THE_EMPTY_DATA_TREE,
    };

    render(<Application treeStorage={treeStorage} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('The schema items could not be read. The disk is full.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
});
