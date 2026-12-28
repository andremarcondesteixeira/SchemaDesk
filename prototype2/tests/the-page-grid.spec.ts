/**
 * T01.02: the page is one grid of three columns (G-1, T-4).
 */
import { expect, test } from '@playwright/test';
import { boxOf } from './box-of';

test('the navigation panel, the resize handle and the main panel are side by side and fill the window', async ({ page }) => {
    await page.goto('/');

    const navigationPanel = await boxOf(page.getByRole('navigation'));
    const resizeHandle = await boxOf(page.getByRole('separator', { name: 'Resize the navigation panel' }));
    const mainPanel = await boxOf(page.getByRole('main'));
    const window = page.viewportSize();

    // In that order, from the left edge of the window to its right edge, with nothing between them
    expect(navigationPanel.x).toBe(0);
    expect(resizeHandle.x).toBe(navigationPanel.x + navigationPanel.width);
    expect(mainPanel.x).toBe(resizeHandle.x + resizeHandle.width);
    expect(mainPanel.x + mainPanel.width).toBe(window?.width);
    // Each of them from the top of the window to its bottom
    for (const column of [navigationPanel, resizeHandle, mainPanel]) {
        expect(column.y).toBe(0);
        expect(column.height).toBe(window?.height);
    }
});
