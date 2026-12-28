/**
 * The trees of both layers when the page opens (G-35, ST-3, ST-9): storage starts with both trees
 * empty, and each layer's panel says that its tree has nothing yet. The navigation panel with the
 * empty Schema tree is also compared, pixel for pixel, with its baseline image in
 * the-trees-at-start.spec.ts-snapshots/.
 */
import { expect, test } from '@playwright/test';

test('at start each layer panel says that its tree has nothing yet', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');

    await expect(navigationPanel.getByRole('tabpanel', { name: 'Schema' })).toContainText('No schema items yet.');

    await navigationPanel.getByRole('tab', { name: 'Data' }).click();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Data' })).toContainText('No data items yet.');
});

test('the navigation panel with the empty Schema tree looks as its baseline image', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Schema' })).toContainText('No schema items yet.');

    await expect(navigationPanel).toHaveScreenshot('the-navigation-panel-with-the-empty-schema-tree.png');
});
