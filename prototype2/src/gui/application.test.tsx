/**
 * The application renders its two panels, with the resize handle between them.
 */
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { DataTreeOperations } from '../core/data-layer/data-tree-operations';
import type { SchemaTreeOperations } from '../core/schema-layer/schema-tree-operations';
import { Application } from './application';

/** Operations that never answer: these tests look at the panels, not at the trees in them. */
const SCHEMA_TREE_OPERATIONS_THAT_NEVER_ANSWER: SchemaTreeOperations = { readTheSchemaTree: () => new Promise(() => {}) };
const DATA_TREE_OPERATIONS_THAT_NEVER_ANSWER: DataTreeOperations = { readTheDataTree: () => new Promise(() => {}) };

test('the application renders a navigation panel and a main panel', () => {
    render(<Application schemaTreeOperations={SCHEMA_TREE_OPERATIONS_THAT_NEVER_ANSWER} dataTreeOperations={DATA_TREE_OPERATIONS_THAT_NEVER_ANSWER} />);

    expect(screen.getByRole('navigation')).toBeDefined();
    expect(screen.getByRole('main')).toBeDefined();
});

/** Whether `earlier` comes before `later` in the document, wherever each of them is nested. */
function comesBefore(earlier: Element, later: Element): boolean {
    return (earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

test('the resize handle is between the navigation panel and the main panel', () => {
    render(<Application schemaTreeOperations={SCHEMA_TREE_OPERATIONS_THAT_NEVER_ANSWER} dataTreeOperations={DATA_TREE_OPERATIONS_THAT_NEVER_ANSWER} />);

    const resizeHandle = screen.getByRole('separator', { name: 'Resize the navigation panel' });
    expect(comesBefore(screen.getByRole('navigation'), resizeHandle)).toBe(true);
    expect(comesBefore(resizeHandle, screen.getByRole('main'))).toBe(true);
});
