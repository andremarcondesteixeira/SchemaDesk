import { expect, mainPanel, navigationPanel, resizeHandle, selectLayer, test, width } from './helpers';

test('the navigation panel starts at the default width of 24rem', async ({ page }) => {
  expect(await width(navigationPanel(page))).toBeCloseTo(24 * 16, 0);
});

test('the main panel fills the rest of the available width', async ({ page }) => {
  const viewportWidth = page.viewportSize()!.width;
  const main = (await mainPanel(page).boundingBox())!;
  const bodyPadding = 8; // --space-sm
  expect(main.x + main.width).toBeCloseTo(viewportWidth - bodyPadding, 0);
});

test('the resize handle sits between the two panels', async ({ page }) => {
  const navigation = (await navigationPanel(page).boundingBox())!;
  const handle = (await resizeHandle(page).boundingBox())!;
  const main = (await mainPanel(page).boundingBox())!;
  expect(handle.x).toBeCloseTo(navigation.x + navigation.width, 0);
  expect(main.x).toBeCloseTo(handle.x + handle.width, 0);
});

test('the navigation panel keeps its width when switching layers', async ({ page }) => {
  const initialWidth = await width(navigationPanel(page));
  await selectLayer(page, 'Data');
  expect(await width(navigationPanel(page))).toBe(initialWidth);
  await selectLayer(page, 'Schema');
  expect(await width(navigationPanel(page))).toBe(initialWidth);
});

test('the navigation panel tabs share the full header width', async ({ page }) => {
  const header = (await navigationPanel(page).locator('.tab-panel--header ul').boundingBox())!;
  const tabs = navigationPanel(page).getByRole('tab');
  const first = (await tabs.first().boundingBox())!;
  const last = (await tabs.last().boundingBox())!;

  expect(first.x).toBeCloseTo(header.x, 0);
  expect(last.x + last.width).toBeCloseTo(header.x + header.width, 0);
  expect(first.width).toBeCloseTo(last.width, 0);
});

test('the panels are landmarks, and each row of tabs says what its tabs are', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Navigation' })).toHaveClass(/tab-panel_navigation/);
  await expect(page.getByRole('main')).toHaveClass(/tab-panel_main/);
  await expect(page.getByRole('tablist', { name: 'Layers' }).getByRole('tab')).toHaveText(['Schema', 'Data']);
});

test('the default font is Atkinson Hyperlegible', async ({ page }) => {
  const fontFamily = await page.locator('body').evaluate((body) => getComputedStyle(body).fontFamily);
  expect(fontFamily).toMatch(/^"?Atkinson Hyperlegible"?,/);
  expect(await page.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible"'))).toBe(true);
});

test('visual: initial layout', async ({ page }) => {
  await expect(page).toHaveScreenshot('initial-layout.png');
});
