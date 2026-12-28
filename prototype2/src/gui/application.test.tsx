/**
 * The application renders its two panels, with the resize handle between them.
 */
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { TreeStorage } from '../storage/tree-storage';
import { Application } from './application';

/** A storage that never answers: these tests look at the panels, not at the trees in them. */
const A_TREE_STORAGE_THAT_NEVER_ANSWERS: TreeStorage = {
    readTheSchemaTree: () => new Promise(() => {}),
    readTheDataTree: () => new Promise(() => {}),
};

test('the application renders a navigation panel and a main panel', () => {
    render(<Application treeStorage={A_TREE_STORAGE_THAT_NEVER_ANSWERS} />);

    expect(screen.getByRole('navigation')).toBeDefined();
    expect(screen.getByRole('main')).toBeDefined();
});

/** Whether `earlier` comes before `later` in the document, wherever each of them is nested. */
function comesBefore(earlier: Element, later: Element): boolean {
    return (earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

test('the resize handle is between the navigation panel and the main panel', () => {
    render(<Application treeStorage={A_TREE_STORAGE_THAT_NEVER_ANSWERS} />);

    const resizeHandle = screen.getByRole('separator', { name: 'Resize the navigation panel' });
    expect(comesBefore(screen.getByRole('navigation'), resizeHandle)).toBe(true);
    expect(comesBefore(resizeHandle, screen.getByRole('main'))).toBe(true);
});
