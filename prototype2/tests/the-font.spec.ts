/**
 * The text of the page is in Atkinson Hyperlegible (T-8).
 *
 * The page has no text yet, and a browser loads a font only for text that uses it. So the test
 * asks the browser to load the font of the page's text, as text would, and checks that the face
 * the text is drawn in is Atkinson Hyperlegible's, not the fallback's.
 */
import { expect, test } from '@playwright/test';

test('the text of the page is in Atkinson Hyperlegible', async ({ page }) => {
    await page.goto('/');

    const fontFamilyOfTheText = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(fontFamilyOfTheText.split(',')[0]?.trim()).toBe('"Atkinson Hyperlegible"');
    const facesLoaded = await page.evaluate(async () => {
        const faces = await document.fonts.load(`1rem ${getComputedStyle(document.body).fontFamily}`, 'SchemaDesk');
        return faces.map((face) => `${face.family} ${face.weight} ${face.status}`);
    });
    expect(facesLoaded).toEqual(['Atkinson Hyperlegible 400 loaded']);
});
