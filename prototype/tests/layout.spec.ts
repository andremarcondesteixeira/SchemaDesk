/**
 * The page as a whole, in a real browser: the two panels side by side with the handle between them,
 * what scrolls when there is too much to show, tabs that wrap, the landmarks, and the font.
 */
import {
  addTreeItem, addTreeItemButton, entryTabs, expect, getBoundingBoxOf, getViewportSizeOf, getWidthOf, layerTab,
  mainPanel, navigationPanel, resizeHandle, rowOfTreeItem, selectLayer, test, treeItem,
} from './application-page';

test('the navigation panel starts at the default width of 24rem', async ({ page }) => {
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(24 * 16, 0);
});

test('the main panel fills the rest of the available width', async ({ page }) => {
  const viewportWidth = getViewportSizeOf(page).width;
  const mainPanelBox = await getBoundingBoxOf(mainPanel(page));
  const bodyPadding = 8; // --space-small
  expect(mainPanelBox.x + mainPanelBox.width).toBeCloseTo(viewportWidth - bodyPadding, 0);
});

test('the resize handle sits between the two panels', async ({ page }) => {
  const navigationPanelBox = await getBoundingBoxOf(navigationPanel(page));
  const resizeHandleBox = await getBoundingBoxOf(resizeHandle(page));
  const mainPanelBox = await getBoundingBoxOf(mainPanel(page));
  expect(resizeHandleBox.x).toBeCloseTo(navigationPanelBox.x + navigationPanelBox.width, 0);
  expect(mainPanelBox.x).toBeCloseTo(resizeHandleBox.x + resizeHandleBox.width, 0);
});

test('the navigation panel keeps its width when switching layers', async ({ page }) => {
  const initialWidth = await getWidthOf(navigationPanel(page));
  await selectLayer(page, 'Data');
  expect(await getWidthOf(navigationPanel(page))).toBe(initialWidth);
  await selectLayer(page, 'Schema');
  expect(await getWidthOf(navigationPanel(page))).toBe(initialWidth);
});

test('the navigation panel tabs share the full header width', async ({ page }) => {
  const tabListBox = await getBoundingBoxOf(navigationPanel(page).locator('.tab-panel--tab-row ul'));
  const layerTabs = navigationPanel(page).getByRole('tab');
  const firstTabBox = await getBoundingBoxOf(layerTabs.first());
  const lastTabBox = await getBoundingBoxOf(layerTabs.last());

  expect(firstTabBox.x).toBeCloseTo(tabListBox.x, 0);
  expect(lastTabBox.x + lastTabBox.width).toBeCloseTo(tabListBox.x + tabListBox.width, 0);
  expect(firstTabBox.width).toBeCloseTo(lastTabBox.width, 0);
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
  const mainPanelBox = await getBoundingBoxOf(mainPanel(page));
  for (const entryTabOfRow of await entryTabs(page).all()) {
    const entryTabBox = await getBoundingBoxOf(entryTabOfRow);
    expect(entryTabBox.x + entryTabBox.width).toBeLessThanOrEqual(mainPanelBox.x + mainPanelBox.width);
  }
  expect(await mainPanel(page).evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('with many entries open in a low window, every tab can be reached and the entry keeps most of the height', async ({ page }) => {
  test.slow(); // adding 30 entries through the page takes most of the 30 seconds that a test has by default
  await page.setViewportSize({ width: 800, height: 300 });
  for (let number = 1; number <= 30; number++) {
    await addTreeItem(page, 'Schema', 'Composite', `Entry ${number}`);
  }
  const mainPanelBox = await getBoundingBoxOf(mainPanel(page));
  const rowsOfTabsBox = await getBoundingBoxOf(mainPanel(page).getByRole('tablist').locator('..'));
  const selectedTabContentBox = await getBoundingBoxOf(mainPanel(page).getByRole('tabpanel'));
  expect(rowsOfTabsBox.height).toBeLessThanOrEqual(mainPanelBox.height * 0.4);
  expect(selectedTabContentBox.height).toBeGreaterThanOrEqual(mainPanelBox.height * 0.5);

  // The rows of tabs scroll: the first tab and the last can both be brought into view and clicked
  for (const name of ['Entry 30', 'Entry 1']) {
    const entryTabOfName = mainPanel(page).getByRole('tab', { name: new RegExp(`^${name},`) });
    await entryTabOfName.click();
    await expect(entryTabOfName).toBeInViewport({ ratio: 1 });
    await expect(entryTabOfName).toHaveAttribute('aria-selected', 'true');
  }
});

test('a tab that is selected from the tree is brought into sight, without a click on the tab', async ({ page }) => {
  test.slow(); // 30 entries again: see the test above
  await page.setViewportSize({ width: 800, height: 300 });
  for (let number = 1; number <= 30; number++) {
    await addTreeItem(page, 'Schema', 'Composite', `Entry ${number}`);
  }
  // The newest entry's tab is the selected one, in the last row: the first row is scrolled out of sight
  const tabOfFirstEntry = mainPanel(page).getByRole('tab', { name: /^Entry 1,/ });
  await expect(mainPanel(page).getByRole('tab', { name: /^Entry 30,/ })).toBeInViewport({ ratio: 1 });
  await expect(tabOfFirstEntry).not.toBeInViewport();

  await rowOfTreeItem(treeItem(page, 'Schema', 'Entry 1', 'Composite')).click();
  await expect(tabOfFirstEntry).toHaveAttribute('aria-selected', 'true');
  await expect(tabOfFirstEntry).toBeInViewport({ ratio: 1 });
});

test('the default font is Atkinson Hyperlegible', async ({ page }) => {
  const fontFamily = await page.locator('body').evaluate((body) => getComputedStyle(body).fontFamily);
  expect(fontFamily).toMatch(/^"?Atkinson Hyperlegible"?,/);
  expect(await page.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible"'))).toBe(true);
});

test('visual: initial layout', async ({ page }) => {
  await expect(page).toHaveScreenshot('initial-layout.png');
});
