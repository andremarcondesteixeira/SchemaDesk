import { dragResizeHandle, expect, mainPanel, navigationPanel, resizeHandle, selectLayer, test, width } from './helpers';

const MIN_PANEL_WIDTH = 160;
const KEYBOARD_STEP = 16;

test('hovering the handle shows a resize cursor', async ({ page }) => {
  await resizeHandle(page).hover();
  const cursor = await resizeHandle(page).evaluate((handle) => getComputedStyle(handle).cursor);
  expect(cursor).toBe('col-resize');
});

test('the handle shows 2 columns of 3 rows of dots', async ({ page }) => {
  const dots = resizeHandle(page).locator('svg circle');
  await expect(dots).toHaveCount(6);

  const centers = await dots.evaluateAll((circles) =>
    circles.map((c) => [c.getAttribute('cx'), c.getAttribute('cy')]));
  expect(new Set(centers.map(([cx]) => cx)).size).toBe(2);
  expect(new Set(centers.map(([, cy]) => cy)).size).toBe(3);
});

test('dragging the handle right widens the navigation panel', async ({ page }) => {
  const initialWidth = await width(navigationPanel(page));
  await dragResizeHandle(page, 100);
  expect(await width(navigationPanel(page))).toBeCloseTo(initialWidth + 100, 0);
});

test('dragging the handle left narrows the navigation panel', async ({ page }) => {
  const initialWidth = await width(navigationPanel(page));
  await dragResizeHandle(page, -100);
  expect(await width(navigationPanel(page))).toBeCloseTo(initialWidth - 100, 0);
});

test('the handle can be grabbed slightly outside its visible dots', async ({ page }) => {
  const initialWidth = await width(navigationPanel(page));
  const box = (await resizeHandle(page).boundingBox())!;
  const y = box.y + box.height / 2;

  await page.mouse.move(box.x - 3, y);
  await page.mouse.down();
  await page.mouse.move(box.x - 3 + 50, y, { steps: 5 });
  await page.mouse.up();

  expect(await width(navigationPanel(page))).toBeCloseTo(initialWidth + 50, 0);
});

test('the main panel shrinks by as much as the navigation panel grows', async ({ page }) => {
  const initialMainWidth = await width(mainPanel(page));
  await dragResizeHandle(page, 100);
  expect(await width(mainPanel(page))).toBeCloseTo(initialMainWidth - 100, 0);
});

test('dragging cannot make either panel narrower than the minimum', async ({ page }) => {
  await dragResizeHandle(page, -2000);
  expect(await width(navigationPanel(page))).toBe(MIN_PANEL_WIDTH);

  await dragResizeHandle(page, 4000);
  expect(await width(mainPanel(page))).toBe(MIN_PANEL_WIDTH);
});

test('the resized width is kept when switching layers', async ({ page }) => {
  await dragResizeHandle(page, 100);
  const resizedWidth = await width(navigationPanel(page));

  await selectLayer(page, 'Data');
  expect(await width(navigationPanel(page))).toBe(resizedWidth);
});

test('ArrowRight and ArrowLeft resize by one step', async ({ page }) => {
  const initialWidth = await width(navigationPanel(page));
  await resizeHandle(page).focus();

  await page.keyboard.press('ArrowRight');
  expect(await width(navigationPanel(page))).toBeCloseTo(initialWidth + KEYBOARD_STEP, 0);

  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  expect(await width(navigationPanel(page))).toBeCloseTo(initialWidth - KEYBOARD_STEP, 0);
});

test('Home and End resize to the minimum and maximum', async ({ page }) => {
  await resizeHandle(page).focus();

  await page.keyboard.press('Home');
  expect(await width(navigationPanel(page))).toBe(MIN_PANEL_WIDTH);

  await page.keyboard.press('End');
  expect(await width(mainPanel(page))).toBe(MIN_PANEL_WIDTH);
});

test('the handle reports the navigation panel share to assistive technology', async ({ page }) => {
  const handle = resizeHandle(page);
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  await expect(handle).toHaveAttribute('aria-controls', 'Navigation-Panel');

  const before = Number(await handle.getAttribute('aria-valuenow'));
  await dragResizeHandle(page, 100);
  const after = Number(await handle.getAttribute('aria-valuenow'));
  expect(after).toBeGreaterThan(before);
});

test('the handle says the least and the most it can be set to, in percent of the width', async ({ page }) => {
  const handle = resizeHandle(page);
  const available = (await width(navigationPanel(page))) + (await width(mainPanel(page)));
  const least = String(Math.round((MIN_PANEL_WIDTH / available) * 100));
  const most = String(Math.round(((available - MIN_PANEL_WIDTH) / available) * 100));
  await expect(handle).toHaveAttribute('aria-valuemin', least);
  await expect(handle).toHaveAttribute('aria-valuemax', most);

  await handle.focus();
  await page.keyboard.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', least);
  await page.keyboard.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', most);
});

test('only the main mouse button drags the handle', async ({ page }) => {
  const initialWidth = await width(navigationPanel(page));
  const box = (await resizeHandle(page).boundingBox())!;
  const y = box.y + box.height / 2;

  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(box.x + 100, y, { steps: 5 });
  await page.mouse.up({ button: 'right' });

  expect(await width(navigationPanel(page))).toBe(initialWidth);
});

test('the default width follows the font size, until the user sets a width', async ({ page }) => {
  await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
  expect(await width(navigationPanel(page))).toBeCloseTo(24 * 20, 0); // still 24rem
});

test('a narrower window takes room from the navigation panel, and leaves both panels their minimum', async ({ page }) => {
  await resizeHandle(page).focus();
  await page.keyboard.press('End'); // the main panel is at its minimum
  const wideNavigation = await width(navigationPanel(page));

  await page.setViewportSize({ width: 700, height: 700 });
  expect(await width(mainPanel(page))).toBe(MIN_PANEL_WIDTH);
  expect(await width(navigationPanel(page))).toBeCloseTo(wideNavigation - 500, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1200, height: 700 });
  expect(await width(navigationPanel(page))).toBe(wideNavigation); // the width the user asked for is back
});

test('the share reported to assistive technology follows the window', async ({ page }) => {
  const share = async () => Number(await resizeHandle(page).getAttribute('aria-valuenow'));
  const before = await share();
  await page.setViewportSize({ width: 800, height: 700 }); // the navigation panel keeps its width: a bigger share
  await expect.poll(share).toBeGreaterThan(before);
});

test('visual: resize handle on hover', async ({ page }) => {
  await resizeHandle(page).hover();
  const box = (await resizeHandle(page).boundingBox())!;
  await expect(page).toHaveScreenshot('resize-handle-hover.png', {
    clip: { x: box.x - 20, y: box.y + box.height / 2 - 30, width: box.width + 40, height: 60 },
  });
});
