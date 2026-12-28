/**
 * The layer tabs, Schema and Data, at the top of the navigation panel (G-10 to G-12): which one is
 * selected, and the panel that each one shows.
 */
import { expect, test } from '@playwright/test';

test('at start the Schema tab is selected and its panel is shown', async ({ page }) => {
    await page.goto('/');

    const navigationPanel = page.getByRole('navigation');
    await expect(navigationPanel.getByRole('tab', { name: 'Schema', selected: true })).toBeVisible();
    await expect(navigationPanel.getByRole('tab', { name: 'Data', selected: false })).toBeVisible();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Schema' })).toBeVisible();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Data' })).toBeHidden();
});
