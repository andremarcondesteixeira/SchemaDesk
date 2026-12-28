/**
 * The layer tabs, Schema and Data, and the panel of each application layer.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { LayerTabs } from './layer-tabs';

test('at start the Schema tab is selected and its panel is shown, and the Data panel is hidden', () => {
    render(<LayerTabs contentOfTheSchemaPanel={<></>} contentOfTheDataPanel={<></>} />);

    expect(screen.getByRole('tab', { name: 'Schema', selected: true })).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Data', selected: false })).toBeDefined();
    expect(screen.getByRole('tabpanel', { name: 'Schema' })).toBeDefined();
    expect(screen.queryByRole('tabpanel', { name: 'Data' })).toBeNull();
});

test('a click on a layer tab selects it and shows its panel, and the other panel stays in the page, hidden', () => {
    render(<LayerTabs contentOfTheSchemaPanel={<></>} contentOfTheDataPanel={<></>} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Data' }));
    expect(screen.getByRole('tab', { name: 'Data', selected: true })).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Schema', selected: false })).toBeDefined();
    expect(screen.getByRole('tabpanel', { name: 'Data' })).toBeDefined();
    expect(screen.queryByRole('tabpanel', { name: 'Schema' })).toBeNull();
    // The hidden panel is still in the page: a hidden element has no accessible name, so both are counted
    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(2);

    fireEvent.click(screen.getByRole('tab', { name: 'Schema' }));
    expect(screen.getByRole('tab', { name: 'Schema', selected: true })).toBeDefined();
    expect(screen.getByRole('tabpanel', { name: 'Schema' })).toBeDefined();
    expect(screen.queryByRole('tabpanel', { name: 'Data' })).toBeNull();
});

test('the selected layer tab alone is a stop of the Tab key', () => {
    render(<LayerTabs contentOfTheSchemaPanel={<></>} contentOfTheDataPanel={<></>} />);
    expect(screen.getByRole('tab', { name: 'Schema' }).tabIndex).toBe(0);
    expect(screen.getByRole('tab', { name: 'Data' }).tabIndex).toBe(-1);

    fireEvent.click(screen.getByRole('tab', { name: 'Data' }));
    expect(screen.getByRole('tab', { name: 'Data' }).tabIndex).toBe(0);
    expect(screen.getByRole('tab', { name: 'Schema' }).tabIndex).toBe(-1);
});

test('each layer panel holds the content it is given', () => {
    render(<LayerTabs contentOfTheSchemaPanel={<p>What the Schema panel holds</p>} contentOfTheDataPanel={<p>What the Data panel holds</p>} />);

    expect(within(screen.getByRole('tabpanel', { name: 'Schema' })).getByText('What the Schema panel holds')).toBeDefined();
    fireEvent.click(screen.getByRole('tab', { name: 'Data' }));
    expect(within(screen.getByRole('tabpanel', { name: 'Data' })).getByText('What the Data panel holds')).toBeDefined();
});
