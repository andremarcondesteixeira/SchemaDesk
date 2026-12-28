/**
 * The view of the Schema tree, in the panel of the Schema layer.
 */
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { THE_EMPTY_SCHEMA_TREE } from '../../core/schema-layer/schema-tree';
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
