/**
 * T01.06: the application renders its two panels.
 * T01.02.01: between them, the resize handle, in that order.
 */
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Application } from './application';

test('the application renders a navigation panel and a main panel', () => {
    render(<Application />);

    expect(screen.getByRole('navigation')).toBeDefined();
    expect(screen.getByRole('main')).toBeDefined();
});

/** Whether `earlier` comes before `later` in the document, wherever each of them is nested. */
function comesBefore(earlier: Element, later: Element): boolean {
    return (earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

test('the resize handle is between the navigation panel and the main panel', () => {
    render(<Application />);

    const resizeHandle = screen.getByRole('separator', { name: 'Resize the navigation panel' });
    expect(comesBefore(screen.getByRole('navigation'), resizeHandle)).toBe(true);
    expect(comesBefore(resizeHandle, screen.getByRole('main'))).toBe(true);
});
