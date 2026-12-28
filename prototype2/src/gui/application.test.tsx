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

test('the resize handle is between the navigation panel and the main panel', () => {
    const { container } = render(<Application />);

    const resizeHandle = screen.getByRole('separator', { name: 'Resize the navigation panel' });
    const columnsOfThePage = [...(container.firstElementChild?.children ?? [])];
    expect(columnsOfThePage).toEqual([screen.getByRole('navigation'), resizeHandle, screen.getByRole('main')]);
});
