/**
 * An unexpected error warns the user, and the application keeps running (A-23, G-90). No bug of the
 * application is known to cause one, so each test causes it from outside the application: it has
 * the page throw an error, or reject a promise, that nothing of the application catches.
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf } from './box-of';

/** What the banner says (G-90). */
const THE_WARNING_OF_AN_UNEXPECTED_ERROR = 'Something unexpected went wrong, and what you just did may not have worked.';

test('an error that nothing catches shows the banner above the panels, and the application keeps working', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Schema' })).toContainText('No schema items yet.');

    await throwAnErrorThatNothingCatches(page);

    const banner = page.getByRole('alert');
    await expect(banner).toContainText(THE_WARNING_OF_AN_UNEXPECTED_ERROR);
    const boxOfTheBanner = await boxOf(banner);
    expect(boxOfTheBanner.y + boxOfTheBanner.height).toBeLessThanOrEqual((await boxOf(navigationPanel)).y);
    expect(boxOfTheBanner.y + boxOfTheBanner.height).toBeLessThanOrEqual((await boxOf(page.getByRole('main'))).y);
    // The application keeps working under it
    await navigationPanel.getByRole('tab', { name: 'Data' }).click();
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Data' })).toContainText('No data items yet.');
});

test('a rejection that nothing catches shows the banner too, and another unexpected error leaves the one banner as it is', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('main')).toBeVisible();

    await rejectAPromiseThatNothingCatches(page);
    await expect(page.getByRole('alert')).toContainText(THE_WARNING_OF_AN_UNEXPECTED_ERROR);

    await throwAnErrorThatNothingCatches(page);
    await rejectAPromiseThatNothingCatches(page);
    await expect(page.getByRole('alert')).toHaveCount(1);
});

test('closing the banner removes it, and gives the keyboard focus back to what had it', async ({ page }) => {
    await page.goto('/');
    const schemaTab = page.getByRole('navigation').getByRole('tab', { name: 'Schema' });
    await schemaTab.focus();
    await throwAnErrorThatNothingCatches(page);
    await expect(page.getByRole('alert')).toBeVisible();

    // The banner is above the panels: the user goes up to its close button from the layer tab
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(schemaTab).toBeFocused();
});

test('the page with the banner looks as its baseline image', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation').getByRole('tabpanel', { name: 'Schema' })).toContainText('No schema items yet.');
    await throwAnErrorThatNothingCatches(page);
    await expect(page.getByRole('alert')).toBeVisible();

    await expect(page).toHaveScreenshot('the-page-with-the-banner.png');
});

/**
 * Has the page throw an error that nothing of the application catches: thrown from a timer, it
 * reaches the window, as a bug of the application would.
 */
async function throwAnErrorThatNothingCatches(page: Page): Promise<void> {
    await page.evaluate(() => {
        setTimeout(() => {
            throw new Error('An error that nothing catches, thrown by the acceptance test');
        });
    });
}

/**
 * Has the page reject a promise that nothing of the application catches, which reaches the window
 * as a bug of the application would.
 */
async function rejectAPromiseThatNothingCatches(page: Page): Promise<void> {
    await page.evaluate(() => {
        void Promise.reject(new Error('A rejection that nothing catches, made by the acceptance test'));
    });
}
