/**
 * The layer tabs with the rule of the keys: a key on a focused tab selects the tab it leads to, and
 * the focus goes with the selection (G-11).
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { LayerTabs } from './layer-tabs';

test('a key on a focused layer tab selects the tab it leads to, and moves the focus there', () => {
    render(<LayerTabs contentOfTheSchemaPanel={<></>} contentOfTheDataPanel={<></>} />);
    const schemaTab = screen.getByRole('tab', { name: 'Schema' });
    schemaTab.focus();

    fireEvent.keyDown(schemaTab, { key: 'ArrowRight' });
    const dataTab = screen.getByRole('tab', { name: 'Data', selected: true });
    expect(document.activeElement).toBe(dataTab);

    fireEvent.keyDown(dataTab, { key: 'Home' });
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Schema', selected: true }));
});

test('a key that leads to no layer tab leaves the selection and the focus where they were', () => {
    render(<LayerTabs contentOfTheSchemaPanel={<></>} contentOfTheDataPanel={<></>} />);
    const schemaTab = screen.getByRole('tab', { name: 'Schema' });
    schemaTab.focus();

    fireEvent.keyDown(schemaTab, { key: 'Enter' });
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Schema', selected: true }));
});
