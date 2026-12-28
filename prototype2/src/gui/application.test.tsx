/**
 * The application renders its two panels, with the resize handle between them.
 */
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { DataTreeShell } from '../core/data-layer/data-tree-shell';
import type { SchemaTreeShell } from '../core/schema-layer/schema-tree-shell';
import { Application } from './application';
import { createTheGlobalErrorHandler } from './unexpected-errors/global-error-handler';

/** A shell of each tree that never answers: these tests look at the panels, not at the trees in them. */
const SCHEMA_TREE_SHELL_THAT_NEVER_ANSWERS: SchemaTreeShell = { readTheSchemaTree: () => new Promise(() => {}) };
const DATA_TREE_SHELL_THAT_NEVER_ANSWERS: DataTreeShell = { readTheDataTree: () => new Promise(() => {}) };

test('the application renders a navigation panel and a main panel', () => {
    render(<Application schemaTreeShell={SCHEMA_TREE_SHELL_THAT_NEVER_ANSWERS} dataTreeShell={DATA_TREE_SHELL_THAT_NEVER_ANSWERS} globalErrorHandler={createTheGlobalErrorHandler()} />);

    expect(screen.getByRole('navigation')).toBeDefined();
    expect(screen.getByRole('main')).toBeDefined();
});

/** Whether `earlier` comes before `later` in the document, wherever each of them is nested. */
function comesBefore(earlier: Element, later: Element): boolean {
    return (earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

test('the resize handle is between the navigation panel and the main panel', () => {
    render(<Application schemaTreeShell={SCHEMA_TREE_SHELL_THAT_NEVER_ANSWERS} dataTreeShell={DATA_TREE_SHELL_THAT_NEVER_ANSWERS} globalErrorHandler={createTheGlobalErrorHandler()} />);

    const resizeHandle = screen.getByRole('separator', { name: 'Resize the navigation panel' });
    expect(comesBefore(screen.getByRole('navigation'), resizeHandle)).toBe(true);
    expect(comesBefore(resizeHandle, screen.getByRole('main'))).toBe(true);
});
