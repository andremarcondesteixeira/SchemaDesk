/**
 * The text of the page is in Atkinson Hyperlegible (T-8), and the font comes from the page's own
 * server, never from another site: the page works without the network, and no other site learns
 * who opens it.
 *
 * The page has no text yet, and a browser loads a font only for text that uses it. So the test
 * asks the browser to load the font of the page's text, as text would, and watches where it
 * comes from.
 */
import { expect, test } from '@playwright/test';

test('the text of the page is in Atkinson Hyperlegible', async ({ page }) => {
    await page.goto('/');

    const fontFamilyOfTheText = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(fontFamilyOfTheText.split(',')[0]?.trim()).toBe('"Atkinson Hyperlegible"');
});

test('the font is loaded from the page\'s own server', async ({ page, baseURL }) => {
    const fontsRequested: string[] = [];
    page.on('request', (request) => {
        if (request.resourceType() === 'font') fontsRequested.push(request.url());
    });
    await page.goto('/');

    const facesLoaded = await page.evaluate(async () => {
        const faces = await document.fonts.load(`1rem ${getComputedStyle(document.body).fontFamily}`, 'SchemaDesk');
        return faces.map((face) => `${face.family} ${face.weight} ${face.status}`);
    });
    expect(facesLoaded).toEqual(['Atkinson Hyperlegible 400 loaded']);
    expect(fontsRequested).not.toEqual([]);
    for (const fontAddress of fontsRequested) expect(fontAddress.startsWith(`${baseURL}/`)).toBe(true);
});

test('the page loads nothing from another site', async ({ page, baseURL }) => {
    const addressesOfOtherSites: string[] = [];
    page.on('request', (request) => {
        if (!request.url().startsWith(`${baseURL}/`)) addressesOfOtherSites.push(request.url());
    });
    await page.goto('/');
    await page.evaluate(async () => document.fonts.load(`1rem ${getComputedStyle(document.body).fontFamily}`, 'SchemaDesk'));

    expect(addressesOfOtherSites).toEqual([]);
});
