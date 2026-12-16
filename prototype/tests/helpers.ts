import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect };

// Relative to baseURL: the page is served by the Vite dev server (see playwright.config.ts)
export const APP_URL = '/prototype.html';

/**
 * Every test starts with the prototype open, the web font loaded (so screenshots are stable),
 * and fails if the page threw an uncaught error or logged one (e.g. a module that failed to load).
 */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
      await page.goto(APP_URL);
      await page.evaluate(() => document.fonts.ready);
      await use(errors);
      expect(errors, 'uncaught page errors').toEqual([]);
    },
    { auto: true },
  ],
});

export type Layer = 'Schema' | 'Data';

/** The item kinds each layer's toolbar offers, in toolbar order. */
export const LAYER_KINDS: Record<Layer, readonly [string, string, string]> = {
  Schema: ['Enumeration', 'Composite', 'Folder'],
  Data: ['Folder', 'Collection', 'Chart'],
};

export const EMPTY_MESSAGES: Record<Layer, string> = {
  Schema: 'No schema items yet.',
  Data: 'No data items yet.',
};

export const navigationPanel = (page: Page) => page.locator('.tab-panel_navigation');
export const mainPanel = (page: Page) => page.locator('.tab-panel_main');
export const resizeHandle = (page: Page) => page.getByRole('separator', { name: 'Resize panels' });

// exact: an entry's tab in the main panel may have "Schema" or "Data" in its name
export const layerTab = (page: Page, layer: Layer) => page.getByRole('tab', { name: layer, exact: true });
// includeHidden: the unselected panel must still be found, so tests can assert that it is hidden
export const layerPanel = (page: Page, layer: Layer) =>
  page.getByRole('tabpanel', { name: layer, exact: true, includeHidden: true });

export async function selectLayer(page: Page, layer: Layer) {
  await layerTab(page, layer).click();
}

export const addButton = (page: Page, layer: Layer, kind: string) =>
  layerPanel(page, layer).getByRole('button', { name: `+ ${kind}` });

export const tree = (page: Page, layer: Layer) => page.getByRole('tree', { name: layer });
export const treeContainer = (page: Page, layer: Layer) => page.locator(`#${layer}-Tree`);
export const treeItems = (page: Page, layer: Layer) => tree(page, layer).getByRole('treeitem');
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** An item's accessible name: "Order, Composite", plus ", unsaved" for an entry that isn't saved yet. */
export const itemName = (name: string, kind: string) => new RegExp(`^${escapeRegExp(`${name}, ${kind}`)}(, unsaved)?$`);

export const treeItem = (page: Page, layer: Layer, name: string, kind: string) =>
  tree(page, layer).getByRole('treeitem', { name: itemName(name, kind) });

/** An item's own row; clicking the <li> itself could hit a child of an expanded folder. */
export const row = (item: Locator) => item.locator(':scope > .folder-tree--row');

// The main panel: one tab per open entry
export const entryTabs = (page: Page) => mainPanel(page).getByRole('tab');
export const entryTab = (page: Page, name: string, kind: string) =>
  mainPanel(page).getByRole('tab', { name: itemName(name, kind) });

export const nameInput = (page: Page, layer: Layer) => treeContainer(page, layer).getByRole('textbox');
export const nameError = (page: Page, layer: Layer) => treeContainer(page, layer).locator('.folder-tree--error');

/** Adds an item to the root folder of a layer, the way a user would. */
export async function addItem(page: Page, layer: Layer, kind: string, name: string) {
  await selectLayer(page, layer);
  await addButton(page, layer, kind).click();
  await nameInput(page, layer).fill(name);
  await nameInput(page, layer).press('Enter');
  await expect(treeItem(page, layer, name, kind)).toBeVisible();
}

/** Accessible names of the tree items, in display order. */
export async function treeItemNames(page: Page, layer: Layer) {
  return treeItems(page, layer).evaluateAll((items) => items.map((item) => item.getAttribute('aria-label')));
}

export async function width(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Element is not visible');
  return box.width;
}

/** Drags the resize handle horizontally by `deltaX` pixels, starting from its center. */
export async function dragResizeHandle(page: Page, deltaX: number) {
  const box = await resizeHandle(page).boundingBox();
  if (!box) throw new Error('Resize handle is not visible');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + deltaX, y, { steps: 5 });
  await page.mouse.up();
}
