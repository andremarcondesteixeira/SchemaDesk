/**
 * Dragging the tree items of a tree to another folder, with a real mouse in a real browser:
 * where a tree item can go, the folder that expands under a dragged item, and drops that are refused.
 *
 * The rules themselves (what can move where) are tested without a browser, in
 * src/domain/tree-items.test.ts and src/state/update-application-state.test.ts. What is tested here
 * is that the browser's own drag and drop leads to them.
 */
import type { Locator, Page } from '@playwright/test';
import {
  addTreeItem, addTreeItemButton, AN_ENTRY_KIND_LABEL_BY_LAYER, entryTabs, expect, folderTreeElement,
  getBoundingBoxOf, type Layer, newTreeItemNameInput, rowOfTreeItem, test, treeItem,
} from './application-page';

/** The accessible name of the folder holding the tree item, or "root". */
async function getAccessibleNameOfFolderContaining(treeItemLocator: Locator): Promise<string> {
  return treeItemLocator.evaluate((treeItemElement) =>
    treeItemElement.parentElement?.closest('[role="treeitem"]')?.getAttribute('aria-label') ?? 'root');
}

/**
 * Moves the mouse onto a row of a tree in small steps. A drag needs real movement:
 * Playwright's hover() jumps straight there, which doesn't start a drag or fire dragover.
 *
 * The pointer goes to the MIDDLE of the row, where there is nothing but the row itself. The browser sends
 * "dragover" to an element from the second move over it only (the first move over it sends "dragenter"),
 * and the icon and the name at the left of a row are elements of their own: two moves there can land on
 * two of them, and then no "dragover" is sent at all.
 */
async function movePointerOnto(page: Page, row: Locator) {
  const boundingBox = await getBoundingBoxOf(row);
  const middleX = boundingBox.x + boundingBox.width / 2;
  const middleY = boundingBox.y + boundingBox.height / 2;
  await page.mouse.move(middleX, middleY, { steps: 5 });
  // The second move over the row, which makes the browser send "dragover" to it
  await page.mouse.move(middleX + 1, middleY);
}

/** Presses the mouse on the element and starts dragging it, without dropping. */
async function startDragging(page: Page, element: Locator) {
  const boundingBox = await getBoundingBoxOf(element);
  await page.mouse.move(boundingBox.x + 30, boundingBox.y + boundingBox.height / 2);
  await page.mouse.down();
}

/** A point in the tree's empty space, below every tree item. */
async function getPointInEmptySpaceOfTree(page: Page, layer: Layer) {
  const boundingBox = await getBoundingBoxOf(folderTreeElement(page, layer));
  return { x: boundingBox.width / 2, y: boundingBox.height - 20 };
}

for (const layer of ['Schema', 'Data'] as const) {
  test.describe(`${layer} tree`, () => {
    const kind = AN_ENTRY_KIND_LABEL_BY_LAYER[layer];
    const entry = (page: Page, name: string, entryKind = kind) => treeItem(page, layer, name, entryKind);
    const folder = (page: Page, name: string) => treeItem(page, layer, name, 'Folder');

    // root
    // ├─ Outer
    // │  └─ Inner
    // │     └─ Deepest
    // │        └─ Deep item
    // ├─ Other
    // └─ Root item
    test.beforeEach(async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Outer');
      await rowOfTreeItem(folder(page, 'Outer')).click(); // expands and focuses Outer: the next entry goes inside it
      await addTreeItem(page, layer, 'Folder', 'Inner');
      await rowOfTreeItem(folder(page, 'Inner')).click();
      await addTreeItem(page, layer, 'Folder', 'Deepest');
      await rowOfTreeItem(folder(page, 'Deepest')).click();
      await addTreeItem(page, layer, kind, 'Deep item');
      await folderTreeElement(page, layer).click({ position: await getPointInEmptySpaceOfTree(page, layer) }); // back to the root
      await addTreeItem(page, layer, 'Folder', 'Other');
      await addTreeItem(page, layer, kind, 'Root item');
    });

    test('an entry moves down, into a folder three levels deep', async ({ page }) => {
      await rowOfTreeItem(entry(page, 'Root item')).dragTo(rowOfTreeItem(folder(page, 'Deepest')));
      expect(await getAccessibleNameOfFolderContaining(entry(page, 'Root item'))).toBe('Deepest, Folder');
    });

    test('an entry moves up, to the root, dropped on empty space', async ({ page }) => {
      await rowOfTreeItem(entry(page, 'Deep item')).dragTo(folderTreeElement(page, layer), { targetPosition: await getPointInEmptySpaceOfTree(page, layer) });
      expect(await getAccessibleNameOfFolderContaining(entry(page, 'Deep item'))).toBe('root');
    });

    test('an entry moves up, to the root, dropped on an entry at the root', async ({ page }) => {
      await rowOfTreeItem(entry(page, 'Deep item')).dragTo(rowOfTreeItem(entry(page, 'Root item')));
      expect(await getAccessibleNameOfFolderContaining(entry(page, 'Deep item'))).toBe('root');
    });

    test('an entry moves up to a middle level', async ({ page }) => {
      await rowOfTreeItem(entry(page, 'Deep item')).dragTo(rowOfTreeItem(folder(page, 'Outer')));
      expect(await getAccessibleNameOfFolderContaining(entry(page, 'Deep item'))).toBe('Outer, Folder');
    });

    test('an entry moves sideways, into a folder in another branch', async ({ page }) => {
      await rowOfTreeItem(entry(page, 'Deep item')).dragTo(rowOfTreeItem(folder(page, 'Other')));
      expect(await getAccessibleNameOfFolderContaining(entry(page, 'Deep item'))).toBe('Other, Folder');
      await expect(folder(page, 'Other')).toHaveAttribute('aria-expanded', 'true'); // expanded, so the entry shows
    });

    test('a folder moves with everything in it', async ({ page }) => {
      await rowOfTreeItem(folder(page, 'Inner')).dragTo(rowOfTreeItem(folder(page, 'Other')));
      expect(await getAccessibleNameOfFolderContaining(folder(page, 'Inner'))).toBe('Other, Folder');
      expect(await getAccessibleNameOfFolderContaining(folder(page, 'Deepest'))).toBe('Inner, Folder');
      expect(await getAccessibleNameOfFolderContaining(entry(page, 'Deep item'))).toBe('Deepest, Folder');
    });

    test('a folder moves up, to the root', async ({ page }) => {
      await rowOfTreeItem(folder(page, 'Deepest')).dragTo(folderTreeElement(page, layer), { targetPosition: await getPointInEmptySpaceOfTree(page, layer) });
      expect(await getAccessibleNameOfFolderContaining(folder(page, 'Deepest'))).toBe('root');
    });

    test('a folder cannot go into itself or anything inside it', async ({ page }) => {
      await rowOfTreeItem(folder(page, 'Outer')).dragTo(rowOfTreeItem(folder(page, 'Deepest')));
      expect(await getAccessibleNameOfFolderContaining(folder(page, 'Outer'))).toBe('root');
      expect(await getAccessibleNameOfFolderContaining(folder(page, 'Deepest'))).toBe('Inner, Folder');
    });

    test('an entry cannot go into a folder that has one with the same name', async ({ page }) => {
      await rowOfTreeItem(folder(page, 'Other')).click(); // the next entry goes inside Other
      // Not addTreeItem: its visibility check would match both entries named "Deep item"
      await addTreeItemButton(page, layer, kind).click();
      await newTreeItemNameInput(page, layer).fill('Deep item');
      await newTreeItemNameInput(page, layer).press('Enter');
      const inDeepest = folder(page, 'Deepest').getByRole('treeitem', { name: /^Deep item,/ });
      await expect(folder(page, 'Other').getByRole('treeitem', { name: /^Deep item,/ })).toHaveCount(1);

      await rowOfTreeItem(inDeepest).dragTo(rowOfTreeItem(folder(page, 'Other')));
      expect(await getAccessibleNameOfFolderContaining(inDeepest)).toBe('Deepest, Folder');
    });

    test.describe('a name clash', () => {
      const refusedDropExplanation = (page: Page) => folderTreeElement(page, layer).locator('.folder-tree--refused-drop-explanation');

      // Other gets its own "Deep item", so the one in Deepest can't go there
      test.beforeEach(async ({ page }) => {
        await rowOfTreeItem(folder(page, 'Other')).click();
        await addTreeItemButton(page, layer, kind).click();
        await newTreeItemNameInput(page, layer).fill('Deep item');
        await newTreeItemNameInput(page, layer).press('Enter');
      });

      const deepTreeItem = (page: Page) => folder(page, 'Deepest').getByRole('treeitem', { name: /^Deep item,/ });

      test('is explained under the folder while hovering it', async ({ page }) => {
        await startDragging(page, rowOfTreeItem(deepTreeItem(page)));
        await movePointerOnto(page, rowOfTreeItem(folder(page, 'Other')));
        await expect(refusedDropExplanation(page)).toHaveText('"Deep item" already exists in this folder.');
        await expect(refusedDropExplanation(page)).toHaveRole('status');
        // Right under the folder's row
        expect(await refusedDropExplanation(page).evaluate((error) => error.previousElementSibling?.parentElement?.getAttribute('aria-label')))
          .toBe('Other, Folder');
        await page.mouse.up();
      });

      test('is explained under the tree items for the root folder, so that no row moves when it comes and goes', async ({ page }) => {
        await folderTreeElement(page, layer).click({ position: await getPointInEmptySpaceOfTree(page, layer) });
        await addTreeItemButton(page, layer, 'Folder').click();
        await newTreeItemNameInput(page, layer).fill('Box');
        await newTreeItemNameInput(page, layer).press('Enter');
        await rowOfTreeItem(folder(page, 'Box')).click(); // the next entry goes inside Box
        await addTreeItemButton(page, layer, kind).click();
        await newTreeItemNameInput(page, layer).fill('Root item');
        await newTreeItemNameInput(page, layer).press('Enter');

        // The second "Root item" in the page is the one at the root, after the folders: a drop on it goes to the root
        const rowOfRootItemInRootFolder = rowOfTreeItem(treeItem(page, layer, 'Root item', kind).last());
        const boxOfRowBeforeDrag = await getBoundingBoxOf(rowOfRootItemInRootFolder);

        await startDragging(page, rowOfTreeItem(folder(page, 'Box').getByRole('treeitem')));
        await movePointerOnto(page, rowOfRootItemInRootFolder);
        await expect(refusedDropExplanation(page)).toHaveText('"Root item" already exists in this folder.');
        expect(await refusedDropExplanation(page).evaluate((explanation) => explanation.previousElementSibling?.getAttribute('role')))
          .toBe('tree');
        expect(await getBoundingBoxOf(rowOfRootItemInRootFolder)).toEqual(boxOfRowBeforeDrag); // the row under the pointer did not move
        await page.mouse.up();
      });

      test('goes away when the pointer moves to a folder that can take the entry', async ({ page }) => {
        await startDragging(page, rowOfTreeItem(deepTreeItem(page)));
        await movePointerOnto(page, rowOfTreeItem(folder(page, 'Other')));
        await expect(refusedDropExplanation(page)).toHaveCount(1);
        await movePointerOnto(page, rowOfTreeItem(folder(page, 'Outer')));
        await expect(refusedDropExplanation(page)).toHaveCount(0);
        await page.mouse.up();
      });

      test('stays after the drop is refused, until the next click', async ({ page }) => {
        await startDragging(page, rowOfTreeItem(deepTreeItem(page)));
        await movePointerOnto(page, rowOfTreeItem(folder(page, 'Other')));
        await page.mouse.up();
        await expect(refusedDropExplanation(page)).toHaveText('"Deep item" already exists in this folder.');
        expect(await getAccessibleNameOfFolderContaining(deepTreeItem(page))).toBe('Deepest, Folder');

        await folderTreeElement(page, layer).click({ position: await getPointInEmptySpaceOfTree(page, layer) });
        await expect(refusedDropExplanation(page)).toHaveCount(0);
      });

      test('goes away as soon as the user does something else, anywhere on the page', async ({ page }) => {
        await startDragging(page, rowOfTreeItem(deepTreeItem(page)));
        await movePointerOnto(page, rowOfTreeItem(folder(page, 'Other')));
        await page.mouse.up();
        await expect(refusedDropExplanation(page)).toHaveCount(1);

        await entryTabs(page).first().click();
        await expect(refusedDropExplanation(page)).toHaveCount(0);
      });

      test('says nothing for moves that are refused for other reasons', async ({ page }) => {
        await startDragging(page, rowOfTreeItem(folder(page, 'Outer')));
        await movePointerOnto(page, rowOfTreeItem(folder(page, 'Deepest'))); // into itself
        await movePointerOnto(page, rowOfTreeItem(entry(page, 'Root item'))); // where it already is
        await expect(refusedDropExplanation(page)).toHaveCount(0);
        await page.mouse.up();
      });
    });

    test('the folder a drop would go into is outlined while dragging', async ({ page }) => {
      const dropTargets = folderTreeElement(page, layer).locator('.folder-tree--drop-target');
      await startDragging(page, rowOfTreeItem(entry(page, 'Root item')));
      await movePointerOnto(page, rowOfTreeItem(folder(page, 'Inner')));
      await expect(dropTargets).toHaveCount(1);
      await expect(dropTargets).toHaveAttribute('aria-label', 'Inner, Folder');
      await page.mouse.up();
      await expect(dropTargets).toHaveCount(0);
    });

    test('hovering a collapsed folder expands it, so a folder inside it can be reached', async ({ page }) => {
      await rowOfTreeItem(folder(page, 'Outer')).click(); // collapses Outer
      await expect(folder(page, 'Inner')).toHaveCount(0);

      await startDragging(page, rowOfTreeItem(entry(page, 'Root item')));
      await movePointerOnto(page, rowOfTreeItem(folder(page, 'Outer')));
      await expect(folder(page, 'Outer')).toHaveAttribute('aria-expanded', 'true'); // after a moment
      await expect(folder(page, 'Inner')).toHaveAttribute('aria-expanded', 'true'); // was expanded before Outer collapsed
      await movePointerOnto(page, rowOfTreeItem(folder(page, 'Deepest')));
      await page.mouse.up();

      expect(await getAccessibleNameOfFolderContaining(entry(page, 'Root item'))).toBe('Deepest, Folder');
    });

    test('a moved entry keeps its tab and its highlight', async ({ page }) => {
      await rowOfTreeItem(entry(page, 'Deep item')).dragTo(rowOfTreeItem(folder(page, 'Other')));
      await expect(entry(page, 'Root item')).toHaveAttribute('aria-selected', 'true'); // the last one created
      await rowOfTreeItem(entry(page, 'Root item')).dragTo(rowOfTreeItem(folder(page, 'Outer')));
      await expect(entry(page, 'Root item')).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('.tab-panel_main').getByRole('tab')).toHaveCount(2);
    });
  });
}

test('after a tree item was dropped into a folder, leaving the name input with the keyboard still gives up the name', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Folder', 'Sales');
  await rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')).dragTo(rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')));
  await expect(treeItem(page, 'Schema', 'Sales', 'Folder').getByRole('treeitem', { name: /^Order,/ })).toBeVisible();

  await addTreeItemButton(page, 'Schema', 'Composite').focus();
  await page.keyboard.press('Enter');
  await newTreeItemNameInput(page, 'Schema').fill('Unfinished');
  await page.keyboard.press('Shift+Tab');
  await expect(newTreeItemNameInput(page, 'Schema')).toHaveCount(0);
});

test('a refused drop is still explained after the release when a name was being typed', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Folder', 'Sales');
  await rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')).click(); // expanded, and the next entry goes inside it
  await addTreeItem(page, 'Schema', 'Enumeration', 'order');
  await addTreeItemButton(page, 'Schema', 'Enumeration').click();
  await newTreeItemNameInput(page, 'Schema').fill('Unfinished');

  await startDragging(page, rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')));
  await movePointerOnto(page, rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')));
  await page.mouse.up();

  await expect(newTreeItemNameInput(page, 'Schema')).toHaveCount(0); // the drag took the focus: the name was given up
  await expect(folderTreeElement(page, 'Schema').locator('.folder-tree--refused-drop-explanation'))
    .toHaveText('"Order" already exists in this folder.');
});

test('visual: a refused drop explains why', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Folder', 'Sales');
  await rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')).click(); // expanded, and the next entry goes inside it
  await addTreeItemButton(page, 'Schema', 'Enumeration').click();
  await newTreeItemNameInput(page, 'Schema').fill('order');
  await newTreeItemNameInput(page, 'Schema').press('Enter');

  await startDragging(page, rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')));
  await movePointerOnto(page, rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')));
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await expect(folderTreeElement(page, 'Schema')).toHaveScreenshot('drop-refused-name-clash.png');
});

test('visual: dragging an entry over a folder', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await addTreeItem(page, 'Schema', 'Folder', 'Sales');
  // Expanded up front: a collapsed folder would expand mid-screenshot
  await rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')).click();
  await startDragging(page, rowOfTreeItem(treeItem(page, 'Schema', 'Order', 'Composite')));
  await movePointerOnto(page, rowOfTreeItem(treeItem(page, 'Schema', 'Sales', 'Folder')));
  await expect(folderTreeElement(page, 'Schema')).toHaveScreenshot('drop-target-folder.png');
  await page.mouse.up();
});
