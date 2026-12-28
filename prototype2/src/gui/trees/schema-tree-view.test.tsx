/**
 * The view of the Schema tree, in the panel of the Schema layer.
 */
import { act, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_SCHEMA_TREE, type SchemaTree } from '../../core/schema-layer/schema-tree';
import { SchemaTreeView } from './schema-tree-view';

test('once the Schema tree is read, an empty one says that it has nothing yet', async () => {
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => THE_EMPTY_SCHEMA_TREE }} />);

    expect(await screen.findByText('No schema items yet.')).toBeDefined();
});

test('while the Schema tree is being read, it says that it is loading', () => {
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the schema items…')).toBeDefined();
});

test('when the Schema tree cannot be read, it says so, with the reason given', async () => {
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => Promise.reject(new Error('The disk is full.')) }} />);

    expect(await screen.findByText('The schema items could not be read. The disk is full.')).toBeDefined();
});

test('when the Schema tree cannot be read and no reason is given, it says so alone', async () => {
    // A reading may fail with anything, not only with an Error that says why
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => Promise.reject('no Error') }} />);

    expect(await screen.findByText('The schema items could not be read.')).toBeDefined();
});

test('given other operations, a failure of the earlier ones, answered late, does not replace the Schema tree the later ones read', async () => {
    let failTheEarlierReading: (failure: Error) => void = () => {};
    const earlierOperations = { readTheSchemaTree: () => new Promise<SchemaTree>((_resolve, reject) => {
        failTheEarlierReading = reject;
    }) };
    const { rerender } = render(<SchemaTreeView schemaTreeOperations={earlierOperations} />);

    rerender(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => THE_EMPTY_SCHEMA_TREE }} />);
    expect(await screen.findByText('No schema items yet.')).toBeDefined();
    await act(async () => failTheEarlierReading(new Error('The earlier reading is no longer wanted.')));

    expect(screen.getByText('No schema items yet.')).toBeDefined();
});

test('when the Schema tree cannot be read, the whole failure is logged for the developer, with the tree it is about, whatever the reading failed with', async () => {
    const logOfErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failureThatIsAnError = new Error('The disk is full.', { cause: 'the quota of the origin' });
    const failureThatIsNoError = { code: 507 };

    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => Promise.reject(failureThatIsAnError) }} />);
    render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => Promise.reject(failureThatIsNoError) }} />);
    await screen.findAllByText(/^The schema items could not be read\./);

    expect(logOfErrors).toHaveBeenCalledWith('The Schema tree could not be read:', failureThatIsAnError);
    expect(logOfErrors).toHaveBeenCalledWith('The Schema tree could not be read:', failureThatIsNoError);
    logOfErrors.mockRestore();
});

test('given other operations, after the earlier ones answered, the Schema tree is said to be loading until the new ones answer', async () => {
    const { rerender } = render(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: async () => THE_EMPTY_SCHEMA_TREE }} />);
    expect(await screen.findByText('No schema items yet.')).toBeDefined();

    rerender(<SchemaTreeView schemaTreeOperations={{ readTheSchemaTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the schema items…')).toBeDefined();
});
