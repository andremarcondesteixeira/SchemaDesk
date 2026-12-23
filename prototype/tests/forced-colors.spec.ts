/**
 * The page in a forced-colors mode (Windows high contrast is one), in a real browser.
 *
 * In such a mode the browser replaces the colors of the page by a few colors that the user chose, and drops
 * background colors. What the page says with a background color alone would be lost: which tree item is
 * highlighted, and which tab is selected. The stylesheets give those the system's colors for a selection
 * there (styles/folder-tree.css, styles/tab-panel.css). These tests check that the selected one can still
 * be told from the others by its background.
 */
import type { Locator } from '@playwright/test';
import { addTreeItem, entryTab, expect, layerTab, rowOfTreeItem, test, treeItem } from './application-page';

test.use({ forcedColors: 'active' });

/** The background color that the browser really draws for an element, as CSS writes it: "rgb(0, 0, 0)". */
const getBackgroundColorOf = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor);

// Order
// Status   <- the last one added: highlighted in the tree, and its tab is the selected one
test.beforeEach(async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
  await page.mouse.move(0, 0); // nothing is under the pointer: no hover color
});

test('the highlighted row of a tree has another background than the other rows', async ({ page }) => {
  const backgroundOfHighlightedRow = await getBackgroundColorOf(rowOfTreeItem(treeItem(page, 'Schema', 'Status', 'Enumeration')));
  const backgroundOfOtherRow = await getBackgroundColorOf(rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')));
  expect(backgroundOfHighlightedRow).not.toBe(backgroundOfOtherRow);
});

test('the selected entry tab has another background than the other entry tabs', async ({ page }) => {
  // The selected look of an entry tab is on the element around the tab and its close button
  const backgroundOfSelectedTab = await getBackgroundColorOf(entryTab(page, 'Status', 'Enumeration').locator('..'));
  const backgroundOfOtherTab = await getBackgroundColorOf(entryTab(page, 'Order', 'Composite').locator('..'));
  expect(backgroundOfSelectedTab).not.toBe(backgroundOfOtherTab);
});

test('the selected layer tab has another background than the other layer tab', async ({ page }) => {
  expect(await getBackgroundColorOf(layerTab(page, 'Schema'))).not.toBe(await getBackgroundColorOf(layerTab(page, 'Data')));
});
