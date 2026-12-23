/**
 * Moving a tree item to another folder with the keyboard alone, in a real browser: Control+X cuts the item,
 * Control+V on a folder moves it there, Control+Shift+V moves it to the root folder, Escape gives up.
 *
 * The rules (where a tree item can go, and what is said when it can't) are tested without a browser, in
 * src/state/update-application-state.test.ts. What is tested here is that the real keys lead to them,
 * that the keyboard focus ends up on the moved tree item, and what the user sees while an item is cut.
 */
import type { Page } from '@playwright/test';
import { addTreeItem, expect, folderTreeElement, getBoundingBoxOf, rowOfTreeItem, test, treeItem } from './application-page';

const folder = (page: Page, name: string) => treeItem(page, 'Schema', name, 'Folder');
const order = (page: Page) => treeItem(page, 'Schema', 'Order', 'Composite');

/** The line under the tree items that says which tree item is cut, and which keys move it. */
const cutTreeItemReminder = (page: Page) => folderTreeElement(page, 'Schema').locator('.folder-tree--cut-tree-item-reminder');

/** The part of the page where what is said to assistive technology is put. It is in the page, and not shown. */
const announcement = (page: Page) => page.locator('[aria-live="polite"]');

// Box
// Crate
// Order   <- has the keyboard focus
test.beforeEach(async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Folder', 'Box');
  await addTreeItem(page, 'Schema', 'Folder', 'Crate');
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await order(page).focus();
});

test('Control+X cuts the tree item: it looks cut, a line under the tree gives the keys, and the same is announced', async ({ page }) => {
  await page.keyboard.press('Control+x');
  await expect(order(page)).toHaveClass(/folder-tree--cut-tree-item/);
  await expect(cutTreeItemReminder(page)).toHaveText(
    '"Order" is cut. Ctrl+V on a folder moves it there, Ctrl+Shift+V moves it to "Schema", Esc leaves it where it is.');
  await expect(announcement(page)).toHaveText(
    '"Order" is cut. Press Control+V on a folder to move it there, Control+Shift+V to move it to "Schema", or Escape to leave it where it is.');
  await expect(order(page)).toBeFocused();
});

test('the line about the cut tree item appears under the tree items, without moving any row', async ({ page }) => {
  const boxOfRowBeforeCut = await getBoundingBoxOf(rowOfTreeItem(order(page)));
  await page.keyboard.press('Control+x');
  await expect(cutTreeItemReminder(page)).toBeVisible();
  expect(await getBoundingBoxOf(rowOfTreeItem(order(page)))).toEqual(boxOfRowBeforeCut);
  expect((await getBoundingBoxOf(cutTreeItemReminder(page))).y).toBeGreaterThan(boxOfRowBeforeCut.y);
});

test('Control+V on a folder moves the cut tree item into it, and the keyboard focus goes with the item', async ({ page }) => {
  await page.keyboard.press('Control+x');
  await page.keyboard.press('Home'); // to the first tree item: Box
  await expect(folder(page, 'Box')).toBeFocused();
  await page.keyboard.press('Control+v');

  const orderInsideBox = folder(page, 'Box').getByRole('treeitem', { name: /^Order,/ });
  await expect(orderInsideBox).toBeFocused();
  await expect(orderInsideBox).not.toHaveClass(/folder-tree--cut-tree-item/);
  await expect(cutTreeItemReminder(page)).toHaveCount(0);
  await expect(announcement(page)).toHaveText('"Order" moved to "Box".');
});

test('Control+Shift+V moves the cut tree item to the root folder, whatever tree item has the focus', async ({ page }) => {
  await page.keyboard.press('Control+x');
  await page.keyboard.press('Home');
  await page.keyboard.press('Control+v');
  await expect(folder(page, 'Box').getByRole('treeitem', { name: /^Order,/ })).toBeFocused();

  await page.keyboard.press('Control+x');
  await page.keyboard.press('ArrowDown'); // to Crate
  await expect(folder(page, 'Crate')).toBeFocused();
  await page.keyboard.press('Control+Shift+V');

  await expect(folder(page, 'Box').getByRole('treeitem')).toHaveCount(0);
  await expect(order(page)).toBeFocused();
  await expect(announcement(page)).toHaveText('"Order" moved to "Schema".');
});

test('Escape gives up: the tree item stays where it is, and is no longer cut', async ({ page }) => {
  await page.keyboard.press('Control+x');
  await page.keyboard.press('Escape');
  await expect(order(page)).not.toHaveClass(/folder-tree--cut-tree-item/);
  await expect(cutTreeItemReminder(page)).toHaveCount(0);
  await expect(announcement(page)).toHaveText('"Order" stays where it is.');

  await page.keyboard.press('Home');
  await page.keyboard.press('Control+v'); // nothing is cut any more
  await expect(folder(page, 'Box').getByRole('treeitem')).toHaveCount(0);
});

test('a folder that has a tree item of that name refuses the move, says why under its row, and the item stays cut', async ({ page }) => {
  // Box gets its own "order": the one in the root folder can't go there
  await rowOfTreeItem(folder(page, 'Box')).click(); // expands Box, and the next tree item goes into it
  await page.getByRole('button', { name: '+ Enumeration' }).click();
  await page.getByRole('textbox').fill('order');
  await page.keyboard.press('Enter');
  await expect(folder(page, 'Box').getByRole('treeitem', { name: /^order,/ })).toBeVisible();

  await order(page).focus();
  await page.keyboard.press('Control+x');
  await folder(page, 'Box').focus();
  await page.keyboard.press('Control+v');

  await expect(folder(page, 'Box').locator('.folder-tree--refused-drop-explanation')).toHaveText('"Order" already exists in this folder.');
  await expect(announcement(page)).toHaveText('"Order" was not moved to "Box": "Order" already exists in this folder.');
  await expect(order(page)).toHaveClass(/folder-tree--cut-tree-item/);
});

test('visual: a cut tree item', async ({ page }) => {
  await page.keyboard.press('Control+x');
  await page.mouse.move(0, 0); // no hover effects in the snapshot
  await expect(folderTreeElement(page, 'Schema')).toHaveScreenshot('cut-tree-item.png');
});
