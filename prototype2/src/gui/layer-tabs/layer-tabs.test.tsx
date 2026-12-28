/**
 * The layer tabs, Schema and Data, and the panel of each application layer.
 */
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { LayerTabs } from './layer-tabs';

test('at start the Schema tab is selected and its panel is shown, and the Data panel is hidden', () => {
    render(<LayerTabs />);

    expect(screen.getByRole('tab', { name: 'Schema', selected: true })).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Data', selected: false })).toBeDefined();
    expect(screen.getByRole('tabpanel', { name: 'Schema' })).toBeDefined();
    expect(screen.queryByRole('tabpanel', { name: 'Data' })).toBeNull();
});
