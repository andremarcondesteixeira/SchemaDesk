import { test, expect } from '@playwright/test';
import { openApp } from './helpers';

test('app loads without script errors', async ({ page }) => {
  const errors = await openApp(page);
  await expect(page).toHaveTitle('SchemaDesk');
  expect(errors).toEqual([]);
});
