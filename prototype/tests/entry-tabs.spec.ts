import {
  addButton,
  addItem,
  entryTab,
  entryTabs,
  expect,
  LAYER_KINDS,
  mainPanel,
  selectLayer,
  test,
  treeItem,
  type Layer,
} from './helpers';
import type { Locator } from '@playwright/test';

const row = (item: Locator) => item.locator(':scope > .folder-tree--row');

const LAYERS: Layer[] = ['Schema', 'Data'];

test('the main panel shows no tabs until an entry is opened', async ({ page }) => {
  await expect(entryTabs(page)).toHaveCount(0);
  await expect(mainPanel(page)).toHaveText('No entry open.');
});

for (const layer of LAYERS) {
  test.describe(`${layer} layer`, () => {
    const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;

    test('a new entry is created unsaved and opens in a selected tab', async ({ page }) => {
      await addItem(page, layer, kind, 'First');

      await expect(treeItem(page, layer, 'First', kind)).toHaveAccessibleName(`First, ${kind}, unsaved`);
      await expect(entryTab(page, 'First', kind)).toHaveAccessibleName(`First, ${kind}, unsaved`);
      await expect(entryTab(page, 'First', kind)).toHaveAttribute('aria-selected', 'true');
      await expect(mainPanel(page).getByRole('tabpanel', { name: `First, ${kind}, unsaved` })).toBeVisible();
      await expect(mainPanel(page).getByText('No entry open.')).toBeHidden();
    });

    test('the unsaved icon shows in the tree and in the tab', async ({ page }) => {
      await addItem(page, layer, kind, 'First');
      await expect(treeItem(page, layer, 'First', kind).locator('.unsaved-indicator')).toBeVisible();
      await expect(entryTab(page, 'First', kind).locator('.unsaved-indicator')).toBeVisible();
    });

    test('each new entry gets its own tab, and the newest is selected', async ({ page }) => {
      await addItem(page, layer, kind, 'First');
      await addItem(page, layer, kind, 'Second');

      await expect(entryTabs(page)).toHaveCount(2);
      await expect(entryTab(page, 'First', kind)).toHaveAttribute('aria-selected', 'false');
      await expect(entryTab(page, 'Second', kind)).toHaveAttribute('aria-selected', 'true');
    });

    test('a new folder does not open a tab', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      await expect(treeItem(page, layer, 'Box', 'Folder')).toHaveAccessibleName('Box, Folder');
      await expect(entryTabs(page)).toHaveCount(0);
    });

    test('focus returns to the + button, so the next entry can be added right away', async ({ page }) => {
      await addItem(page, layer, kind, 'First');
      await expect(addButton(page, layer, kind)).toBeFocused();
    });
  });
}

test.describe('opening an existing entry from the tree', () => {
  test.beforeEach(async ({ page }) => {
    await addItem(page, 'Schema', 'Composite', 'Order');
    await addItem(page, 'Schema', 'Enumeration', 'Status'); // selected, so Order's tab isn't
  });

  test('clicking it selects its tab', async ({ page }) => {
    await row(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
    await expect(mainPanel(page).getByText('Composite "Order"')).toBeVisible();
  });

  test('it never gets a second tab', async ({ page }) => {
    await row(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await row(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await expect(entryTabs(page)).toHaveCount(2);
  });

  test('Enter opens it, and focus stays in the tree', async ({ page }) => {
    await treeItem(page, 'Schema', 'Order', 'Composite').focus();
    await page.keyboard.press('Enter');
    await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
    await expect(treeItem(page, 'Schema', 'Order', 'Composite')).toBeFocused();
  });

  test('moving through the tree with the arrow keys opens nothing', async ({ page }) => {
    await treeItem(page, 'Schema', 'Order', 'Composite').focus();
    await page.keyboard.press('ArrowDown');
    await expect(entryTab(page, 'Status', 'Enumeration')).toHaveAttribute('aria-selected', 'true');
    await expect(entryTabs(page)).toHaveCount(2);
  });

  test('clicking a folder opens nothing', async ({ page }) => {
    await addItem(page, 'Schema', 'Folder', 'Box');
    await row(treeItem(page, 'Schema', 'Box', 'Folder')).click();
    await expect(entryTabs(page)).toHaveCount(2);
  });

  test('an entry from the other layer opens too', async ({ page }) => {
    await addItem(page, 'Data', 'Chart', 'Sales');
    await selectLayer(page, 'Schema');
    await row(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
  });
});

test('entries from both layers open side by side', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await addItem(page, 'Data', 'Chart', 'Sales');
  await expect(entryTabs(page)).toHaveCount(2);
  await expect(entryTab(page, 'Sales', 'Chart')).toHaveAttribute('aria-selected', 'true');
});

test('clicking a tab shows its entry', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await addItem(page, 'Schema', 'Enumeration', 'Status');
  await entryTab(page, 'Order', 'Composite').click();

  await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
  await expect(mainPanel(page).getByText('Composite "Order"')).toBeVisible();
  await expect(mainPanel(page).getByText('Enumeration "Status"')).toBeHidden();
});

test('the arrow keys move between tabs', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await addItem(page, 'Schema', 'Enumeration', 'Status');
  await entryTab(page, 'Status', 'Enumeration').focus();
  await page.keyboard.press('ArrowLeft');

  await expect(entryTab(page, 'Order', 'Composite')).toBeFocused();
  await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
});

test('tabs are only as wide as their content, not the whole header', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  const header = (await mainPanel(page).getByRole('tablist').boundingBox())!;
  const tab = (await entryTab(page, 'Order', 'Composite').boundingBox())!;
  expect(tab.width).toBeLessThan(header.width / 4);
});

test('a long name is cut short instead of widening its tab past the limit', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'A very long composite name that would not fit in a tab');
  const tab = (await entryTabs(page).first().boundingBox())!;
  expect(tab.width).toBeLessThanOrEqual(16 * 16); // max-width: 16rem
});

test('visual: entries open in tabs', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await addItem(page, 'Schema', 'Enumeration', 'Status');
  await page.mouse.move(0, 0); // no hover effects in the snapshot
  await expect(page).toHaveScreenshot('entries-open-in-tabs.png');
});
