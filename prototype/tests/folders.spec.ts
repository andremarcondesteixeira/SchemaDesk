import { test, expect } from '@playwright/test';
import {
  openApp, selectLayer, selectTarget, treeItem, activeDoc, create, docId, edit, save, UUID_V7,
} from './helpers';

test.describe('folders, IDs and read/edit tabs', () => {
  let errors: string[];
  test.beforeEach(async ({ page }) => { errors = await openApp(page); });
  test.afterEach(() => { expect(errors).toEqual([]); });

  test('creating a folder opens it in a tab, in read mode, with a UUIDv7', async ({ page }) => {
    await create(page, 'folder', 'A');
    await expect(treeItem(page, 'A')).toBeVisible();
    await expect(page.getByTestId('doc-tab')).toHaveCount(1);
    await expect(activeDoc(page)).toHaveAttribute('data-mode', 'read');
    await expect(activeDoc(page).getByTestId('doc-mode')).toHaveText('Read mode');
    expect(await docId(page)).toMatch(UUID_V7);
  });

  test('nested folders give a fully qualified path shown as boxes', async ({ page }) => {
    await create(page, 'folder', 'A');
    await selectTarget(page, 'schema', 'A');
    await create(page, 'folder', 'B');
    await selectTarget(page, 'schema', 'B');
    await create(page, 'folder', 'C');
    await expect(activeDoc(page).getByTestId('doc-crumbs').locator('.crumb')).toHaveText(['Schema', 'A', 'B', 'C']);
    await expect(page.getByTestId('target-crumbs').locator('.crumb')).toHaveText(['Schema', 'A', 'B']);
  });

  test('every item gets a different ID', async ({ page }) => {
    const ids = new Set<string>();
    for (const name of ['One', 'Two', 'Three']) {
      await create(page, 'folder', name);
      ids.add(await docId(page));
    }
    expect(ids.size).toBe(3);
  });

  test('sibling names must be unique', async ({ page }) => {
    await create(page, 'folder', 'A');
    await page.getByTestId('new-folder').click();
    const dialog = page.getByTestId('create-dialog');
    await dialog.getByTestId('create-name').fill('a');
    await dialog.getByTestId('create-ok').click();
    await expect(dialog.getByTestId('create-error')).toContainText('already exists');
    await dialog.getByTestId('create-cancel').click();
    await expect(dialog).toBeHidden();
  });

  test('Schema and Data layers have separate trees', async ({ page }) => {
    await create(page, 'folder', 'SchemaOnly');
    await selectLayer(page, 'data');
    await expect(treeItem(page, 'SchemaOnly')).toHaveCount(0);
    await create(page, 'folder', 'DataOnly');
    await expect(activeDoc(page).getByTestId('doc-crumbs').locator('.crumb')).toHaveText(['Data', 'DataOnly']);
  });

  test('changes apply only on Save; Discard Changes throws them away', async ({ page }) => {
    await create(page, 'folder', 'Original');
    const id = await docId(page);

    await edit(page);
    await expect(activeDoc(page).getByTestId('btn-save')).toBeVisible();
    await expect(activeDoc(page).getByTestId('btn-discard')).toHaveText('Discard Changes');
    await activeDoc(page).getByTestId('field-name').fill('Renamed');
    await expect(treeItem(page, 'Original')).toBeVisible(); // not applied yet
    await activeDoc(page).getByTestId('btn-discard').click();
    await expect(activeDoc(page)).toHaveAttribute('data-mode', 'read');
    await expect(treeItem(page, 'Original')).toBeVisible();

    await edit(page);
    await activeDoc(page).getByTestId('field-name').fill('Renamed');
    await save(page);
    await expect(treeItem(page, 'Renamed')).toBeVisible();
    await expect(treeItem(page, 'Original')).toHaveCount(0);
    expect(await docId(page)).toBe(id); // renaming keeps the ID
  });

  test('moving a folder keeps its ID and changes its path', async ({ page }) => {
    await create(page, 'folder', 'Target');
    await selectTarget(page, 'schema', null);
    await create(page, 'folder', 'Mover');
    const id = await docId(page);
    await edit(page);
    await activeDoc(page).getByTestId('field-folder').selectOption({ label: 'Schema / Target' });
    await save(page);
    await expect(activeDoc(page).getByTestId('doc-crumbs').locator('.crumb')).toHaveText(['Schema', 'Target', 'Mover']);
    expect(await docId(page)).toBe(id);
  });

  test('a folder cannot be moved into its own subfolder', async ({ page }) => {
    await create(page, 'folder', 'Parent');
    await selectTarget(page, 'schema', 'Parent');
    await create(page, 'folder', 'Child');
    await treeItem(page, 'Parent').click();
    await edit(page);
    await expect(activeDoc(page).getByTestId('field-folder').locator('option')).toHaveText(['Schema']);
  });

  test('clicking an open item focuses its existing tab', async ({ page }) => {
    await create(page, 'folder', 'A');
    await selectTarget(page, 'schema', null);
    await create(page, 'folder', 'B');
    await treeItem(page, 'A').click();
    await expect(page.getByTestId('doc-tab')).toHaveCount(2);
    await expect(activeDoc(page).getByTestId('doc-crumbs').locator('.crumb').last()).toHaveText('A');
  });

  test('tabs always reopen in read mode', async ({ page }) => {
    await create(page, 'folder', 'A');
    await edit(page);
    await page.getByTestId('doc-tab-close').click(); // confirm() is accepted
    await expect(page.getByTestId('doc-tab')).toHaveCount(0);
    await treeItem(page, 'A').click();
    await expect(activeDoc(page)).toHaveAttribute('data-mode', 'read');
  });

  test('only empty folders can be deleted', async ({ page }) => {
    await create(page, 'folder', 'Parent');
    await selectTarget(page, 'schema', 'Parent');
    await create(page, 'folder', 'Child');
    await treeItem(page, 'Parent').click();
    await activeDoc(page).getByTestId('btn-delete').click();
    await expect(activeDoc(page).getByTestId('doc-error')).toContainText('empty');

    await treeItem(page, 'Child').click();
    await activeDoc(page).getByTestId('btn-delete').click();
    await expect(treeItem(page, 'Child')).toHaveCount(0);
    await treeItem(page, 'Parent').click();
    await activeDoc(page).getByTestId('btn-delete').click();
    await expect(treeItem(page, 'Parent')).toHaveCount(0);
    await expect(page.getByTestId('doc-tab')).toHaveCount(0);
  });
});
