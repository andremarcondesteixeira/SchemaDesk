import { expect, Page } from '@playwright/test';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

export const APP_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

export const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export type Layer = 'schema' | 'data';

/** Opens the app and returns a live list of uncaught page errors. */
export async function openApp(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('dialog', (d) => d.accept()); // confirm() prompts are accepted by default
  await page.goto(APP_URL);
  await expect(page.getByTestId('app')).toBeVisible();
  return errors;
}

export async function selectLayer(page: Page, layer: Layer) {
  await page.getByTestId(`layer-tab-${layer}`).click();
}

export function treeItem(page: Page, name: string) {
  return page.getByTestId('tree-item').filter({ has: page.locator('.name', { hasText: new RegExp(`^${escape(name)}$`) }) });
}

export function activeDoc(page: Page) {
  return page.getByTestId('doc');
}

/** Selects a folder (by clicking it) so new items go into it; null selects the layer root. */
export async function selectTarget(page: Page, layer: Layer, folder: string | null) {
  await selectLayer(page, layer);
  if (folder === null) {
    const reset = page.getByTestId('target-reset');
    if (await reset.isVisible()) await reset.click();
  } else {
    await treeItem(page, folder).click();
  }
}

/** Creates an item through the toolbar + dialog. `fill` can set kind-specific dialog fields. */
export async function create(page: Page, kind: string, name: string, fill?: (dialog: ReturnType<Page['getByTestId']>) => Promise<void>) {
  await page.getByTestId(`new-${kind}`).click();
  const dialog = page.getByTestId('create-dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByTestId('create-name').fill(name);
  if (fill) await fill(dialog);
  await dialog.getByTestId('create-ok').click();
  await expect(dialog).toBeHidden();
  await expect(activeDoc(page).getByTestId('doc-crumbs').locator('.crumb').last()).toHaveText(name);
}

export async function docId(page: Page) {
  return (await activeDoc(page).getByTestId('doc-id').textContent())!.trim();
}

export async function edit(page: Page) {
  await activeDoc(page).getByTestId('btn-edit').click();
  await expect(activeDoc(page)).toHaveAttribute('data-mode', 'edit');
}

export async function save(page: Page) {
  await activeDoc(page).getByTestId('btn-save').click();
  await expect(activeDoc(page)).toHaveAttribute('data-mode', 'read');
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
