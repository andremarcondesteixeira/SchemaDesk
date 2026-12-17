/**
 * What the end-to-end tests share: the `test` function they all use, functions that find the parts
 * of the page, and a few things a user does that many tests need (adding a tree item, dragging the handle).
 *
 * These tests drive the real page in a real browser (Chromium, through Playwright). They find elements
 * the way a user or a screen reader does, by role and by accessible name, so that they do not depend on
 * how the page is built. A CSS class is used only where the page offers nothing else.
 *
 * Nothing here imports from src/: the tests check the page from the outside. The few facts about the
 * application that the tests need (which kinds each layer has, the messages) are written again below.
 */
import { test as baseTest, expect, type Locator, type Page } from '@playwright/test';

export { expect };

/** The page under test. Relative to `baseURL`: the page is served by the Vite dev server (see playwright.config.ts). */
export const APPLICATION_URL = '/prototype.html';

/**
 * The `test` function that every spec file uses instead of Playwright's own.
 *
 * It adds something that happens around every test, without the test asking for it:
 *   - before the test: the prototype is opened, and its web font has finished loading (the screenshots
 *     would differ if they were taken while a fallback font is still shown);
 *   - after the test: the test fails if the page threw an error that nothing caught, or logged an error
 *     to the console (a script that failed to load, for example). A test could otherwise pass on a page
 *     that is partly broken.
 */
export const test = baseTest.extend<{ errorsOnPage: string[] }>({
  errorsOnPage: [
    async ({ page }, use) => {
      const errorsOnPage: string[] = [];
      page.on('pageerror', (error) => errorsOnPage.push(error.message));
      page.on('console', (message) => message.type() === 'error' && errorsOnPage.push(message.text()));

      await page.goto(APPLICATION_URL);
      await page.evaluate(() => document.fonts.ready);

      await use(errorsOnPage); // the test itself runs here

      expect(errorsOnPage, 'errors on the page that nothing caught').toEqual([]);
    },
    { auto: true }, // for every test, even though no test names it
  ],
});

// ---------------------------------------------------------------------------------------------------------------------
// Facts about the application
// ---------------------------------------------------------------------------------------------------------------------

export type Layer = 'Schema' | 'Data';

/** The labels of the kinds of tree item that each layer's "+" buttons offer, in the order of the buttons. */
export const TREE_ITEM_KIND_LABELS_BY_LAYER: Record<Layer, readonly [string, string, string]> = {
  Schema: ['Enumeration', 'Composite', 'Folder'],
  Data: ['Folder', 'Collection', 'Chart'],
};

/** The message that each layer shows in place of its tree while it has no tree item. */
export const EMPTY_TREE_MESSAGE_BY_LAYER: Record<Layer, string> = {
  Schema: 'No schema items yet.',
  Data: 'No data items yet.',
};

// ---------------------------------------------------------------------------------------------------------------------
// The two panels and the handle between them
// ---------------------------------------------------------------------------------------------------------------------

export const navigationPanel = (page: Page) => page.locator('.tab-panel_navigation');
export const mainPanel = (page: Page) => page.locator('.tab-panel_main');
export const resizeHandle = (page: Page) => page.getByRole('separator', { name: 'Resize panels' });

// ---------------------------------------------------------------------------------------------------------------------
// The navigation panel: layer tabs, "+" buttons, trees
// ---------------------------------------------------------------------------------------------------------------------

/** The tab of a layer. `exact`, because an entry's tab in the main panel may have "Schema" or "Data" in its name. */
export const layerTab = (page: Page, layer: Layer) => page.getByRole('tab', { name: layer, exact: true });

/**
 * The panel that a layer's tab shows. `includeHidden`, because the panel of the layer that is not selected
 * must still be found: some tests check precisely that it is hidden.
 */
export const layerTabPanel = (page: Page, layer: Layer) =>
  page.getByRole('tabpanel', { name: layer, exact: true, includeHidden: true });

export async function selectLayer(page: Page, layer: Layer) {
  await layerTab(page, layer).click();
}

/** One of a layer's "+" buttons, by the label of its kind: "+ Composite". */
export const addTreeItemButton = (page: Page, layer: Layer, kindLabel: string) =>
  layerTabPanel(page, layer).getByRole('button', { name: `+ ${kindLabel}` });

/** The tree of a layer: the element with the role "tree". It only exists while the layer has something to show. */
export const layerTree = (page: Page, layer: Layer) => page.getByRole('tree', { name: layer });

/**
 * The element around a layer's tree. Unlike `layerTree`, it is always there, and it also covers the empty
 * space below the tree items, the "no items yet" message, and the messages about names.
 */
export const folderTreeElement = (page: Page, layer: Layer) => page.locator(`#${layer}-Tree`);

/** Every tree item of a layer's tree that is in the page, at any depth. */
export const treeItems = (page: Page, layer: Layer) => layerTree(page, layer).getByRole('treeitem');

const escapeForRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A pattern that matches the accessible name of a tree item, whether it is unsaved or not:
 * "Order, Composite" and "Order, Composite, unsaved".
 */
export const accessibleTreeItemNamePattern = (name: string, kindLabel: string) =>
  new RegExp(`^${escapeForRegExp(`${name}, ${kindLabel}`)}(, unsaved)?$`);

/** The tree item of a layer's tree with this name and kind. */
export const treeItem = (page: Page, layer: Layer, name: string, kindLabel: string) =>
  layerTree(page, layer).getByRole('treeitem', { name: accessibleTreeItemNamePattern(name, kindLabel) });

/**
 * The row of a tree item: the line with its icon and its name.
 * Tests click and drag the row, not the tree item: the item's element also contains everything inside an open
 * folder, so a click "on the tree item" could land on one of the items it contains.
 */
export const rowOfTreeItem = (treeItemLocator: Locator) => treeItemLocator.locator(':scope > .folder-tree--row');

/** The input where the name of a new tree item is typed. */
export const newTreeItemNameInput = (page: Page, layer: Layer) => folderTreeElement(page, layer).getByRole('textbox');

/** The message under the name input that says what is wrong with the name. */
export const newTreeItemNameError = (page: Page, layer: Layer) =>
  folderTreeElement(page, layer).locator('.folder-tree--error-message');

/**
 * Adds a tree item to a layer the way a user does: the layer's tab, the "+" button, the name, Enter.
 * The tree item goes where the tree's current item says: directly in the root folder in a test that focused nothing.
 */
export async function addTreeItem(page: Page, layer: Layer, kindLabel: string, name: string) {
  await selectLayer(page, layer);
  await addTreeItemButton(page, layer, kindLabel).click();
  await newTreeItemNameInput(page, layer).fill(name);
  await newTreeItemNameInput(page, layer).press('Enter');
  await expect(treeItem(page, layer, name, kindLabel)).toBeVisible();
}

/** The accessible names of the tree items of a layer's tree, from top to bottom. */
export async function getAccessibleNamesOfTreeItems(page: Page, layer: Layer) {
  return treeItems(page, layer).evaluateAll((treeItemElements) =>
    treeItemElements.map((treeItemElement) => treeItemElement.getAttribute('aria-label')));
}

// ---------------------------------------------------------------------------------------------------------------------
// The main panel: one tab per open entry
// ---------------------------------------------------------------------------------------------------------------------

export const entryTabs = (page: Page) => mainPanel(page).getByRole('tab');

/** The tab of the open entry with this name and kind. */
export const entryTab = (page: Page, name: string, kindLabel: string) =>
  mainPanel(page).getByRole('tab', { name: accessibleTreeItemNamePattern(name, kindLabel) });

// ---------------------------------------------------------------------------------------------------------------------
// Sizes, and the resize handle
// ---------------------------------------------------------------------------------------------------------------------

/** The width of an element on screen, in pixels. */
export async function getWidthOf(locator: Locator) {
  const boundingBox = await locator.boundingBox();
  if (!boundingBox) throw new Error('Element is not visible');
  return boundingBox.width;
}

/**
 * Drags the resize handle with the mouse, from its center, and lets go.
 *
 * @param distanceInPixels how far to drag: to the right when positive, to the left when negative.
 */
export async function dragResizeHandleBy(page: Page, distanceInPixels: number) {
  const boundingBox = await resizeHandle(page).boundingBox();
  if (!boundingBox) throw new Error('Resize handle is not visible');
  const centerX = boundingBox.x + boundingBox.width / 2;
  const centerY = boundingBox.y + boundingBox.height / 2;

  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  // In several steps: a real drag is made of many small moves, and the page follows each one
  await page.mouse.move(centerX + distanceInPixels, centerY, { steps: 5 });
  await page.mouse.up();
}
