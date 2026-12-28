/**
 * The application with the operations of the core: at start it reads both trees through them, and
 * each layer's panel shows its tree, or that it is loading until the tree has been read, or that
 * it could not be read. The application, its layer tabs and the views of both trees work together;
 * the operations are fakes, given as the core would give them: each resolves to `Ok` with its
 * tree, or to `Err` with the error reading it, and never rejects (A-22).
 */
import { act, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import type { DataTreeOperations } from '../core/data-layer/data-tree-operations';
import { some } from '../core/option';
import { err, ok } from '../core/result';
import { THE_EMPTY_SCHEMA_TREE } from '../core/schema-layer/schema-tree';
import type { SchemaTreeOperations } from '../core/schema-layer/schema-tree-operations';
import { Application } from './application';

test('at start the application reads both trees through the core, and each layer panel says that its tree has nothing yet', async () => {
    const schemaTreeOperations = { readTheSchemaTree: vi.fn<SchemaTreeOperations['readTheSchemaTree']>(async () => ok(THE_EMPTY_SCHEMA_TREE)) } satisfies SchemaTreeOperations;
    const dataTreeOperations = { readTheDataTree: vi.fn<DataTreeOperations['readTheDataTree']>(async () => ok(THE_EMPTY_DATA_TREE)) } satisfies DataTreeOperations;

    render(<Application schemaTreeOperations={schemaTreeOperations} dataTreeOperations={dataTreeOperations} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('No schema items yet.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
    expect(schemaTreeOperations.readTheSchemaTree).toHaveBeenCalledOnce();
    expect(dataTreeOperations.readTheDataTree).toHaveBeenCalledOnce();
});

test('until the trees have been read, each layer panel says that its tree is loading', async () => {
    let giveTheSchemaTree: (resultOfTheReading: Awaited<ReturnType<SchemaTreeOperations['readTheSchemaTree']>>) => void = () => {};
    const schemaTreeOperations: SchemaTreeOperations = {
        readTheSchemaTree: () => new Promise((resolve) => {
            giveTheSchemaTree = resolve;
        }),
    };

    render(<Application schemaTreeOperations={schemaTreeOperations} dataTreeOperations={{ readTheDataTree: () => new Promise(() => {}) }} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(within(schemaPanel!).getByText('Loading the schema items…')).toBeDefined();
    expect(within(dataPanel!).getByText('Loading the data items…')).toBeDefined();

    await act(async () => giveTheSchemaTree(ok(THE_EMPTY_SCHEMA_TREE)));
    expect(within(schemaPanel!).queryByText('Loading the schema items…')).toBeNull();
    expect(within(schemaPanel!).getByText('No schema items yet.')).toBeDefined();
});

test('when the reading of a tree resolves to an error, that layer panel says that its tree could not be read, and why, and the other panel shows its tree', async () => {
    const schemaTreeOperations: SchemaTreeOperations = {
        readTheSchemaTree: async () => err({ whichTree: 'the Schema tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) }),
    };

    render(<Application schemaTreeOperations={schemaTreeOperations} dataTreeOperations={{ readTheDataTree: async () => ok(THE_EMPTY_DATA_TREE) }} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('The schema items could not be read. The disk is full.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
});
