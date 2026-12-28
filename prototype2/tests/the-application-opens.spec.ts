/**
 * T01: the application opens with its two panels side by side.
 */
import { expect, test } from '@playwright/test';
import { boxOf } from './box-of';

test('opening the page shows the navigation panel on the left and the main panel on the right', async ({ page }) => {
    await page.goto('/');

    const navigationPanel = page.getByRole('navigation');
    const mainPanel = page.getByRole('main');
    await expect(navigationPanel).toBeVisible();
    await expect(mainPanel).toBeVisible();

    const navigationPanelBox = await boxOf(navigationPanel);
    const mainPanelBox = await boxOf(mainPanel);
    expect(navigationPanelBox.x + navigationPanelBox.width).toBeLessThanOrEqual(mainPanelBox.x);
});
