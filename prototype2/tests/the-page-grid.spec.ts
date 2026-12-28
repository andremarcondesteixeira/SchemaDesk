/**
 * The page is one grid of three columns (G-1, T-4).
 * It starts with the navigation panel 24rem wide (G-2), and with a resize handle that promises no drag
 * before it can be dragged.
 * The page as it opens is also compared, pixel for pixel, with its baseline image in
 * the-page-grid.spec.ts-snapshots/, to catch a visual regression.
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

test('the navigation panel starts 24rem wide', async ({ page }) => {
    await page.goto('/');

    const navigationPanel = await boxOf(page.getByRole('navigation'));
    const rootFontSizeInPixels = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(navigationPanel.width).toBe(24 * rootFontSizeInPixels);
});

test('the resize handle shows no resize cursor before it can be dragged', async ({ page }) => {
    await page.goto('/');

    // The resize cursor comes once dragging the handle resizes the panels (G-70)
    await expect(page.getByRole('separator', { name: 'Resize the navigation panel' })).not.toHaveCSS('cursor', 'col-resize');
});

test('the page as it opens looks as its baseline image', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('main')).toBeVisible();

    await expect(page).toHaveScreenshot('the-page-as-it-opens.png');
});
