/**
 * The view of the Schema tree, in the panel of the Schema layer.
 */
import { act, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_SCHEMA_TREE, type SchemaTree } from '../../core/schema-layer/schema-tree';
import { SchemaTreeView } from './schema-tree-view';

test('once the Schema tree is read from storage, an empty one says that it has nothing yet', async () => {
    render(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: async () => THE_EMPTY_SCHEMA_TREE }} />);

    expect(await screen.findByText('No schema items yet.')).toBeDefined();
});

test('while the Schema tree is being read, it says that it is loading', () => {
    render(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the schema items…')).toBeDefined();
});

test('when storage cannot read the Schema tree, it says so, with the reason storage gives', async () => {
    render(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: () => Promise.reject(new Error('The disk is full.')) }} />);

    expect(await screen.findByText('The schema items could not be read. The disk is full.')).toBeDefined();
});

test('when storage cannot read the Schema tree and gives no reason, it says so alone', async () => {
    // A storage written in JavaScript may fail with anything, not only with an Error that says why
    render(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: () => Promise.reject('no Error') }} />);

    expect(await screen.findByText('The schema items could not be read.')).toBeDefined();
});

test('given another storage, a failure of the earlier one, answered late, does not replace the Schema tree of the later one', async () => {
    let failTheEarlierReading: (failure: Error) => void = () => {};
    const earlierStorage = { readTheSchemaTree: () => new Promise<SchemaTree>((_resolve, reject) => {
        failTheEarlierReading = reject;
    }) };
    const { rerender } = render(<SchemaTreeView schemaTreeStorage={earlierStorage} />);

    rerender(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: async () => THE_EMPTY_SCHEMA_TREE }} />);
    expect(await screen.findByText('No schema items yet.')).toBeDefined();
    await act(async () => failTheEarlierReading(new Error('The earlier storage is gone.')));

    expect(screen.getByText('No schema items yet.')).toBeDefined();
});

test('when storage cannot read the Schema tree, the whole failure is logged for the developer, with the tree it is about, whatever storage failed with', async () => {
    const logOfErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failureThatIsAnError = new Error('The disk is full.', { cause: 'the quota of the origin' });
    const failureThatIsNoError = { code: 507 };

    render(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: () => Promise.reject(failureThatIsAnError) }} />);
    render(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: () => Promise.reject(failureThatIsNoError) }} />);
    await screen.findAllByText(/^The schema items could not be read\./);

    expect(logOfErrors).toHaveBeenCalledWith('The Schema tree could not be read from storage:', failureThatIsAnError);
    expect(logOfErrors).toHaveBeenCalledWith('The Schema tree could not be read from storage:', failureThatIsNoError);
    logOfErrors.mockRestore();
});

test('given another storage, after the earlier one answered, the Schema tree is said to be loading until the new one answers', async () => {
    const { rerender } = render(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: async () => THE_EMPTY_SCHEMA_TREE }} />);
    expect(await screen.findByText('No schema items yet.')).toBeDefined();

    rerender(<SchemaTreeView schemaTreeStorage={{ readTheSchemaTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the schema items…')).toBeDefined();
});
