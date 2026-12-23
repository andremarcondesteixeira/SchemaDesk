/**
 * The tabs of the open entries, in the main panel, in a real browser: an entry opens in a tab when it is
 * created or clicked in its tree, tabs are selected and closed with the mouse and the keyboard,
 * and the tree highlights the entry of the selected tab.
 */
import {
  addTreeItem, addTreeItemButton, AN_ENTRY_KIND_LABEL_BY_LAYER, EMPTY_TREE_MESSAGE_BY_LAYER, entryTab, entryTabs,
  expect, folderTreeElement, getBoundingBoxOf, type Layer, mainPanel, rowOfTreeItem, selectLayer, test, treeItem,
} from './application-page';
import type { Locator, Page } from '@playwright/test';

const LAYERS: Layer[] = ['Schema', 'Data'];

test('the main panel shows no tabs until an entry is opened', async ({ page }) => {
  await expect(entryTabs(page)).toHaveCount(0);
  await expect(mainPanel(page)).toHaveText('No entry open.');
});

for (const layer of LAYERS) {
  test.describe(`${layer} layer`, () => {
    const kind = AN_ENTRY_KIND_LABEL_BY_LAYER[layer];

    test('a new entry is created unsaved and opens in a selected tab', async ({ page }) => {
      await addTreeItem(page, layer, kind, 'First');

      await expect(treeItem(page, layer, 'First', kind)).toHaveAccessibleName(`First, ${kind}, unsaved`);
      await expect(entryTab(page, 'First', kind)).toHaveAccessibleName(`First, ${kind}, unsaved`);
      await expect(entryTab(page, 'First', kind)).toHaveAttribute('aria-selected', 'true');
      await expect(mainPanel(page).getByRole('tabpanel', { name: `First, ${kind}, unsaved` })).toBeVisible();
      await expect(mainPanel(page).getByText('No entry open.')).toBeHidden();
    });

    test('the unsaved icon shows in the tree and in the tab', async ({ page }) => {
      await addTreeItem(page, layer, kind, 'First');
      await expect(treeItem(page, layer, 'First', kind).locator('.unsaved-changes-indicator')).toBeVisible();
      await expect(entryTab(page, 'First', kind).locator('.unsaved-changes-indicator')).toBeVisible();
    });

    test('each new entry gets its own tab, and the newest is selected', async ({ page }) => {
      await addTreeItem(page, layer, kind, 'First');
      await addTreeItem(page, layer, kind, 'Second');

      await expect(entryTabs(page)).toHaveCount(2);
      await expect(entryTab(page, 'First', kind)).toHaveAttribute('aria-selected', 'false');
      await expect(entryTab(page, 'Second', kind)).toHaveAttribute('aria-selected', 'true');
    });

    test('a new folder does not open a tab', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      await expect(treeItem(page, layer, 'Box', 'Folder')).toHaveAccessibleName('Box, Folder');
      await expect(entryTabs(page)).toHaveCount(0);
    });

    test('focus returns to the + button, so the next entry can be added right away', async ({ page }) => {
      await addTreeItem(page, layer, kind, 'First');
      await expect(addTreeItemButton(page, layer, kind)).toBeFocused();
    });
  });
}

test.describe('opening an existing entry from the tree', () => {
  test.beforeEach(async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await addTreeItem(page, 'Schema', 'Enumeration', 'Status'); // selected, so Order's tab isn't
  });

  test('clicking it selects its tab', async ({ page }) => {
    await rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
    await expect(mainPanel(page).getByText('Composite "Order"')).toBeVisible();
  });

  test('it never gets a second tab', async ({ page }) => {
    await rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await expect(entryTabs(page)).toHaveCount(2);
  });

  test('Enter opens it, and focus stays in the tree', async ({ page }) => {
    await treeItem(page, 'Schema', 'Order', 'Composite').focus();
    await page.keyboard.press('Enter');
    await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
    await expect(treeItem(page, 'Schema', 'Order', 'Composite')).toBeFocused();
  });

  test('moving through the tree with the arrow keys opens nothing', async ({ page }) => {
    await treeItem(page, 'Schema', 'Status', 'Enumeration').focus();
    await page.keyboard.press('ArrowUp');
    await expect(treeItem(page, 'Schema', 'Order', 'Composite')).toBeFocused();
    await expect(entryTab(page, 'Status', 'Enumeration')).toHaveAttribute('aria-selected', 'true'); // still
  });

  test('clicking a folder opens nothing', async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Folder', 'Box');
    await rowOfTreeItem(treeItem(page, 'Schema', 'Box', 'Folder')).click();
    await expect(entryTabs(page)).toHaveCount(2);
  });

  test('an entry from the other layer opens too', async ({ page }) => {
    await addTreeItem(page, 'Data', 'Chart', 'Sales');
    await selectLayer(page, 'Schema');
    await rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')).click();
    await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('the selected tab\'s entry is highlighted in the tree', () => {
  const expectToBeSelected = (locator: Locator) => expect(locator).toHaveAttribute('aria-selected', 'true');
  const expectNotToBeSelected = (locator: Locator) => expect(locator).toHaveAttribute('aria-selected', 'false');

  test('a new entry is highlighted', async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await expectToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));
    await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
    await expectToBeSelected(treeItem(page, 'Schema', 'Status', 'Enumeration'));
    await expectNotToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));
  });

  test('clicking a tab highlights its entry', async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
    await entryTab(page, 'Order', 'Composite').click();
    await expectToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));
    await expectNotToBeSelected(treeItem(page, 'Schema', 'Status', 'Enumeration'));
  });

  test('moving between tabs with the arrow keys highlights each entry in turn', async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
    await entryTab(page, 'Status', 'Enumeration').focus();
    await page.keyboard.press('ArrowLeft');
    await expectToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));
  });

  test('the folders around the entry are expanded to show it', async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Folder', 'Sales');
    await rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')).click(); // expands Sales, so Order goes inside it
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
    await rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')).click(); // collapses Sales: Order is hidden
    await expect(treeItem(page, 'Schema', 'Order', 'Composite')).toHaveCount(0);

    await entryTab(page, 'Order', 'Composite').click();
    await expect(treeItem(page, 'Schema', 'Sales', 'Folder')).toHaveAttribute('aria-expanded', 'true');
    await expectToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));
  });

  test('an entry of the other layer clears this layer\'s highlight', async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await addTreeItem(page, 'Data', 'Chart', 'Sales');
    await expectToBeSelected(treeItem(page, 'Data', 'Sales', 'Chart'));
    await selectLayer(page, 'Schema');
    await expectNotToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));

    await entryTab(page, 'Order', 'Composite').click();
    await expectToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));
    await selectLayer(page, 'Data');
    await expectNotToBeSelected(treeItem(page, 'Data', 'Sales', 'Chart'));
  });

  test('opening an entry from the tree with Enter keeps focus on it', async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
    await treeItem(page, 'Schema', 'Order', 'Composite').focus();
    await page.keyboard.press('Enter');
    await expectToBeSelected(treeItem(page, 'Schema', 'Order', 'Composite'));
    await expect(treeItem(page, 'Schema', 'Order', 'Composite')).toBeFocused();
  });
});

test.describe('closing a tab', () => {
  const closeButtonOfEntryTab = (page: Page, name: string, kind: string) =>
    mainPanel(page).getByRole('button', { name: new RegExp(`^Close ${name}, ${kind}`) });

  test.beforeEach(async ({ page }) => {
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
    await addTreeItem(page, 'Schema', 'Composite', 'Total');
  });

  test('the close button is the rightmost part of the tab, after the unsaved dot', async ({ page }) => {
    const tabWithCloseButton = entryTab(page, 'Status', 'Enumeration').locator('..');
    const unsavedDotBox = await getBoundingBoxOf(entryTab(page, 'Status', 'Enumeration').locator('.unsaved-changes-indicator'));
    const closeButtonBox = await getBoundingBoxOf(closeButtonOfEntryTab(page, 'Status', 'Enumeration'));
    const tabWithCloseButtonBox = await getBoundingBoxOf(tabWithCloseButton);
    expect(closeButtonBox.x).toBeGreaterThan(unsavedDotBox.x + unsavedDotBox.width);
    // Between the right edges of the two, only the padding and the border of the element around them
    expect(tabWithCloseButtonBox.x + tabWithCloseButtonBox.width - (closeButtonBox.x + closeButtonBox.width)).toBeLessThanOrEqual(5);
  });

  test('the close button is large enough to be pressed: 24 pixels each way', async ({ page }) => {
    const closeButtonBox = await getBoundingBoxOf(closeButtonOfEntryTab(page, 'Status', 'Enumeration'));
    expect(closeButtonBox.width).toBeGreaterThanOrEqual(24);
    expect(closeButtonBox.height).toBeGreaterThanOrEqual(24);
  });

  test('the close button of an entry that was never saved says that the entry is removed with its tab', async ({ page }) => {
    const closeButton = closeButtonOfEntryTab(page, 'Status', 'Enumeration');
    await expect(closeButton).toHaveAccessibleName('Close Status, Enumeration, unsaved, and remove it: it was never saved');
    await expect(closeButton).toHaveAttribute('title', 'Close and remove: it was never saved (Delete)');
  });

  test("closing a new entry's tab removes the tab and the entry", async ({ page }) => {
    await closeButtonOfEntryTab(page, 'Status', 'Enumeration').click();
    await expect(entryTab(page, 'Status', 'Enumeration')).toHaveCount(0);
    await expect(mainPanel(page).getByText('Enumeration "Status"')).toHaveCount(0);
    await expect(treeItem(page, 'Schema', 'Status', 'Enumeration')).toHaveCount(0);
    await expect(entryTabs(page)).toHaveCount(2);
  });

  test('closing the selected tab selects the one to its right', async ({ page }) => {
    await entryTab(page, 'Status', 'Enumeration').click();
    await closeButtonOfEntryTab(page, 'Status', 'Enumeration').click();
    await expect(entryTab(page, 'Total', 'Composite')).toHaveAttribute('aria-selected', 'true');
    await expect(treeItem(page, 'Schema', 'Total', 'Composite')).toHaveAttribute('aria-selected', 'true');
  });

  test('closing the last tab selects the one to its left', async ({ page }) => {
    await closeButtonOfEntryTab(page, 'Total', 'Composite').click();
    await expect(entryTab(page, 'Status', 'Enumeration')).toHaveAttribute('aria-selected', 'true');
  });

  test('closing a tab that is not selected keeps the selection', async ({ page }) => {
    await closeButtonOfEntryTab(page, 'Order', 'Composite').click();
    await expect(entryTab(page, 'Total', 'Composite')).toHaveAttribute('aria-selected', 'true');
  });

  test('Delete closes the focused tab and moves focus to the newly selected one', async ({ page }) => {
    await entryTab(page, 'Total', 'Composite').focus();
    await page.keyboard.press('Delete');
    await expect(treeItem(page, 'Schema', 'Total', 'Composite')).toHaveCount(0);
    await expect(entryTab(page, 'Status', 'Enumeration')).toBeFocused();
  });

  test('the close button is not a Tab stop', async ({ page }) => {
    await entryTab(page, 'Total', 'Composite').focus();
    await page.keyboard.press('Tab');
    await expect(closeButtonOfEntryTab(page, 'Total', 'Composite')).not.toBeFocused();
  });

  test('closing every tab brings back the empty panel and clears the tree highlight', async ({ page }) => {
    const entriesWithTab = [
      { name: 'Order', kindLabel: 'Composite' },
      { name: 'Status', kindLabel: 'Enumeration' },
      { name: 'Total', kindLabel: 'Composite' },
    ];
    for (const { name, kindLabel } of entriesWithTab) {
      await closeButtonOfEntryTab(page, name, kindLabel).click();
    }
    await expect(entryTabs(page)).toHaveCount(0);
    await expect(mainPanel(page)).toHaveText('No entry open.');
    await expect(folderTreeElement(page, 'Schema')).toHaveText(EMPTY_TREE_MESSAGE_BY_LAYER.Schema);
  });

  test('a closed entry can be created again with the same name', async ({ page }) => {
    await closeButtonOfEntryTab(page, 'Order', 'Composite').click();
    await addTreeItem(page, 'Schema', 'Composite', 'Order');
    await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
  });
});

test('closing the only tab with Delete moves the focus to the message shown instead', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await entryTab(page, 'Order', 'Composite').focus();
  await page.keyboard.press('Delete');
  await expect(mainPanel(page).getByText('No entry open.')).toBeFocused();
});

test("closing a Data entry's tab removes it from the Data tree", async ({ page }) => {
  await addTreeItem(page, 'Data', 'Chart', 'Sales');
  await mainPanel(page).getByRole('button', { name: /^Close Sales, Chart/ }).click();
  await expect(folderTreeElement(page, 'Data')).toHaveText(EMPTY_TREE_MESSAGE_BY_LAYER.Data);
});

test('entries from both layers open side by side', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Data', 'Chart', 'Sales');
  await expect(entryTabs(page)).toHaveCount(2);
  await expect(entryTab(page, 'Sales', 'Chart')).toHaveAttribute('aria-selected', 'true');
});

test('clicking a tab shows its entry', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
  await entryTab(page, 'Order', 'Composite').click();

  await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
  await expect(mainPanel(page).getByText('Composite "Order"')).toBeVisible();
  await expect(mainPanel(page).getByText('Enumeration "Status"')).toBeHidden();
});

test('the arrow keys move between tabs', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
  await entryTab(page, 'Status', 'Enumeration').focus();
  await page.keyboard.press('ArrowLeft');

  await expect(entryTab(page, 'Order', 'Composite')).toBeFocused();
  await expect(entryTab(page, 'Order', 'Composite')).toHaveAttribute('aria-selected', 'true');
});

test('the Tab key moves from an entry tab into its panel', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await entryTab(page, 'Order', 'Composite').focus();
  await page.keyboard.press('Tab');
  await expect(mainPanel(page).getByRole('tabpanel', { name: 'Order, Composite, unsaved' })).toBeFocused();
});

test('tabs are only as wide as their content, not the whole header', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  const header = await getBoundingBoxOf(mainPanel(page).getByRole('tablist'));
  const tab = await getBoundingBoxOf(entryTab(page, 'Order', 'Composite'));
  expect(tab.width).toBeLessThan(header.width / 4);
});

test('a long name is cut short instead of widening its tab past the limit', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'A very long composite name that would not fit in a tab');
  const tab = await getBoundingBoxOf(entryTabs(page).first());
  expect(tab.width).toBeLessThanOrEqual(16 * 16); // max-width: 16rem
});

test('visual: entries open in tabs', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Enumeration', 'Status');
  await page.mouse.move(0, 0); // no hover effects in the snapshot
  await expect(page).toHaveScreenshot('entries-open-in-tabs.png');
});
