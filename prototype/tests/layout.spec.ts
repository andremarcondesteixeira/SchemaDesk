/**
 * The page as a whole, in a real browser: the two panels side by side with the handle between them,
 * what scrolls when there is too much to show, tabs that wrap, the landmarks, and the font.
 */
import {
  addTreeItem, addTreeItemButton, entryTabs, expect, getWidthOf, layerTab, mainPanel, navigationPanel, resizeHandle,
  selectLayer, test, treeItem,
} from './helpers';

test('the navigation panel starts at the default width of 24rem', async ({ page }) => {
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(24 * 16, 0);
});

test('the main panel fills the rest of the available width', async ({ page }) => {
  const viewportWidth = page.viewportSize()!.width;
  const main = (await mainPanel(page).boundingBox())!;
  const bodyPadding = 8; // --space-small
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
  const initialWidth = await getWidthOf(navigationPanel(page));
  await selectLayer(page, 'Data');
  expect(await getWidthOf(navigationPanel(page))).toBe(initialWidth);
  await selectLayer(page, 'Schema');
  expect(await getWidthOf(navigationPanel(page))).toBe(initialWidth);
});

test('the navigation panel tabs share the full header width', async ({ page }) => {
  const header = (await navigationPanel(page).locator('.tab-panel--tab-row ul').boundingBox())!;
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

test('a long tree scrolls on its own: the layer tabs and the "+" buttons stay in view', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 300 });
  for (let number = 1; number <= 20; number++) {
    await addTreeItem(page, 'Schema', 'Folder', `Folder ${number}`);
  }
  await treeItem(page, 'Schema', 'Folder 20', 'Folder').scrollIntoViewIfNeeded();

  await expect(treeItem(page, 'Schema', 'Folder 20', 'Folder')).toBeInViewport();
  await expect(treeItem(page, 'Schema', 'Folder 1', 'Folder')).not.toBeInViewport();
  await expect(layerTab(page, 'Schema')).toBeInViewport();
  await expect(addTreeItemButton(page, 'Schema', 'Folder')).toBeInViewport();
});

test('more tabs than fit in a row go on a second row, and none is pushed out of the panel', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 700 });
  for (const name of ['First entry', 'Second entry', 'Third entry', 'Fourth entry', 'Fifth entry', 'Sixth entry']) {
    await addTreeItem(page, 'Schema', 'Composite', name);
  }
  const panel = (await mainPanel(page).boundingBox())!;
  for (const tab of await entryTabs(page).all()) {
    const boundingBox = (await tab.boundingBox())!;
    expect(boundingBox.x + boundingBox.width).toBeLessThanOrEqual(panel.x + panel.width);
  }
  expect(await mainPanel(page).evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('with many entries open in a low window, every tab can be reached and the entry keeps most of the height', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 300 });
  for (let number = 1; number <= 30; number++) {
    await addTreeItem(page, 'Schema', 'Composite', `Entry ${number}`);
  }
  const panel = (await mainPanel(page).boundingBox())!;
  const rowsOfTabs = (await mainPanel(page).getByRole('tablist').locator('..').boundingBox())!;
  const selectedTabContent = (await mainPanel(page).getByRole('tabpanel').boundingBox())!;
  expect(rowsOfTabs.height).toBeLessThanOrEqual(panel.height * 0.4);
  expect(selectedTabContent.height).toBeGreaterThanOrEqual(panel.height * 0.5);

  // The rows of tabs scroll: the first tab and the last can both be brought into view and clicked
  for (const name of ['Entry 30', 'Entry 1']) {
    const tab = mainPanel(page).getByRole('tab', { name: new RegExp(`^${name},`) });
    await tab.click();
    await expect(tab).toBeInViewport({ ratio: 1 });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }
});

test('the default font is Atkinson Hyperlegible', async ({ page }) => {
  const fontFamily = await page.locator('body').evaluate((body) => getComputedStyle(body).fontFamily);
  expect(fontFamily).toMatch(/^"?Atkinson Hyperlegible"?,/);
  expect(await page.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible"'))).toBe(true);
});

test('visual: initial layout', async ({ page }) => {
  await expect(page).toHaveScreenshot('initial-layout.png');
});
