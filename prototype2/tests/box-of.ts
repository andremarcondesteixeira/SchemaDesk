/**
 * Helpers for the acceptance tests that check where the parts of the page are drawn.
 */
import type { Locator } from '@playwright/test';

/**
 * Where a part of the page is drawn. A part that is not drawn has no box, and the test that
 * asked for it fails with an error that names the part.
 */
export async function boxOf(partOfThePage: Locator) {
    const box = await partOfThePage.boundingBox();
    if (box === null) {
        throw new Error(`${partOfThePage.toString()} is not drawn, so it has no box`);
    }
    return box;
}
