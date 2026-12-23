/**
 * The "Schema" and "Data" tabs of the navigation panel, in a real browser: selecting one with the mouse
 * and with the keyboard, and what each shows. They follow the ARIA "tabs" pattern, which these tests check.
 */
import { expect, layerTab, layerTabPanel, navigationPanel, test } from './application-page';

test('the Schema layer is selected initially', async ({ page }) => {
  await expect(layerTab(page, 'Schema')).toHaveAttribute('aria-selected', 'true');
  await expect(layerTab(page, 'Data')).toHaveAttribute('aria-selected', 'false');
  await expect(layerTabPanel(page, 'Schema')).toBeVisible();
  await expect(layerTabPanel(page, 'Data')).toBeHidden();
});

test('clicking a tab shows its panel and hides the other', async ({ page }) => {
  await layerTab(page, 'Data').click();
  await expect(layerTabPanel(page, 'Data')).toBeVisible();
  await expect(layerTabPanel(page, 'Schema')).toBeHidden();

  await layerTab(page, 'Schema').click();
  await expect(layerTabPanel(page, 'Schema')).toBeVisible();
  await expect(layerTabPanel(page, 'Data')).toBeHidden();
});

test('clicking a tab marks it as selected', async ({ page }) => {
  await layerTab(page, 'Data').click();
  await expect(layerTab(page, 'Data')).toHaveAttribute('aria-selected', 'true');
  await expect(layerTab(page, 'Schema')).toHaveAttribute('aria-selected', 'false');
});

test('each tab is linked to the panel it controls', async ({ page }) => {
  for (const layer of ['Schema', 'Data'] as const) {
    const idOfControlledPanel = await layerTab(page, layer).getAttribute('aria-controls');
    expect(idOfControlledPanel, `what the ${layer} tab gives as the id of the panel it controls`).not.toBeNull();
    await expect(layerTabPanel(page, layer)).toHaveAttribute('id', String(idOfControlledPanel));
  }
});

test('only the selected tab is reachable with Tab', async ({ page }) => {
  await expect(layerTab(page, 'Schema')).toHaveAttribute('tabindex', '0');
  await expect(layerTab(page, 'Data')).toHaveAttribute('tabindex', '-1');

  await layerTab(page, 'Data').click();
  await expect(layerTab(page, 'Data')).toHaveAttribute('tabindex', '0');
  await expect(layerTab(page, 'Schema')).toHaveAttribute('tabindex', '-1');
});

test('ArrowRight and ArrowLeft move to the next and previous tab, wrapping around', async ({ page }) => {
  await layerTab(page, 'Schema').focus();

  await page.keyboard.press('ArrowRight');
  await expect(layerTab(page, 'Data')).toBeFocused();
  await expect(layerTab(page, 'Data')).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('ArrowRight');
  await expect(layerTab(page, 'Schema')).toBeFocused();

  await page.keyboard.press('ArrowLeft');
  await expect(layerTab(page, 'Data')).toBeFocused();
});

test('Home and End move to the first and last tab', async ({ page }) => {
  await layerTab(page, 'Schema').focus();

  await page.keyboard.press('End');
  await expect(layerTab(page, 'Data')).toBeFocused();
  await expect(layerTabPanel(page, 'Data')).toBeVisible();

  await page.keyboard.press('Home');
  await expect(layerTab(page, 'Schema')).toBeFocused();
  await expect(layerTabPanel(page, 'Schema')).toBeVisible();
});

test('Tab moves from the selected tab into its panel', async ({ page }) => {
  await layerTab(page, 'Schema').focus();
  await page.keyboard.press('Tab');
  await expect(layerTabPanel(page, 'Schema').getByRole('button').first()).toBeFocused();
});

test('visual: Data tab selected', async ({ page }) => {
  await layerTab(page, 'Data').click();
  await page.mouse.move(0, 0); // no hover effects in the snapshot
  await expect(navigationPanel(page)).toHaveScreenshot('data-tab-selected.png');
});
