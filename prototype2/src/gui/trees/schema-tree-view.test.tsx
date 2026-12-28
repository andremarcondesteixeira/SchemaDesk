/**
 * The view of the Schema tree, in the panel of the Schema layer. Its reading resolves to `Ok` with
 * the tree, or to `Err` with the error reading it, and never rejects (A-22).
 */
import { act, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { none, some } from '../../core/option';
import { err, ok } from '../../core/result';
import type { ErrorReadingTheSchemaTree } from '../../core/schema-layer/error-reading-the-schema-tree';
import { THE_EMPTY_SCHEMA_TREE } from '../../core/schema-layer/schema-tree';
import type { SchemaTreeOperations } from '../../core/schema-layer/schema-tree-operations';
import { SchemaTreeView } from './schema-tree-view';

test('once the Schema tree is read, an empty one says that it has nothing yet', async () => {
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => ok(THE_EMPTY_SCHEMA_TREE) }} />);

    expect(await screen.findByText('No schema items yet.')).toBeDefined();
});

test('while the Schema tree is being read, it says that it is loading', () => {
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the schema items…')).toBeDefined();
});

test('when the reading of the Schema tree gives an error with a reason, it says that the tree could not be read, and why', async () => {
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => err({ whichTree: 'the Schema tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) }) }} />);

    expect(await screen.findByText('The schema items could not be read. The disk is full.')).toBeDefined();
});

test('when the reading of the Schema tree gives an error with no reason, it says so alone', async () => {
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => err({ whichTree: 'the Schema tree', reasonItCouldNotBeRead: none() }) }} />);

    expect(await screen.findByText('The schema items could not be read.')).toBeDefined();
});

test('given other operations, an error of the earlier ones, answered late, does not replace the Schema tree the later ones read', async () => {
    let giveTheEarlierReading: (resultOfTheReading: Awaited<ReturnType<SchemaTreeOperations['readTheSchemaTree']>>) => void = () => {};
    const earlierOperations: SchemaTreeOperations = { readTheSchemaTree: () => new Promise((resolve) => {
        giveTheEarlierReading = resolve;
    }) };
    const { rerender } = render(<SchemaTreeView schemaTreeOperations={earlierOperations} />);

    rerender(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => ok(THE_EMPTY_SCHEMA_TREE) }} />);
    expect(await screen.findByText('No schema items yet.')).toBeDefined();
    await act(async () => giveTheEarlierReading(err({ whichTree: 'the Schema tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The earlier reading is no longer wanted.' }) })));

    expect(screen.getByText('No schema items yet.')).toBeDefined();
});

test('when the reading of the Schema tree gives an error, the error is logged for the developer, with the tree it is about', async () => {
    const logOfErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const errorReadingTheSchemaTree: ErrorReadingTheSchemaTree = { whichTree: 'the Schema tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) };

    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => err(errorReadingTheSchemaTree) }} />);
    await screen.findByText(/^The schema items could not be read\./);

    expect(logOfErrors).toHaveBeenCalledWith('The Schema tree could not be read:', errorReadingTheSchemaTree);
    logOfErrors.mockRestore();
});

test('given other operations, after the earlier ones answered, the Schema tree is said to be loading until the new ones answer', async () => {
    const { rerender } = render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => ok(THE_EMPTY_SCHEMA_TREE) }} />);
    expect(await screen.findByText('No schema items yet.')).toBeDefined();

    rerender(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the schema items…')).toBeDefined();
});
