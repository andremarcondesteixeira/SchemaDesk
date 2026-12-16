import {
  addButton,
  addItem,
  EMPTY_MESSAGES,
  expect,
  type Layer,
  LAYER_KINDS,
  layerPanel,
  nameError,
  nameInput,
  navigationPanel,
  row,
  selectLayer,
  test,
  tree,
  treeContainer,
  treeItem,
  treeItemNames,
  treeItems,
} from './helpers';
import type { Locator } from '@playwright/test';

/** The entries shown inside an expanded folder: items, the name input row, or "Empty". */
const folderEntries = (folder: Locator) => folder.locator(':scope > ul[role="group"] > li');

// Both layers share the same folder tree component, so they share the same behavior tests.
for (const layer of ['Schema', 'Data'] as Layer[]) {
  test.describe(`${layer} folder tree`, () => {
    test.beforeEach(async ({ page }) => {
      await selectLayer(page, layer);
    });

    test('offers exactly its own item kinds', async ({ page }) => {
      const labels = await layerPanel(page, layer).getByRole('button').allTextContents();
      expect(labels).toEqual(LAYER_KINDS[layer].map((kind) => `+ ${kind}`));
    });

    test('shows a message while empty', async ({ page }) => {
      await expect(treeContainer(page, layer)).toHaveText(EMPTY_MESSAGES[layer]);
      await expect(tree(page, layer)).toHaveCount(0);
    });

    for (const kind of LAYER_KINDS[layer]) {
      test(`+ ${kind} shows a focused name input instead of adding immediately`, async ({ page }) => {
        await addButton(page, layer, kind).click();
        await expect(nameInput(page, layer)).toBeFocused();
        await expect(nameInput(page, layer)).toHaveAccessibleName(`New ${kind.toLowerCase()} name`);
        await expect(treeItems(page, layer)).toHaveCount(0);
      });

      test(`+ ${kind} adds a ${kind.toLowerCase()} to the root folder on Enter`, async ({ page }) => {
        await addButton(page, layer, kind).click();
        await nameInput(page, layer).fill('Example');
        await nameInput(page, layer).press('Enter');

        const item = treeItem(page, layer, 'Example', kind);
        await expect(item).toBeVisible();
        // Root items are direct children of the tree, not of a folder's group
        await expect(tree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(1);
        await expect(nameInput(page, layer)).toHaveCount(0);
      });
    }

    test('after adding, focus returns to the button that started it', async ({ page }) => {
      const kind = LAYER_KINDS[layer][0];
      await addItem(page, layer, kind, 'Example');
      await expect(addButton(page, layer, kind)).toBeFocused();
      await expect(treeItem(page, layer, 'Example', kind)).not.toBeFocused();
    });

    test('surrounding whitespace is trimmed from the name', async ({ page }) => {
      const kind = LAYER_KINDS[layer][0];
      await addButton(page, layer, kind).click();
      await nameInput(page, layer).fill('  Padded  ');
      await nameInput(page, layer).press('Enter');
      await expect(treeItem(page, layer, 'Padded', kind)).toBeVisible();
    });

    test('an empty name is rejected with an error', async ({ page }) => {
      await addButton(page, layer, LAYER_KINDS[layer][0]).click();
      await nameInput(page, layer).fill('   ');
      await nameInput(page, layer).press('Enter');

      await expect(nameError(page, layer)).toHaveText('Enter a name.');
      await expect(nameInput(page, layer)).toHaveAttribute('aria-invalid', 'true');
      await expect(treeItems(page, layer)).toHaveCount(0);
    });

    test('a name already used in the folder is rejected, ignoring case and kind', async ({ page }) => {
      const [firstKind, secondKind] = LAYER_KINDS[layer];
      await addItem(page, layer, firstKind, 'Example');

      await addButton(page, layer, secondKind).click();
      await nameInput(page, layer).fill('example');
      await nameInput(page, layer).press('Enter');

      await expect(nameError(page, layer)).toHaveText('"example" already exists in this folder.');
      await expect(treeItems(page, layer)).toHaveCount(1);
    });

    test('the error is announced and linked to the input', async ({ page }) => {
      await addButton(page, layer, LAYER_KINDS[layer][0]).click();
      // Screen readers only announce what changes in a region that was there, and rendered, before the change
      await expect(nameError(page, layer)).toHaveAttribute('aria-live', 'polite');
      expect(await nameError(page, layer).evaluate((region) => getComputedStyle(region).display)).not.toBe('none');

      await nameInput(page, layer).press('Enter');
      await expect(nameError(page, layer)).toHaveText('Enter a name.');
      await expect(nameInput(page, layer)).toHaveAccessibleDescription('Enter a name.');
    });

    test('typing clears the error', async ({ page }) => {
      await addButton(page, layer, LAYER_KINDS[layer][0]).click();
      await nameInput(page, layer).press('Enter');
      await nameInput(page, layer).pressSequentially('E');

      await expect(nameError(page, layer)).toBeEmpty();
      await expect(nameInput(page, layer)).not.toHaveAttribute('aria-invalid');
    });

    test('Escape cancels and returns focus to the button', async ({ page }) => {
      const kind = LAYER_KINDS[layer][0];
      await addButton(page, layer, kind).click();
      await nameInput(page, layer).fill('Discarded');
      await nameInput(page, layer).press('Escape');

      await expect(nameInput(page, layer)).toHaveCount(0);
      await expect(treeItems(page, layer)).toHaveCount(0);
      await expect(addButton(page, layer, kind)).toBeFocused();
    });

    test('clicking elsewhere cancels', async ({ page }) => {
      await addButton(page, layer, LAYER_KINDS[layer][0]).click();
      await nameInput(page, layer).fill('Discarded');
      await navigationPanel(page).click({ position: { x: 100, y: 300 } });

      await expect(nameInput(page, layer)).toHaveCount(0);
      await expect(treeItems(page, layer)).toHaveCount(0);
    });

    test('clicking another + button switches the kind being added', async ({ page }) => {
      const [firstKind, secondKind] = LAYER_KINDS[layer];
      await addButton(page, layer, firstKind).click();
      await addButton(page, layer, secondKind).click();

      await expect(nameInput(page, layer)).toHaveCount(1);
      await expect(nameInput(page, layer)).toHaveAccessibleName(`New ${secondKind.toLowerCase()} name`);
    });

    test('folders come first, then items sorted by name', async ({ page }) => {
      const [firstKind, secondKind] = LAYER_KINDS[layer].filter((kind) => kind !== 'Folder') as [string, string];
      await addItem(page, layer, firstKind, 'Zeta');
      await addItem(page, layer, 'Folder', 'Omega');
      await addItem(page, layer, secondKind, 'Alpha');

      expect(await treeItemNames(page, layer)).toEqual([
        'Omega, Folder',
        `Alpha, ${secondKind}, unsaved`,
        `Zeta, ${firstKind}, unsaved`,
      ]);
    });

    test('names are sorted in natural order', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, kind, 'Item 10');
      await addItem(page, layer, kind, 'item 2');
      await addItem(page, layer, kind, 'Item 1');

      expect(await treeItemNames(page, layer)).toEqual([
        `Item 1, ${kind}, unsaved`,
        `item 2, ${kind}, unsaved`,
        `Item 10, ${kind}, unsaved`,
      ]);
    });

    test('an expanded empty folder shows "Empty"', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await expect(folder).not.toContainText('Empty');

      await row(folder).click();
      await expect(folderEntries(folder)).toHaveText(['Empty']);
    });

    test('"Empty" is indented further than its folder', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();

      const folderRow = (await folder.locator('.folder-tree--row').boundingBox())!;
      const empty = (await folderEntries(folder).first().boundingBox())!;
      expect(empty.x).toBeGreaterThan(folderRow.x);
    });

    test('"Empty" disappears once the folder has an item', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();

      await addItem(page, layer, kind, 'Inside');
      await expect(folder).not.toContainText('Empty');
    });

    test('clicking "Empty" does not collapse its folder', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();

      await folderEntries(folder).first().click();
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
    });

    test('a folder\'s children are a nested list, indented by its padding', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Box');
      await row(treeItem(page, layer, 'Box', 'Folder')).click();
      await addItem(page, layer, kind, 'Inside');

      const group = treeItem(page, layer, 'Box', 'Folder').locator(':scope > ul[role="group"]');
      await expect(group.getByRole('treeitem', { name: `Inside, ${kind}` })).toBeVisible();
      const paddingLeft = await group.evaluate((ul) => parseFloat(getComputedStyle(ul).paddingLeft));
      expect(paddingLeft).toBeGreaterThan(0);
    });

    test('indentation grows with each nesting level', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Outer');
      await row(treeItem(page, layer, 'Outer', 'Folder')).click();
      await addItem(page, layer, 'Folder', 'Middle');
      await row(treeItem(page, layer, 'Middle', 'Folder')).click();
      await addItem(page, layer, 'Folder', 'Inner');

      const x = async (name: string) =>
        (await treeItem(page, layer, name, 'Folder').locator(':scope > .folder-tree--row').boundingBox())!.x;
      const [outer, middle, inner] = [await x('Outer'), await x('Middle'), await x('Inner')];
      expect(middle - outer).toBeGreaterThan(0);
      expect(inner - middle).toBeCloseTo(middle - outer, 0);
    });

    test('with nothing focused, new entries go to the root folder', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      await addItem(page, layer, 'Folder', 'Crate');
      await expect(tree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(2);
    });

    test('a new folder\'s input is the first entry inside the focused folder', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();
      await addItem(page, layer, 'Folder', 'Existing folder');
      await addItem(page, layer, kind, 'Existing item');

      await addButton(page, layer, 'Folder').click();
      await expect(folderEntries(folder)).toHaveText(['', 'Existing folder', 'Existing item']);
      await expect(folderEntries(folder).first().getByRole('textbox')).toBeFocused();
    });

    test('any other new entry\'s input comes right after the existing folders', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();
      await addItem(page, layer, 'Folder', 'Existing folder');
      await addItem(page, layer, kind, 'Existing item');

      await addButton(page, layer, kind).click();
      await expect(folderEntries(folder)).toHaveText(['Existing folder', '', 'Existing item']);
      await expect(folderEntries(folder).nth(1).getByRole('textbox')).toBeFocused();
    });

    test('a non-folder input in the root also comes after the root folders', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Box');
      await addItem(page, layer, kind, 'Loose item');

      await addButton(page, layer, kind).click();
      await expect(tree(page, layer).locator(':scope > li')).toHaveText(['Box', '', 'Loose item']);
    });

    test('the new entry is inserted into the focused folder in sorted order', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();
      await addItem(page, layer, 'Folder', 'Charlie');
      await addItem(page, layer, 'Folder', 'Alpha');
      await addItem(page, layer, 'Folder', 'Bravo');

      await expect(folderEntries(folder)).toHaveText(['Alpha', 'Bravo', 'Charlie']);
      await expect(tree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(1);
    });

    test('a collapsed focused folder is expanded to show the input', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click(); // expands
      await row(folder).click(); // collapses, still focused
      await expect(folder).toHaveAttribute('aria-expanded', 'false');

      await addButton(page, layer, 'Folder').click();
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
      await expect(folderEntries(folder).first().getByRole('textbox')).toBeVisible();
    });

    test('with a non-folder item focused, new entries go to its folder', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();
      await addItem(page, layer, kind, 'Inside');
      await row(treeItem(page, layer, 'Inside', kind)).click();

      await addItem(page, layer, kind, 'Sibling');
      await expect(folderEntries(folder)).toHaveText(['Inside', 'Sibling']);
    });

    test('several entries in a row go into the same folder', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await row(folder).click();
      await addItem(page, layer, 'Folder', 'First');
      await addItem(page, layer, 'Folder', 'Second');

      await expect(folderEntries(folder)).toHaveText(['First', 'Second']);
    });

    test('clicking empty space in the tree makes new entries go to the root again', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      await row(treeItem(page, layer, 'Box', 'Folder')).click();

      const container = (await treeContainer(page, layer).boundingBox())!;
      await page.mouse.click(container.x + 50, container.y + container.height - 20);
      await addItem(page, layer, 'Folder', 'Crate');

      await expect(tree(page, layer).locator(':scope > [role="treeitem"]')).toHaveCount(2);
    });

    test('the same name can be used in different folders', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      await row(treeItem(page, layer, 'Box', 'Folder')).click();
      // Not addItem: its visibility check would match both folders named "Box"
      await addButton(page, layer, 'Folder').click();
      await nameInput(page, layer).fill('Box');
      await nameInput(page, layer).press('Enter');

      await expect(nameError(page, layer)).toHaveCount(0);
      await expect(tree(page, layer).getByRole('treeitem', { name: 'Box, Folder', exact: true })).toHaveCount(2);
    });

    test('clicking an item selects it', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, kind, 'First');
      await addItem(page, layer, kind, 'Second');

      await row(treeItem(page, layer, 'First', kind)).click();
      await expect(treeItem(page, layer, 'First', kind)).toHaveAttribute('aria-selected', 'true');
      await expect(treeItem(page, layer, 'Second', kind)).toHaveAttribute('aria-selected', 'false');
    });

    test('clicking a folder toggles it open and closed', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await expect(folder).toHaveAttribute('aria-expanded', 'false');

      await row(folder).click();
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
      await row(folder).click();
      await expect(folder).toHaveAttribute('aria-expanded', 'false');
    });

    test('only one item is reachable with Tab', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, kind, 'First');
      await addItem(page, layer, kind, 'Second');
      await expect(tree(page, layer).locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);
    });

    test('ArrowDown and ArrowUp move between items', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, kind, 'First');
      await addItem(page, layer, kind, 'Second');
      await treeItem(page, layer, 'First', kind).focus();

      await page.keyboard.press('ArrowDown');
      await expect(treeItem(page, layer, 'Second', kind)).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(treeItem(page, layer, 'First', kind)).toBeFocused();
    });

    test('Home and End move to the first and last item', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      // Items are sorted by name, so these display in this order
      await addItem(page, layer, kind, 'Alpha');
      await addItem(page, layer, kind, 'Beta');
      await addItem(page, layer, kind, 'Gamma');
      await treeItem(page, layer, 'Beta', kind).focus();

      await page.keyboard.press('End');
      await expect(treeItem(page, layer, 'Gamma', kind)).toBeFocused();
      await page.keyboard.press('Home');
      await expect(treeItem(page, layer, 'Alpha', kind)).toBeFocused();
    });

    test('ArrowRight opens a folder and ArrowLeft closes it', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await folder.focus();

      await page.keyboard.press('ArrowRight');
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
      await expect(folder).toBeFocused();

      await page.keyboard.press('ArrowLeft');
      await expect(folder).toHaveAttribute('aria-expanded', 'false');
    });

    test('Enter and Space select the focused item', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, kind, 'First');
      await addItem(page, layer, kind, 'Second');

      await treeItem(page, layer, 'First', kind).focus();
      await page.keyboard.press('Enter');
      await expect(treeItem(page, layer, 'First', kind)).toHaveAttribute('aria-selected', 'true');

      await page.keyboard.press('ArrowDown');
      await page.keyboard.press(' ');
      await expect(treeItem(page, layer, 'Second', kind)).toHaveAttribute('aria-selected', 'true');
    });

    test('visual: name input with an error', async ({ page }) => {
      await addButton(page, layer, LAYER_KINDS[layer][0]).click();
      await nameInput(page, layer).press('Enter');
      await page.mouse.move(0, 0); // no hover effects in the snapshot
      await expect(layerPanel(page, layer)).toHaveScreenshot(`${layer.toLowerCase()}-name-input-error.png`);
    });

    test('visual: nested folders, an expanded empty folder and an input inside a folder', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Outer');
      await addItem(page, layer, kind, 'Top-level item');
      await row(treeItem(page, layer, 'Outer', 'Folder')).click();
      await addItem(page, layer, 'Folder', 'Empty folder');
      await addItem(page, layer, kind, 'Nested item');
      await row(treeItem(page, layer, 'Empty folder', 'Folder')).click();
      await row(treeItem(page, layer, 'Outer', 'Folder')).click(); // collapses Outer
      await row(treeItem(page, layer, 'Outer', 'Folder')).click(); // expands it again
      await addButton(page, layer, kind).click();
      await page.mouse.move(0, 0); // no hover effects in the snapshot
      await expect(layerPanel(page, layer)).toHaveScreenshot(`${layer.toLowerCase()}-nested-tree.png`);
    });

    test('lines nested entries up with their parent folder', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, 'Folder', 'Outer');
      await row(treeItem(page, layer, 'Outer', 'Folder')).click();
      await addItem(page, layer, 'Folder', 'Inner');
      await addItem(page, layer, kind, 'Nested item');
      await row(treeItem(page, layer, 'Inner', 'Folder')).click(); // expands Inner, so its chevron points down

      const box = async (locator: Locator) => (await locator.boundingBox())!;
      const icon = (item: Locator) => row(item).locator('.folder-tree--icon');
      const outer = row(treeItem(page, layer, 'Outer', 'Folder'));
      const outerIcon = await box(icon(treeItem(page, layer, 'Outer', 'Folder')));
      const outerName = await box(outer.locator('.folder-tree--name'));
      const innerChevron = await box(row(treeItem(page, layer, 'Inner', 'Folder')).locator('.folder-tree--chevron'));

      // The open chevron's tip sits at its center, right below the center of the parent folder's icon
      expect(innerChevron.x + innerChevron.width / 2).toBeCloseTo(outerIcon.x + outerIcon.width / 2, 0);
      // Every child's icon starts where the parent folder's name starts
      for (const child of [treeItem(page, layer, 'Inner', 'Folder'), treeItem(page, layer, 'Nested item', kind)]) {
        expect((await box(icon(child))).x).toBeCloseTo(outerName.x, 0);
      }
    });

    test('visual: tree with one item of each kind', async ({ page }) => {
      for (const kind of LAYER_KINDS[layer]) {
        await addItem(page, layer, kind, `My ${kind.toLowerCase()}`);
      }
      await page.mouse.move(0, 0); // no hover effects in the snapshot
      await expect(layerPanel(page, layer)).toHaveScreenshot(`${layer.toLowerCase()}-tree.png`);
    });
  });
}

test('a folder reached with the Tab key is where new entries go', async ({ page }) => {
  await addItem(page, 'Schema', 'Folder', 'Box'); // leaves the focus on "+ Folder", the last button before the tree
  await page.keyboard.press('Tab');
  await expect(treeItem(page, 'Schema', 'Box', 'Folder')).toBeFocused();

  await addItem(page, 'Schema', 'Composite', 'Inside');
  await expect(treeItem(page, 'Schema', 'Box', 'Folder').getByRole('treeitem', { name: /^Inside,/ })).toBeVisible();
});

test('clicking an entry while a name is being typed opens that entry', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Alpha');
  await addItem(page, 'Schema', 'Enumeration', 'Beta'); // Beta's tab is the selected one
  await addButton(page, 'Schema', 'Composite').click(); // the name input is right above Alpha

  await row(treeItem(page, 'Schema', 'Alpha', 'Composite')).click();
  await expect(nameInput(page, 'Schema')).toHaveCount(0);
  await expect(treeItem(page, 'Schema', 'Alpha', 'Composite')).toHaveAttribute('aria-selected', 'true');
  await expect(treeItem(page, 'Schema', 'Alpha', 'Composite')).toBeFocused();
});

test('the two layers have separate trees', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await selectLayer(page, 'Data');
  await expect(treeContainer(page, 'Data')).toHaveText(EMPTY_MESSAGES.Data);
});
