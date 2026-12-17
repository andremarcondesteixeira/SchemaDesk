/**
 * The trees of the two layers, in a real browser: adding and naming tree items, the order of the items,
 * the indentation of folders, selecting, and moving with the keyboard.
 *
 * Both layers are drawn by the same code, so most tests run twice, once per layer (the loop below).
 * The few tests after the loop are about one situation each and run once.
 */
import {
  addTreeItem, addTreeItemButton, EMPTY_TREE_MESSAGE_BY_LAYER, expect, folderTreeElement, getAccessibleNamesOfTreeItems,
  TREE_ITEM_KIND_LABELS_BY_LAYER, type Layer, layerTabPanel, layerTree, navigationPanel, newTreeItemNameError,
  newTreeItemNameInput, rowOfTreeItem, selectLayer, test, treeItem, treeItems,
} from './helpers';
import type { Locator } from '@playwright/test';

/** The entries shown inside an expanded folder: tree items, the name input row, or "Empty". */
const directChildrenOfFolder = (folder: Locator) => folder.locator(':scope > ul[role="group"] > li');

// Both layers share the same folder tree component, so they share the same behavior tests.
for (const layer of ['Schema', 'Data'] as Layer[]) {
  test.describe(`${layer} folder tree`, () => {
    test.beforeEach(async ({ page }) => {
      await selectLayer(page, layer);
    });

    test('offers exactly its own tree item kinds', async ({ page }) => {
      const labels = await layerTabPanel(page, layer).getByRole('button').allTextContents();
      expect(labels).toEqual(TREE_ITEM_KIND_LABELS_BY_LAYER[layer].map((kind) => `+ ${kind}`));
    });

    test('shows a message while empty', async ({ page }) => {
      await expect(folderTreeElement(page, layer)).toHaveText(EMPTY_TREE_MESSAGE_BY_LAYER[layer]);
      await expect(layerTree(page, layer)).toHaveCount(0);
    });

    for (const kind of TREE_ITEM_KIND_LABELS_BY_LAYER[layer]) {
      test(`+ ${kind} shows a focused name input instead of adding immediately`, async ({ page }) => {
        await addTreeItemButton(page, layer, kind).click();
        await expect(newTreeItemNameInput(page, layer)).toBeFocused();
        await expect(newTreeItemNameInput(page, layer)).toHaveAccessibleName(`New ${kind.toLowerCase()} name`);
        await expect(treeItems(page, layer)).toHaveCount(0);
      });

      test(`+ ${kind} adds a ${kind.toLowerCase()} to the root folder on Enter`, async ({ page }) => {
        await addTreeItemButton(page, layer, kind).click();
        await newTreeItemNameInput(page, layer).fill('Example');
        await newTreeItemNameInput(page, layer).press('Enter');

        await expect(treeItem(page, layer, 'Example', kind)).toBeVisible();
        // Root tree items are direct children of the tree, not of a folder's group
        await expect(layerTree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(1);
        await expect(newTreeItemNameInput(page, layer)).toHaveCount(0);
      });
    }

    test('after adding, focus returns to the button that started it', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0];
      await addTreeItem(page, layer, kind, 'Example');
      await expect(addTreeItemButton(page, layer, kind)).toBeFocused();
      await expect(treeItem(page, layer, 'Example', kind)).not.toBeFocused();
    });

    test('surrounding whitespace is trimmed from the name', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0];
      await addTreeItemButton(page, layer, kind).click();
      await newTreeItemNameInput(page, layer).fill('  Padded  ');
      await newTreeItemNameInput(page, layer).press('Enter');
      await expect(treeItem(page, layer, 'Padded', kind)).toBeVisible();
    });

    test('an empty name is rejected with an error', async ({ page }) => {
      await addTreeItemButton(page, layer, TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0]).click();
      await newTreeItemNameInput(page, layer).fill('   ');
      await newTreeItemNameInput(page, layer).press('Enter');

      await expect(newTreeItemNameError(page, layer)).toHaveText('Enter a name.');
      await expect(newTreeItemNameInput(page, layer)).toHaveAttribute('aria-invalid', 'true');
      await expect(treeItems(page, layer)).toHaveCount(0);
    });

    test('a name already used in the folder is rejected, ignoring case and kind', async ({ page }) => {
      const [firstKind, secondKind] = TREE_ITEM_KIND_LABELS_BY_LAYER[layer];
      await addTreeItem(page, layer, firstKind, 'Example');

      await addTreeItemButton(page, layer, secondKind).click();
      await newTreeItemNameInput(page, layer).fill('example');
      await newTreeItemNameInput(page, layer).press('Enter');

      await expect(newTreeItemNameError(page, layer)).toHaveText('"example" already exists in this folder.');
      await expect(treeItems(page, layer)).toHaveCount(1);
    });

    test('the error is announced and linked to the input', async ({ page }) => {
      await addTreeItemButton(page, layer, TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0]).click();
      // Screen readers only announce what changes in a region that was there, and rendered, before the change
      await expect(newTreeItemNameError(page, layer)).toHaveAttribute('aria-live', 'polite');
      expect(await newTreeItemNameError(page, layer).evaluate((region) => getComputedStyle(region).display)).not.toBe('none');

      await newTreeItemNameInput(page, layer).press('Enter');
      await expect(newTreeItemNameError(page, layer)).toHaveText('Enter a name.');
      await expect(newTreeItemNameInput(page, layer)).toHaveAccessibleDescription('Enter a name.');
    });

    test('typing clears the error', async ({ page }) => {
      await addTreeItemButton(page, layer, TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0]).click();
      await newTreeItemNameInput(page, layer).press('Enter');
      await newTreeItemNameInput(page, layer).pressSequentially('E');

      await expect(newTreeItemNameError(page, layer)).toBeEmpty();
      await expect(newTreeItemNameInput(page, layer)).not.toHaveAttribute('aria-invalid');
    });

    test('Escape cancels and returns focus to the button', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0];
      await addTreeItemButton(page, layer, kind).click();
      await newTreeItemNameInput(page, layer).fill('Discarded');
      await newTreeItemNameInput(page, layer).press('Escape');

      await expect(newTreeItemNameInput(page, layer)).toHaveCount(0);
      await expect(treeItems(page, layer)).toHaveCount(0);
      await expect(addTreeItemButton(page, layer, kind)).toBeFocused();
    });

    test('clicking elsewhere cancels', async ({ page }) => {
      await addTreeItemButton(page, layer, TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0]).click();
      await newTreeItemNameInput(page, layer).fill('Discarded');
      await navigationPanel(page).click({ position: { x: 100, y: 300 } });

      await expect(newTreeItemNameInput(page, layer)).toHaveCount(0);
      await expect(treeItems(page, layer)).toHaveCount(0);
    });

    test('clicking another + button switches the kind being added', async ({ page }) => {
      const [firstKind, secondKind] = TREE_ITEM_KIND_LABELS_BY_LAYER[layer];
      await addTreeItemButton(page, layer, firstKind).click();
      await addTreeItemButton(page, layer, secondKind).click();

      await expect(newTreeItemNameInput(page, layer)).toHaveCount(1);
      await expect(newTreeItemNameInput(page, layer)).toHaveAccessibleName(`New ${secondKind.toLowerCase()} name`);
    });

    test('folders come first, then tree items sorted by name', async ({ page }) => {
      const [firstKind, secondKind] =
        TREE_ITEM_KIND_LABELS_BY_LAYER[layer].filter((kindLabel) => kindLabel !== 'Folder') as [string, string];
      await addTreeItem(page, layer, firstKind, 'Zeta');
      await addTreeItem(page, layer, 'Folder', 'Omega');
      await addTreeItem(page, layer, secondKind, 'Alpha');

      expect(await getAccessibleNamesOfTreeItems(page, layer)).toEqual([
        'Omega, Folder',
        `Alpha, ${secondKind}, unsaved`,
        `Zeta, ${firstKind}, unsaved`,
      ]);
    });

    test('names are sorted in natural order', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, kind, 'Item 10');
      await addTreeItem(page, layer, kind, 'item 2');
      await addTreeItem(page, layer, kind, 'Item 1');

      expect(await getAccessibleNamesOfTreeItems(page, layer)).toEqual([
        `Item 1, ${kind}, unsaved`,
        `item 2, ${kind}, unsaved`,
        `Item 10, ${kind}, unsaved`,
      ]);
    });

    test('an expanded empty folder shows "Empty"', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await expect(folder).not.toContainText('Empty');

      await rowOfTreeItem(folder).click();
      await expect(directChildrenOfFolder(folder)).toHaveText(['Empty']);
    });

    test('"Empty" is indented further than its folder', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();

      const folderRow = (await folder.locator('.folder-tree--row').boundingBox())!;
      const empty = (await directChildrenOfFolder(folder).first().boundingBox())!;
      expect(empty.x).toBeGreaterThan(folderRow.x);
    });

    test('"Empty" disappears once the folder has a tree item', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();

      await addTreeItem(page, layer, kind, 'Inside');
      await expect(folder).not.toContainText('Empty');
    });

    test('clicking "Empty" does not collapse its folder', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();

      await directChildrenOfFolder(folder).first().click();
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
    });

    test('a folder\'s children are a nested list, indented by its padding', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Box');
      await rowOfTreeItem(treeItem(page, layer, 'Box', 'Folder')).click();
      await addTreeItem(page, layer, kind, 'Inside');

      const group = treeItem(page, layer, 'Box', 'Folder').locator(':scope > ul[role="group"]');
      await expect(group.getByRole('treeitem', { name: `Inside, ${kind}` })).toBeVisible();
      const paddingLeft = await group.evaluate((groupElement) => parseFloat(getComputedStyle(groupElement).paddingLeft));
      expect(paddingLeft).toBeGreaterThan(0);
    });

    test('indentation grows with each nesting level', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Outer');
      await rowOfTreeItem(treeItem(page, layer, 'Outer', 'Folder')).click();
      await addTreeItem(page, layer, 'Folder', 'Middle');
      await rowOfTreeItem(treeItem(page, layer, 'Middle', 'Folder')).click();
      await addTreeItem(page, layer, 'Folder', 'Inner');

      const getLeftEdgeOfFolderRow = async (name: string) =>
        (await treeItem(page, layer, name, 'Folder').locator(':scope > .folder-tree--row').boundingBox())!.x;
      const outer = await getLeftEdgeOfFolderRow('Outer');
      const middle = await getLeftEdgeOfFolderRow('Middle');
      const inner = await getLeftEdgeOfFolderRow('Inner');
      expect(middle - outer).toBeGreaterThan(0);
      expect(inner - middle).toBeCloseTo(middle - outer, 0);
    });

    test('with nothing focused, new entries go to the root folder', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      await addTreeItem(page, layer, 'Folder', 'Crate');
      await expect(layerTree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(2);
    });

    test('a new folder\'s input is the first entry inside the focused folder', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();
      await addTreeItem(page, layer, 'Folder', 'Existing folder');
      await addTreeItem(page, layer, kind, 'Existing item');

      await addTreeItemButton(page, layer, 'Folder').click();
      await expect(directChildrenOfFolder(folder)).toHaveText(['', 'Existing folder', 'Existing item']);
      await expect(directChildrenOfFolder(folder).first().getByRole('textbox')).toBeFocused();
    });

    test('any other new entry\'s input comes right after the existing folders', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();
      await addTreeItem(page, layer, 'Folder', 'Existing folder');
      await addTreeItem(page, layer, kind, 'Existing item');

      await addTreeItemButton(page, layer, kind).click();
      await expect(directChildrenOfFolder(folder)).toHaveText(['Existing folder', '', 'Existing item']);
      await expect(directChildrenOfFolder(folder).nth(1).getByRole('textbox')).toBeFocused();
    });

    test('a non-folder input in the root also comes after the root folders', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Box');
      await addTreeItem(page, layer, kind, 'Loose item');

      await addTreeItemButton(page, layer, kind).click();
      await expect(layerTree(page, layer).locator(':scope > li')).toHaveText(['Box', '', 'Loose item']);
    });

    test('the new entry is inserted into the focused folder in sorted order', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();
      await addTreeItem(page, layer, 'Folder', 'Charlie');
      await addTreeItem(page, layer, 'Folder', 'Alpha');
      await addTreeItem(page, layer, 'Folder', 'Bravo');

      await expect(directChildrenOfFolder(folder)).toHaveText(['Alpha', 'Bravo', 'Charlie']);
      await expect(layerTree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(1);
    });

    test('a collapsed focused folder is expanded to show the input', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click(); // expands
      await rowOfTreeItem(folder).click(); // collapses, still focused
      await expect(folder).toHaveAttribute('aria-expanded', 'false');

      await addTreeItemButton(page, layer, 'Folder').click();
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
      await expect(directChildrenOfFolder(folder).first().getByRole('textbox')).toBeVisible();
    });

    test('with a non-folder tree item focused, new entries go to its folder', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();
      await addTreeItem(page, layer, kind, 'Inside');
      await rowOfTreeItem(treeItem(page, layer, 'Inside', kind)).click();

      await addTreeItem(page, layer, kind, 'Sibling');
      await expect(directChildrenOfFolder(folder)).toHaveText(['Inside', 'Sibling']);
    });

    test('several entries in a row go into the same folder', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await rowOfTreeItem(folder).click();
      await addTreeItem(page, layer, 'Folder', 'First');
      await addTreeItem(page, layer, 'Folder', 'Second');

      await expect(directChildrenOfFolder(folder)).toHaveText(['First', 'Second']);
    });

    test('clicking empty space in the tree makes new entries go to the root again', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      await rowOfTreeItem(treeItem(page, layer, 'Box', 'Folder')).click();

      const container = (await folderTreeElement(page, layer).boundingBox())!;
      await page.mouse.click(container.x + 50, container.y + container.height - 20);
      await addTreeItem(page, layer, 'Folder', 'Crate');

      await expect(layerTree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(2);
    });

    test('the same name can be used in different folders', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      await rowOfTreeItem(treeItem(page, layer, 'Box', 'Folder')).click();
      // Not addTreeItem: its visibility check would match both folders named "Box"
      await addTreeItemButton(page, layer, 'Folder').click();
      await newTreeItemNameInput(page, layer).fill('Box');
      await newTreeItemNameInput(page, layer).press('Enter');

      await expect(newTreeItemNameError(page, layer)).toHaveCount(0);
      await expect(layerTree(page, layer).getByRole('treeitem', { name: 'Box, Folder', exact: true })).toHaveCount(2);
    });

    test('clicking a tree item selects it', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, kind, 'First');
      await addTreeItem(page, layer, kind, 'Second');

      await rowOfTreeItem(treeItem(page, layer, 'First', kind)).click();
      await expect(treeItem(page, layer, 'First', kind)).toHaveAttribute('aria-selected', 'true');
      await expect(treeItem(page, layer, 'Second', kind)).toHaveAttribute('aria-selected', 'false');
    });

    test('clicking a folder toggles it open and closed', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await expect(folder).toHaveAttribute('aria-expanded', 'false');

      await rowOfTreeItem(folder).click();
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
      await rowOfTreeItem(folder).click();
      await expect(folder).toHaveAttribute('aria-expanded', 'false');
    });

    test('only one tree item is reachable with Tab', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, kind, 'First');
      await addTreeItem(page, layer, kind, 'Second');
      await expect(layerTree(page, layer).locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);
    });

    test('ArrowDown and ArrowUp move between tree items', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, kind, 'First');
      await addTreeItem(page, layer, kind, 'Second');
      await treeItem(page, layer, 'First', kind).focus();

      await page.keyboard.press('ArrowDown');
      await expect(treeItem(page, layer, 'Second', kind)).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(treeItem(page, layer, 'First', kind)).toBeFocused();
    });

    test('Home and End move to the first and last tree item', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      // Tree items are sorted by name, so these display in this order
      await addTreeItem(page, layer, kind, 'Alpha');
      await addTreeItem(page, layer, kind, 'Beta');
      await addTreeItem(page, layer, kind, 'Gamma');
      await treeItem(page, layer, 'Beta', kind).focus();

      await page.keyboard.press('End');
      await expect(treeItem(page, layer, 'Gamma', kind)).toBeFocused();
      await page.keyboard.press('Home');
      await expect(treeItem(page, layer, 'Alpha', kind)).toBeFocused();
    });

    test('ArrowRight opens a folder and ArrowLeft closes it', async ({ page }) => {
      await addTreeItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await folder.focus();

      await page.keyboard.press('ArrowRight');
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
      await expect(folder).toBeFocused();

      await page.keyboard.press('ArrowLeft');
      await expect(folder).toHaveAttribute('aria-expanded', 'false');
    });

    test('Enter and Space select the focused tree item', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, kind, 'First');
      await addTreeItem(page, layer, kind, 'Second');

      await treeItem(page, layer, 'First', kind).focus();
      await page.keyboard.press('Enter');
      await expect(treeItem(page, layer, 'First', kind)).toHaveAttribute('aria-selected', 'true');

      await page.keyboard.press('ArrowDown');
      await page.keyboard.press(' ');
      await expect(treeItem(page, layer, 'Second', kind)).toHaveAttribute('aria-selected', 'true');
    });

    test('visual: name input with an error', async ({ page }) => {
      await addTreeItemButton(page, layer, TREE_ITEM_KIND_LABELS_BY_LAYER[layer][0]).click();
      await newTreeItemNameInput(page, layer).press('Enter');
      await page.mouse.move(0, 0); // no hover effects in the snapshot
      await expect(layerTabPanel(page, layer)).toHaveScreenshot(`${layer.toLowerCase()}-name-input-error.png`);
    });

    test('visual: nested folders, an expanded empty folder and an input inside a folder', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Outer');
      await addTreeItem(page, layer, kind, 'Top-level item');
      await rowOfTreeItem(treeItem(page, layer, 'Outer', 'Folder')).click();
      await addTreeItem(page, layer, 'Folder', 'Empty folder');
      await addTreeItem(page, layer, kind, 'Nested item');
      await rowOfTreeItem(treeItem(page, layer, 'Empty folder', 'Folder')).click();
      await rowOfTreeItem(treeItem(page, layer, 'Outer', 'Folder')).click(); // collapses Outer
      await rowOfTreeItem(treeItem(page, layer, 'Outer', 'Folder')).click(); // expands it again
      await addTreeItemButton(page, layer, kind).click();
      await page.mouse.move(0, 0); // no hover effects in the snapshot
      await expect(layerTabPanel(page, layer)).toHaveScreenshot(`${layer.toLowerCase()}-nested-tree.png`);
    });

    test('lines nested entries up with their parent folder', async ({ page }) => {
      const kind = TREE_ITEM_KIND_LABELS_BY_LAYER[layer].find((kindLabel) => kindLabel !== 'Folder')!;
      await addTreeItem(page, layer, 'Folder', 'Outer');
      await rowOfTreeItem(treeItem(page, layer, 'Outer', 'Folder')).click();
      await addTreeItem(page, layer, 'Folder', 'Inner');
      await addTreeItem(page, layer, kind, 'Nested item');
      await rowOfTreeItem(treeItem(page, layer, 'Inner', 'Folder')).click(); // expands Inner, so its chevron points down

      const getBoundingBoxOf = async (locator: Locator) => (await locator.boundingBox())!;
      const kindIconOf = (treeItemLocator: Locator) => rowOfTreeItem(treeItemLocator).locator('.folder-tree--icon');
      const outer = rowOfTreeItem(treeItem(page, layer, 'Outer', 'Folder'));
      const outerIcon = await getBoundingBoxOf(kindIconOf(treeItem(page, layer, 'Outer', 'Folder')));
      const outerName = await getBoundingBoxOf(outer.locator('.folder-tree--name'));
      const innerChevron = await getBoundingBoxOf(
        rowOfTreeItem(treeItem(page, layer, 'Inner', 'Folder')).locator('.folder-tree--chevron'));

      // The open chevron's tip sits at its center, right below the center of the parent folder's icon
      expect(innerChevron.x + innerChevron.width / 2).toBeCloseTo(outerIcon.x + outerIcon.width / 2, 0);
      // Every child's icon starts where the parent folder's name starts
      for (const child of [treeItem(page, layer, 'Inner', 'Folder'), treeItem(page, layer, 'Nested item', kind)]) {
        expect((await getBoundingBoxOf(kindIconOf(child))).x).toBeCloseTo(outerName.x, 0);
      }
    });

    test('visual: tree with one tree item of each kind', async ({ page }) => {
      for (const kind of TREE_ITEM_KIND_LABELS_BY_LAYER[layer]) {
        await addTreeItem(page, layer, kind, `My ${kind.toLowerCase()}`);
      }
      await page.mouse.move(0, 0); // no hover effects in the snapshot
      await expect(layerTabPanel(page, layer)).toHaveScreenshot(`${layer.toLowerCase()}-tree.png`);
    });
  });
}

test('a folder reached with the Tab key is where new entries go', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Folder', 'Box'); // leaves the focus on "+ Folder", the last button before the tree
  await page.keyboard.press('Tab');
  await expect(treeItem(page, 'Schema', 'Box', 'Folder')).toBeFocused();

  await addTreeItem(page, 'Schema', 'Composite', 'Inside');
  await expect(treeItem(page, 'Schema', 'Box', 'Folder').getByRole('treeitem', { name: /^Inside,/ })).toBeVisible();
});

test('clicking an entry while a name is being typed opens that entry', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Alpha');
  await addTreeItem(page, 'Schema', 'Enumeration', 'Beta'); // Beta's tab is the selected one
  await addTreeItemButton(page, 'Schema', 'Composite').click(); // the name input is right above Alpha

  await rowOfTreeItem(treeItem(page, 'Schema', 'Alpha', 'Composite')).click();
  await expect(newTreeItemNameInput(page, 'Schema')).toHaveCount(0);
  await expect(treeItem(page, 'Schema', 'Alpha', 'Composite')).toHaveAttribute('aria-selected', 'true');
  await expect(treeItem(page, 'Schema', 'Alpha', 'Composite')).toBeFocused();
});

test('closing the folder that the name input is in gives up the name', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Folder', 'Box');
  const box = treeItem(page, 'Schema', 'Box', 'Folder');
  await rowOfTreeItem(box).click(); // opens Box: the next tree item goes into it
  await addTreeItemButton(page, 'Schema', 'Composite').click();
  await newTreeItemNameInput(page, 'Schema').fill('Unfinished');

  await rowOfTreeItem(box).click(); // closes Box, and the input goes out of the page with what Box contains
  await expect(box).toHaveAttribute('aria-expanded', 'false');
  await rowOfTreeItem(box).click(); // opens it again
  await expect(box).toHaveAttribute('aria-expanded', 'true');
  await expect(newTreeItemNameInput(page, 'Schema')).toHaveCount(0);
  await expect(directChildrenOfFolder(box)).toHaveText(['Empty']);
});

test('a held Tab key goes past the "+" buttons', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Folder', 'Box');
  await addTreeItemButton(page, 'Schema', 'Enumeration').focus();
  // Each press() with the key already down is a repeat of the key, as when it is held
  await page.keyboard.down('Tab');
  await page.keyboard.down('Tab');
  await page.keyboard.down('Tab');
  await page.keyboard.up('Tab');
  await expect(treeItem(page, 'Schema', 'Box', 'Folder')).toBeFocused();
});

test('holding Enter on a "+" button a moment too long does not refuse the name before any is typed', async ({ page }) => {
  await addTreeItemButton(page, 'Schema', 'Composite').focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter'); // a repeat of the key, which arrives in the name input
  await page.keyboard.up('Enter');
  await expect(newTreeItemNameInput(page, 'Schema')).toBeFocused();
  await expect(newTreeItemNameError(page, 'Schema')).toHaveText('');
});

test('the two layers have separate trees', async ({ page }) => {
  await addTreeItem(page, 'Schema', 'Composite', 'Order');
  await selectLayer(page, 'Data');
  await expect(folderTreeElement(page, 'Data')).toHaveText(EMPTY_TREE_MESSAGE_BY_LAYER.Data);
});
