/**
 * The application with the shell of each tree: at start it reads both trees through them, and
 * each layer's panel shows its tree, or that it is loading until the tree has been read, or that
 * it could not be read. The application, its layer tabs and the views of both trees work together;
 * the shells are fakes, given as the core would give them: each reading resolves to `Ok` with its
 * tree, or to `Err` with the error reading it, and never rejects (A-22).
 */
import { act, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../core/data-layer/data-tree';
import type { DataTreeShell } from '../core/data-layer/data-tree-shell';
import { some } from '../core/option';
import { err, ok } from '../core/result';
import { THE_EMPTY_SCHEMA_TREE } from '../core/schema-layer/schema-tree';
import type { SchemaTreeShell } from '../core/schema-layer/schema-tree-shell';
import { Application } from './application';
import { createTheGlobalErrorHandler } from './unexpected-errors/global-error-handler';

test('at start the application reads both trees through the core, and each layer panel says that its tree has nothing yet', async () => {
    const schemaTreeShell = { readTheSchemaTree: vi.fn<SchemaTreeShell['readTheSchemaTree']>(async () => ok(THE_EMPTY_SCHEMA_TREE)) } satisfies SchemaTreeShell;
    const dataTreeShell = { readTheDataTree: vi.fn<DataTreeShell['readTheDataTree']>(async () => ok(THE_EMPTY_DATA_TREE)) } satisfies DataTreeShell;

    render(<Application schemaTreeShell={schemaTreeShell} dataTreeShell={dataTreeShell} globalErrorHandler={createTheGlobalErrorHandler()} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('No schema items yet.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
    expect(schemaTreeShell.readTheSchemaTree).toHaveBeenCalledOnce();
    expect(dataTreeShell.readTheDataTree).toHaveBeenCalledOnce();
});

test('until the trees have been read, each layer panel says that its tree is loading', async () => {
    let giveTheSchemaTree: (resultOfTheReading: Awaited<ReturnType<SchemaTreeShell['readTheSchemaTree']>>) => void = () => {};
    const schemaTreeShell: SchemaTreeShell = {
        readTheSchemaTree: () => new Promise((resolve) => {
            giveTheSchemaTree = resolve;
        }),
    };

    render(<Application schemaTreeShell={schemaTreeShell} dataTreeShell={{ readTheDataTree: () => new Promise(() => {}) }} globalErrorHandler={createTheGlobalErrorHandler()} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(within(schemaPanel!).getByText('Loading the schema items…')).toBeDefined();
    expect(within(dataPanel!).getByText('Loading the data items…')).toBeDefined();

    await act(async () => giveTheSchemaTree(ok(THE_EMPTY_SCHEMA_TREE)));
    expect(within(schemaPanel!).queryByText('Loading the schema items…')).toBeNull();
    expect(within(schemaPanel!).getByText('No schema items yet.')).toBeDefined();
});

test('when the reading of a tree resolves to an error, that layer panel says that its tree could not be read, and why, and the other panel shows its tree', async () => {
    const schemaTreeShell: SchemaTreeShell = {
        readTheSchemaTree: async () => err({ whichTree: 'the Schema tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) }),
    };

    render(<Application schemaTreeShell={schemaTreeShell} dataTreeShell={{ readTheDataTree: async () => ok(THE_EMPTY_DATA_TREE) }} globalErrorHandler={createTheGlobalErrorHandler()} />);

    const [schemaPanel, dataPanel] = screen.getAllByRole('tabpanel', { hidden: true });
    expect(await within(schemaPanel!).findByText('The schema items could not be read. The disk is full.')).toBeDefined();
    expect(await within(dataPanel!).findByText('No data items yet.')).toBeDefined();
});
