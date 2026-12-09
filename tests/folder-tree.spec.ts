import {
  addButton,
  addItem,
  EMPTY_MESSAGES,
  expect,
  Layer,
  LAYER_KINDS,
  layerPanel,
  nameError,
  nameInput,
  navigationPanel,
  selectLayer,
  test,
  tree,
  treeContainer,
  treeItem,
  treeItemNames,
  treeItems,
} from './helpers';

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

    test('the new item is selected and focused', async ({ page }) => {
      const kind = LAYER_KINDS[layer][0];
      await addItem(page, layer, kind, 'Example');
      const item = treeItem(page, layer, 'Example', kind);
      await expect(item).toHaveAttribute('aria-selected', 'true');
      await expect(item).toBeFocused();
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
      await nameInput(page, layer).press('Enter');
      await expect(nameError(page, layer)).toHaveAttribute('aria-live', 'polite');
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
      const otherKinds = LAYER_KINDS[layer].filter((kind) => kind !== 'Folder');
      await addItem(page, layer, otherKinds[0], 'Zeta');
      await addItem(page, layer, 'Folder', 'Omega');
      await addItem(page, layer, otherKinds[1], 'Alpha');

      expect(await treeItemNames(page, layer)).toEqual([
        'Omega, Folder',
        `Alpha, ${otherKinds[1]}`,
        `Zeta, ${otherKinds[0]}`,
      ]);
    });

    test('clicking an item selects it', async ({ page }) => {
      const kind = LAYER_KINDS[layer].find((k) => k !== 'Folder')!;
      await addItem(page, layer, kind, 'First');
      await addItem(page, layer, kind, 'Second');

      await treeItem(page, layer, 'First', kind).click();
      await expect(treeItem(page, layer, 'First', kind)).toHaveAttribute('aria-selected', 'true');
      await expect(treeItem(page, layer, 'Second', kind)).toHaveAttribute('aria-selected', 'false');
    });

    test('clicking a folder toggles it open and closed', async ({ page }) => {
      await addItem(page, layer, 'Folder', 'Box');
      const folder = treeItem(page, layer, 'Box', 'Folder');
      await expect(folder).toHaveAttribute('aria-expanded', 'false');

      await folder.click();
      await expect(folder).toHaveAttribute('aria-expanded', 'true');
      await folder.click();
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

    test('visual: tree with one item of each kind', async ({ page }) => {
      for (const kind of LAYER_KINDS[layer]) {
        await addItem(page, layer, kind, `My ${kind.toLowerCase()}`);
      }
      await page.mouse.move(0, 0); // no hover effects in the snapshot
      await expect(layerPanel(page, layer)).toHaveScreenshot(`${layer.toLowerCase()}-tree.png`);
    });
  });
}

test('the two layers have separate trees', async ({ page }) => {
  await addItem(page, 'Schema', 'Composite', 'Order');
  await selectLayer(page, 'Data');
  await expect(treeContainer(page, 'Data')).toHaveText(EMPTY_MESSAGES.Data);
});

test('a tree refuses item kinds outside its layer', async ({ page }) => {
  // Exercises the component directly, since the UI never offers a foreign kind
  const message = await page.evaluate(() => {
    const element = document.createElement('div');
    element.id = 'Test-Tree';
    document.body.append(element);
    // FolderTree is a top-level class in the prototype's script. Class declarations
    // aren't properties of window, so read it with an indirect (global) eval.
    const FolderTree = (0, eval)('FolderTree');
    const tree = new FolderTree(element, {
      label: 'Data',
      kinds: ['folder', 'collection', 'chart'],
      emptyMessage: '',
    });
    try {
      tree.startCreating('composite');
      return 'no error';
    } catch (error) {
      return (error as Error).message;
    } finally {
      element.remove();
    }
  });
  expect(message).toBe('The Data tree cannot contain items of kind "composite".');
});
