import { test, expect } from '@playwright/test';
import { openApp } from './helpers';

test.beforeEach(async ({ page }) => {
  await openApp(page);
});

test('left panel has the Schema and Data tabs, in that order', async ({ page }) => {
  const tabs = page.getByTestId('left-panel').getByRole('tab');
  await expect(tabs).toHaveText(['Schema', 'Data']);
});

test('Schema tab is active on load and Data can be selected', async ({ page }) => {
  const schema = page.getByTestId('layer-tab-schema');
  const data = page.getByTestId('layer-tab-data');
  await expect(schema).toHaveAttribute('aria-selected', 'true');
  await expect(data).toHaveAttribute('aria-selected', 'false');

  await data.click();
  await expect(data).toHaveAttribute('aria-selected', 'true');
  await expect(schema).toHaveAttribute('aria-selected', 'false');
});

test('right panel starts with no tabs and an empty state', async ({ page }) => {
  await expect(page.getByTestId('doc-tabs').getByRole('tab')).toHaveCount(0);
  await expect(page.getByTestId('doc-empty')).toBeVisible();
});

test('each layer tab shows its own empty tree', async ({ page }) => {
  await expect(page.getByTestId('tree-empty')).toHaveText('No schema entries yet.');
  await page.getByTestId('layer-tab-data').click();
  await expect(page.getByTestId('tree-empty')).toHaveText('No collections or charts yet.');
});

test('the two panels sit side by side', async ({ page }) => {
  const left = await page.getByTestId('left-panel').boundingBox();
  const right = await page.getByTestId('right-panel').boundingBox();
  expect(left && right).toBeTruthy();
  expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x);
});
