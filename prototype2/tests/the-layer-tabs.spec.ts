/**
 * The layer tabs, Schema and Data, at the top of the navigation panel (G-10 to G-12): which one is
 * selected, and the panel that each one shows. The navigation panel with the Data tab selected is
 * also compared, pixel for pixel, with its baseline image in the-layer-tabs.spec.ts-snapshots/.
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

test('clicking a layer tab selects it and shows its panel in place of the other', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');

    await navigationPanel.getByRole('tab', { name: 'Data' }).click();
    await expect(navigationPanel.getByRole('tab', { name: 'Data', selected: true })).toBeVisible();
    await expect(navigationPanel.getByRole('tab', { name: 'Schema', selected: false })).toBeVisible();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Data' })).toBeVisible();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Schema' })).toBeHidden();

    await navigationPanel.getByRole('tab', { name: 'Schema' }).click();
    await expect(navigationPanel.getByRole('tab', { name: 'Schema', selected: true })).toBeVisible();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Schema' })).toBeVisible();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Data' })).toBeHidden();
});

test('the navigation panel with the Data tab selected looks as its baseline image', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');
    await navigationPanel.getByRole('tab', { name: 'Data' }).click();
    await expect(navigationPanel.getByRole('tab', { name: 'Data', selected: true })).toBeVisible();
    // The pointer is moved off the tabs, so that the image shows the selected look and not the look under the pointer
    await page.mouse.move(0, 600);

    await expect(navigationPanel).toHaveScreenshot('the-navigation-panel-with-data-selected.png');
});
