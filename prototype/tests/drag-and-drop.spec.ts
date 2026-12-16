import type { Locator, Page } from '@playwright/test';
import {
  addButton, addItem, entryTabs, expect, LAYER_KINDS, nameInput, row, test, treeContainer, treeItem, type Layer,
} from './helpers';

/** The accessible name of the folder holding the item, or "root". */
async function folderOf(item: Locator): Promise<string> {
  return item.evaluate((li) => li.parentElement?.closest('[role="treeitem"]')?.getAttribute('aria-label') ?? 'root');
}

/**
 * Moves the mouse onto the element in small steps. A drag needs real movement:
 * Playwright's hover() jumps straight there, which doesn't start a drag or fire dragover.
 */
async function moveOnto(page: Page, element: Locator) {
  const box = (await element.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + box.height / 2, { steps: 5 });
  // Playwright reports each dragover one move late, so one more small move makes it report this element
  await page.mouse.move(box.x + 31, box.y + box.height / 2);
}

/** Presses the mouse on the element and starts dragging it, without dropping. */
async function startDragging(page: Page, element: Locator) {
  const box = (await element.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
}

/** A point in the tree's empty space, below every item. */
async function emptySpace(page: Page, layer: Layer) {
  const box = (await treeContainer(page, layer).boundingBox())!;
  return { x: box.width / 2, y: box.height - 20 };
}

for (const layer of ['Schema', 'Data'] as const) {
  test.describe(`${layer} tree`, () => {
    const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
    const item = (page: Page, name: string, itemKind = kind) => treeItem(page, layer, name, itemKind);
    const folder = (page: Page, name: string) => treeItem(page, layer, name, 'Folder');

    // root
    // ├─ Outer
    // │  └─ Inner
    // │     └─ Deepest
    // │        └─ Deep item
    // ├─ Other
    // └─ Root item
    test.beforeEach(async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Outer');
      await row(folder(page, 'Outer')).click(); // expands and focuses Outer: the next entry goes inside it
      await addItem(page, layer, 'Folder', 'Inner');
      await row(folder(page, 'Inner')).click();
      await addItem(page, layer, 'Folder', 'Deepest');
      await row(folder(page, 'Deepest')).click();
      await addItem(page, layer, kind, 'Deep item');
      await treeContainer(page, layer).click({ position: await emptySpace(page, layer) }); // back to the root
      await addItem(page, layer, 'Folder', 'Other');
      await addItem(page, layer, kind, 'Root item');
    });

    test('an entry moves down, into a folder three levels deep', async ({ page }) => {
      await row(item(page, 'Root item')).dragTo(row(folder(page, 'Deepest')));
      expect(await folderOf(item(page, 'Root item'))).toBe('Deepest, Folder');
    });

    test('an entry moves up, to the root, dropped on empty space', async ({ page }) => {
      await row(item(page, 'Deep item')).dragTo(treeContainer(page, layer), { targetPosition: await emptySpace(page, layer) });
      expect(await folderOf(item(page, 'Deep item'))).toBe('root');
    });

    test('an entry moves up, to the root, dropped on an entry at the root', async ({ page }) => {
      await row(item(page, 'Deep item')).dragTo(row(item(page, 'Root item')));
      expect(await folderOf(item(page, 'Deep item'))).toBe('root');
    });

    test('an entry moves up to a middle level', async ({ page }) => {
      await row(item(page, 'Deep item')).dragTo(row(folder(page, 'Outer')));
      expect(await folderOf(item(page, 'Deep item'))).toBe('Outer, Folder');
    });

    test('an entry moves sideways, into a folder in another branch', async ({ page }) => {
      await row(item(page, 'Deep item')).dragTo(row(folder(page, 'Other')));
      expect(await folderOf(item(page, 'Deep item'))).toBe('Other, Folder');
      await expect(folder(page, 'Other')).toHaveAttribute('aria-expanded', 'true'); // opened, so the entry shows
    });

    test('a folder moves with everything in it', async ({ page }) => {
      await row(folder(page, 'Inner')).dragTo(row(folder(page, 'Other')));
      expect(await folderOf(folder(page, 'Inner'))).toBe('Other, Folder');
      expect(await folderOf(folder(page, 'Deepest'))).toBe('Inner, Folder');
      expect(await folderOf(item(page, 'Deep item'))).toBe('Deepest, Folder');
    });

    test('a folder moves up, to the root', async ({ page }) => {
      await row(folder(page, 'Deepest')).dragTo(treeContainer(page, layer), { targetPosition: await emptySpace(page, layer) });
      expect(await folderOf(folder(page, 'Deepest'))).toBe('root');
    });

    test('a folder cannot go into itself or anything inside it', async ({ page }) => {
      await row(folder(page, 'Outer')).dragTo(row(folder(page, 'Deepest')));
      expect(await folderOf(folder(page, 'Outer'))).toBe('root');
      expect(await folderOf(folder(page, 'Deepest'))).toBe('Inner, Folder');
    });

    test('an entry cannot go into a folder that has one with the same name', async ({ page }) => {
      await row(folder(page, 'Other')).click(); // the next entry goes inside Other
      // Not addItem: its visibility check would match both entries named "Deep item"
      await addButton(page, layer, kind).click();
      await nameInput(page, layer).fill('Deep item');
      await nameInput(page, layer).press('Enter');
      const inDeepest = folder(page, 'Deepest').getByRole('treeitem', { name: /^Deep item,/ });
      await expect(folder(page, 'Other').getByRole('treeitem', { name: /^Deep item,/ })).toHaveCount(1);

      await row(inDeepest).dragTo(row(folder(page, 'Other')));
      expect(await folderOf(inDeepest)).toBe('Deepest, Folder');
    });

    test.describe('a name clash', () => {
      const moveError = (page: Page) => treeContainer(page, layer).locator('.folder-tree--move-error');

      // Other gets its own "Deep item", so the one in Deepest can't go there
      test.beforeEach(async ({ page }) => {
        await row(folder(page, 'Other')).click();
        await addButton(page, layer, kind).click();
        await nameInput(page, layer).fill('Deep item');
        await nameInput(page, layer).press('Enter');
      });

      const deepItem = (page: Page) => folder(page, 'Deepest').getByRole('treeitem', { name: /^Deep item,/ });

      test('is explained under the folder while hovering it', async ({ page }) => {
        await startDragging(page, row(deepItem(page)));
        await moveOnto(page, row(folder(page, 'Other')));
        await expect(moveError(page)).toHaveText('"Deep item" already exists in this folder.');
        await expect(moveError(page)).toHaveRole('status');
        // Right under the folder's row
        expect(await moveError(page).evaluate((error) => error.previousElementSibling?.parentElement?.getAttribute('aria-label')))
          .toBe('Other, Folder');
        await page.mouse.up();
      });

      test('is explained at the top of the tree for the root', async ({ page }) => {
        await treeContainer(page, layer).click({ position: await emptySpace(page, layer) });
        await addButton(page, layer, 'Folder').click();
        await nameInput(page, layer).fill('Box');
        await nameInput(page, layer).press('Enter');
        await row(folder(page, 'Box')).click(); // the next entry goes inside Box
        await addButton(page, layer, kind).click();
        await nameInput(page, layer).fill('Root item');
        await nameInput(page, layer).press('Enter');

        // The second "Root item" in the page is the one at the root, after the folders: a drop on it goes to the root
        await row(folder(page, 'Box').getByRole('treeitem')).dragTo(row(treeItem(page, layer, 'Root item', kind).last()));
        await expect(moveError(page)).toHaveText('"Root item" already exists in this folder.');
        expect(await moveError(page).evaluate((error) => error.nextElementSibling?.getAttribute('role'))).toBe('tree');
      });

      test('goes away when the pointer moves to a folder that can take the entry', async ({ page }) => {
        await startDragging(page, row(deepItem(page)));
        await moveOnto(page, row(folder(page, 'Other')));
        await expect(moveError(page)).toHaveCount(1);
        await moveOnto(page, row(folder(page, 'Outer')));
        await expect(moveError(page)).toHaveCount(0);
        await page.mouse.up();
      });

      test('stays after the drop is refused, until the next click', async ({ page }) => {
        await startDragging(page, row(deepItem(page)));
        await moveOnto(page, row(folder(page, 'Other')));
        await page.mouse.up();
        await expect(moveError(page)).toHaveText('"Deep item" already exists in this folder.');
        expect(await folderOf(deepItem(page))).toBe('Deepest, Folder');

        await treeContainer(page, layer).click({ position: await emptySpace(page, layer) });
        await expect(moveError(page)).toHaveCount(0);
      });

      test('goes away as soon as the user does something else, anywhere on the page', async ({ page }) => {
        await startDragging(page, row(deepItem(page)));
        await moveOnto(page, row(folder(page, 'Other')));
        await page.mouse.up();
        await expect(moveError(page)).toHaveCount(1);

        await entryTabs(page).first().click();
        await expect(moveError(page)).toHaveCount(0);
      });

      test('says nothing for moves that are refused for other reasons', async ({ page }) => {
        await startDragging(page, row(folder(page, 'Outer')));
        await moveOnto(page, row(folder(page, 'Deepest'))); // into itself
        await moveOnto(page, row(item(page, 'Root item'))); // where it already is
        await expect(moveError(page)).toHaveCount(0);
        await page.mouse.up();
      });
    });

    test('the folder a drop would go into is outlined while dragging', async ({ page }) => {
      const dropTargets = treeContainer(page, layer).locator('.folder-tree--drop-target');
      await startDragging(page, row(item(page, 'Root item')));
      await moveOnto(page, row(folder(page, 'Inner')));
      await expect(dropTargets).toHaveCount(1);
      await expect(dropTargets).toHaveAttribute('aria-label', 'Inner, Folder');
      await page.mouse.up();
      await expect(dropTargets).toHaveCount(0);
    });

    test('hovering a closed folder opens it, so a folder inside it can be reached', async ({ page }) => {
      await row(folder(page, 'Outer')).click(); // closes Outer
      await expect(folder(page, 'Inner')).toHaveCount(0);

      await startDragging(page, row(item(page, 'Root item')));
      await moveOnto(page, row(folder(page, 'Outer')));
      await expect(folder(page, 'Outer')).toHaveAttribute('aria-expanded', 'true'); // after a moment
      await expect(folder(page, 'Inner')).toHaveAttribute('aria-expanded', 'true'); // was open before Outer closed
      await moveOnto(page, row(folder(page, 'Deepest')));
      await page.mouse.up();

      expect(await folderOf(item(page, 'Root item'))).toBe('Deepest, Folder');
    });

    test('a moved entry keeps its tab and its highlight', async ({ page }) => {
      await row(item(page, 'Deep item')).dragTo(row(folder(page, 'Other')));
      await expect(item(page, 'Root item')).toHaveAttribute('aria-selected', 'true'); // the last one created
      await row(item(page, 'Root item')).dragTo(row(folder(page, 'Outer')));
      await expect(item(page, 'Root item')).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('.tab-panel_main').getByRole('tab')).toHaveCount(2);
    });
  });
}

test('visual: a refused drop explains why', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await addItem(page, 'Schema', 'Folder', 'Sales');
  await row(treeItem(page, 'Schema', 'Sales', 'Folder')).click(); // opened, and the next entry goes inside it
  await addButton(page, 'Schema', 'Enumeration').click();
  await nameInput(page, 'Schema').fill('order');
  await nameInput(page, 'Schema').press('Enter');

  await startDragging(page, row(treeItem(page, 'Schema', 'Order', 'Composite')));
  await moveOnto(page, row(treeItem(page, 'Schema', 'Sales', 'Folder')));
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await expect(treeContainer(page, 'Schema')).toHaveScreenshot('drop-refused-name-clash.png');
});

test('visual: dragging an entry over a folder', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await addItem(page, 'Schema', 'Folder', 'Sales');
  // Opened up front: a closed folder would open mid-screenshot
  await row(treeItem(page, 'Schema', 'Sales', 'Folder')).click();
  await startDragging(page, row(treeItem(page, 'Schema', 'Order', 'Composite')));
  await moveOnto(page, row(treeItem(page, 'Schema', 'Sales', 'Folder')));
  await expect(treeContainer(page, 'Schema')).toHaveScreenshot('drop-target-folder.png');
  await page.mouse.up();
});
