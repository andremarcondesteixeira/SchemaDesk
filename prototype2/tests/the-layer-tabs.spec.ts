/**
 * The layer tabs, Schema and Data, at the top of the navigation panel (G-10 to G-12): which one is
 * selected, and the panel that each one shows. The navigation panel with the Data tab selected, by
 * a click and by the keys, is also compared, pixel for pixel, with its baseline images in
 * the-layer-tabs.spec.ts-snapshots/.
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

test('the arrow keys, Home and End select the layer tab they lead to, wrapping around, and the focus goes with it', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');
    const schemaTab = navigationPanel.getByRole('tab', { name: 'Schema' });
    const dataTab = navigationPanel.getByRole('tab', { name: 'Data' });

    // The Schema tab is the first stop of the Tab key on the page
    await page.keyboard.press('Tab');
    await expect(schemaTab).toBeFocused();

    // Each key, the tab it leads to: Right from the last tab and Left from the first wrap around
    const keysAndTheTabsTheyLeadTo = [
        ['ArrowRight', dataTab],
        ['ArrowRight', schemaTab],
        ['ArrowLeft', dataTab],
        ['ArrowLeft', schemaTab],
        ['End', dataTab],
        ['Home', schemaTab],
    ] as const;
    for (const [key, tabItLeadsTo] of keysAndTheTabsTheyLeadTo) {
        await page.keyboard.press(key);
        await expect(tabItLeadsTo, `the tab that ${key} leads to is selected`).toHaveAttribute('aria-selected', 'true');
        await expect(tabItLeadsTo, `the tab that ${key} leads to has the focus`).toBeFocused();
    }
    await expect(navigationPanel.getByRole('tabpanel', { name: 'Schema' })).toBeVisible();
});

test('the Tab key stops on the selected layer tab only, so the keys always start from the focused tab', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');
    const schemaTab = navigationPanel.getByRole('tab', { name: 'Schema' });
    const dataTab = navigationPanel.getByRole('tab', { name: 'Data' });

    await page.keyboard.press('Tab');
    await expect(schemaTab).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dataTab, 'the tab that is not selected is no stop of the Tab key').not.toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(schemaTab, 'coming back with Shift+Tab lands on the selected tab').toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(dataTab).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(schemaTab, 'once Data is selected, Schema is no stop of the Tab key').not.toBeFocused();
});

test('an arrow key, Home or End pressed with Alt, Ctrl, Meta or Shift leaves the selected layer tab and the focus where they were', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');
    const schemaTab = navigationPanel.getByRole('tab', { name: 'Schema' });

    await page.keyboard.press('Tab');
    await expect(schemaTab).toBeFocused();

    // Alt+ArrowLeft is left out: it is the browser's Back, which would leave the page
    const modifiedKeys = ['Alt+ArrowRight', 'Control+ArrowRight', 'Meta+ArrowLeft', 'Shift+ArrowLeft', 'Alt+End', 'Control+End', 'Meta+End', 'Shift+End'];
    for (const modifiedKey of modifiedKeys) {
        await page.keyboard.press(modifiedKey);
        await expect(schemaTab, `${modifiedKey} leaves the Schema tab selected`).toHaveAttribute('aria-selected', 'true');
        await expect(schemaTab, `${modifiedKey} leaves the focus on the Schema tab`).toBeFocused();
    }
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

test('the navigation panel with the Data tab selected and focused by the keys looks as its baseline image', async ({ page }) => {
    await page.goto('/');
    const navigationPanel = page.getByRole('navigation');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(navigationPanel.getByRole('tab', { name: 'Data', selected: true })).toBeFocused();

    await expect(navigationPanel).toHaveScreenshot('the-navigation-panel-with-data-focused-by-the-keys.png');
});
