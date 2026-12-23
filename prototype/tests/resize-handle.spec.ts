/**
 * The handle between the two panels, in a real browser: dragging it, the arrow keys, the limits it keeps
 * the panels within, and what it reports to assistive technology (the ARIA "window splitter" pattern).
 */
import {
  dragResizeHandleBy, expect, getBoundingBoxOf, getWidthOf, mainPanel, navigationPanel, resizeHandle, selectLayer,
  test,
} from './application-page';

// The same two numbers as in src/state/updates/panel-resize-updates.ts. They are written again here,
// and not imported, because these tests look at the page from the outside (see tests/README.md).
const MINIMUM_PANEL_WIDTH_IN_PIXELS = 160;
const KEY_STEP_IN_PIXELS = 16;

test('hovering the handle shows a resize cursor', async ({ page }) => {
  await resizeHandle(page).hover();
  const cursor = await resizeHandle(page).evaluate((handle) => getComputedStyle(handle).cursor);
  expect(cursor).toBe('col-resize');
});

test('the handle shows 2 columns of 3 rows of dots', async ({ page }) => {
  const dots = resizeHandle(page).locator('svg circle');
  await expect(dots).toHaveCount(6);

  const centers = await dots.evaluateAll((circles) =>
    circles.map((circle) => [circle.getAttribute('cx'), circle.getAttribute('cy')]));
  expect(new Set(centers.map(([cx]) => cx)).size).toBe(2);
  expect(new Set(centers.map(([, cy]) => cy)).size).toBe(3);
});

test('dragging the handle right widens the navigation panel', async ({ page }) => {
  const initialWidth = await getWidthOf(navigationPanel(page));
  await dragResizeHandleBy(page, 100);
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(initialWidth + 100, 0);
});

test('dragging the handle left narrows the navigation panel', async ({ page }) => {
  const initialWidth = await getWidthOf(navigationPanel(page));
  await dragResizeHandleBy(page, -100);
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(initialWidth - 100, 0);
});

test('the handle can be grabbed slightly outside its visible dots', async ({ page }) => {
  const initialWidth = await getWidthOf(navigationPanel(page));
  const boundingBox = await getBoundingBoxOf(resizeHandle(page));
  const centerY = boundingBox.y + boundingBox.height / 2;

  await page.mouse.move(boundingBox.x - 3, centerY);
  await page.mouse.down();
  await page.mouse.move(boundingBox.x - 3 + 50, centerY, { steps: 5 });
  await page.mouse.up();

  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(initialWidth + 50, 0);
});

test('the main panel shrinks by as much as the navigation panel grows', async ({ page }) => {
  const initialMainWidth = await getWidthOf(mainPanel(page));
  await dragResizeHandleBy(page, 100);
  expect(await getWidthOf(mainPanel(page))).toBeCloseTo(initialMainWidth - 100, 0);
});

test('dragging cannot make either panel narrower than the minimum', async ({ page }) => {
  await dragResizeHandleBy(page, -2000);
  expect(await getWidthOf(navigationPanel(page))).toBe(MINIMUM_PANEL_WIDTH_IN_PIXELS);

  await dragResizeHandleBy(page, 4000);
  expect(await getWidthOf(mainPanel(page))).toBe(MINIMUM_PANEL_WIDTH_IN_PIXELS);
});

test('the resized width is kept when switching layers', async ({ page }) => {
  await dragResizeHandleBy(page, 100);
  const resizedWidth = await getWidthOf(navigationPanel(page));

  await selectLayer(page, 'Data');
  expect(await getWidthOf(navigationPanel(page))).toBe(resizedWidth);
});

test('ArrowRight and ArrowLeft resize by one step', async ({ page }) => {
  const initialWidth = await getWidthOf(navigationPanel(page));
  await resizeHandle(page).focus();

  await page.keyboard.press('ArrowRight');
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(initialWidth + KEY_STEP_IN_PIXELS, 0);

  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(initialWidth - KEY_STEP_IN_PIXELS, 0);
});

test('Home and End resize to the minimum and maximum', async ({ page }) => {
  await resizeHandle(page).focus();

  await page.keyboard.press('Home');
  expect(await getWidthOf(navigationPanel(page))).toBe(MINIMUM_PANEL_WIDTH_IN_PIXELS);

  await page.keyboard.press('End');
  expect(await getWidthOf(mainPanel(page))).toBe(MINIMUM_PANEL_WIDTH_IN_PIXELS);
});

test('the handle reports the navigation panel share to assistive technology', async ({ page }) => {
  const handle = resizeHandle(page);
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  await expect(handle).toHaveAttribute('aria-controls', 'Navigation-Panel');

  const before = Number(await handle.getAttribute('aria-valuenow'));
  await dragResizeHandleBy(page, 100);
  const after = Number(await handle.getAttribute('aria-valuenow'));
  expect(after).toBeGreaterThan(before);
});

test('the handle says the least and the most it can be set to, in percent of the width', async ({ page }) => {
  const handle = resizeHandle(page);
  const available = (await getWidthOf(navigationPanel(page))) + (await getWidthOf(mainPanel(page)));
  const least = String(Math.round((MINIMUM_PANEL_WIDTH_IN_PIXELS / available) * 100));
  const most = String(Math.round(((available - MINIMUM_PANEL_WIDTH_IN_PIXELS) / available) * 100));
  await expect(handle).toHaveAttribute('aria-valuemin', least);
  await expect(handle).toHaveAttribute('aria-valuemax', most);

  await handle.focus();
  await page.keyboard.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', least);
  await page.keyboard.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', most);
});

test('only the main mouse button drags the handle', async ({ page }) => {
  const initialWidth = await getWidthOf(navigationPanel(page));
  const boundingBox = await getBoundingBoxOf(resizeHandle(page));
  const centerY = boundingBox.y + boundingBox.height / 2;

  await page.mouse.move(boundingBox.x + boundingBox.width / 2, centerY);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(boundingBox.x + 100, centerY, { steps: 5 });
  await page.mouse.up({ button: 'right' });

  expect(await getWidthOf(navigationPanel(page))).toBe(initialWidth);
});

test('the default width follows the font size, until the user sets a width', async ({ page }) => {
  await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(24 * 20, 0); // still 24rem
});

test('a narrower window takes room from the navigation panel, and leaves both panels their minimum', async ({ page }) => {
  await resizeHandle(page).focus();
  await page.keyboard.press('End'); // the main panel is at its minimum
  const wideNavigation = await getWidthOf(navigationPanel(page));

  await page.setViewportSize({ width: 700, height: 700 });
  expect(await getWidthOf(mainPanel(page))).toBe(MINIMUM_PANEL_WIDTH_IN_PIXELS);
  expect(await getWidthOf(navigationPanel(page))).toBeCloseTo(wideNavigation - 500, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1200, height: 700 });
  expect(await getWidthOf(navigationPanel(page))).toBe(wideNavigation); // the width the user asked for is back
});

test('the handle works from the width the panel has now, however it got it', async ({ page }) => {
  // A bigger text makes the navigation panel wider (its default width follows the font size),
  // and the window is not resized: nothing but the panel itself tells the page that it changed
  await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
  const widthWithBiggerText = await getWidthOf(navigationPanel(page));
  expect(widthWithBiggerText).toBe(480);

  await resizeHandle(page).focus();
  await page.keyboard.press('ArrowRight');
  expect(await getWidthOf(navigationPanel(page))).toBe(widthWithBiggerText + KEY_STEP_IN_PIXELS);
});

test('the share reported to assistive technology follows the window', async ({ page }) => {
  const getNavigationPanelShare = async () => Number(await resizeHandle(page).getAttribute('aria-valuenow'));
  const shareBefore = await getNavigationPanelShare();
  await page.setViewportSize({ width: 800, height: 700 }); // the navigation panel keeps its width: a bigger share
  await expect.poll(getNavigationPanelShare).toBeGreaterThan(shareBefore);
});

test('visual: resize handle on hover', async ({ page }) => {
  await resizeHandle(page).hover();
  const boundingBox = await getBoundingBoxOf(resizeHandle(page));
  await expect(page).toHaveScreenshot('resize-handle-hover.png', {
    clip: { x: boundingBox.x - 20, y: boundingBox.y + boundingBox.height / 2 - 30, width: boundingBox.width + 40, height: 60 },
  });
});
