import {
  addButton,
  addItem,
  entryTab,
  entryTabs,
  expect,
  LAYER_KINDS,
  mainPanel,
  test,
  treeItem,
  type Layer,
} from './helpers';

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
